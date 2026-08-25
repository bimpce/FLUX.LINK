export type MediaFormat = 'mp4' | 'mp3';

export type VideoQuality = 'best' | '1080' | '720' | '480' | '360';
export type AudioQuality = '320k' | '256k' | '192k' | '128k';

export interface VideoMetadata {
  id: string;
  title: string;
  thumbnail?: string;
  duration: number;
  duration_string: string;
  uploader: string;
  uploader_url?: string;
  view_count?: number | null;
  like_count?: number | null;
  upload_date?: string;
  description?: string;
  extractor: string;
  webpage_url: string;
  available_resolutions: number[];
  has_audio: boolean;
  has_video: boolean;
  filesize_approx?: number | null;
}

export type JobStatusType = 'queued' | 'downloading' | 'converting' | 'completed' | 'error';

export interface ActiveJob {
  id: string;
  url: string;
  format: MediaFormat;
  quality: string;
  startTime?: string;
  endTime?: string;
  title: string;
  thumbnail?: string;
  status: JobStatusType;
  progress: number;
  speed: string;
  eta: string;
  error?: string;
  isBotCheck?: boolean;
  fileName?: string;
  fileSize?: number;
  createdAt: number;
}

export interface HistoryItem {
  id: string;
  jobId: string;
  url: string;
  title: string;
  thumbnail?: string;
  format: MediaFormat;
  quality: string;
  uploader: string;
  durationString: string;
  fileName: string;
  fileSize?: number;
  downloadDate: number;
}

export interface SampleVideoLink {
  title: string;
  platform: string;
  url: string;
  description: string;
  iconName: string;
}
