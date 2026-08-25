import React from 'react';
import {
  Music2,
  Zap,
  Shield,
  Layers,
} from 'lucide-react';

export const PlatformBadges: React.FC = () => {
  const platforms = [
    { name: 'YouTube', desc: '4K/1080p MP4 & 320k MP3', glow: 'border-red-500/30 text-red-400 bg-red-500/5' },
    { name: 'TikTok', desc: 'No-watermark MP4 & Audio', glow: 'border-pink-500/30 text-pink-400 bg-pink-500/5' },
    { name: 'Twitter / X', desc: 'HD Video & Audio Clips', glow: 'border-sky-500/30 text-sky-400 bg-sky-500/5' },
    { name: 'Instagram', desc: 'Reels, Stories & Posts', glow: 'border-purple-500/30 text-purple-400 bg-purple-500/5' },
    { name: 'Vimeo', desc: 'HD Master Quality Video', glow: 'border-blue-500/30 text-blue-400 bg-blue-500/5' },
    { name: 'SoundCloud', desc: 'Lossless High Bitrate MP3', glow: 'border-[#FF4E00]/30 text-[#FF4E00] bg-[#FF4E00]/5' },
    { name: 'Direct Links', desc: 'MP4, WebM, MOV, MKV, MP3', glow: 'border-emerald-500/30 text-emerald-400 bg-emerald-500/5' },
    { name: 'Reddit & FB', desc: 'Full Audio & Video Merge', glow: 'border-orange-500/30 text-orange-400 bg-orange-500/5' },
  ];

  const features = [
    {
      title: 'Ultra High Quality (4K & 320k)',
      desc: 'Download pristine MP4 video up to 4K 60fps or studio-grade 320kbps MP3 audio.',
      icon: Zap,
      color: 'text-[#FF4E00]',
    },
    {
      title: 'Lossless Audio & Metadata',
      desc: 'Automatic ID3 tagging, artist names, track titles, and high-res cover art preservation.',
      icon: Music2,
      color: 'text-[#007CF0]',
    },
    {
      title: 'Precision Trimming & Clipping',
      desc: 'Extract only your favorite portion of any video by specifying start and end timestamps.',
      icon: Layers,
      color: 'text-[#FF8A00]',
    },
    {
      title: 'Private & Secure Processing',
      desc: 'Zero user tracking, fast container muxing via FFmpeg, and automated temporary file cleanup.',
      icon: Shield,
      color: 'text-emerald-400',
    },
  ];

  return (
    <div className="space-y-8 mt-14 pt-10 border-t border-white/10">
      {/* Platforms Grid */}
      <div>
        <div className="text-center mb-6">
          <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-widest">
            Supported Media Platforms
          </h3>
          <p className="text-xs text-white/40 mt-1">
            Seamlessly extracts and converts from thousands of video and audio sources
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {platforms.map((p, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-2xl border ${p.glow} backdrop-blur-xl flex flex-col justify-between hover:scale-[1.02] transition-transform`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold text-xs text-white tracking-tight">{p.name}</span>
              </div>
              <p className="text-[11px] text-white/50 leading-tight">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Feature highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {features.map((f, idx) => {
          const Icon = f.icon;
          return (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-white/[0.02] border border-white/10 hover:border-white/20 transition-colors backdrop-blur-xl"
            >
              <div className={`w-9 h-9 rounded-xl bg-white/[0.04] ${f.color} flex items-center justify-center mb-3 border border-white/10`}>
                <Icon className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-xs text-white mb-1.5">{f.title}</h4>
              <p className="text-[11px] text-white/45 leading-relaxed">{f.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

