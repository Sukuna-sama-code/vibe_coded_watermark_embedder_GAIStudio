import React, { useState } from 'react';
import { WebGradient } from '../engine/webGradients';
import {
  MessageSquareHeart,
  X,
  Send,
  Star,
  CheckCircle2,
  Copy,
  Check,
  Mail,
  Sparkles,
} from 'lucide-react';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeGradient: WebGradient;
}

const CATEGORIES = [
  'General Experience',
  'Feature Request',
  'Institutional / Enterprise',
  'Design & UI',
  'Bug Report',
];

const RECIPIENT_EMAIL = 'nsmxa45vikram@gmail.com';

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  activeGradient,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [category, setCategory] = useState<string>('General Experience');
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    // Build mailto link to direct feedback straight to the developer
    const subject = encodeURIComponent(
      `[MarkSecure Studio Feedback] ${category} - ${rating} Stars`
    );
    const bodyContent = [
      `Rating: ${'★'.repeat(rating)}${'☆'.repeat(5 - rating)} (${rating}/5)`,
      `Category: ${category}`,
      `From: ${name || 'Anonymous User'} ${email ? `<${email}>` : ''}`,
      `Date: ${new Date().toLocaleString()}`,
      `\n--- Feedback Message ---`,
      message,
      `\n------------------------`,
      `Sent via MarkSecure Studio Feedback System`,
    ].join('\n');

    const mailtoUrl = `mailto:${RECIPIENT_EMAIL}?subject=${subject}&body=${encodeURIComponent(
      bodyContent
    )}`;

    // Try opening email client
    try {
      window.open(mailtoUrl, '_blank');
    } catch {
      // fallback
    }

    // Save submission to local storage
    try {
      const existing = JSON.parse(
        localStorage.getItem('marksecure_feedback') || '[]'
      );
      existing.push({
        date: new Date().toISOString(),
        rating,
        category,
        name,
        email,
        message,
      });
      localStorage.setItem('marksecure_feedback', JSON.stringify(existing));
    } catch {
      // ignore
    }

    setSubmitted(true);
  };

  const handleCopyFeedback = () => {
    const textToCopy = [
      `Feedback for MarkSecure Studio (${category})`,
      `Rating: ${rating}/5 Stars`,
      `Sender: ${name || 'Anonymous'}${email ? ` (${email})` : ''}`,
      `Message: ${message}`,
    ].join('\n');

    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleReset = () => {
    setSubmitted(false);
    setMessage('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg bg-[#140812] border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] transition-all"
        style={{
          borderColor: `${activeGradient.primaryColor}55`,
          boxShadow: `0 25px 70px -15px ${activeGradient.primaryColor}40`,
        }}
      >
        {/* Header */}
        <div
          className="px-6 py-4 border-b flex items-center justify-between"
          style={{ borderColor: `${activeGradient.primaryColor}30` }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-md shrink-0"
              style={{ backgroundImage: activeGradient.css }}
            >
              <MessageSquareHeart className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-display leading-tight flex items-center gap-2">
                <span>Send Feedback</span>
                <span
                  className="text-[10px] px-2 py-0.5 rounded-full font-sans font-semibold text-white/90"
                  style={{ backgroundColor: `${activeGradient.primaryColor}50` }}
                >
                  Direct to Creator
                </span>
              </h2>
              <p className="text-xs text-neutral-400">
                How do you feel about the tool? Let us know!
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-neutral-300">
          {submitted ? (
            <div className="py-8 text-center space-y-4">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto shadow-xl"
                style={{ backgroundImage: activeGradient.css }}
              >
                <CheckCircle2 className="w-8 h-8 text-white" />
              </div>

              <h3 className="text-lg font-bold text-white font-display">
                Thank You for Your Feedback!
              </h3>
              <p className="text-xs text-neutral-300 max-w-sm mx-auto leading-relaxed">
                Your feedback email was drafted and sent to{' '}
                <span className="text-white font-medium">{RECIPIENT_EMAIL}</span>. We
                review every piece of feedback to continuously improve MarkSecure Studio.
              </p>

              <div className="pt-4 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleReset}
                  style={{ backgroundImage: activeGradient.css }}
                  className="px-5 py-2 rounded-xl text-white font-semibold text-xs shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  Back to Studio
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Star Rating */}
              <div className="space-y-1.5">
                <label className="block text-neutral-300 font-medium text-xs">
                  Overall Impression
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1.5 rounded-lg hover:bg-white/5 transition-all cursor-pointer group"
                    >
                      <Star
                        className={`w-6 h-6 transition-all ${
                          star <= rating
                            ? 'text-amber-400 fill-amber-400 scale-110'
                            : 'text-neutral-600 group-hover:text-neutral-400'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs text-neutral-400 ml-2 font-medium">
                    {rating === 5 && '🌟 Outstanding!'}
                    {rating === 4 && '👍 Very Good'}
                    {rating === 3 && '🙂 Decent / Satisfactory'}
                    {rating === 2 && '😐 Needs Improvement'}
                    {rating === 1 && '🙁 Poor'}
                  </span>
                </div>
              </div>

              {/* Feedback Category */}
              <div className="space-y-1.5">
                <label className="block text-neutral-300 font-medium text-xs">
                  Category
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      style={
                        category === cat
                          ? {
                              backgroundColor: `${activeGradient.primaryColor}30`,
                              borderColor: `${activeGradient.primaryColor}70`,
                              color: '#fff',
                            }
                          : {}
                      }
                      className={`px-3 py-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
                        category === cat
                          ? 'font-medium shadow-xs'
                          : 'border-white/10 bg-white/5 text-neutral-400 hover:text-white hover:border-white/20'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Feedback message */}
              <div className="space-y-1.5">
                <label className="block text-neutral-300 font-medium text-xs">
                  Your Thoughts & Suggestions <span className="text-rose-400">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us what you like, what features you wish we had, or any problems you ran into..."
                  className="w-full bg-[#1b0b18] border border-white/15 focus:border-white/40 focus:outline-none rounded-xl p-3 text-xs text-white placeholder-neutral-500 transition-colors resize-none leading-relaxed"
                />
              </div>

              {/* Optional user info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-neutral-400 text-[11px]">
                    Your Name or Institution (Optional)
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex, Stanford Lab"
                    className="w-full bg-[#1b0b18] border border-white/15 focus:border-white/40 focus:outline-none rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-neutral-500 transition-colors"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-neutral-400 text-[11px]">
                    Your Email (Optional, for reply)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. alex@example.com"
                    className="w-full bg-[#1b0b18] border border-white/15 focus:border-white/40 focus:outline-none rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-neutral-500 transition-colors"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-between gap-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={handleCopyFeedback}
                  disabled={!message.trim()}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border border-white/10 transition-colors cursor-pointer text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400 font-medium">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-neutral-400" />
                      <span>Copy Text</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl hover:bg-white/5 text-neutral-400 hover:text-white transition-colors cursor-pointer text-xs"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={!message.trim()}
                    style={{
                      backgroundImage: activeGradient.css,
                      boxShadow: `0 4px 16px ${activeGradient.primaryColor}55`,
                    }}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-white font-semibold text-xs shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Feedback</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
