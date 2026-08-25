export function formatBytes(bytes?: number | null, decimals = 1): string {
  if (!bytes || bytes === 0) return 'Unknown size';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export function formatViews(views?: number | null): string {
  if (!views && views !== 0) return '';
  if (views >= 1_000_000_000) {
    return `${(views / 1_000_000_000).toFixed(1)}B views`;
  }
  if (views >= 1_000_000) {
    return `${(views / 1_000_000).toFixed(1)}M views`;
  }
  if (views >= 1_000) {
    return `${(views / 1_000).toFixed(1)}K views`;
  }
  return `${views.toLocaleString()} views`;
}

export function detectPlatform(url: string): {
  name: string;
  badgeColor: string;
  iconType: string;
} {
  const lower = (url || '').toLowerCase();

  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    return { name: 'YouTube', badgeColor: 'bg-red-500/10 text-red-400 border-red-500/20', iconType: 'youtube' };
  }
  if (lower.includes('tiktok.com')) {
    return { name: 'TikTok', badgeColor: 'bg-pink-500/10 text-pink-400 border-pink-500/20', iconType: 'tiktok' };
  }
  if (lower.includes('twitter.com') || lower.includes('x.com')) {
    return { name: 'Twitter / X', badgeColor: 'bg-sky-500/10 text-sky-400 border-sky-500/20', iconType: 'twitter' };
  }
  if (lower.includes('instagram.com')) {
    return { name: 'Instagram', badgeColor: 'bg-purple-500/10 text-purple-400 border-purple-500/20', iconType: 'instagram' };
  }
  if (lower.includes('vimeo.com')) {
    return { name: 'Vimeo', badgeColor: 'bg-blue-500/10 text-blue-400 border-blue-500/20', iconType: 'vimeo' };
  }
  if (lower.includes('soundcloud.com')) {
    return { name: 'SoundCloud', badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/20', iconType: 'soundcloud' };
  }
  if (lower.includes('reddit.com')) {
    return { name: 'Reddit', badgeColor: 'bg-orange-500/10 text-orange-400 border-orange-500/20', iconType: 'reddit' };
  }
  if (lower.includes('facebook.com') || lower.includes('fb.watch')) {
    return { name: 'Facebook', badgeColor: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20', iconType: 'facebook' };
  }
  if (lower.includes('twitch.tv')) {
    return { name: 'Twitch', badgeColor: 'bg-violet-500/10 text-violet-400 border-violet-500/20', iconType: 'twitch' };
  }
  if (lower.match(/\.(mp4|webm|mov|mkv|mp3|m4a|wav|ogg)(\?.*)?$/i)) {
    return { name: 'Direct File', badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', iconType: 'file' };
  }

  return { name: 'Web Video', badgeColor: 'bg-slate-700/30 text-slate-300 border-slate-700/50', iconType: 'globe' };
}

export const SAMPLE_LINKS = [
  {
    title: "Drake - God's Plan (SoundCloud)",
    platform: 'SoundCloud',
    url: 'https://soundcloud.com/octobersveryown/drake-gods-plan',
    description: 'High quality audio stream',
    iconName: 'music',
  },
  {
    title: 'MDN Web Video (Nature 4K/HD)',
    platform: 'Direct Video',
    url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    description: 'CC0 Open High-Definition MP4 Video',
    iconName: 'file',
  },
  {
    title: 'W3Schools Bear Demo (HTML5 MP4)',
    platform: 'Direct Video',
    url: 'https://www.w3schools.com/html/mov_bbb.mp4',
    description: 'Animated short film video clip',
    iconName: 'file',
  },
  {
    title: 'Post Malone - Circles (SoundCloud)',
    platform: 'SoundCloud',
    url: 'https://soundcloud.com/postmalone/circles',
    description: 'Popular music audio stream',
    iconName: 'music',
  },
];
