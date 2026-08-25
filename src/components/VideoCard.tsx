import React, { useState } from 'react';
import {
  VideoMetadata,
  MediaFormat,
  VideoQuality,
  AudioQuality,
} from '../types';
import {
  Video,
  Music,
  Download,
  Scissors,
  Eye,
  Clock,
  User,
  Sparkles,
  Check,
  ExternalLink,
  Play,
  CheckCircle2,
  Film,
} from 'lucide-react';
import { formatBytes, formatViews, detectPlatform } from '../utils/formatters';

interface VideoCardProps {
  metadata: VideoMetadata;
  onStartDownload: (params: {
    format: MediaFormat;
    quality: string;
    startTime?: string;
    endTime?: string;
  }) => void;
  onPreview: () => void;
  isDownloading: boolean;
}

export const VideoCard: React.FC<VideoCardProps> = ({
  metadata,
  onStartDownload,
  onPreview,
  isDownloading,
}) => {
  const [selectedFormat, setSelectedFormat] = useState<MediaFormat>('mp4');
  const [selectedVideoQuality, setSelectedVideoQuality] = useState<VideoQuality>('best');
  const [selectedAudioQuality, setSelectedAudioQuality] = useState<AudioQuality>('320k');

  // Trimming
  const [enableTrim, setEnableTrim] = useState(false);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  const platform = detectPlatform(metadata.webpage_url);

  const videoQualityOptions: { id: VideoQuality; label: string; sub: string; badge?: string }[] = [
    { id: 'best', label: 'Best Available', sub: 'Max resolution & quality', badge: 'Ultra HQ' },
    { id: '1080', label: '1080p Full HD', sub: 'Crisp 1920x1080 video' },
    { id: '720', label: '720p HD', sub: 'Balanced size & quality' },
    { id: '480', label: '480p SD', sub: 'Compact standard file' },
    { id: '360', label: '360p Low', sub: 'Smallest file size' },
  ];

  const audioQualityOptions: { id: AudioQuality; label: string; sub: string; badge?: string }[] = [
    { id: '320k', label: '320 kbps (Ultra HQ)', sub: 'Studio high fidelity', badge: 'Studio Master' },
    { id: '256k', label: '256 kbps (Very High)', sub: 'Optimal sound clarity' },
    { id: '192k', label: '192 kbps (Standard HQ)', sub: 'Great for music' },
    { id: '128k', label: '128 kbps (Compact)', sub: 'Podcast & speech friendly' },
  ];

  const handleDownload = () => {
    onStartDownload({
      format: selectedFormat,
      quality: selectedFormat === 'mp4' ? selectedVideoQuality : selectedAudioQuality,
      startTime: enableTrim && startTime ? startTime : undefined,
      endTime: enableTrim && endTime ? endTime : undefined,
    });
  };

  return (
    <div className="bg-white/[0.02] border border-white/10 rounded-[28px] overflow-hidden backdrop-blur-2xl shadow-2xl transition-all">
      {/* Top Banner with Video Info */}
      <div className="p-6 sm:p-7 border-b border-white/10 bg-white/[0.01]">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          {/* Thumbnail / Preview container */}
          <div className="relative group w-full md:w-64 lg:w-72 shrink-0 aspect-video rounded-2xl overflow-hidden bg-black/60 border border-white/10 shadow-lg">
            {metadata.thumbnail ? (
              <img
                src={metadata.thumbnail}
                alt={metadata.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-white/40 gap-2">
                <Film className="w-10 h-10" />
                <span className="text-xs">No preview thumbnail</span>
              </div>
            )}

            {/* Duration Badge */}
            {metadata.duration_string && (
              <div className="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-lg bg-black/80 backdrop-blur-md text-[11px] font-mono font-semibold text-white border border-white/20">
                {metadata.duration_string}
              </div>
            )}

            {/* Play Preview Overlay */}
            <button
              type="button"
              onClick={onPreview}
              className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white gap-2 font-medium text-sm backdrop-blur-xs"
            >
              <div className="w-12 h-12 rounded-full bg-[#FF4E00] flex items-center justify-center shadow-[0_0_20px_rgba(255,78,0,0.6)] transform group-hover:scale-110 transition-transform">
                <Play className="w-5 h-5 fill-white text-white ml-0.5" />
              </div>
            </button>
          </div>

          {/* Video Metadata text */}
          <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-[#FF4E00]/10 border border-[#FF4E00]/30 text-[#FF4E00]">
                  {platform.name}
                </span>

                {metadata.available_resolutions?.length > 0 && (
                  <span className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-white/[0.05] text-white/70 border border-white/10 uppercase tracking-wide">
                    Up to {Math.max(...metadata.available_resolutions)}p
                  </span>
                )}

                {metadata.filesize_approx && (
                  <span className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-white/[0.05] text-white/70 border border-white/10 uppercase tracking-wide">
                    ~{formatBytes(metadata.filesize_approx)}
                  </span>
                )}
              </div>

              <h2 className="text-lg sm:text-xl font-bold text-white line-clamp-2 leading-snug tracking-tight mb-2.5">
                {metadata.title}
              </h2>

              <div className="flex flex-wrap items-center gap-y-1.5 gap-x-5 text-xs text-white/50">
                <div className="flex items-center gap-1.5 font-medium text-white/80">
                  <User className="w-3.5 h-3.5 text-white/40" />
                  <span>{metadata.uploader || 'Creator'}</span>
                </div>

                {metadata.view_count !== null && metadata.view_count !== undefined && (
                  <div className="flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-white/40" />
                    <span>{formatViews(metadata.view_count)} views</span>
                  </div>
                )}

                {metadata.duration_string && (
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-white/40" />
                    <span>{metadata.duration_string}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-3 mt-4 pt-3 border-t border-white/5">
              <button
                type="button"
                onClick={onPreview}
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF4E00] hover:text-[#FF8A00] transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Instant Media Preview</span>
              </button>

              <a
                href={metadata.webpage_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-white/40 hover:text-white transition-colors ml-auto"
              >
                <span>Original Link</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Format & Quality Configuration Box */}
      <div className="p-6 sm:p-7 space-y-6">
        {/* Format Selector Tabs (MP4 vs MP3) */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-white/40 mb-3">
            Choose Output Format
          </label>
          <div className="grid grid-cols-2 gap-3.5 max-w-lg">
            {/* MP4 Option */}
            <button
              type="button"
              onClick={() => setSelectedFormat('mp4')}
              className={`flex items-center gap-3.5 p-4 rounded-2xl border transition-all text-left ${
                selectedFormat === 'mp4'
                  ? 'bg-[#FF4E00]/10 border-[#FF4E00] text-white shadow-[0_0_25px_rgba(255,78,0,0.2)] ring-1 ring-[#FF4E00]/50'
                  : 'bg-white/[0.02] border-white/10 text-white/50 hover:text-white hover:border-white/20'
              }`}
            >
              <div className={`p-3 rounded-xl ${selectedFormat === 'mp4' ? 'bg-[#FF4E00] text-white shadow-[0_0_15px_rgba(255,78,0,0.5)]' : 'bg-white/5 text-white/40'}`}>
                <Video className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-white">Video (MP4)</span>
                  {selectedFormat === 'mp4' && <Check className="w-4 h-4 text-[#FF4E00] ml-auto" />}
                </div>
                <p className="text-xs text-white/40 mt-0.5">High definition video + audio</p>
              </div>
            </button>

            {/* MP3 Option */}
            <button
              type="button"
              onClick={() => setSelectedFormat('mp3')}
              className={`flex items-center gap-3.5 p-4 rounded-2xl border transition-all text-left ${
                selectedFormat === 'mp3'
                  ? 'bg-[#007CF0]/10 border-[#007CF0] text-white shadow-[0_0_25px_rgba(0,124,240,0.2)] ring-1 ring-[#007CF0]/50'
                  : 'bg-white/[0.02] border-white/10 text-white/50 hover:text-white hover:border-white/20'
              }`}
            >
              <div className={`p-3 rounded-xl ${selectedFormat === 'mp3' ? 'bg-[#007CF0] text-white shadow-[0_0_15px_rgba(0,124,240,0.5)]' : 'bg-white/5 text-white/40'}`}>
                <Music className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-white">Audio Only (MP3)</span>
                  {selectedFormat === 'mp3' && <Check className="w-4 h-4 text-[#007CF0] ml-auto" />}
                </div>
                <p className="text-xs text-white/40 mt-0.5">320kbps Studio fidelity audio</p>
              </div>
            </button>
          </div>
        </div>

        {/* Quality Options Selection */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-[11px] font-bold uppercase tracking-wider text-white/40">
              {selectedFormat === 'mp4' ? 'Resolution & Bitrate' : 'Audio Quality (MP3)'}
            </label>
            <span className="text-xs text-white/40 font-mono">
              {selectedFormat === 'mp4' ? 'H.264 / AAC Container' : 'LAME ID3 Encoded'}
            </span>
          </div>

          {selectedFormat === 'mp4' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {videoQualityOptions.map((opt) => {
                const isSelected = selectedVideoQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedVideoQuality(opt.id)}
                    className={`flex items-start justify-between p-3.5 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'bg-[#FF4E00]/10 border-[#FF4E00]/80 text-white ring-1 ring-[#FF4E00]/30 shadow-[0_0_15px_rgba(255,78,0,0.15)]'
                        : 'bg-black/30 border-white/10 text-white/70 hover:bg-white/[0.04] hover:border-white/20'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{opt.label}</span>
                        {opt.badge && (
                          <span className="px-2 py-0.5 rounded-md bg-[#FF4E00]/20 text-[#FF4E00] text-[10px] font-bold uppercase tracking-tight">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-white/40 block mt-1">{opt.sub}</span>
                    </div>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-[#FF4E00] shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {audioQualityOptions.map((opt) => {
                const isSelected = selectedAudioQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedAudioQuality(opt.id)}
                    className={`flex items-start justify-between p-3.5 rounded-2xl border text-left transition-all ${
                      isSelected
                        ? 'bg-[#007CF0]/10 border-[#007CF0]/80 text-white ring-1 ring-[#007CF0]/30 shadow-[0_0_15px_rgba(0,124,240,0.15)]'
                        : 'bg-black/30 border-white/10 text-white/70 hover:bg-white/[0.04] hover:border-white/20'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white">{opt.label}</span>
                      </div>
                      <span className="text-[11px] text-white/40 block mt-1">{opt.sub}</span>
                    </div>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-[#007CF0] shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Trimming & Section Cut (Optional) */}
        <div className="pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={() => setEnableTrim(!enableTrim)}
            className="flex items-center gap-2 text-xs font-semibold text-white/70 hover:text-white transition-colors"
          >
            <Scissors className="w-4 h-4 text-[#FF4E00]" />
            <span>Trim / Cut Specific Time Segment</span>
            <span className="text-[11px] text-white/40 font-normal ml-1">
              {enableTrim ? '(Enabled)' : '(Click to set start/end timestamps)'}
            </span>
          </button>

          {enableTrim && (
            <div className="mt-3 p-4 bg-black/40 rounded-2xl border border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-white/50 mb-1.5">
                  Start Timestamp (e.g. 00:30 or 1:15)
                </label>
                <input
                  type="text"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  placeholder="00:00"
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#FF4E00] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/50 mb-1.5">
                  End Timestamp (e.g. 02:45)
                </label>
                <input
                  type="text"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  placeholder={metadata.duration_string || '03:00'}
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-[#FF4E00] font-mono"
                />
              </div>
            </div>
          )}
        </div>

        {/* Primary Download CTA Button */}
        <div className="pt-3">
          <button
            type="button"
            disabled={isDownloading}
            onClick={handleDownload}
            className={`w-full flex items-center justify-center gap-3 py-4 px-6 rounded-2xl font-bold text-sm sm:text-base uppercase tracking-wider shadow-2xl transition-all active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed ${
              selectedFormat === 'mp4'
                ? 'bg-gradient-to-r from-[#FF4E00] to-[#FF8A00] hover:opacity-95 text-white shadow-[0_0_35px_rgba(255,78,0,0.35)]'
                : 'bg-gradient-to-r from-[#007CF0] to-[#00DFD8] hover:opacity-95 text-white shadow-[0_0_35px_rgba(0,124,240,0.35)]'
            }`}
          >
            <Download className="w-5 h-5" />
            <span>
              Download {selectedFormat === 'mp4' ? `MP4 Video (${selectedVideoQuality === 'best' ? 'Best Quality' : selectedVideoQuality + 'p'})` : `MP3 Audio (${selectedAudioQuality})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

