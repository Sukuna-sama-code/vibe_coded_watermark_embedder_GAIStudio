import React, { useState } from 'react';
import {
  ShieldCheck,
  Layers,
  ScanSearch,
  Sparkles,
  AlertCircle,
  Loader2,
  Copy,
  Check,
  ExternalLink,
  Palette,
  Building2,
} from 'lucide-react';
import { WebGradient, WEB_GRADIENTS, saveWebGradient } from '../engine/webGradients';
import { useAuth } from '../contexts/AuthContext';
import { soundEngine } from '../engine/soundEngine';
import type { LegalTab } from './LegalModal';

interface AuthScreenProps {
  activeGradient: WebGradient;
  onSelectGradient: (gradient: WebGradient) => void;
  atmosphere: 'radiant' | 'velvet' | 'sunset';
  customBrandLogo: string | null;
  onOpenLegal?: (tab: LegalTab) => void;
}

const QUICK_PALETTE_IDS = [
  'young_passion',
  'juicy_peach',
  'rainy_ashville',
  'amy_crisp',
  'malibu_beach',
  'ripe_malinka',
  'plum_plate',
  'true_sunset',
];

const GoogleMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.29A7.18 7.18 0 0 1 4.9 12c0-.79.14-1.56.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.88 8.88 4.77 12 4.77z"
    />
  </svg>
);

const GitHubMark: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"
    />
  </svg>
);

export const AuthScreen: React.FC<AuthScreenProps> = ({
  activeGradient,
  onSelectGradient,
  atmosphere,
  customBrandLogo,
  onOpenLegal,
}) => {
  const {
    signInWithGoogle,
    signInWithGithub,
    authBusy,
    authError,
    clearAuthError,
    firebaseAuthCallbackUrl,
    firebaseProjectId,
  } = useAuth();

  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [organization, setOrganization] = useState<string>('');
  const [copiedCallback, setCopiedCallback] = useState<boolean>(false);

  const quickPalettes = QUICK_PALETTE_IDS.map((id) =>
    WEB_GRADIENTS.find((g) => g.id === id)
  ).filter((g): g is WebGradient => Boolean(g));

  const handleModeSwitch = (mode: 'signin' | 'register') => {
    soundEngine.playLockClick();
    clearAuthError();
    setAuthMode(mode);
  };

  const handleGoogleAuth = async () => {
    soundEngine.playLockClick();
    await signInWithGoogle({
      organization: authMode === 'register' ? organization : undefined,
      preferredGradientId: activeGradient.id,
    });
  };

  const handleGithubAuth = async () => {
    soundEngine.playLockClick();
    await signInWithGithub({
      organization: authMode === 'register' ? organization : undefined,
      preferredGradientId: activeGradient.id,
    });
  };

  const handleCopyCallback = () => {
    navigator.clipboard.writeText(firebaseAuthCallbackUrl);
    soundEngine.playPassSound();
    setCopiedCallback(true);
    setTimeout(() => setCopiedCallback(false), 2000);
  };

  const handlePickGradient = (gradient: WebGradient) => {
    soundEngine.playLockClick();
    saveWebGradient(gradient);
    onSelectGradient(gradient);
  };

  const isBusy = authBusy !== null;

  return (
    <div
      className="min-h-screen w-screen bg-[#11070e] text-neutral-100 font-sans relative overflow-x-hidden flex flex-col justify-between"
      style={
        {
          '--theme-gradient': activeGradient.css,
          '--theme-primary': activeGradient.primaryColor,
          '--theme-secondary': activeGradient.secondaryColor,
        } as React.CSSProperties
      }
    >
      {/* Dynamic Studio Background Layers — GPU-friendly zero-blur radial aurora */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            backgroundImage: activeGradient.css,
            opacity: atmosphere === 'radiant' ? 0.34 : atmosphere === 'sunset' ? 0.46 : 0.20,
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: [
              `radial-gradient(620px circle at 10% 10%, ${activeGradient.secondaryColor}42 0%, transparent 65%)`,
              `radial-gradient(680px circle at 92% 42%, ${activeGradient.primaryColor}48 0%, transparent 65%)`,
              `radial-gradient(640px circle at 45% 96%, ${activeGradient.primaryColor}38 0%, transparent 65%)`,
            ].join(', '),
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              atmosphere === 'radiant'
                ? 'radial-gradient(circle at 30% 25%, rgba(12, 8, 16, 0.36) 0%, rgba(5, 4, 8, 0.88) 100%)'
                : 'radial-gradient(circle at 30% 25%, rgba(8, 8, 12, 0.54) 0%, rgba(4, 4, 6, 0.93) 100%)',
          }}
        />
      </div>

      {/* Top Accent Hairline */}
      <div
        className="relative z-10 h-[3px] w-full shrink-0"
        style={{ backgroundImage: activeGradient.css }}
      />

      {/* Main Split Container */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 py-10 lg:py-14 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Editorial Brand Stage */}
          <div className="lg:col-span-6 space-y-8">
            {/* Brand Identity */}
            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-2xl overflow-hidden border border-white/20 shadow-lg shrink-0 bg-black/50 flex items-center justify-center"
                style={{ boxShadow: `0 8px 28px ${activeGradient.primaryColor}45` }}
              >
                <img
                  src={customBrandLogo || '/favicon.png?v=logo2'}
                  alt="MarkSecure Studio logo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="text-2xl font-extrabold tracking-tight font-display text-white">
                  MarkSecure{' '}
                  <span
                    className="bg-clip-text text-transparent"
                    style={{ backgroundImage: activeGradient.css }}
                  >
                    Studio
                  </span>
                </div>
                <div className="text-xs text-neutral-400">
                  Media Watermarking · Steganographic Forensics · Batch Credentials
                </div>
              </div>
            </div>

            {/* Hero Headline */}
            <div className="space-y-3.5">
              <h1
                className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white font-display leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Protect every image and certificate with verifiable proof.
              </h1>
              <p className="text-sm sm:text-base text-neutral-300 leading-relaxed max-w-xl">
                Sign in or register with your Google (Gmail) or GitHub account to launch the full
                watermarking canvas, 5-sector forensic verifier, and 300-asset batch workspace.
              </p>
            </div>

            {/* Clean Hairline-Separated Capabilities */}
            <div className="divide-y divide-white/10 border-t border-b border-white/10">
              <div className="py-3.5 flex items-start gap-3.5">
                <Layers
                  className="w-5 h-5 mt-0.5 shrink-0"
                  style={{ color: activeGradient.secondaryColor }}
                />
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    3-Column Studio &amp; Metallic Foil Shaders
                  </h2>
                  <p className="text-xs text-neutral-400 mt-0.5 leading-relaxed">
                    Apply text, custom brand seals, anti-inpaint saliency anchoring, and 24K gold
                    or holographic foil in real time.
                  </p>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3.5">
                <ScanSearch
                  className="w-5 h-5 mt-0.5 shrink-0"
                  style={{ color: activeGradient.primaryColor }}
                />
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Cryptographic LSB Forensics &amp; C2PA Manifests
                  </h2>
                  <p className="text-xs text-neutral-400 mt-0.5 leading-relaxed">
                    Embed multi-quadrant steganography bitstreams, inspect ELA tamper maps, and
                    generate takedown notices on demand.
                  </p>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3.5">
                <ShieldCheck
                  className="w-5 h-5 mt-0.5 shrink-0"
                  style={{ color: activeGradient.secondaryColor }}
                />
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Synced Studio Profile &amp; Atmosphere
                  </h2>
                  <p className="text-xs text-neutral-400 mt-0.5 leading-relaxed">
                    Your account, issuing organization name, and preferred background palette stay
                    synced across sessions.
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Live Atmosphere Theme Previewer */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-neutral-400">
                <span className="flex items-center gap-1.5 font-medium text-neutral-300">
                  <Palette className="w-3.5 h-3.5" style={{ color: activeGradient.secondaryColor }} />
                  <span>Studio Atmosphere</span>
                </span>
                <span className="font-mono text-[11px] text-neutral-400">{activeGradient.name}</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {quickPalettes.map((grad) => {
                  const isActive = grad.id === activeGradient.id;
                  return (
                    <button
                      key={grad.id}
                      type="button"
                      onClick={() => handlePickGradient(grad)}
                      title={`Preview ${grad.name} background`}
                      aria-label={`Select ${grad.name} theme`}
                      className={`w-7 h-7 rounded-full transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-white ${
                        isActive
                          ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#11070e]'
                          : 'opacity-80 hover:opacity-100 hover:scale-105'
                      }`}
                      style={{ backgroundImage: grad.css }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Single-Elevation Glassmorphic Auth Card */}
          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div
              className="w-full max-w-md rounded-3xl bg-neutral-950/90 border shadow-2xl overflow-hidden"
              style={{
                borderColor: `${activeGradient.primaryColor}45`,
                boxShadow: `0 24px 64px -12px rgba(0, 0, 0, 0.75), 0 0 40px -12px ${activeGradient.primaryColor}35`,
              }}
            >
              {/* Matching Top Theme Bar */}
              <div className="h-1 w-full" style={{ backgroundImage: activeGradient.css }} />

              <div className="p-7 sm:p-8 space-y-6">
                {/* Mode Segmented Control */}
                <div
                  className="grid grid-cols-2 p-1 rounded-xl bg-black/50 border border-white/10"
                  role="tablist"
                  aria-label="Authentication mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'signin'}
                    onClick={() => handleModeSwitch('signin')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      authMode === 'signin'
                        ? 'text-white shadow-md'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                    style={
                      authMode === 'signin'
                        ? { backgroundImage: activeGradient.css }
                        : undefined
                    }
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'register'}
                    onClick={() => handleModeSwitch('register')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      authMode === 'register'
                        ? 'text-white shadow-md'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                    style={
                      authMode === 'register'
                        ? { backgroundImage: activeGradient.css }
                        : undefined
                    }
                  >
                    Create Account
                  </button>
                </div>

                {/* Contextual Header */}
                <div className="space-y-1.5">
                  <h2 className="text-xl font-bold text-white font-display">
                    {authMode === 'signin'
                      ? 'Welcome back to MarkSecure'
                      : 'Register your Studio account'}
                  </h2>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    {authMode === 'signin'
                      ? 'Authenticate with your Gmail or GitHub account to resume watermarking and verification.'
                      : 'Create a verified account using Google (Gmail) or GitHub to unlock the full suite.'}
                  </p>
                </div>

                {/* Optional Organization Field on Register */}
                {authMode === 'register' && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="register-org"
                      className="block text-xs font-medium text-neutral-300"
                    >
                      Studio or Organization Name{' '}
                      <span className="text-neutral-500 font-normal">(optional)</span>
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="register-org"
                        type="text"
                        maxLength={120}
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="e.g. MarkSecure Authenticity Authority"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/40 transition-colors"
                      />
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Automatically pre-fills your certificate issuing authority after sign-up.
                    </p>
                  </div>
                )}

                {/* OAuth Action Buttons */}
                <div className="space-y-3">
                  {/* Primary: Google (Gmail) */}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleGoogleAuth}
                    className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-white hover:bg-neutral-100 active:scale-[0.99] text-neutral-950 font-semibold text-sm flex items-center justify-center gap-3 shadow-lg transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {authBusy === 'google.com' ? (
                      <Loader2 className="w-4 h-4 animate-spin text-neutral-900" />
                    ) : (
                      <GoogleMark className="w-5 h-5 shrink-0" />
                    )}
                    <span className="whitespace-nowrap">
                      {authMode === 'signin'
                        ? 'Sign in with Google (Gmail)'
                        : 'Register with Google (Gmail)'}
                    </span>
                  </button>

                  {/* Divider */}
                  <div className="flex items-center gap-3 py-0.5">
                    <div className="flex-1 h-px bg-white/10" />
                    <span className="text-[11px] text-neutral-500">or</span>
                    <div className="flex-1 h-px bg-white/10" />
                  </div>

                  {/* Secondary: GitHub */}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleGithubAuth}
                    className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 active:scale-[0.99] text-white font-semibold text-sm border border-white/15 hover:border-white/30 flex items-center justify-center gap-3 shadow-lg transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {authBusy === 'github.com' ? (
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                    ) : (
                      <GitHubMark className="w-5 h-5 shrink-0" />
                    )}
                    <span className="whitespace-nowrap">
                      {authMode === 'signin'
                        ? 'Sign in with GitHub'
                        : 'Register with GitHub'}
                    </span>
                  </button>
                </div>

                {/* Error Feedback + Actionable Console Guidance if Needed */}
                {authError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-rose-500/12 border border-rose-400/35 text-xs text-rose-100 space-y-2.5"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <p className="leading-relaxed">{authError.message}</p>
                    </div>

                    {authError.needsGithubSetup && (
                      <div className="pt-2 border-t border-rose-400/20 space-y-2 text-[11px] text-neutral-200">
                        <p className="font-semibold text-white">
                          Quick setup to activate GitHub sign-in:
                        </p>
                        <ol className="list-decimal list-inside space-y-1 text-neutral-300">
                          <li>
                            Create a GitHub OAuth App at{' '}
                            <a
                              href="https://github.com/settings/developers"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="underline text-white inline-flex items-center gap-0.5"
                            >
                              GitHub Developer Settings
                              <ExternalLink className="w-3 h-3" />
                            </a>{' '}
                            using this Authorization Callback URL:
                          </li>
                        </ol>
                        <div className="flex items-center gap-1.5 bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5">
                          <code className="font-mono text-[10px] text-emerald-300 truncate flex-1">
                            {firebaseAuthCallbackUrl}
                          </code>
                          <button
                            type="button"
                            onClick={handleCopyCallback}
                            className="p-1 rounded hover:bg-white/10 text-neutral-300 hover:text-white cursor-pointer shrink-0"
                            title="Copy Callback URL"
                          >
                            {copiedCallback ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <p className="text-neutral-300">
                          2. Paste the Client ID &amp; Client Secret into{' '}
                          <a
                            href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/providers`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline text-white inline-flex items-center gap-0.5"
                          >
                            Firebase Auth Providers
                            <ExternalLink className="w-3 h-3" />
                          </a>{' '}
                          and toggle <strong>GitHub</strong> on.
                        </p>
                      </div>
                    )}

                    {authError.needsDomainSetup && (
                      <div className="pt-2 border-t border-rose-400/20 text-[11px] text-neutral-200">
                        Open{' '}
                        <a
                          href={`https://console.firebase.google.com/project/${firebaseProjectId}/authentication/settings`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline text-white inline-flex items-center gap-0.5"
                        >
                          Firebase Authorized Domains
                          <ExternalLink className="w-3 h-3" />
                        </a>{' '}
                        and add <code className="font-mono text-white">{window.location.hostname}</code>.
                      </div>
                    )}
                  </div>
                )}

                {/* Mode Switch Footer */}
                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-neutral-400">
                  <span>
                    {authMode === 'signin'
                      ? 'New to MarkSecure Studio?'
                      : 'Already registered?'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleModeSwitch(authMode === 'signin' ? 'register' : 'signin')
                    }
                    className="font-semibold text-white hover:underline cursor-pointer"
                    style={{ color: activeGradient.secondaryColor }}
                  >
                    {authMode === 'signin' ? 'Create an account' : 'Sign in instead'}
                  </button>
                </div>

                {/* Security Assurance Line */}
                <div className="flex items-center gap-2 text-[11px] text-neutral-500">
                  <Sparkles className="w-3.5 h-3.5 shrink-0 text-neutral-400" />
                  <span>
                    OAuth authentication powered by Firebase · Your images stay processed locally in
                    your browser.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet Copyright & Legal Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-neutral-400 border-t border-white/5">
        <span>© {new Date().getFullYear()} Vikram Swaroop Reddy · MarkSecure Studio. All rights reserved.</span>
        <div className="flex items-center gap-3">
          {onOpenLegal && (
            <>
              <button
                type="button"
                onClick={() => onOpenLegal('license')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Copyright &amp; License
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Terms of Service
              </button>
            </>
          )}
        </div>
      </footer>
    </div>
  );
};
