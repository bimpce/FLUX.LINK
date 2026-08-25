import express from 'express';
import path from 'path';
import fs from 'fs';
import { spawn } from 'child_process';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Storage directory for temporary downloads
const DOWNLOADS_DIR = path.join('/tmp', 'media_downloads');
const COOKIES_FILE = path.join('/tmp', 'youtube_cookies.txt');

if (!fs.existsSync(DOWNLOADS_DIR)) {
  fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });
}

// Cleanup downloads older than 30 minutes
setInterval(() => {
  try {
    const now = Date.now();
    const files = fs.readdirSync(DOWNLOADS_DIR);
    for (const file of files) {
      const filePath = path.join(DOWNLOADS_DIR, file);
      const stats = fs.statSync(filePath);
      if (now - stats.mtimeMs > 30 * 60 * 1000) {
        fs.unlinkSync(filePath);
      }
    }
  } catch (err) {
    console.error('Cleanup error:', err);
  }
}, 5 * 60 * 1000);

export interface DownloadJob {
  id: string;
  url: string;
  format: 'mp4' | 'mp3';
  quality: string;
  startTime?: string;
  endTime?: string;
  title: string;
  thumbnail?: string;
  status: 'queued' | 'downloading' | 'converting' | 'completed' | 'error';
  progress: number;
  speed: string;
  eta: string;
  error?: string;
  isBotCheck?: boolean;
  filePath?: string;
  fileName?: string;
  fileSize?: number;
  createdAt: number;
}

const jobs = new Map<string, DownloadJob>();

// Helper to sanitize filenames
function sanitizeFilename(name: string): string {
  return name.replace(/[/\\?%*:|"<>]/g, '_').trim().slice(0, 100) || 'media';
}

// Helper to clean raw stderr output from Python/yt-dlp
function cleanErrorMessage(rawStderr: string): { message: string; isBotCheck: boolean } {
  let cleaned = rawStderr
    .replace(/Deprecated Feature:[^\n]*/gi, '')
    .replace(/WARNING:[^\n]*/gi, '')
    .trim();

  const isBotCheck =
    cleaned.includes('Sign in to confirm you’re not a bot') ||
    cleaned.includes('Sign in to confirm') ||
    cleaned.includes('Use --cookies') ||
    cleaned.includes('Requested format is not available') ||
    cleaned.includes('format is not available') ||
    cleaned.includes('bot verification') ||
    cleaned.includes('HTTP Error 429') ||
    cleaned.includes('Sign in to confirm you');

  if (isBotCheck) {
    return {
      message:
        'YouTube requires bot authentication on this cloud server IP. Please upload your browser cookies.txt file in the Cookies menu (top header) to unlock this video, or download from SoundCloud, Vimeo, or direct media URLs.',
      isBotCheck: true,
    };
  }

  cleaned = cleaned.replace(/^ERROR:\s*\[[\w-]+\]\s*/i, '').trim();

  return {
    message: cleaned || 'Processing error occurred. Please make sure the media URL is public and accessible.',
    isBotCheck: false,
  };
}

// Cookie Management Endpoints
app.get('/api/cookies/status', (req, res) => {
  if (fs.existsSync(COOKIES_FILE)) {
    try {
      const stats = fs.statSync(COOKIES_FILE);
      const content = fs.readFileSync(COOKIES_FILE, 'utf-8');
      const lineCount = content.split('\n').filter((l) => l.trim() && !l.startsWith('#')).length;
      return res.json({
        exists: true,
        size: stats.size,
        modifiedAt: stats.mtimeMs,
        lineCount,
      });
    } catch (e) {
      return res.json({ exists: false });
    }
  }
  res.json({ exists: false });
});

app.post('/api/cookies/save', (req, res) => {
  const { cookiesContent } = req.body;
  if (!cookiesContent || typeof cookiesContent !== 'string') {
    return res.status(400).json({ error: 'Cookies content is required' });
  }

  try {
    fs.writeFileSync(COOKIES_FILE, cookiesContent.trim(), 'utf-8');
    return res.json({ success: true, message: 'YouTube cookies saved successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Failed to save cookies' });
  }
});

app.delete('/api/cookies', (req, res) => {
  try {
    if (fs.existsSync(COOKIES_FILE)) {
      fs.unlinkSync(COOKIES_FILE);
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to delete cookies' });
  }
});

app.post('/api/cookies/test', (req, res) => {
  if (!fs.existsSync(COOKIES_FILE)) {
    return res.status(400).json({ success: false, error: 'No cookies file uploaded yet' });
  }

  const ytDlpPath = path.resolve(process.cwd(), 'yt-dlp');
  const child = spawn(
    ytDlpPath,
    [
      '--dump-json',
      '--no-playlist',
      '--no-warnings',
      '--cookies',
      COOKIES_FILE,
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    ],
    { env: { ...process.env, PYTHONWARNINGS: 'ignore' } }
  );

  let stdout = '';
  let stderr = '';

  child.stdout.on('data', (d) => (stdout += d.toString()));
  child.stderr.on('data', (d) => (stderr += d.toString()));

  child.on('close', (code) => {
    if (code === 0) {
      try {
        const json = JSON.parse(stdout);
        return res.json({ success: true, title: json.title });
      } catch (e) {
        return res.json({ success: true, title: 'Valid verification' });
      }
    } else {
      const err = cleanErrorMessage(stderr);
      return res.status(422).json({ success: false, error: err.message });
    }
  });
});

// Extract Video Info Endpoint
app.post('/api/info', async (req, res) => {
  const { url } = req.body;
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Valid video URL is required' });
  }

  const cleanUrl = url.trim();

  // 1. Direct Media Link Check
  if (cleanUrl.match(/\.(mp4|webm|mov|mkv|mp3|m4a|wav|ogg|flac|aac)(\?.*)?$/i)) {
    const rawFileName = path.basename(cleanUrl.split('?')[0]);
    const isAudio = cleanUrl.match(/\.(mp3|m4a|wav|ogg|flac|aac)(\?.*)?$/i);
    return res.json({
      id: `direct_${Date.now()}`,
      title: decodeURIComponent(rawFileName) || 'Direct Media Stream',
      thumbnail: isAudio ? '' : '',
      duration: 0,
      duration_string: 'Direct Stream',
      uploader: 'Direct Web Stream',
      extractor: 'direct',
      webpage_url: cleanUrl,
      available_resolutions: isAudio ? [] : [1080, 720, 480, 360],
      has_audio: true,
      has_video: !isAudio,
      filesize_approx: null,
    });
  }

  try {
    const ytDlpPath = path.resolve(process.cwd(), 'yt-dlp');
    const cookiesPath = path.join('/tmp', 'youtube_cookies.txt');
    const hasCookies = fs.existsSync(cookiesPath);

    const args = [
      '--dump-json',
      '--no-playlist',
      '--no-warnings',
      '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      '--extractor-args', 'youtube:player_client=tv_embedded,ios,android,web,mweb',
    ];

    if (hasCookies) {
      args.push('--cookies', cookiesPath);
    }

    args.push(cleanUrl);

    const child = spawn(ytDlpPath, args);
    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', async (code) => {
      if (code !== 0) {
        console.warn('yt-dlp extraction warning:', stderr.slice(0, 200));

        // If it is a YouTube URL, try YouTube oEmbed fallback
        const ytMatch = cleanUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/i);
        if (ytMatch) {
          const videoId = ytMatch[1];
          try {
            const oembedRes = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
            if (oembedRes.ok) {
              const oembed = await oembedRes.json();
              return res.json({
                id: videoId,
                title: oembed.title || 'YouTube Video',
                thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
                duration: 0,
                duration_string: 'HD Video',
                uploader: oembed.author_name || 'YouTube Creator',
                uploader_url: oembed.author_url || `https://www.youtube.com/watch?v=${videoId}`,
                view_count: null,
                like_count: null,
                upload_date: '',
                description: `YouTube video by ${oembed.author_name}`,
                extractor: 'youtube',
                webpage_url: `https://www.youtube.com/watch?v=${videoId}`,
                available_resolutions: [1080, 720, 480, 360],
                has_audio: true,
                has_video: true,
                filesize_approx: null,
                note: stderr.includes('Sign in to confirm') ? 'Bot-check active on datacenter IP' : undefined,
              });
            }
          } catch (oembedErr) {
            console.error('oEmbed fallback failed:', oembedErr);
          }
        }

        return res.status(422).json({
          error: stderr.includes('Sign in to confirm you’re not a bot') || stderr.includes('Sign in to confirm')
            ? "YouTube is requiring bot verification on this cloud server IP. Try using SoundCloud, direct video/audio URLs, Vimeo, or upload a cookie file."
            : 'Could not extract video details from this link. Please make sure the video is public and accessible.',
          details: stderr.slice(0, 300),
        });
      }

      try {
        const info = JSON.parse(stdout);

        // Gather resolutions
        const formats = Array.isArray(info.formats) ? info.formats : [];
        const heights = new Set<number>();
        for (const f of formats) {
          if (f.height && typeof f.height === 'number') {
            heights.add(f.height);
          }
        }

        const sortedHeights = Array.from(heights).sort((a, b) => b - a);

        const videoDetails = {
          id: info.id || 'video',
          title: info.title || 'Untitled Video',
          thumbnail: info.thumbnail || (info.thumbnails && info.thumbnails.length ? info.thumbnails[info.thumbnails.length - 1].url : ''),
          duration: info.duration || 0,
          duration_string: info.duration_string || (info.duration ? `${Math.floor(info.duration / 60)}:${(info.duration % 60).toString().padStart(2, '0')}` : '0:00'),
          uploader: info.uploader || info.channel || 'Unknown Creator',
          uploader_url: info.uploader_url || '',
          view_count: info.view_count || null,
          like_count: info.like_count || null,
          upload_date: info.upload_date || '',
          description: (info.description || '').slice(0, 300),
          extractor: info.extractor || info.extractor_key || 'video',
          webpage_url: info.webpage_url || cleanUrl,
          available_resolutions: sortedHeights.length > 0 ? sortedHeights : [1080, 720, 480, 360],
          has_audio: formats.some((f: any) => f.acodec && f.acodec !== 'none'),
          has_video: formats.some((f: any) => f.vcodec && f.vcodec !== 'none'),
          filesize_approx: info.filesize_approx || info.filesize || null,
        };

        return res.json(videoDetails);
      } catch (parseErr: any) {
        console.error('JSON parse error from yt-dlp:', parseErr);
        return res.status(500).json({ error: 'Failed to parse video metadata' });
      }
    });
  } catch (err: any) {
    console.error('Info endpoint error:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// Start Download Job Endpoint
app.post('/api/download/start', async (req, res) => {
  const { url, format = 'mp4', quality = 'best', startTime, endTime, title } = req.body;

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Video URL is required' });
  }

  const jobId = `job_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const cleanUrl = url.trim();
  const rawTitle = title || 'video';
  const safeTitle = sanitizeFilename(rawTitle);

  const job: DownloadJob = {
    id: jobId,
    url: cleanUrl,
    format: format === 'mp3' ? 'mp3' : 'mp4',
    quality: quality || 'best',
    startTime,
    endTime,
    title: rawTitle,
    status: 'queued',
    progress: 0,
    speed: '0 KB/s',
    eta: '--:--',
    createdAt: Date.now(),
  };

  jobs.set(jobId, job);
  res.json({ jobId, message: 'Download initiated', job });

  // Process job asynchronously in background
  executeDownloadJob(jobId);
});

async function executeDownloadJob(jobId: string) {
  const job = jobs.get(jobId);
  if (!job) return;

  job.status = 'downloading';
  job.progress = 5;

  const ytDlpPath = path.resolve(process.cwd(), 'yt-dlp');
  const ext = job.format === 'mp3' ? 'mp3' : 'mp4';
  const baseOutName = `${job.id}_${sanitizeFilename(job.title || 'media')}`;
  const outTemplate = path.join(DOWNLOADS_DIR, `${baseOutName}.%(ext)s`);

  // Direct media link handler (e.g. .mp4, .mp3)
  if (job.url.match(/\.(mp4|webm|mov|mkv|mp3|m4a|wav|ogg|flac|aac)(\?.*)?$/i)) {
    try {
      const targetFilePath = path.join(DOWNLOADS_DIR, `${baseOutName}.${ext}`);
      const directResponse = await fetch(job.url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        },
      });

      if (!directResponse.ok) {
        throw new Error(`Direct download HTTP error: ${directResponse.status}`);
      }

      job.progress = 50;
      const arrayBuffer = await directResponse.arrayBuffer();
      fs.writeFileSync(targetFilePath, Buffer.from(arrayBuffer));

      const stats = fs.statSync(targetFilePath);
      job.status = 'completed';
      job.progress = 100;
      job.filePath = targetFilePath;
      job.fileName = `${sanitizeFilename(job.title || 'media')}.${ext}`;
      job.fileSize = stats.size;
      return;
    } catch (directErr: any) {
      console.warn('Direct stream fetch failed, falling back to yt-dlp:', directErr);
    }
  }

  const cookiesPath = path.join('/tmp', 'youtube_cookies.txt');
  const hasCookies = fs.existsSync(cookiesPath);

  const args: string[] = [
    '--no-playlist',
    '--no-warnings',
    '--newline',
    '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    '--extractor-args', 'youtube:player_client=tv_embedded,ios,android,web,mweb',
    '--progress-template', 'download:[download] %(progress._percent_str)s of %(progress._total_bytes_str|progress._total_bytes_estimate_str)s at %(progress._speed_str)s ETA %(progress._eta_str)s',
    '-o', outTemplate,
  ];

  if (hasCookies) {
    args.push('--cookies', cookiesPath);
  }

  // Optional start/end time trimming
  if (job.startTime && job.endTime) {
    args.push('--download-sections', `*${job.startTime}-${job.endTime}`);
  } else if (job.startTime) {
    args.push('--download-sections', `*${job.startTime}-inf`);
  } else if (job.endTime) {
    args.push('--download-sections', `*00:00-${job.endTime}`);
  }

  if (job.format === 'mp3') {
    args.push(
      '-f', 'ba/b',
      '-x',
      '--audio-format', 'mp3'
    );
    if (job.quality === '320k') {
      args.push('--audio-quality', '320K');
    } else if (job.quality === '256k') {
      args.push('--audio-quality', '256K');
    } else if (job.quality === '192k') {
      args.push('--audio-quality', '192K');
    } else if (job.quality === '128k') {
      args.push('--audio-quality', '128K');
    } else {
      args.push('--audio-quality', '0'); // best
    }
  } else {
    // MP4 video format with resilient fallback
    let formatFilter = 'bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b/best';
    if (job.quality === '1080') {
      formatFilter = 'bv*[height<=?1080]+ba/b[height<=?1080]/bv*+ba/b/best';
    } else if (job.quality === '720') {
      formatFilter = 'bv*[height<=?720]+ba/b[height<=?720]/bv*+ba/b/best';
    } else if (job.quality === '480') {
      formatFilter = 'bv*[height<=?480]+ba/b[height<=?480]/bv*+ba/b/best';
    } else if (job.quality === '360') {
      formatFilter = 'bv*[height<=?360]+ba/b[height<=?360]/bv*+ba/b/best';
    }

    args.push(
      '-f', formatFilter,
      '--merge-output-format', 'mp4',
      '--recode-video', 'mp4'
    );
  }

  args.push(job.url);

  const child = spawn(ytDlpPath, args, {
    env: { ...process.env, PYTHONWARNINGS: 'ignore' },
  });
  let stderr = '';

  child.stdout.on('data', (data) => {
    const text = data.toString();
    // Parse progress line: e.g. [download]  45.2% of  15.20MiB at 4.20MiB/s ETA 00:02
    const percentMatch = text.match(/(\d+(\.\d+)?)%/);
    if (percentMatch) {
      const p = parseFloat(percentMatch[1]);
      job.progress = Math.min(95, Math.max(5, Math.round(p)));
    }

    const speedMatch = text.match(/at\s+([\d.]+\s*[KMGT]?i?B\/s)/i);
    if (speedMatch) {
      job.speed = speedMatch[1];
    }

    const etaMatch = text.match(/ETA\s+([\d:]+)/i);
    if (etaMatch) {
      job.eta = etaMatch[1];
    }

    if (text.includes('ExtractAudio') || text.includes('VideoConvertor') || text.includes('Merger')) {
      job.status = 'converting';
      job.progress = 96;
    }
  });

  child.stderr.on('data', (data) => {
    stderr += data.toString();
  });

  child.on('close', (code) => {
    if (code !== 0) {
      console.warn('Download job failed with stderr:', stderr.slice(0, 200));
      const errInfo = cleanErrorMessage(stderr);
      job.status = 'error';
      job.error = errInfo.message;
      job.isBotCheck = errInfo.isBotCheck;
      return;
    }

    // Locate the produced output file
    try {
      const files = fs.readdirSync(DOWNLOADS_DIR);
      const targetFile = files.find((f) => f.startsWith(baseOutName) && f.endsWith(`.${ext}`));

      if (targetFile) {
        const fullPath = path.join(DOWNLOADS_DIR, targetFile);
        const stats = fs.statSync(fullPath);
        job.status = 'completed';
        job.progress = 100;
        job.filePath = fullPath;
        job.fileName = `${sanitizeFilename(job.title || 'media')}.${ext}`;
        job.fileSize = stats.size;
      } else {
        // Fallback: check any file matching prefix
        const anyMatching = files.find((f) => f.startsWith(baseOutName));
        if (anyMatching) {
          const fullPath = path.join(DOWNLOADS_DIR, anyMatching);
          const stats = fs.statSync(fullPath);
          job.status = 'completed';
          job.progress = 100;
          job.filePath = fullPath;
          job.fileName = `${sanitizeFilename(job.title || 'media')}${path.extname(anyMatching)}`;
          job.fileSize = stats.size;
        } else {
          job.status = 'error';
          job.error = 'Completed file not found on disk';
        }
      }
    } catch (err: any) {
      job.status = 'error';
      job.error = err.message || 'File resolution error';
    }
  });
}

// Get Job Status Endpoint
app.get('/api/download/status/:jobId', (req, res) => {
  const job = jobs.get(req.params.jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }
  res.json(job);
});

// Download Completed File Endpoint
app.get('/api/download/file/:jobId', (req, res) => {
  const job = jobs.get(req.params.jobId);
  if (!job || !job.filePath || !fs.existsSync(job.filePath)) {
    return res.status(404).json({ error: 'File not ready or expired' });
  }

  const fileName = job.fileName || `download.${job.format}`;
  const contentType = job.format === 'mp3' ? 'audio/mpeg' : 'video/mp4';

  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
  res.setHeader('Content-Type', contentType);
  if (job.fileSize) {
    res.setHeader('Content-Length', job.fileSize);
  }

  const fileStream = fs.createReadStream(job.filePath);
  fileStream.pipe(res);
});

// Stream preview endpoint for in-app media playback
app.get('/api/stream/:jobId', (req, res) => {
  const job = jobs.get(req.params.jobId);
  if (!job || !job.filePath || !fs.existsSync(job.filePath)) {
    return res.status(404).json({ error: 'File not ready for streaming' });
  }

  const stat = fs.statSync(job.filePath);
  const fileSize = stat.size;
  const range = req.headers.range;
  const contentType = job.format === 'mp3' ? 'audio/mpeg' : 'video/mp4';

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunksize = end - start + 1;
    const file = fs.createReadStream(job.filePath, { start, end });
    const head = {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': contentType,
    };
    res.writeHead(206, head);
    file.pipe(res);
  } else {
    const head = {
      'Content-Length': fileSize,
      'Content-Type': contentType,
    };
    res.writeHead(200, head);
    fs.createReadStream(job.filePath).pipe(res);
  }
});

// Direct Download Link Streamer Endpoint (Instant single-click streaming download)
app.get('/api/download/direct', async (req, res) => {
  const { url, format = 'mp4', quality = 'best', title } = req.query;

  if (!url || typeof url !== 'string') {
    return res.status(400).send('URL query parameter is required');
  }

  const safeTitle = sanitizeFilename((typeof title === 'string' && title) ? title : 'media');
  const ext = format === 'mp3' ? 'mp3' : 'mp4';
  const ytDlpPath = path.resolve(process.cwd(), 'yt-dlp');

  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(safeTitle)}.${ext}"`);
  res.setHeader('Content-Type', format === 'mp3' ? 'audio/mpeg' : 'video/mp4');

  const cookiesPath = path.join('/tmp', 'youtube_cookies.txt');
  const hasCookies = fs.existsSync(cookiesPath);

  const args: string[] = [
    '--no-playlist',
    '--no-warnings',
    '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    '--extractor-args', 'youtube:player_client=tv_embedded,ios,android,web,mweb',
    '-o', '-',
  ];

  if (hasCookies) {
    args.push('--cookies', cookiesPath);
  }

  if (format === 'mp3') {
    args.push('-f', 'ba/b', '-x', '--audio-format', 'mp3');
  } else {
    let formatFilter = 'bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b/best';
    if (quality === '1080') formatFilter = 'bv*[height<=?1080]+ba/b[height<=?1080]/bv*+ba/b/best';
    else if (quality === '720') formatFilter = 'bv*[height<=?720]+ba/b[height<=?720]/bv*+ba/b/best';
    else if (quality === '480') formatFilter = 'bv*[height<=?480]+ba/b[height<=?480]/bv*+ba/b/best';
    else if (quality === '360') formatFilter = 'bv*[height<=?360]+ba/b[height<=?360]/bv*+ba/b/best';

    args.push('-f', formatFilter, '--merge-output-format', 'mp4');
  }

  args.push(url as string);

  const child = spawn(ytDlpPath, args);
  child.stdout.pipe(res);

  child.on('error', (err) => {
    console.error('Direct download pipe error:', err);
    if (!res.headersSent) {
      res.status(500).send('Streaming error');
    }
  });

  req.on('close', () => {
    child.kill('SIGKILL');
  });
});

async function startServer() {
  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Media Downloader Server running on http://localhost:${PORT}`);
  });
}

startServer();
