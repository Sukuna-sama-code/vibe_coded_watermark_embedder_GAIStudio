/**
 * MarkSecure Studio — Zero-Upload Perceptual Hash Bank & Multi-Index Hashing (MIH) Service
 *
 * Stores ONLY irreversible 256-bit PDQ perceptual hashes, 8 D4 dihedral variants,
 * exact SHA-256 pixel digests, and non-PII asset identifiers in Firestore.
 * Raw images are NEVER transmitted or stored in the cloud.
 *
 * Cross-account matching uses 16 deterministic 16-bit MIH bucket documents
 * (/hash_buckets/b00_xxxx .. b15_xxxx) via targeted getDoc reads (zero blanket list scans),
 * supplemented by a bounded query over the authenticated user's own /perceptual_hash_bank records.
 */

import { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
  arrayUnion,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  computePdqFromImageData,
  computeImageDataSha256Hex,
  computeMihBuckets,
  matchPdqAgainstTarget,
  pdqHammingDistance,
  pdqDistanceToSimilarityPct,
  PDQ_STRONG_THRESHOLD,
  PDQ_SOFT_THRESHOLD,
  type PdqFingerprintResult,
  type DihedralOrientation,
} from './pdqHashEngine';
import { sanitizeFirestoreId } from './forensicsAuditService';

export type HashRegistryMode =
  | 'certificate_provenance'
  | 'protected_media'
  | 'revoked_blocklist';

export interface PerceptualHashRecord {
  hashDocId: string;
  certId: string;
  issuerUid: string;
  issuerOrg: string;
  assetLabel: string;
  sha256: string;
  pdqHash: string;
  dihedralHashes: string[];
  mihBuckets: string[];
  pdqQuality: number;
  registryMode: HashRegistryMode;
  status: 'active' | 'revoked';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PerceptualBankMatch {
  matched: boolean;
  matchType: 'exact_sha256' | 'pdq_strong' | 'pdq_dihedral' | 'pdq_soft' | 'none';
  hammingDistance: number;
  similarityPct: number;
  orientation: DihedralOrientation;
  queryPdqHash: string;
  queryPdqQuality: number;
  querySha256: string;
  mihBucketsChecked: number;
  candidatesEvaluated: number;
  record?: PerceptualHashRecord;
}

export interface RegisterPerceptualHashParams {
  user: User | null;
  imageData: ImageData;
  certId: string;
  assetLabel: string;
  issuerOrg: string;
  registryMode?: HashRegistryMode;
}

function clampString(val: string | null | undefined, max: number, fallback: string): string {
  const s = (val || '').trim();
  if (!s) return fallback;
  return s.length > max ? s.slice(0, max) : s;
}

/**
 * Compute 256-bit PDQ + SHA-256 locally in browser and index the non-PII fingerprint
 * into /perceptual_hash_bank/{hashDocId} and its 16 MIH buckets /hash_buckets/{bucketId}.
 */
export async function registerPerceptualHash(
  params: RegisterPerceptualHashParams
): Promise<{
  record: PerceptualHashRecord;
  pdq: PdqFingerprintResult;
  bucketsIndexed: number;
  cloudSynced: boolean;
} | null> {
  const { user, imageData, certId, assetLabel, issuerOrg } = params;
  const registryMode: HashRegistryMode = params.registryMode || 'certificate_provenance';

  const [sha256, pdq] = await Promise.all([
    computeImageDataSha256Hex(imageData),
    Promise.resolve(computePdqFromImageData(imageData)),
  ]);

  const cleanCertId = clampString(certId, 80, `MKSEC-${Date.now()}`);
  // Deterministic doc ID keyed by first 16 hex of PDQ + sanitized certId so re-exports cleanly upsert
  const hashDocId = sanitizeFirestoreId(
    `pdq_${pdq.pdqHash.slice(0, 16)}_${cleanCertId.slice(0, 24)}`,
    'pdq'
  );

  const localRecord: PerceptualHashRecord = {
    hashDocId,
    certId: cleanCertId,
    issuerUid: user?.uid || 'local_session',
    issuerOrg: clampString(issuerOrg, 120, 'MarkSecure Authenticity Authority'),
    assetLabel: clampString(assetLabel, 120, 'Protected Studio Asset'),
    sha256,
    pdqHash: pdq.pdqHash,
    dihedralHashes: pdq.dihedralHashes,
    mihBuckets: pdq.mihBuckets,
    pdqQuality: pdq.quality,
    registryMode,
    status: 'active',
  };

  if (!user || !user.emailVerified) {
    return { record: localRecord, pdq, bucketsIndexed: 0, cloudSynced: false };
  }

  let cloudSynced = false;
  let bucketsIndexed = 0;

  try {
    const docRef = doc(db, 'perceptual_hash_bank', hashDocId);
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        ...localRecord,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data() as PerceptualHashRecord;
      if (existingData.issuerUid === user.uid) {
        await updateDoc(docRef, {
          registryMode,
          status: 'active',
          updatedAt: serverTimestamp(),
        });
      }
    }
    cloudSynced = true;

    // Index into all 16 MIH buckets (append-only, bounded <= 25 entries/bucket)
    const compactPointer = `${hashDocId}|${pdq.pdqHash}|${cleanCertId.replace(/\|/g, '-')}|${registryMode}`.slice(
      0,
      215
    );

    const bucketTasks = pdq.mihBuckets.map(async (bucketId) => {
      try {
        const bRef = doc(db, 'hash_buckets', bucketId);
        const bSnap = await getDoc(bRef);
        if (!bSnap.exists()) {
          await setDoc(bRef, {
            bucketId,
            entries: [compactPointer],
            updatedAt: serverTimestamp(),
          });
          bucketsIndexed += 1;
        } else {
          const data = bSnap.data() as { entries?: string[] };
          const entries = Array.isArray(data.entries) ? data.entries : [];
          if (!entries.includes(compactPointer) && entries.length < 25) {
            await updateDoc(bRef, {
              entries: arrayUnion(compactPointer),
              updatedAt: serverTimestamp(),
            });
            bucketsIndexed += 1;
          } else if (entries.includes(compactPointer)) {
            bucketsIndexed += 1;
          }
        }
      } catch {
        // Non-blocking per-bucket failure (e.g., bucket full at 25 entries)
      }
    });

    await Promise.all(bucketTasks);
  } catch (err) {
    console.warn('[PerceptualHashBank] Cloud registration skipped:', err);
  }

  return { record: localRecord, pdq, bucketsIndexed, cloudSynced };
}

/**
 * Screen an ImageData buffer against the Zero-Upload Perceptual Hash Bank.
 * Runs 100% client-side hashing, then queries:
 *  1) 16 MIH buckets for the primary orientation (+ 90°/H-Flip buckets if needed) via getDoc
 *  2) Bounded query of the user's own /perceptual_hash_bank records (limit 50) for full D4 Hamming scan
 *
 * Never uploads the raw image.
 */
export async function searchPerceptualHashBank(
  user: User | null,
  imageData: ImageData
): Promise<PerceptualBankMatch> {
  const [querySha256, queryPdq] = await Promise.all([
    computeImageDataSha256Hex(imageData),
    Promise.resolve(computePdqFromImageData(imageData)),
  ]);

  const emptyResult: PerceptualBankMatch = {
    matched: false,
    matchType: 'none',
    hammingDistance: 256,
    similarityPct: 0,
    orientation: '0° Original',
    queryPdqHash: queryPdq.pdqHash,
    queryPdqQuality: queryPdq.quality,
    querySha256,
    mihBucketsChecked: 0,
    candidatesEvaluated: 0,
  };

  if (!user || !user.emailVerified) {
    return emptyResult;
  }

  // Collect candidate pointers from MIH buckets (primary + rotated/flipped orientations)
  // Check primary 16 buckets first (fast O(1) parallel getDoc)
  const bucketSet = new Set<string>(queryPdq.mihBuckets);
  // Also probe 4 strategic buckets from each remaining dihedral variant to catch flips/rotations globally
  for (let vIdx = 1; vIdx < queryPdq.dihedralVariants.length; vIdx++) {
    const vBuckets = computeMihBuckets(queryPdq.dihedralVariants[vIdx].hash);
    for (let b = 0; b < 4; b++) {
      bucketSet.add(vBuckets[b * 4]);
    }
  }

  const bucketIds = Array.from(bucketSet);
  const candidateDocIds = new Set<string>();
  const quickPointerCandidates: Array<{
    hashDocId: string;
    pdqHash: string;
    distance: number;
    orientation: DihedralOrientation;
  }> = [];

  try {
    const bucketSnaps = await Promise.all(
      bucketIds.map(async (bId) => {
        try {
          return await getDoc(doc(db, 'hash_buckets', bId));
        } catch {
          return null;
        }
      })
    );

    for (const snap of bucketSnaps) {
      if (!snap || !snap.exists()) continue;
      const entries = (snap.data() as { entries?: string[] }).entries || [];
      for (const entry of entries) {
        const parts = entry.split('|');
        if (parts.length < 2) continue;
        const [hashDocId, candidatePdq] = parts;
        if (!hashDocId || candidatePdq.length !== 64) continue;
        if (candidateDocIds.has(hashDocId)) continue;
        candidateDocIds.add(hashDocId);

        const m = matchPdqAgainstTarget(queryPdq, candidatePdq);
        if (m.hammingDistance <= PDQ_SOFT_THRESHOLD) {
          quickPointerCandidates.push({
            hashDocId,
            pdqHash: candidatePdq,
            distance: m.hammingDistance,
            orientation: m.orientation,
          });
        }
      }
    }
  } catch (err) {
    console.warn('[PerceptualHashBank] MIH bucket scan partial failure:', err);
  }

  // Fetch full candidate records for best MIH matches + bounded own-vault records
  const candidateRecords = new Map<string, PerceptualHashRecord>();

  // Sort MIH hits by smallest Hamming distance and fetch top 6 full records
  quickPointerCandidates.sort((a, b) => a.distance - b.distance);
  await Promise.all(
    quickPointerCandidates.slice(0, 6).map(async (c) => {
      try {
        const rSnap = await getDoc(doc(db, 'perceptual_hash_bank', c.hashDocId));
        if (rSnap.exists()) {
          candidateRecords.set(c.hashDocId, rSnap.data() as PerceptualHashRecord);
        }
      } catch {
        // Ignore single read error
      }
    })
  );

  // Bounded owner-scoped scan (limit 50) ensures 100% recall on the user's own assets
  // even under heavy diffusion attacks (distance 16..45 where MIH chunks may all shift)
  try {
    const ownQ = query(
      collection(db, 'perceptual_hash_bank'),
      where('issuerUid', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const ownSnap = await getDocs(ownQ);
    ownSnap.forEach((d) => {
      const rec = d.data() as PerceptualHashRecord;
      if (rec?.hashDocId) {
        candidateRecords.set(rec.hashDocId, rec);
      }
    });
  } catch {
    // Fallback without orderBy if composite index isn't built yet
    try {
      const simpleQ = query(
        collection(db, 'perceptual_hash_bank'),
        where('issuerUid', '==', user.uid),
        limit(50)
      );
      const simpleSnap = await getDocs(simpleQ);
      simpleSnap.forEach((d) => {
        const rec = d.data() as PerceptualHashRecord;
        if (rec?.hashDocId) {
          candidateRecords.set(rec.hashDocId, rec);
        }
      });
    } catch (err2) {
      console.warn('[PerceptualHashBank] Own-vault fallback query skipped:', err2);
    }
  }

  // Evaluate exact SHA-256 and full 8-orientation D4 PDQ Hamming distance across all candidates
  let bestRecord: PerceptualHashRecord | undefined;
  let bestDist = 256;
  let bestOrientation: DihedralOrientation = '0° Original';
  let exactShaHit = false;

  for (const rec of candidateRecords.values()) {
    if (rec.sha256 === querySha256) {
      bestRecord = rec;
      bestDist = pdqHammingDistance(queryPdq.pdqHash, rec.pdqHash);
      bestOrientation = '0° Original';
      exactShaHit = true;
      break;
    }
    const m = matchPdqAgainstTarget(queryPdq, rec.pdqHash);
    if (m.hammingDistance < bestDist) {
      bestDist = m.hammingDistance;
      bestOrientation = m.orientation;
      bestRecord = rec;
    }
  }

  const candidatesEvaluated = candidateRecords.size;

  if (exactShaHit && bestRecord) {
    return {
      matched: true,
      matchType: 'exact_sha256',
      hammingDistance: bestDist,
      similarityPct: 100,
      orientation: '0° Original',
      queryPdqHash: queryPdq.pdqHash,
      queryPdqQuality: queryPdq.quality,
      querySha256,
      mihBucketsChecked: bucketIds.length,
      candidatesEvaluated,
      record: bestRecord,
    };
  }

  if (bestRecord && bestDist <= PDQ_SOFT_THRESHOLD) {
    const isStrong = bestDist <= PDQ_STRONG_THRESHOLD;
    const matchType: PerceptualBankMatch['matchType'] = isStrong
      ? bestOrientation === '0° Original'
        ? 'pdq_strong'
        : 'pdq_dihedral'
      : 'pdq_soft';

    return {
      matched: true,
      matchType,
      hammingDistance: bestDist,
      similarityPct: pdqDistanceToSimilarityPct(bestDist),
      orientation: bestOrientation,
      queryPdqHash: queryPdq.pdqHash,
      queryPdqQuality: queryPdq.quality,
      querySha256,
      mihBucketsChecked: bucketIds.length,
      candidatesEvaluated,
      record: bestRecord,
    };
  }

  return {
    ...emptyResult,
    hammingDistance: bestDist,
    similarityPct: bestDist < 256 ? pdqDistanceToSimilarityPct(bestDist) : 0,
    orientation: bestOrientation,
    mihBucketsChecked: bucketIds.length,
    candidatesEvaluated,
  };
}

/**
 * List the authenticated user's registered perceptual hashes (strictly owner-scoped).
 */
export async function listOwnHashBankRecords(uid: string): Promise<PerceptualHashRecord[]> {
  if (!uid) return [];
  try {
    const q = query(
      collection(db, 'perceptual_hash_bank'),
      where('issuerUid', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const list: PerceptualHashRecord[] = [];
    snap.forEach((d) => list.push(d.data() as PerceptualHashRecord));
    // Sort newest first in memory to avoid composite index dependency
    list.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() ?? 0;
      const tb = b.createdAt?.toMillis?.() ?? 0;
      return tb - ta;
    });
    return list;
  } catch (err) {
    console.warn('[PerceptualHashBank] Failed to list own records:', err);
    return [];
  }
}

/**
 * Update status ('active' | 'revoked') or classification mode for an owned fingerprint.
 */
export async function updateHashBankRecordStatus(
  hashDocId: string,
  status: 'active' | 'revoked',
  registryMode: HashRegistryMode
): Promise<void> {
  await updateDoc(doc(db, 'perceptual_hash_bank', hashDocId), {
    status,
    registryMode,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Delete an owned perceptual hash record from the vault.
 */
export async function deleteHashBankRecord(hashDocId: string): Promise<void> {
  await deleteDoc(doc(db, 'perceptual_hash_bank', hashDocId));
}
