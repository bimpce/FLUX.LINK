import React from 'react';
import { HistoryItem } from '../types';
import {
  Download,
  Trash2,
  Play,
  Film,
  Music,
  History,
} from 'lucide-react';
import { formatBytes } from '../utils/formatters';

interface DownloadHistoryProps {
  history: HistoryItem[];
  onClearHistory: () => void;
  onRemoveItem: (id: string) => void;
  onPlayItem: (jobId: string) => void;
}

export const DownloadHistory: React.FC<DownloadHistoryProps> = ({
  history,
  onClearHistory,
  onRemoveItem,
  onPlayItem,
}) => {
  if (history.length === 0) {
    return null;
  }

  return (
    <div className="bg-white/[0.02] border border-white/10 rounded-[28px] p-6 backdrop-blur-2xl shadow-2xl">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#FF4E00]/10 flex items-center justify-center border border-[#FF4E00]/30 text-[#FF4E00]">
            <History className="w-4 h-4" />
          </div>
          <h3 className="font-bold text-sm sm:text-base text-white tracking-tight">Recent Conversions ({history.length})</h3>
        </div>

        <button
          type="button"
          onClick={onClearHistory}
          className="text-xs text-white/40 hover:text-red-400 flex items-center gap-1.5 transition-colors px-3 py-1.5 rounded-xl hover:bg-white/[0.05] border border-transparent hover:border-white/10 font-medium"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear History</span>
        </button>
      </div>

      <div className="space-y-3">
        {history.map((item) => {
          const downloadUrl = `/api/download/file/${item.jobId}`;
          const isMp3 = item.format === 'mp3';

          return (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-black/30 border border-white/10 hover:border-white/20 transition-all"
            >
              {/* Thumbnail / Icon & details */}
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className="relative w-16 h-11 rounded-xl overflow-hidden bg-black/60 shrink-0 border border-white/10 shadow-sm">
                  {item.thumbnail ? (
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/30">
                      {isMp3 ? <Music className="w-4 h-4" /> : <Film className="w-4 h-4" />}
                    </div>
                  )}
                  <span
                    className={`absolute bottom-1 right-1 px-1.5 py-0.2 rounded text-[8px] font-black uppercase ${
                      isMp3 ? 'bg-[#007CF0] text-white shadow-sm' : 'bg-[#FF4E00] text-white shadow-sm'
                    }`}
                  >
                    {item.format}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <h4 className="text-xs sm:text-sm font-semibold text-white truncate">{item.title}</h4>
                  <div className="flex items-center gap-2 text-[11px] text-white/50 mt-0.5">
                    <span>{item.uploader || 'Creator'}</span>
                    <span>•</span>
                    <span className="font-medium text-white/70">{item.quality}</span>
                    {item.fileSize && (
                      <>
                        <span>•</span>
                        <span>{formatBytes(item.fileSize)}</span>
                      </>
                    )}
                    <span>•</span>
                    <span>{new Date(item.downloadDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/5">
                {/* Play stream preview */}
                <button
                  type="button"
                  onClick={() => onPlayItem(item.jobId)}
                  className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-white/70 hover:text-white transition-colors border border-white/5"
                  title="Play media preview"
                >
                  <Play className="w-3.5 h-3.5 text-[#FF4E00]" />
                </button>

                {/* Download file button */}
                <a
                  href={downloadUrl}
                  download={item.fileName}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF4E00]/15 hover:bg-[#FF4E00] text-[#FF4E00] hover:text-white border border-[#FF4E00]/30 hover:border-transparent text-xs font-bold uppercase tracking-wider transition-all"
                  title="Download file again"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>

                {/* Remove single item */}
                <button
                  type="button"
                  onClick={() => onRemoveItem(item.id)}
                  className="p-2 rounded-xl text-white/30 hover:text-red-400 hover:bg-white/[0.05] transition-colors"
                  title="Remove from history"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

