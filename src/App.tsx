import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { UrlInputBar } from './components/UrlInputBar';
import { VideoCard } from './components/VideoCard';
import { ActiveDownloadProgress } from './components/ActiveDownloadProgress';
import { DownloadHistory } from './components/DownloadHistory';
import { PlatformBadges } from './components/PlatformBadges';
import { MediaPreviewModal } from './components/MediaPreviewModal';
import { CookieManagerModal } from './components/CookieManagerModal';
import {
  VideoMetadata,
  ActiveJob,
  HistoryItem,
  MediaFormat,
} from './types';
import {
  AlertCircle,
  Sparkles,
  Download,
  Video,
  Music,
  HelpCircle,
  KeyRound,
} from 'lucide-react';

const LOCAL_STORAGE_HISTORY_KEY = 'streamgrab_download_history_v1';

export default function App() {
  const [url, setUrl] = useState('');
  const [isLoadingInfo, setIsLoadingInfo] = useState(false);
  const [infoError, setInfoError] = useState<string | null>(null);
  const [currentMetadata, setCurrentMetadata] = useState<VideoMetadata | null>(null);

  // Active jobs Map/Array
  const [activeJobs, setActiveJobs] = useState<ActiveJob[]>([]);

  // Cookie modal state
  const [isCookieModalOpen, setIsCookieModalOpen] = useState(false);
  const [hasCookies, setHasCookies] = useState(false);

  // Check cookie status
  const checkCookieStatus = async () => {
    try {
      const res = await fetch('/api/cookies/status');
      if (res.ok) {
        const data = await res.json();
        setHasCookies(Boolean(data.exists));
      }
    } catch (e) {
      console.warn('Could not check cookie status:', e);
    }
  };

  useEffect(() => {
    checkCookieStatus();
  }, []);

  // Download History
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_HISTORY_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Preview Modal state
  const [previewModal, setPreviewModal] = useState<{
    isOpen: boolean;
    title: string;
    streamUrl: string;
    downloadUrl?: string;
    fileName?: string;
    format?: MediaFormat;
  }>({
    isOpen: false,
    title: '',
    streamUrl: '',
  });

  // Save history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch (err) {
      console.warn('Failed to persist history:', err);
    }
  }, [history]);

  // Polling active jobs
  useEffect(() => {
    const pendingJobs = activeJobs.filter(
      (j) => j.status === 'queued' || j.status === 'downloading' || j.status === 'converting'
    );

    if (pendingJobs.length === 0) return;

    const interval = setInterval(async () => {
      for (const job of pendingJobs) {
        try {
          const res = await fetch(`/api/download/status/${job.id}`);
          if (res.ok) {
            const updatedJob: ActiveJob = await res.json();
            setActiveJobs((prev) =>
              prev.map((j) => (j.id === updatedJob.id ? updatedJob : j))
            );

            // If job just completed and not in history, record it
            if (updatedJob.status === 'completed' && job.status !== 'completed') {
              const historyEntry: HistoryItem = {
                id: `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                jobId: updatedJob.id,
                url: updatedJob.url,
                title: updatedJob.title,
                thumbnail: updatedJob.thumbnail || currentMetadata?.thumbnail,
                format: updatedJob.format,
                quality: updatedJob.quality,
                uploader: currentMetadata?.uploader || 'Creator',
                durationString: currentMetadata?.duration_string || '',
                fileName: updatedJob.fileName || `download.${updatedJob.format}`,
                fileSize: updatedJob.fileSize,
                downloadDate: Date.now(),
              };

              setHistory((prev) => [historyEntry, ...prev.slice(0, 49)]);

              // Automatically trigger browser download for smooth UX
              const downloadLink = document.createElement('a');
              downloadLink.href = `/api/download/file/${updatedJob.id}`;
              downloadLink.download = updatedJob.fileName || `download.${updatedJob.format}`;
              document.body.appendChild(downloadLink);
              downloadLink.click();
              document.body.removeChild(downloadLink);
            }
          }
        } catch (err) {
          console.error('Error polling job status:', err);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeJobs, currentMetadata]);

  // Fetch video information
  const handleFetchInfo = async (targetUrl?: string) => {
    const queryUrl = (targetUrl || url).trim();
    if (!queryUrl) return;

    setIsLoadingInfo(true);
    setInfoError(null);
    setCurrentMetadata(null);

    try {
      const res = await fetch('/api/info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: queryUrl }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch video details.');
      }

      setCurrentMetadata(data);
    } catch (err: any) {
      console.error('Fetch info error:', err);
      setInfoError(err.message || 'Could not retrieve video data. Please check the URL.');
    } finally {
      setIsLoadingInfo(false);
    }
  };

  const handleSelectSample = (sampleUrl: string) => {
    setUrl(sampleUrl);
    handleFetchInfo(sampleUrl);
  };

  // Start Download
  const handleStartDownload = async ({
    format,
    quality,
    startTime,
    endTime,
  }: {
    format: MediaFormat;
    quality: string;
    startTime?: string;
    endTime?: string;
  }) => {
    if (!currentMetadata) return;

    try {
      const res = await fetch('/api/download/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: currentMetadata.webpage_url,
          format,
          quality,
          startTime,
          endTime,
          title: currentMetadata.title,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to start download');
      }

      const newJob: ActiveJob = {
        ...data.job,
        thumbnail: currentMetadata.thumbnail,
      };

      setActiveJobs((prev) => [newJob, ...prev]);

      // Scroll to active progress section
      window.scrollTo({ top: 350, behavior: 'smooth' });
    } catch (err: any) {
      console.error('Start download error:', err);
      alert(`Download error: ${err.message}`);
    }
  };

  const handleRetryJob = async (jobToRetry: ActiveJob) => {
    try {
      const res = await fetch('/api/download/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: jobToRetry.url,
          format: jobToRetry.format,
          quality: jobToRetry.quality,
          startTime: jobToRetry.startTime,
          endTime: jobToRetry.endTime,
          title: jobToRetry.title,
        }),
      });

      const data = await res.json();
      if (res.ok && data.job) {
        setActiveJobs((prev) => [
          { ...data.job, thumbnail: jobToRetry.thumbnail },
          ...prev.filter((j) => j.id !== jobToRetry.id),
        ]);
      }
    } catch (err: any) {
      console.error('Retry failed:', err);
    }
  };

  // Open Preview Modal
  const handleOpenPreviewForMetadata = () => {
    if (!currentMetadata) return;
    setPreviewModal({
      isOpen: true,
      title: currentMetadata.title,
      streamUrl: currentMetadata.webpage_url,
      format: 'mp4',
    });
  };

  const handleOpenPreviewForJob = (jobId: string) => {
    const job = activeJobs.find((j) => j.id === jobId);
    const hist = history.find((h) => h.jobId === jobId);
    const title = job?.title || hist?.title || 'Media Preview';
    const format = job?.format || hist?.format || 'mp4';
    const fileName = job?.fileName || hist?.fileName;

    setPreviewModal({
      isOpen: true,
      title,
      streamUrl: `/api/stream/${jobId}`,
      downloadUrl: `/api/download/file/${jobId}`,
      fileName,
      format,
    });
  };

  // Clear / Remove History
  const handleClearHistory = () => {
    if (confirm('Clear all recent download history?')) {
      setHistory([]);
    }
  };

  const handleRemoveHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="min-h-screen bg-[#030303] text-white flex flex-col relative overflow-x-hidden selection:bg-[#FF4E00]/30 selection:text-white">
      {/* Ambient background glowing orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-100px] left-1/2 -translate-x-1/2 w-[900px] h-[450px] bg-gradient-to-b from-[#FF4E00]/12 via-[#007CF0]/5 to-transparent blur-[140px] rounded-full" />
        <div className="absolute top-[40%] right-[-150px] w-[500px] h-[500px] bg-[#007CF0]/5 blur-[150px] rounded-full" />
        <div className="absolute bottom-[10%] left-[-150px] w-[500px] h-[500px] bg-[#FF4E00]/5 blur-[150px] rounded-full" />
      </div>

      <Header
        activeCount={activeJobs.filter((j) => j.status !== 'completed').length}
        historyCount={history.length}
        hasCookies={hasCookies}
        onOpenCookieManager={() => setIsCookieModalOpen(true)}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 relative z-10">
        {/* Hero Section */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.03] border border-white/10 text-white/75 text-xs font-semibold mb-5 shadow-inner backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF4E00] shadow-[0_0_8px_#FF4E00] animate-pulse"></span>
            <span>Ultra Fast Multi-Format Media Pipeline</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-white tracking-tight leading-[1.08] mb-5">
            Convert Any Link to{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF4E00] via-[#FF8A00] to-[#00DFD8]">
              MP4 or MP3
            </span>
          </h1>

          <p className="text-sm sm:text-base text-white/50 leading-relaxed max-w-xl mx-auto">
            Extract high-fidelity MP4 video up to 4K or crystal-clear 320kbps MP3 audio with instant stream preview and zero compression loss.
          </p>
        </div>

        {/* URL Input Bar */}
        <div className="mb-10">
          <UrlInputBar
            url={url}
            onChange={setUrl}
            onSubmit={(e) => {
              e?.preventDefault();
              handleFetchInfo();
            }}
            isLoading={isLoadingInfo}
            onSelectSample={handleSelectSample}
          />
        </div>

        {/* Error Notification */}
        {infoError && (
          <div className="mb-8 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm flex flex-col sm:flex-row items-start justify-between gap-3 backdrop-blur-xl animate-in fade-in">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-red-200 mb-0.5">Could not process media link</h4>
                <p className="text-xs text-red-300/85 leading-relaxed">{infoError}</p>
              </div>
            </div>

            {(infoError.includes('bot verification') || infoError.includes('cookie') || infoError.includes('YouTube')) && (
              <button
                type="button"
                onClick={() => setIsCookieModalOpen(true)}
                className="shrink-0 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FF4E00] to-[#FF8A00] hover:opacity-95 text-white font-bold text-xs flex items-center gap-1.5 shadow-[0_0_15px_rgba(255,78,0,0.3)] transition-all"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Upload Cookies</span>
              </button>
            )}
          </div>
        )}

        {/* Video Card (When metadata extracted) */}
        {currentMetadata && (
          <div className="mb-12 animate-in fade-in slide-in-from-bottom-3 duration-300">
            <VideoCard
              metadata={currentMetadata}
              onStartDownload={handleStartDownload}
              onPreview={handleOpenPreviewForMetadata}
              isDownloading={isLoadingInfo}
            />
          </div>
        )}

        {/* Active Downloads List */}
        {activeJobs.length > 0 && (
          <div className="mb-12 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm sm:text-base text-white flex items-center gap-2">
                <Download className="w-4 h-4 text-[#FF4E00]" />
                Active Conversions ({activeJobs.length})
              </h3>
            </div>

            <div className="space-y-3">
              {activeJobs.map((job) => (
                <ActiveDownloadProgress
                  key={job.id}
                  job={job}
                  onPlayStream={handleOpenPreviewForJob}
                  onOpenCookieManager={() => setIsCookieModalOpen(true)}
                  onRetry={handleRetryJob}
                />
              ))}
            </div>
          </div>
        )}

        {/* Recent Downloads History */}
        {history.length > 0 && (
          <div className="mb-12">
            <DownloadHistory
              history={history}
              onClearHistory={handleClearHistory}
              onRemoveItem={handleRemoveHistoryItem}
              onPlayItem={handleOpenPreviewForJob}
            />
          </div>
        )}

        {/* Platform Support Badges & Features Info */}
        <PlatformBadges />
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-[#030303]/90 py-8 text-center text-xs text-white/30 backdrop-blur-xl relative z-10">
        <p>FLUX.LINK Ultra Media Downloader • Powered by high bandwidth FFmpeg stream muxing.</p>
      </footer>

      {/* Media Player Modal */}
      <MediaPreviewModal
        isOpen={previewModal.isOpen}
        onClose={() => setPreviewModal((prev) => ({ ...prev, isOpen: false }))}
        title={previewModal.title}
        streamUrl={previewModal.streamUrl}
        downloadUrl={previewModal.downloadUrl}
        fileName={previewModal.fileName}
        format={previewModal.format}
      />

      {/* Cookie Manager Modal */}
      <CookieManagerModal
        isOpen={isCookieModalOpen}
        onClose={() => setIsCookieModalOpen(false)}
        onCookiesUpdated={checkCookieStatus}
      />
    </div>
  );
}
