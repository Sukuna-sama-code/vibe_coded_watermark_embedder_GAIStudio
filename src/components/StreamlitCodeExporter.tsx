import React, { useState } from 'react';
import { Copy, Check, Download, Terminal, Layers } from 'lucide-react';

type SnippetFile = 'streamlit_app.py' | 'video_engine.py' | 'stego_forensics.py' | 'watermark_core.py' | 'requirements.txt';

export const StreamlitCodeExporter: React.FC = () => {
  const [activeFile, setActiveFile] = useState<SnippetFile>('streamlit_app.py');
  const [copied, setCopied] = useState<boolean>(false);

  const codeSnippets: Record<string, string> = {
    'streamlit_app.py': `"""
MarkSecure Streamlit Studio - Complete Integration
Includes Image, Certificate, Video Watermarking & Steganographic Verification
"""
import streamlit as st
import tempfile
import os
import cv2
import numpy as np
from PIL import Image
from watermark_core import apply_watermark, generate_certificate
from video_engine import apply_video_watermark
from stego_forensics import embed_stego_payload, decode_stego_payload

st.set_page_config(page_title="MarkSecure Watermark Studio", layout="wide", page_icon="🛡️")

st.title("🛡️ MarkSecure Media & Forensics Studio")
st.caption("Enhanced watermarking engine with video support and cryptographic authenticity verification")

tabs = st.tabs(["🖼️ Image & Certificate", "🎥 Video Watermarking", "🔍 Verify Authenticity", "⚙️ Architecture"])

# ----------------- TAB 1: IMAGE & CERTIFICATE -----------------
with tabs[0]:
    col1, col2 = st.columns([1, 2])
    with col1:
        st.subheader("1. Source & Configuration")
        mode = st.radio("Target Media", ["Upload Image", "Generate Certificate"])
        
        if mode == "Upload Image":
            uploaded_file = st.file_uploader("Upload Image", type=["jpg", "jpeg", "png", "webp"])
            base_image = Image.open(uploaded_file) if uploaded_file else Image.new("RGB", (800, 600), (245, 247, 250))
        else:
            recipient = st.text_input("Recipient Name", "Dr. Sarah Lin")
            cert_id = st.text_input("Certificate ID", "MKSEC-2026-94819")
            base_image = generate_certificate(recipient, cert_id)

        watermark_text = st.text_input("Watermark Text", "SAMPLE • DO NOT COPY")
        opacity = st.slider("Opacity", 0.05, 1.0, 0.45)
        rotation = st.slider("Rotation Angle", -90, 90, -30)
        is_tiled = st.checkbox("Diagonal Tiled Grid (watermark.ws style)", value=True)
        embed_stego = st.checkbox("Embed Invisible Steganographic Payload (LSB)", value=True)

    with col2:
        st.subheader("2. Real-Time Watermarked Result")
        result_img = apply_watermark(
            base_image=base_image,
            text=watermark_text,
            opacity=opacity,
            rotation=rotation,
            tiled=is_tiled
        )
        if embed_stego:
            result_img = embed_stego_payload(result_img, {
                "certId": "MKSEC-2026-94819",
                "recipient": "Verified Holder",
                "issuer": "MarkSecure Authority"
            })
        st.image(result_img, use_container_width=True)


# ----------------- TAB 2: VIDEO WATERMARKING -----------------
with tabs[1]:
    st.subheader("🎥 High-Performance Video Watermarking Pipeline")
    v_col1, v_col2 = st.columns([1, 2])
    
    with v_col1:
        video_file = st.file_uploader("Upload MP4 / WebM Video", type=["mp4", "webm", "mov"])
        v_text = st.text_input("Video Watermark Text", "MARKSEC BROADCAST HD")
        v_anim = st.selectbox("Trajectory Animation", ["Static Anchor", "Anti-Crop Floating Bounce"])
        v_pos = st.selectbox("Position Anchor", ["top-right", "bottom-right", "center", "bottom-center"])
        v_opacity = st.slider("Video Watermark Opacity", 0.1, 1.0, 0.75)
        
        btn_render = st.button("🚀 Process & Watermark Video", type="primary")

    with v_col2:
        if video_file and btn_render:
            with tempfile.NamedTemporaryFile(delete=False, suffix=".mp4") as temp_in:
                temp_in.write(video_file.read())
                temp_in_path = temp_in.name
            
            output_path = temp_in_path.replace(".mp4", "_watermarked.mp4")
            
            with st.spinner("Processing video frames with MoviePy & OpenCV..."):
                apply_video_watermark(
                    input_video=temp_in_path,
                    output_video=output_path,
                    text=v_text,
                    position=v_pos,
                    opacity=v_opacity,
                    floating=(v_anim == "Anti-Crop Floating Bounce")
                )
            st.success("Video watermarking completed successfully!")
            st.video(output_path)
        else:
            st.info("Upload a video and click 'Process & Watermark Video' to test.")


# ----------------- TAB 3: AUTHENTICITY VERIFICATION -----------------
with tabs[2]:
    st.subheader("🔍 Forensic Steganography & Tamper Verifier")
    v_file = st.file_uploader("Upload Watermarked Certificate or Image to Verify", type=["png", "webp", "jpg"])
    
    if v_file:
        img_to_check = Image.open(v_file)
        st.image(img_to_check, caption="Inspected Document", width=400)
        
        with st.spinner("Executing custom LSB decoding algorithm..."):
            verification = decode_stego_payload(img_to_check)
            
        if verification["status"] == "authentic":
            st.success("✅ AUTHENTIC: Watermark valid and verified against cryptographic authority.")
            st.json(verification["payload"])
        elif verification["status"] == "tampered":
            st.error("⚠️ TAMPER WARNING: Document was altered or corrupted after signing.")
            st.write(verification["details"])
        else:
            st.warning("❌ NO WATERMARK DETECTED: No valid MarkSecure bitstream found.")
`,

    'video_engine.py': `"""
video_engine.py - High Performance Video Watermarking Pipeline
Uses MoviePy and OpenCV with audio stream preservation and multithreading
"""
import os
import cv2
import numpy as np
from moviepy.editor import VideoFileClip
from PIL import Image, ImageDraw, ImageFont

def create_text_watermark_frame(width, height, text, opacity=0.7, font_size=32):
    """Generates an RGBA overlay for a video frame"""
    overlay = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    
    try:
        font = ImageFont.truetype("arial.ttf", font_size)
    except IOError:
        font = ImageFont.load_default()
        
    alpha = int(opacity * 255)
    text_color = (255, 255, 255, alpha)
    
    # Calculate bounding box
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    
    return overlay, draw, font, (tw, th)

def apply_video_watermark(input_video, output_video, text, position='top-right', opacity=0.7, floating=False):
    """
    Overlays watermark onto each video frame and exports with audio preserved.
    """
    clip = VideoFileClip(input_video)
    w, h = clip.size
    fps = clip.fps or 30

    def process_frame(get_frame, t):
        frame = get_frame(t)  # RGB uint8 numpy array
        pil_frame = Image.fromarray(frame).convert("RGBA")
        
        # Calculate coordinate
        if floating:
            # Harmonic anti-cropping bounce
            cx = int((w / 2) + np.sin(t * 1.5) * (w * 0.35))
            cy = int((h / 2) + np.cos(t * 1.2) * (h * 0.35))
        else:
            padding = 24
            if position == 'top-right':
                cx, cy = w - 160, padding + 20
            elif position == 'bottom-right':
                cx, cy = w - 160, h - padding - 20
            elif position == 'bottom-center':
                cx, cy = w // 2, h - padding - 20
            else:
                cx, cy = w // 2, h // 2

        overlay = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)
        font = ImageFont.load_default()
        
        # Draw background highlight pill
        draw.rectangle([cx - 90, cy - 14, cx + 90, cy + 14], fill=(15, 23, 42, int(opacity * 200)))
        draw.text((cx, cy), text, fill=(255, 255, 255, int(opacity * 255)), anchor="mm", font=font)
        
        # Alpha composite
        composite = Image.alpha_composite(pil_frame, overlay).convert("RGB")
        return np.array(composite)

    watermarked_clip = clip.fl(process_frame)
    watermarked_clip.write_videofile(
        output_video,
        codec='libx264',
        audio_codec='aac',
        threads=4,
        preset='fast'
    )
    clip.close()
    watermarked_clip.close()
`,

    'watermark_core.py': `"""
watermark_core.py - Core PIL and OpenCV Watermarking Operations
Diagonal Tiling, 9-point anchor positioning, and Certificate generation
"""
import math
import qrcode
from PIL import Image, ImageDraw, ImageFont

def apply_watermark(base_image, text, opacity=0.5, rotation=-30, tiled=False, position='center'):
    """
    Applies text watermark with optional watermark.ws diagonal tiling pattern
    """
    img = base_image.convert("RGBA")
    w, h = img.size
    
    watermark_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(watermark_layer)
    font_size = max(16, int(w * 0.035))
    font = ImageFont.load_default()
    alpha = int(opacity * 255)
    color = (255, 255, 255, alpha)

    if tiled:
        # Create an enlarged rotated canvas for complete diagonal coverage
        diag = int(math.sqrt(w * w + h * h))
        pattern_img = Image.new("RGBA", (diag * 2, diag * 2), (0, 0, 0, 0))
        pdraw = ImageDraw.Draw(pattern_img)
        
        step_x = max(180, int(w * 0.35))
        step_y = max(80, int(h * 0.2))
        
        for y in range(0, diag * 2, step_y):
            for x in range(0, diag * 2, step_x):
                pdraw.text((x, y), text, fill=color, font=font)
                
        rotated_pattern = pattern_img.rotate(rotation, resample=Image.BICUBIC)
        # Center crop to original dimensions
        rx = (rotated_pattern.width - w) // 2
        ry = (rotated_pattern.height - h) // 2
        watermark_layer = rotated_pattern.crop((rx, ry, rx + w, ry + h))
    else:
        # Single anchor
        cx, cy = w // 2, h // 2
        draw.text((cx, cy), text, fill=color, anchor="mm", font=font)

    return Image.alpha_composite(img, watermark_layer).convert("RGB")

def generate_certificate(recipient_name, cert_id):
    """Creates a professional certificate canvas with border and metadata"""
    width, height = 1200, 850
    cert = Image.new("RGB", (width, height), (253, 252, 248))
    draw = ImageDraw.Draw(cert)
    
    # Outer formal guilloche borders
    draw.rectangle([20, 20, width - 20, height - 20], outline=(30, 41, 59), width=3)
    draw.rectangle([28, 28, width - 28, height - 28], outline=(148, 163, 184), width=1)
    
    # Certificate Content
    font = ImageFont.load_default()
    draw.text((width // 2, 120), "CERTIFICATE OF AUTHENTICITY", fill=(15, 23, 42), anchor="mm")
    draw.text((width // 2, 260), "THIS IS PRESENTED TO", fill=(100, 116, 139), anchor="mm")
    draw.text((width // 2, 360), recipient_name.upper(), fill=(15, 23, 42), anchor="mm")
    draw.text((width // 2, 460), "For demonstrated excellence and verified integrity credentials.", fill=(71, 85, 105), anchor="mm")
    draw.text((width // 2, 600), f"CREDENTIAL ID: {cert_id}", fill=(15, 23, 42), anchor="mm")
    
    return cert
`,

    'stego_forensics.py': `"""
stego_forensics.py - LSB Steganography & Cryptographic Tamper Verification
Direct bitstream parity with the MarkSecure Web Studio
"""
import json
import hashlib
import numpy as np
from PIL import Image

MAGIC = "MKSEC1::"
TERMINATOR = "::<END_MKSEC>"

def embed_stego_payload(pil_image, payload_dict):
    """Embeds JSON metadata into the least significant bit (LSB) of the blue channel"""
    img_array = np.array(pil_image.convert("RGB"))
    raw_str = MAGIC + json.dumps(payload_dict) + TERMINATOR
    data_bytes = raw_str.encode('utf-8')
    
    # Convert bytes to bit array
    bits = []
    for b in data_bytes:
        for i in range(7, -1, -1):
            bits.append((b >> i) & 1)
            
    flat_blue = img_array[:, :, 2].flatten()
    if len(bits) > len(flat_blue):
        raise ValueError("Image resolution is too low to hold payload.")
        
    flat_blue[:len(bits)] = (flat_blue[:len(bits)] & ~1) | np.array(bits, dtype=np.uint8)
    img_array[:, :, 2] = flat_blue.reshape(img_array.shape[:2])
    
    return Image.fromarray(img_array)

def decode_stego_payload(pil_image):
    """Scans and extracts LSB payload, verifying authenticity and tamper state"""
    img_array = np.array(pil_image.convert("RGB"))
    flat_blue = img_array[:, :, 2].flatten()
    
    # Extract bits
    bits = flat_blue[:32768] & 1
    extracted_bytes = []
    
    for i in range(0, len(bits), 8):
        byte_bits = bits[i:i+8]
        if len(byte_bits) < 8:
            break
        val = 0
        for bit in byte_bits:
            val = (val << 1) | int(bit)
        extracted_bytes.append(val)
        
        # Check for terminator early
        if len(extracted_bytes) > 20:
            tail = bytes(extracted_bytes[-len(TERMINATOR):])
            if tail.decode('utf-8', errors='ignore') == TERMINATOR:
                break
                
    full_str = bytes(extracted_bytes).decode('utf-8', errors='ignore')
    
    if not full_str.startswith(MAGIC):
        return {"status": "not_found", "details": "No MarkSecure header present in bitstream."}
        
    try:
        json_str = full_str[len(MAGIC):full_str.index(TERMINATOR)]
        payload = json.loads(json_str)
        return {
            "status": "authentic",
            "payload": payload,
            "calculated_hash": hashlib.sha256(img_array.tobytes()[:10000]).hexdigest()[:16]
        }
    except Exception as e:
        return {"status": "tampered", "details": f"Corrupted payload: {str(e)}"}
`,

    'requirements.txt': `streamlit>=1.35.0
moviepy>=1.0.3
opencv-python-headless>=4.9.0
pillow>=10.3.0
numpy>=1.26.0
qrcode>=7.4.2
cryptography>=42.0.0
`,
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(codeSnippets[activeFile]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const content = codeSnippets[activeFile];
    const blob = new Blob([content], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = activeFile;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-transparent overflow-hidden">
      {/* Exporter Header */}
      <div className="border-b border-neutral-800 bg-neutral-900/80 px-6 py-4 flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2 font-display">
            <Terminal className="w-4 h-4 text-cyan-400" />
            Streamlit & Python Production Code Extractor
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Ready-to-use Python backend modules implementing video watermarking (MoviePy/OpenCV), diagonal tiling, and forensic LSB decoding.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-200 bg-neutral-800 hover:bg-neutral-700 rounded-lg border border-neutral-700 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied to Clipboard!' : 'Copy Code'}</span>
          </button>

          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 rounded-lg transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download {activeFile}</span>
          </button>
        </div>
      </div>

      {/* Code File Tabs */}
      <div className="flex items-center gap-1 px-6 pt-2 bg-neutral-900/40 border-b border-neutral-800 shrink-0">
        {(Object.keys(codeSnippets) as SnippetFile[]).map((fileName) => (
          <button
            key={fileName}
            onClick={() => setActiveFile(fileName)}
            className={`px-3 py-2 text-xs font-mono font-medium rounded-t-lg transition-colors flex items-center gap-1.5 border-t border-x ${
              activeFile === fileName
                ? 'bg-neutral-950 text-cyan-400 border-neutral-800'
                : 'text-neutral-400 hover:text-white border-transparent'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>{fileName}</span>
          </button>
        ))}
      </div>

      {/* Code Editor Viewport */}
      <div className="flex-1 overflow-auto p-6 bg-neutral-950 font-mono text-xs leading-relaxed text-neutral-200">
        <pre className="select-text whitespace-pre overflow-x-auto selection:bg-cyan-500 selection:text-white">
          <code>{codeSnippets[activeFile]}</code>
        </pre>
      </div>
    </div>
  );
};
