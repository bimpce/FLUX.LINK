import React, { useState } from 'react';
import { Search, Clipboard, X, ArrowRight, Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import { SAMPLE_LINKS, detectPlatform } from '../utils/formatters';

interface UrlInputBarProps {
  url: string;
  onChange: (url: string) => void;
  onSubmit: (e?: React.FormEvent) => void;
  isLoading: boolean;
  onSelectSample: (sampleUrl: string) => void;
}

export const UrlInputBar: React.FC<UrlInputBarProps> = ({
  url,
  onChange,
  onSubmit,
  isLoading,
  onSelectSample,
}) => {
  const [pasteSuccess, setPasteSuccess] = useState(false);
  const platform = detectPlatform(url);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        onChange(text.trim());
        setPasteSuccess(true);
        setTimeout(() => setPasteSuccess(false), 2000);
      }
    } catch (err) {
      console.warn('Clipboard read failed:', err);
    }
  };

  const handleClear = () => {
    onChange('');
  };

  return (
    <div className="w-full">
      <form onSubmit={onSubmit} className="relative">
        <div className="relative flex flex-col sm:flex-row items-stretch sm:items-center bg-black/50 border border-white/10 rounded-2xl p-2.5 backdrop-blur-xl shadow-2xl focus-within:border-[#FF4E00]/60 focus-within:ring-2 focus-within:ring-[#FF4E00]/20 transition-all gap-2">
          {/* Input field */}
          <div className="relative flex-1 flex items-center min-w-0 pl-3">
            <Search className="w-5 h-5 text-white/40 shrink-0 mr-3" />
            <input
              type="text"
              value={url}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Paste video URL (YouTube, Vimeo, TikTok, Twitter/X, MP4...)"
              className="w-full bg-transparent text-white placeholder-white/30 text-sm sm:text-base outline-none py-2.5 pr-2 font-normal"
              autoFocus
            />

            {/* Clear button if has text */}
            {url && (
              <button
                type="button"
                onClick={handleClear}
                className="p-1.5 text-white/40 hover:text-white hover:bg-white/10 rounded-lg mr-1.5 transition-colors"
                title="Clear input"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* Paste from clipboard */}
            <button
              type="button"
              onClick={handlePaste}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/[0.05] hover:bg-white/[0.1] text-white/70 hover:text-white border border-white/10 transition-all shrink-0 mr-1.5"
              title="Paste link from clipboard"
            >
              {pasteSuccess ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400 font-medium">Pasted</span>
                </>
              ) : (
                <>
                  <Clipboard className="w-3.5 h-3.5 text-white/50" />
                  <span>Paste</span>
                </>
              )}
            </button>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={!url.trim() || isLoading}
            className="flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#FF4E00] to-[#FF8A00] hover:opacity-90 text-white text-xs sm:text-sm font-bold uppercase tracking-wider shadow-[0_0_30px_rgba(255,78,0,0.3)] disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-[0.98] shrink-0"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <span>Process Link</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Platform Detection & Quick Sample Links */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 px-1 text-xs">
        {/* Detected platform */}
        <div className="flex items-center gap-2">
          {url ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-tight bg-[#FF4E00]/10 border border-[#FF4E00]/30 text-[#FF4E00]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF4E00] animate-pulse"></span>
              {platform.name} Link Detected
            </span>
          ) : (
            <span className="text-white/40 flex items-center gap-1.5 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5 text-[#FF8A00]" />
              Ready for YouTube, TikTok, Twitter, Vimeo, SoundCloud & direct files
            </span>
          )}
        </div>

        {/* Sample Links Quick Bar */}
        <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none">
          <span className="text-white/30 text-xs font-semibold uppercase tracking-wider shrink-0 mr-1">Samples:</span>
          {SAMPLE_LINKS.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectSample(sample.url)}
              className="px-3 py-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 hover:border-white/20 text-white/60 hover:text-white transition-all text-xs font-medium whitespace-nowrap"
              title={sample.description}
            >
              {sample.platform}: {sample.title.length > 22 ? sample.title.slice(0, 22) + '...' : sample.title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
