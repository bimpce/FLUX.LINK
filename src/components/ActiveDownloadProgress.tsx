import React from 'react';
import { ActiveJob } from '../types';
import {
  Download,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Play,
  Copy,
  Check,
  Music,
  Video,
  Sparkles,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { formatBytes } from '../utils/formatters';

interface ActiveDownloadProgressProps {
  job: ActiveJob;
  onPlayStream: (jobId: string) => void;
  onOpenCookieManager?: () => void;
  onRetry?: (job: ActiveJob) => void;
}

export const ActiveDownloadProgress: React.FC<ActiveDownloadProgressProps> = ({
  job,
  onPlayStream,
  onOpenCookieManager,
  onRetry,
}) => {
  const [copied, setCopied] = React.useState(false);

  const downloadUrl = `/api/download/file/${job.id}`;

  const handleCopyLink = () => {
    const fullUrl = `${window.location.origin}${downloadUrl}`;
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusText = () => {
    switch (job.status) {
      case 'queued':
        return 'Queueing extraction pipeline...';
      case 'downloading':
        return 'Downloading high-speed media stream...';
      case 'converting':
        return job.format === 'mp3' ? 'Extracting audio & encoding MP3...' : 'Packaging & recoding MP4 container...';
      case 'completed':
        return 'Media Ready for Instant Save!';
      case 'error':
        return 'Download could not complete';
      default:
        return 'Processing...';
    }
  };

  const isBotError =
    job.isBotCheck ||
    Boolean(
      job.error &&
        (job.error.toLowerCase().includes('bot') ||
          job.error.toLowerCase().includes('cookie') ||
          job.error.toLowerCase().includes('format') ||
          job.error.toLowerCase().includes('sign in') ||
          job.error.toLowerCase().includes('youtube'))
    );

  return (
    <div className="bg-white/[0.02] border border-white/10 rounded-[24px] p-6 backdrop-blur-2xl shadow-2xl transition-all">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        {/* Title & Format */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
              job.format === 'mp3'
                ? 'bg-[#007CF0]/10 border-[#007CF0]/30 text-[#007CF0] shadow-[0_0_15px_rgba(0,124,240,0.25)]'
                : 'bg-[#FF4E00]/10 border-[#FF4E00]/30 text-[#FF4E00] shadow-[0_0_15px_rgba(255,78,0,0.25)]'
            }`}
          >
            {job.format === 'mp3' ? <Music className="w-5 h-5" /> : <Video className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm sm:text-base text-white truncate">{job.title || 'Media File'}</h3>
            <div className="flex items-center gap-2 text-xs text-white/50 mt-0.5">
              <span className={`uppercase font-bold ${job.format === 'mp3' ? 'text-[#007CF0]' : 'text-[#FF4E00]'}`}>{job.format}</span>
              <span>•</span>
              <span className="font-medium text-white/70">{job.quality}</span>
              {job.fileSize && (
                <>
                  <span>•</span>
                  <span>{formatBytes(job.fileSize)}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Status Badge */}
        <div className="flex items-center gap-2">
          {job.status === 'completed' ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-tight bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
              <CheckCircle2 className="w-4 h-4" />
              Completed
            </span>
          ) : job.status === 'error' ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-tight bg-red-500/10 text-red-400 border border-red-500/30">
              <AlertTriangle className="w-4 h-4" />
              Error
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-tight bg-[#FF4E00]/10 text-[#FF4E00] border border-[#FF4E00]/30 shadow-[0_0_15px_rgba(255,78,0,0.2)]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              {job.status === 'converting' ? 'Encoding' : `${job.progress}%`}
            </span>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="space-y-2.5 mb-4">
        <div className="w-full bg-black/60 rounded-full h-3 overflow-hidden border border-white/10 p-0.5 shadow-inner">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              job.status === 'completed'
                ? 'bg-emerald-500 shadow-[0_0_12px_#10b981]'
                : job.status === 'error'
                ? 'bg-red-500/80'
                : 'bg-gradient-to-r from-[#FF4E00] to-[#FF8A00] shadow-[0_0_12px_#FF4E00]'
            }`}
            style={{ width: `${job.progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-white/50">
          <span className="flex items-center gap-1.5">
            {job.status === 'downloading' || job.status === 'converting' ? (
              <Sparkles className="w-3.5 h-3.5 text-[#FF8A00] animate-pulse" />
            ) : null}
            {getStatusText()}
          </span>

          {job.status === 'downloading' && (
            <div className="flex items-center gap-3 font-mono text-[11px] text-white/60">
              {job.speed && <span>Rate: {job.speed}</span>}
              {job.eta && <span>ETA: {job.eta}</span>}
            </div>
          )}
        </div>
      </div>

      {/* Enhanced Error Handling Card */}
      {job.error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-xs text-red-200 mb-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1 leading-relaxed">
              <span className="font-semibold text-red-300">Notice: </span>
              <span>{job.error}</span>
            </div>
          </div>

          {isBotError && onOpenCookieManager && (
            <div className="pt-2 border-t border-red-500/20 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenCookieManager}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FF4E00] to-[#FF8A00] hover:opacity-95 text-white font-bold text-xs flex items-center gap-1.5 shadow-[0_0_15px_rgba(255,78,0,0.3)] transition-all"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Upload YouTube Cookies (Unlock)</span>
              </button>
              {onRetry && (
                <button
                  type="button"
                  onClick={() => onRetry(job)}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Download</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Actions when completed */}
      {job.status === 'completed' && (
        <div className="flex flex-wrap items-center gap-3 pt-3.5 border-t border-white/10">
          {/* Main Download Save Button */}
          <a
            href={downloadUrl}
            download={job.fileName || `download.${job.format}`}
            className="flex-1 min-w-[200px] flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-gradient-to-r from-[#FF4E00] to-[#FF8A00] hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider shadow-[0_0_25px_rgba(255,78,0,0.35)] transition-all active:scale-[0.98]"
          >
            <Download className="w-4 h-4" />
            <span>Save {job.format.toUpperCase()} File to Device</span>
          </a>

          {/* In-app Preview Button */}
          <button
            type="button"
            onClick={() => onPlayStream(job.id)}
            className="flex items-center gap-1.5 py-3 px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-white text-xs font-semibold uppercase tracking-wider border border-white/10 transition-colors"
          >
            <Play className="w-4 h-4 text-[#FF4E00]" />
            <span>Play Stream</span>
          </button>

          {/* Copy Direct Link */}
          <button
            type="button"
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 py-3 px-3.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] text-white/70 text-xs font-medium border border-white/10 transition-colors"
            title="Copy download link"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-400 text-xs">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-white/50" />
                <span className="text-xs">Link</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

