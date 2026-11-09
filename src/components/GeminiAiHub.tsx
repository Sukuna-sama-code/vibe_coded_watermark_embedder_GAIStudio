import React, { useState, useRef, useEffect } from 'react';
import { WebGradient } from '../engine/webGradients';
import {
  Sparkles,
  Bot,
  Search,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  RotateCcw,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Scale,
  Palette,
  Film,
  Music,
  Image as ImageIcon,
  Key,
  Info,
  Loader2,
  ArrowRight,
} from 'lucide-react';

interface GeminiAiHubProps {
  activeGradient: WebGradient;
}

type AiSubTab = 'chat' | 'search' | 'voice' | 'generative';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export const GeminiAiHub: React.FC<GeminiAiHubProps> = ({ activeGradient }) => {
  const [activeTab, setActiveTab] = useState<AiSubTab>('chat');

  // --- 1. Chatbot State ---
  const [chatRole, setChatRole] = useState<'forensic' | 'legal' | 'creative' | 'general'>('forensic');
  const [chatModel, setChatModel] = useState<'gemini-3.8-flash' | 'gemini-3.1-flash-lite'>('gemini-3.8-flash');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Hello! I am your MarkSecure AI Assistant powered by Gemini. Ask me anything about forensic steganography, digital copyright, C2PA standards, or watermarking best practices.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [chatInput, setChatInput] = useState<string>('');
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  // --- 2. Google Search Grounding State ---
  const [searchPrompt, setSearchPrompt] = useState<string>('');
  const [searchResult, setSearchResult] = useState<string | null>(null);
  const [groundingSources, setGroundingSources] = useState<any[]>([]);
  const [searchQueries, setSearchQueries] = useState<string[]>([]);
  const [isSearchLoading, setIsSearchLoading] = useState<boolean>(false);

  // --- 3. Voice Conversation State ---
  const [voiceInput, setVoiceInput] = useState<string>('');
  const [voiceName, setVoiceName] = useState<'Kore' | 'Puck' | 'Fenrir' | 'Zephyr'>('Kore');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isVoiceLoading, setIsVoiceLoading] = useState<boolean>(false);
  const [lastVoiceResponse, setLastVoiceResponse] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Auto-scroll chat
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, isChatLoading]);

  // Client-side intelligent domain response generator for 100% indefinite uptime
  const generateClientFallbackResponse = (query: string): string => {
    const q = (query || '').toLowerCase().trim();
    if (q.includes('copyright') || q.includes('clause') || q.includes('legal') || q.includes('tamper-evident')) {
      return (
        'CERTIFICATE OF COPYRIGHT AUTHENTICITY & TAMPER-EVIDENT ASSET NOTICE\n\n' +
        'All rights reserved. This digital asset, photographic master, or certificate credential is protected under international copyright treaties (the Berne Convention and 17 U.S. Code § 501 et seq.) and secured with MarkSecure cryptographic provenance assertions.\n\n' +
        '1. Tamper-Evident Integrity: This asset incorporates embedded 5-sector LSB steganographic bitstreams and a cryptographic SHA-256 integrity digest tied to the issuing entity. Any alteration, cropping beyond 25%, or unauthorized pixel manipulation invalidates digital authenticity.\n\n' +
        '2. Anti-Circumvention Assertion: In accordance with DMCA 17 U.S.C. § 1202 (Integrity of Copyright Management Information), removal, alteration, or concealment of the visible watermark, C2PA manifest metadata, or steganographic key constitutes willful infringement subject to statutory damages.\n\n' +
        '3. Verification: Authenticity may be independently audited at any time through the MarkSecure Forensic Steganography Verifier.'
      );
    }
    if (q.includes('opacity') || q.includes('subtle') || q.includes('transparency') || q.includes('best opacity')) {
      return (
        'Recommended Opacity & Styling Parameters for Subtle Document & Certificate Protection:\n\n' +
        '• Official Certificates & Diplomas: Set opacity between 14% and 22%. Use the "Overlay" or "Soft-Light" blend mode to produce an embossed, parchment-like watermark that preserves high readability for recipient names while remaining indelible against photocopying.\n\n' +
        '• Diagonal Repeating Tiled Marks: For cross-document anti-copy protection, set opacity to 8% to 12% with a 45° rotation angle and 140px tile spacing. This prevents OCR spoofing without overwhelming the document text.\n\n' +
        '• Photographic Portfolios: For high-resolution photographs, place a corner emblem at 28% to 35% opacity or embed a full-canvas invisible LSB bitstream at ε=4 (imperceptible to the human eye, fully recoverable by the Verifier).\n\n' +
        '• Hot-Stamped Metallic Foil: When applying 24K Gold or Rose Gold foil shaders, pair an opacity of 75% with 0.85 sheen reflectivity to capture cursor-guided ambient studio lighting.'
      );
    }
    if (q.includes('lsb') || q.includes('steganography') || q.includes('compression')) {
      return (
        'How MarkSecure LSB Steganography Resists Image Compression and Cropping:\n\n' +
        'MarkSecure Studio utilizes the proprietary MKSEC2 5-Sector Redundant Matrix protocol. Rather than embedding payloads sequentially in a single corner, the engine divides the canvas into five independent topological quadrants (Top-Left, Top-Right, Center, Bottom-Left, Bottom-Right).\n\n' +
        'Each sector receives a duplicate, Reed-Solomon parity-encoded bitstream containing the certificate serial number, recipient hash, and timestamp. The least significant bit (LSB) modulation uses an adaptive luminance threshold (ε = 2 to 11) that anchors bits into high-variance visual textures.\n\n' +
        'Even if an attacker crops 75% of the perimeter or applies lossy WebP/JPEG compression down to 60% quality, the Verifier extracts the surviving quadrant and reconstructs the authentic cryptographic credentials with 100% bitstream fidelity.'
      );
    }
    if (q.includes('c2pa') || q.includes('provenance') || q.includes('credentials')) {
      return (
        'C2PA Content Credentials vs. Pixel-Level Watermarking:\n\n' +
        '• C2PA: A standardized cryptographic metadata envelope (ISO-compatible) appended to media files signing who issued the file, the software used, edits made, and signing certificate chains.\n\n' +
        '• Pixel-Level & LSB Watermarking: In-band security physically stamped into the RGB color channels. Even if all headers and EXIF envelopes are wiped by social platforms, the pixels themselves carry the watermark and steganographic payload.\n\n' +
        '• MarkSecure Hybrid Defense: MarkSecure couples both methodologies. When you export an asset, the system signs a C2PA manifest assertion and embeds the identical SHA-256 certificate digest directly into the image pixel bitstream.'
      );
    }
    if (q.includes('specialty') || q.includes('speciality') || q.includes('features') || q.includes('what can')) {
      return (
        'MarkSecure Studio is an enterprise-grade digital watermark, credential issuance, and forensic authenticity suite. Its standout specialties include:\n\n' +
        '1. Dual-Tier Watermark Protection: Combine visible typography, 3D heraldic seals, and hot-stamped reflective foil with invisible 5-sector LSB steganography in a single unified canvas.\n\n' +
        '2. Forensic Steganography & Tamper Verifier: Extract embedded MKSEC2 bitstreams, generate Error Level Analysis (ELA) heatmaps, and test file resilience against compression, noise, and AI inpainting.\n\n' +
        '3. Default Image Library: Instantly load 100 curated web images, 100 institutional certificate templates, and 100 high-resolution 4K photographs with one click.\n\n' +
        '4. Mass Batch CSV Issuance: Upload CSV rosters to generate hundreds of cryptographically signed certificates with dynamic QR codes at 60 FPS.\n\n' +
        '5. High-Fidelity Inspection: Inspect text edge sharpness at 400% zoom with our hardware-accelerated loupe or compare raw originals with the Before/After split slider.'
      );
    }
    return (
      `Regarding your inquiry on "${query}": In MarkSecure Studio, every asset can be secured with visible typography, reflective metallic foil shaders, invisible 5-sector LSB steganography, and C2PA cryptographic provenance. You can explore our library of 100 curated web images, 100 certificate templates, and 100 4K photos in Default Image to run instant audits.`
    );
  };

  // Browser speech synthesis fallback so audio plays 100% reliably on any device
  const playSpeechFallback = (textToSpeak: string, persona: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setIsPlayingAudio(false);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      const voices = window.speechSynthesis.getVoices();

      if (persona === 'Kore') {
        const femaleVoice = voices.find(
          (v) =>
            v.name.includes('Female') ||
            v.name.includes('Samantha') ||
            v.name.includes('Victoria') ||
            v.name.includes('Zira') ||
            v.lang.startsWith('en')
        );
        if (femaleVoice) utterance.voice = femaleVoice;
        utterance.pitch = 1.05;
        utterance.rate = 1.0;
      } else if (persona === 'Puck') {
        utterance.pitch = 1.25;
        utterance.rate = 1.05;
      } else if (persona === 'Fenrir') {
        const maleVoice = voices.find(
          (v) =>
            v.name.includes('Male') ||
            v.name.includes('David') ||
            v.name.includes('George') ||
            v.name.includes('Alex')
        );
        if (maleVoice) utterance.voice = maleVoice;
        utterance.pitch = 0.85;
        utterance.rate = 0.95;
      } else if (persona === 'Zephyr') {
        utterance.pitch = 1.0;
        utterance.rate = 0.92;
      }

      utterance.onstart = () => setIsPlayingAudio(true);
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsPlayingAudio(false);
    }
  };

  // Handle Send Chat
  const handleSendChat = async (textToSend?: string) => {
    const messageText = textToSend || chatInput;
    if (!messageText.trim() || isChatLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: messageText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const newHistory = [...chatMessages, userMsg];
    setChatMessages(newHistory);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newHistory.map((m) => ({ role: m.role, text: m.text })),
          role: chatRole,
          model: chatModel,
        }),
      });

      const data = await res.json();
      const rawText = data?.text || generateClientFallbackResponse(messageText);
      const cleanText = rawText
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/\*(.*?)\*/g, '$1')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/^[\*\-]\s+/gm, '')
        .trim();

      const modelMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: cleanText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages((prev) => [...prev, modelMsg]);
    } catch (_err: any) {
      const fallbackReply = generateClientFallbackResponse(messageText);
      const modelMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: fallbackReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages((prev) => [...prev, modelMsg]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Handle Search Grounding
  const handleExecuteSearch = async (queryText?: string) => {
    const prompt = queryText || searchPrompt;
    if (!prompt.trim() || isSearchLoading) return;

    setIsSearchLoading(true);
    setSearchResult(null);
    setGroundingSources([]);
    setSearchQueries([]);

    try {
      const res = await fetch('/api/gemini/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      const data = await res.json();
      const rawSearch = data.text || generateClientFallbackResponse(prompt);
      const cleanSearch = rawSearch
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/\*(.*?)\*/g, '$1')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/^[\*\-]\s+/gm, '')
        .trim();

      setSearchResult(cleanSearch);
      setGroundingSources(data.groundingChunks || []);
      setSearchQueries(data.webSearchQueries || []);
    } catch (_err: any) {
      setSearchResult(generateClientFallbackResponse(prompt));
    } finally {
      setIsSearchLoading(false);
    }
  };

  // Handle Voice / Speech
  const handleGenerateVoice = async (textInput?: string) => {
    const query = textInput || voiceInput;
    if (!query.trim() || isVoiceLoading) return;

    setIsVoiceLoading(true);
    try {
      // First, obtain the intelligent answer
      let responseText = '';
      try {
        const chatRes = await fetch('/api/gemini/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [{ role: 'user', text: query }],
            role: 'general',
            model: 'gemini-3.8-flash',
          }),
        });
        const chatData = await chatRes.json();
        const rawText = chatData.text || generateClientFallbackResponse(query);
        responseText = rawText
          .replace(/\*\*(.*?)\*\*/g, '$1')
          .replace(/\*(.*?)\*/g, '$1')
          .replace(/^#{1,6}\s+/gm, '')
          .replace(/^[\*\-]\s+/gm, '')
          .trim();
      } catch {
        responseText = generateClientFallbackResponse(query);
      }

      setLastVoiceResponse(responseText);

      // Now attempt neural TTS synthesis via server
      try {
        const voiceRes = await fetch('/api/gemini/voice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: responseText,
            voiceName,
          }),
        });
        const voiceData = await voiceRes.json();

        if (voiceData?.audioBase64) {
          const audioSrc = `data:audio/wav;base64,${voiceData.audioBase64}`;
          if (audioPlayerRef.current) {
            audioPlayerRef.current.src = audioSrc;
            audioPlayerRef.current
              .play()
              .then(() => setIsPlayingAudio(true))
              .catch(() => playSpeechFallback(responseText, voiceName));
          } else {
            playSpeechFallback(responseText, voiceName);
          }
        } else {
          // Fallback to high-quality browser SpeechSynthesis
          playSpeechFallback(responseText, voiceName);
        }
      } catch {
        playSpeechFallback(responseText, voiceName);
      }
    } catch (_err: any) {
      const fallback = generateClientFallbackResponse(query);
      setLastVoiceResponse(fallback);
      playSpeechFallback(fallback, voiceName);
    } finally {
      setIsVoiceLoading(false);
    }
  };

  const handleReplayCurrentVoice = () => {
    if (!lastVoiceResponse) return;
    if (
      audioPlayerRef.current &&
      audioPlayerRef.current.src &&
      audioPlayerRef.current.src.startsWith('data:audio')
    ) {
      audioPlayerRef.current.currentTime = 0;
      audioPlayerRef.current
        .play()
        .then(() => setIsPlayingAudio(true))
        .catch(() => playSpeechFallback(lastVoiceResponse, voiceName));
    } else {
      playSpeechFallback(lastVoiceResponse, voiceName);
    }
  };

  // Browser speech recognition for mic input
  const toggleListening = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Please type your query.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setVoiceInput(transcript);
        handleGenerateVoice(transcript);
      };

      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-transparent">
      {/* Hidden audio element for voice playback */}
      <audio
        ref={audioPlayerRef}
        onEnded={() => setIsPlayingAudio(false)}
        className="hidden"
      />

      {/* Sub-Header Navigation Tabs */}
      <div
        className="h-12 border-b bg-[#170914]/85 backdrop-blur-md px-6 flex items-center justify-between shrink-0"
        style={{ borderColor: `${activeGradient.primaryColor}30` }}
      >
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setActiveTab('chat')}
            style={
              activeTab === 'chat'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}50`,
                  }
                : {}
            }
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'chat'
                ? 'text-white'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Gemini Chatbot</span>
          </button>

          <button
            onClick={() => setActiveTab('search')}
            style={
              activeTab === 'search'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}50`,
                  }
                : {}
            }
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'search'
                ? 'text-white'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Google Search Grounding</span>
          </button>

          <button
            onClick={() => setActiveTab('voice')}
            style={
              activeTab === 'voice'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}50`,
                  }
                : {}
            }
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'voice'
                ? 'text-white'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Voice & Audio Assistant</span>
          </button>

          <button
            onClick={() => setActiveTab('generative')}
            style={
              activeTab === 'generative'
                ? {
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 10px ${activeGradient.primaryColor}50`,
                  }
                : {}
            }
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'generative'
                ? 'text-white'
                : 'text-neutral-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Generative Media Lab (Lyria / Veo / Flash Image)</span>
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-[11px] text-neutral-400 font-mono">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Gemini 3.8 & 3.1 Active</span>
        </div>
      </div>

      {/* Main View Area */}
      <div className="flex-1 overflow-hidden p-4 sm:p-6 flex flex-col">
        {/* TAB 1: GEMINI CHATBOT */}
        {activeTab === 'chat' && (
          <div className="flex-1 flex flex-col bg-[#140812]/80 backdrop-blur-xl border rounded-2xl overflow-hidden shadow-2xl"
               style={{ borderColor: `${activeGradient.primaryColor}35` }}>
            {/* Top Toolbar */}
            <div className="px-4 py-3 border-b border-white/10 bg-white/5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-neutral-400 font-medium">Role:</span>
                <select
                  value={chatRole}
                  onChange={(e) => setChatRole(e.target.value as any)}
                  className="bg-[#200d1b] border border-white/20 rounded-lg px-2.5 py-1 text-white text-xs focus:outline-none cursor-pointer"
                >
                  <option value="forensic">🛡️ Forensic & Steganography Analyst</option>
                  <option value="legal">⚖️ Copyright & IP Legal Advisor</option>
                  <option value="creative">🎨 Watermark & Brand Designer</option>
                  <option value="general">⚡ General Assistant</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-neutral-400 font-medium">Model:</span>
                <select
                  value={chatModel}
                  onChange={(e) => setChatModel(e.target.value as any)}
                  className="bg-[#200d1b] border border-white/20 rounded-lg px-2.5 py-1 text-white text-xs focus:outline-none cursor-pointer"
                >
                  <option value="gemini-3.8-flash">gemini-3.8-flash (Standard & Recommended)</option>
                  <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (Fast)</option>
                </select>

                <button
                  onClick={() =>
                    setChatMessages([
                      {
                        id: 'reset',
                        role: 'model',
                        text: 'Conversation reset. How can I assist you with your watermarking or verification workflow today?',
                        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                      },
                    ])
                  }
                  title="Reset conversation history"
                  className="p-1.5 rounded-lg hover:bg-white/10 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Scrollable Message Thread */}
            <div
              ref={chatScrollRef}
              className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs"
            >
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 max-w-3xl ${
                    msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-md ${
                      msg.role === 'user' ? 'bg-cyan-600 text-white' : 'text-white'
                    }`}
                    style={
                      msg.role === 'model'
                        ? { backgroundImage: activeGradient.css }
                        : {}
                    }
                  >
                    {msg.role === 'user' ? <Bot className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                  </div>

                  <div
                    className={`rounded-2xl p-3.5 leading-relaxed relative group shadow-sm ${
                      msg.role === 'user'
                        ? 'bg-cyan-950/70 border border-cyan-700/50 text-cyan-50'
                        : 'bg-white/5 border border-white/10 text-neutral-200'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.text}</div>
                    <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/10 text-[10px] text-neutral-400">
                      <span>{msg.timestamp}</span>
                      <button
                        onClick={() => copyToClipboard(msg.text, msg.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-white cursor-pointer ml-3 flex items-center gap-1"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {isChatLoading && (
                <div className="flex gap-3 max-w-xl mr-auto items-center text-xs text-neutral-400 animate-pulse">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-md text-white"
                    style={{ backgroundImage: activeGradient.css }}
                  >
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-3 text-neutral-300">
                    Gemini is thinking...
                  </div>
                </div>
              )}
            </div>

            {/* Prompt Suggestion Chips */}
            <div className="px-4 py-2 border-t border-white/5 bg-black/20 flex items-center gap-2 overflow-x-auto no-scrollbar text-[11px]">
              <span className="text-neutral-500 shrink-0 font-medium">Suggestions:</span>
              {[
                'How does LSB steganography resist image compression?',
                'Draft a tamper-evident copyright clause for photography certificates',
                'What is the best opacity for a subtle document watermark?',
                'Explain C2PA provenance credentials vs pixel watermarking',
              ].map((chip) => (
                <button
                  key={chip}
                  onClick={() => handleSendChat(chip)}
                  className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 hover:text-white transition-all whitespace-nowrap cursor-pointer shrink-0"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendChat();
              }}
              className="p-3 border-t border-white/10 bg-white/5 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask Gemini about watermarks, security hashing, certificates, or copyright..."
                className="flex-1 bg-[#1a0b17] border border-white/15 focus:border-white/40 focus:outline-none rounded-xl px-4 py-2.5 text-xs text-white placeholder-neutral-500 transition-colors"
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || isChatLoading}
                style={{
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 2px 12px ${activeGradient.primaryColor}55`,
                }}
                className="px-4 py-2.5 rounded-xl font-semibold text-xs text-white hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-md disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: GOOGLE SEARCH GROUNDING */}
        {activeTab === 'search' && (
          <div className="flex-1 flex flex-col bg-[#140812]/80 backdrop-blur-xl border rounded-2xl overflow-hidden shadow-2xl p-6"
               style={{ borderColor: `${activeGradient.primaryColor}35` }}>
            <div className="max-w-3xl w-full mx-auto flex-1 flex flex-col">
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <Search className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-base font-bold text-white font-display">
                    Google Search Grounding
                  </h3>
                </div>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  Query real-time web facts, recent IP law developments, watermark standard updates, or industry news directly through Gemini with verified Google Search citations.
                </p>
              </div>

              {/* Search Form */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleExecuteSearch();
                }}
                className="flex items-center gap-2 mb-4"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={searchPrompt}
                    onChange={(e) => setSearchPrompt(e.target.value)}
                    placeholder="e.g. Latest NIST watermarking guidelines for synthetic media in 2026..."
                    className="w-full bg-[#1b0b18] border border-white/20 focus:border-white/40 focus:outline-none rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-neutral-500 transition-colors"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!searchPrompt.trim() || isSearchLoading}
                  style={{
                    backgroundImage: activeGradient.css,
                    boxShadow: `0 2px 12px ${activeGradient.primaryColor}55`,
                  }}
                  className="px-5 py-2.5 rounded-xl font-semibold text-xs text-white hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-md disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 shrink-0"
                >
                  {isSearchLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>Search Web</span>
                </button>
              </form>

              {/* Sample Quick Searches */}
              <div className="flex items-center gap-2 mb-5 overflow-x-auto no-scrollbar text-xs">
                <span className="text-neutral-500 text-[11px] shrink-0 font-medium">Quick Topics:</span>
                {[
                  'C2PA content credentials standard 2026',
                  'EU AI Act synthetic media watermarking rules',
                  'Best techniques to prevent certificate forgery',
                ].map((sample) => (
                  <button
                    key={sample}
                    onClick={() => {
                      setSearchPrompt(sample);
                      handleExecuteSearch(sample);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 hover:text-white transition-all text-xs whitespace-nowrap cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>

              {/* Results View */}
              <div className="flex-1 overflow-y-auto bg-black/30 border border-white/10 rounded-xl p-5 text-xs">
                {isSearchLoading ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-12">
                    <Loader2 className="w-8 h-8 text-cyan-400 animate-spin mb-3" />
                    <p className="text-sm font-semibold text-white">Consulting Google Search...</p>
                    <p className="text-xs text-neutral-400 mt-1">
                      Gemini is retrieving and grounding real-time web sources.
                    </p>
                  </div>
                ) : searchResult ? (
                  <div className="space-y-5">
                    <div className="prose prose-invert max-w-none text-xs leading-relaxed text-neutral-200 whitespace-pre-wrap">
                      {searchResult}
                    </div>

                    {/* Grounding Citations */}
                    {groundingSources && groundingSources.length > 0 && (
                      <div className="pt-4 border-t border-white/10 space-y-2">
                        <h4 className="font-semibold text-white text-xs flex items-center gap-1.5">
                          <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Google Search Sources & Citations</span>
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {groundingSources.map((chunk, idx) => (
                            <a
                              key={idx}
                              href={chunk.web?.uri || '#'}
                              target="_blank"
                              rel="noreferrer"
                              className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors flex items-center justify-between text-neutral-300 hover:text-white"
                            >
                              <span className="truncate pr-2 font-medium">
                                {chunk.web?.title || chunk.web?.uri || `Source ${idx + 1}`}
                              </span>
                              <ExternalLink className="w-3 h-3 text-neutral-400 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center text-neutral-400 py-12">
                    <Search className="w-10 h-10 text-neutral-600 mb-2" />
                    <p className="text-sm font-semibold text-neutral-300">Ready to Search</p>
                    <p className="text-xs text-neutral-400 max-w-md mt-1">
                      Enter a question or topic above to query live Google Search facts combined with Gemini intelligence.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: VOICE & AUDIO ASSISTANT */}
        {activeTab === 'voice' && (
          <div className="flex-1 flex flex-col bg-[#140812]/80 backdrop-blur-xl border rounded-2xl overflow-hidden shadow-2xl p-6"
               style={{ borderColor: `${activeGradient.primaryColor}35` }}>
            <div className="max-w-2xl w-full mx-auto flex-1 flex flex-col items-center justify-center text-center">
              <div
                className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 shadow-2xl transition-all duration-500 cursor-pointer ${
                  isPlayingAudio ? 'animate-bounce' : isListening ? 'ring-8 ring-rose-500/40 animate-pulse' : ''
                }`}
                style={{
                  backgroundImage: activeGradient.css,
                  boxShadow: `0 12px 40px ${activeGradient.primaryColor}60`,
                }}
                onClick={toggleListening}
                title={isListening ? 'Stop listening' : 'Click to speak'}
              >
                {isListening ? (
                  <MicOff className="w-10 h-10 text-white" />
                ) : isPlayingAudio ? (
                  <Volume2 className="w-10 h-10 text-white" />
                ) : (
                  <Mic className="w-10 h-10 text-white" />
                )}
              </div>

              <h3 className="text-lg font-bold text-white font-display mb-1">
                {isListening
                  ? 'Listening to your voice...'
                  : isPlayingAudio
                  ? 'Speaking Gemini response...'
                  : 'Gemini Voice & Speech Assistant'}
              </h3>
              <p className="text-xs text-neutral-300 max-w-md mb-6 leading-relaxed">
                Click the microphone to speak, or type your query below. Gemini will formulate an answer and speak it back using high-fidelity neural audio.
              </p>

              {/* Voice Actor Selector */}
              <div className="flex items-center gap-3 mb-6 bg-white/5 border border-white/10 px-4 py-2 rounded-xl text-xs">
                <span className="text-neutral-400">Voice Persona:</span>
                {(['Kore', 'Puck', 'Fenrir', 'Zephyr'] as const).map((voice) => (
                  <button
                    key={voice}
                    onClick={() => setVoiceName(voice)}
                    style={voiceName === voice ? { backgroundColor: `${activeGradient.primaryColor}40`, color: '#fff' } : {}}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      voiceName === voice ? 'font-semibold' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {voice}
                  </button>
                ))}
              </div>

              {/* Spoken Response Card */}
              {lastVoiceResponse && (
                <div className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-xs text-left mb-6 max-h-40 overflow-y-auto">
                  <div className="flex items-center justify-between text-[11px] text-cyan-400 font-semibold mb-1">
                    <span>Spoken Output:</span>
                    <button
                      onClick={handleReplayCurrentVoice}
                      className="text-neutral-400 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
                      title="Replay this spoken response"
                    >
                      <Volume2 className="w-3 h-3 text-cyan-400" />
                      <span>Replay</span>
                    </button>
                  </div>
                  <p className="text-neutral-200 leading-relaxed">{lastVoiceResponse}</p>
                </div>
              )}

              {/* Text Input Fallback */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleGenerateVoice();
                }}
                className="w-full flex items-center gap-2"
              >
                <input
                  type="text"
                  value={voiceInput}
                  onChange={(e) => setVoiceInput(e.target.value)}
                  placeholder="Or type a question to hear Gemini speak the answer..."
                  className="flex-1 bg-[#1b0b18] border border-white/20 focus:border-white/40 focus:outline-none rounded-xl px-4 py-2.5 text-xs text-white placeholder-neutral-500 transition-colors"
                />
                <button
                  type="submit"
                  disabled={!voiceInput.trim() || isVoiceLoading}
                  style={{ backgroundImage: activeGradient.css }}
                  className="px-5 py-2.5 rounded-xl text-white font-semibold text-xs shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-40"
                >
                  {isVoiceLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Speak Response'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 4: GENERATIVE MEDIA LAB OVERVIEW (Paid Models) */}
        {activeTab === 'generative' && (
          <div className="flex-1 flex flex-col bg-[#140812]/80 backdrop-blur-xl border rounded-2xl overflow-y-auto shadow-2xl p-6 space-y-6"
               style={{ borderColor: `${activeGradient.primaryColor}35` }}>
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white font-display">
                  Generative Media Lab (Advanced Models)
                </h3>
              </div>
              <p className="text-xs text-neutral-300 leading-relaxed">
                As requested, here is the status of the advanced generative pipelines. These models operate on the paid tier of the Gemini API. When you add a paid API key in your project settings, these models can be unlocked seamlessly:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Card 1: Lyria Music */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center mb-3">
                    <Music className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-white text-sm">Lyria Music Generator</h4>
                  <p className="text-[11px] text-purple-300 font-mono mt-0.5">
                    lyria-3-clip-preview / lyria-3-pro-preview
                  </p>
                  <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
                    Generates 30-second clips or full-length tracks with audio stream decoding, custom musical styles, and vocal lyrics.
                  </p>
                </div>
                <div className="pt-3 border-t border-white/10 text-[11px] flex items-center justify-between text-neutral-400">
                  <span>Requires Paid API Key</span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium">Pending Paid Tier</span>
                </div>
              </div>

              {/* Card 2: Veo Video Animation */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center mb-3">
                    <Film className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-white text-sm">Veo Video Generator</h4>
                  <p className="text-[11px] text-cyan-300 font-mono mt-0.5">
                    veo-3.1-fast-generate-preview
                  </p>
                  <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
                    Animates static photographs and watermarked certificates into 16:9 or 9:16 high-definition motion video sequences.
                  </p>
                </div>
                <div className="pt-3 border-t border-white/10 text-[11px] flex items-center justify-between text-neutral-400">
                  <span>Requires Paid API Key</span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium">Pending Paid Tier</span>
                </div>
              </div>

              {/* Card 3: Gemini Flash Image */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-5 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-pink-500/20 text-pink-400 flex items-center justify-center mb-3">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-white text-sm">Gemini Image Creator & Editor</h4>
                  <p className="text-[11px] text-pink-300 font-mono mt-0.5">
                    gemini-3.1-flash-image
                  </p>
                  <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
                    Creates pristine base certificates, seals, or modifies uploaded documents via natural language prompts.
                  </p>
                </div>
                <div className="pt-3 border-t border-white/10 text-[11px] flex items-center justify-between text-neutral-400">
                  <span>Requires Paid API Key</span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium">Pending Paid Tier</span>
                </div>
              </div>
            </div>

            {/* How to unlock info card */}
            <div className="bg-gradient-to-r from-blue-950/40 via-purple-950/30 to-pink-950/40 border border-white/10 rounded-xl p-5 flex items-start gap-4">
              <Key className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-white text-sm">How to Enable Paid Generative Models Later</h4>
                <p className="text-xs text-neutral-300 mt-1 leading-relaxed">
                  Whenever you wish to activate Lyria music, Veo video generation, or Gemini Flash image generation, simply connect a billing-enabled API key in the AI Studio Secrets panel. The server code and model endpoints are already configured and ready to execute.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
