import React from 'react';
import { X, Music, Video, Download } from 'lucide-react';
import { MediaFormat } from '../types';

interface MediaPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  streamUrl: string;
  downloadUrl?: string;
  fileName?: string;
  format?: MediaFormat;
}

export const MediaPreviewModal: React.FC<MediaPreviewModalProps> = ({
  isOpen,
  onClose,
  title,
  streamUrl,
  downloadUrl,
  fileName,
  format = 'mp4',
}) => {
  if (!isOpen) return null;

  const isAudio = format === 'mp3';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#080808] border border-white/10 rounded-[28px] w-full max-w-2xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.8)] backdrop-blur-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3 min-w-0">
            {isAudio ? (
              <div className="w-8 h-8 rounded-lg bg-[#007CF0]/15 flex items-center justify-center text-[#007CF0]">
                <Music className="w-4 h-4" />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-lg bg-[#FF4E00]/15 flex items-center justify-center text-[#FF4E00]">
                <Video className="w-4 h-4" />
              </div>
            )}
            <h3 className="font-bold text-sm text-white truncate">{title || 'Media Player'}</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/[0.08] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Media Player Area */}
        <div className="p-6 sm:p-8 flex flex-col items-center justify-center bg-black/80">
          {isAudio ? (
            <div className="w-full py-6 flex flex-col items-center">
              <div className="w-20 h-20 rounded-2xl bg-[#007CF0]/10 border border-[#007CF0]/30 flex items-center justify-center mb-6 text-[#007CF0] shadow-[0_0_25px_rgba(0,124,240,0.3)] animate-pulse">
                <Music className="w-10 h-10" />
              </div>
              <p className="text-sm font-semibold text-white mb-5 text-center px-4 line-clamp-2">{title}</p>
              <audio
                controls
                autoPlay
                className="w-full max-w-md accent-[#007CF0]"
                src={streamUrl}
              >
                Your browser does not support the audio element.
              </audio>
            </div>
          ) : (
            <div className="w-full aspect-video rounded-2xl overflow-hidden bg-black border border-white/10 flex items-center justify-center shadow-inner">
              <video
                controls
                autoPlay
                className="w-full h-full object-contain"
                src={streamUrl}
              >
                Your browser does not support the video element.
              </video>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-5 border-t border-white/10 bg-white/[0.02]">
          <span className="text-xs text-white/40 font-medium">Flux Engine Media Stream</span>

          <div className="flex items-center gap-3">
            {downloadUrl && (
              <a
                href={downloadUrl}
                download={fileName || 'download'}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FF4E00] to-[#FF8A00] hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(255,78,0,0.35)]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save File</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-white/70 hover:text-white text-xs font-semibold uppercase tracking-wider transition-colors border border-white/10"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

