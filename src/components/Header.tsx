import React from 'react';
import { KeyRound, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface HeaderProps {
  activeCount?: number;
  historyCount?: number;
  hasCookies?: boolean;
  onOpenCookieManager?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeCount = 0,
  historyCount = 0,
  hasCookies = false,
  onOpenCookieManager,
}) => {
  return (
    <header className="border-b border-white/5 bg-[#030303]/60 backdrop-blur-2xl sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-20 flex items-center justify-between">
        {/* Logo & Title */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-[#FF4E00] to-[#FF8A00] rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(255,78,0,0.35)]">
            <div className="w-4 h-4 border-2 border-white rounded-sm flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-white rounded-xs"></div>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-white tracking-tighter">FLUX.LINK</span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#FF4E00]/10 text-[#FF4E00] border border-[#FF4E00]/25">
                MP4 & MP3
              </span>
            </div>
            <p className="text-[11px] text-white/40 font-medium hidden sm:block">Ultra HD Media Converter</p>
          </div>
        </div>

        {/* Center / Right Links & Operational Status */}
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="hidden md:flex items-center gap-6 text-xs font-medium text-white/50 uppercase tracking-widest">
            <span className="text-white flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF4E00]"></span>
              Converter
            </span>
            {activeCount > 0 && (
              <span className="text-[#FF4E00] font-semibold flex items-center gap-1.5 animate-pulse">
                Active ({activeCount})
              </span>
            )}
            {historyCount > 0 && (
              <span className="text-white/60">
                History ({historyCount})
              </span>
            )}
          </div>

          {/* YouTube Cookies Modal Button */}
          {onOpenCookieManager && (
            <button
              type="button"
              onClick={onOpenCookieManager}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                hasCookies
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/15'
                  : 'bg-white/[0.04] text-white/70 border-white/10 hover:bg-white/[0.08] hover:text-white'
              }`}
              title="Configure YouTube Cookies / Bot Verification"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#FF4E00]" />
              <span className="hidden sm:inline">Cookies:</span>
              <span className={hasCookies ? 'text-emerald-400 font-bold' : 'text-white/50'}>
                {hasCookies ? 'Active' : 'Setup'}
              </span>
            </button>
          )}

          <div className="flex items-center gap-3 pl-4 border-l border-white/10">
            <div className="flex flex-col items-end">
              <span className="text-[9px] text-white/30 uppercase tracking-wider font-semibold">Engine</span>
              <span className="text-[10px] text-emerald-400 font-bold tracking-tight">Ready</span>
            </div>
            <div className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_8px_#22c55e]"></div>
          </div>
        </div>
      </div>
    </header>
  );
};

