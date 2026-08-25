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

// Extract Video Info Endpoint
app.post('/api/info', async (req, res) => {
  const { url } = req.body;
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Valid video URL is required' });
  }

  const cleanUrl = url.trim();

  try {
    const ytDlpPath = path.resolve(process.cwd(), 'yt-dlp');
    const args = [
      '--dump-json',
      '--no-playlist',
      '--no-warnings',
      '--js-runtimes', 'node',
      cleanUrl,
    ];

    const child = spawn(ytDlpPath, args);
    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      if (code !== 0) {
        // Check if it's a direct media link
        if (cleanUrl.match(/\.(mp4|webm|mov|mkv|mp3|m4a|wav|ogg)(\?.*)?$/i)) {
          const fileName = path.basename(cleanUrl.split('?')[0]);
          return res.json({
            id: 'direct-media',
            title: fileName || 'Direct Media File',
            thumbnail: '',
            duration: 0,
            duration_string: 'Direct Stream',
            uploader: 'Direct Link',
            extractor: 'direct',
            webpage_url: cleanUrl,
            available_qualities: ['best', '1080', '720', '480', '360'],
            available_audio_bitrates: ['320k', '256k', '192k', '128k'],
          });
        }

        console.error('yt-dlp info error:', stderr);
        return res.status(422).json({
          error: 'Could not extract video details from this link. Please make sure the video is public and accessible.',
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

  const args: string[] = [
    '--no-playlist',
    '--no-warnings',
    '--newline',
    '--progress-template', 'download:[download] %(progress._percent_str)s of %(progress._total_bytes_str|progress._total_bytes_estimate_str)s at %(progress._speed_str)s ETA %(progress._eta_str)s',
    '--js-runtimes', 'node',
    '-o', outTemplate,
  ];

  // Optional start/end time trimming
  if (job.startTime && job.endTime) {
    args.push('--download-sections', `*${job.startTime}-${job.endTime}`);
  } else if (job.startTime) {
    args.push('--download-sections', `*${job.startTime}-inf`);
  } else if (job.endTime) {
    args.push('--download-sections', `*00:00-${job.endTime}`);
  }

  if (job.format === 'mp3') {
    args.push('-x', '--audio-format', 'mp3');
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
    // MP4 video format
    let formatFilter = 'bestvideo+bestaudio/best';
    if (job.quality === '1080') {
      formatFilter = 'bestvideo[height<=1080]+bestaudio/best[height<=1080]/best';
    } else if (job.quality === '720') {
      formatFilter = 'bestvideo[height<=720]+bestaudio/best[height<=720]/best';
    } else if (job.quality === '480') {
      formatFilter = 'bestvideo[height<=480]+bestaudio/best[height<=480]/best';
    } else if (job.quality === '360') {
      formatFilter = 'bestvideo[height<=360]+bestaudio/best[height<=360]/best';
    }

    args.push(
      '-f', formatFilter,
      '--merge-output-format', 'mp4',
      '--recode-video', 'mp4'
    );
  }

  args.push(job.url);

  const child = spawn(ytDlpPath, args);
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
      console.error('Download job failed:', stderr);
      job.status = 'error';
      job.error = stderr.slice(0, 300) || 'Download processing failed.';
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

  const args: string[] = [
    '--no-playlist',
    '--no-warnings',
    '--js-runtimes', 'node',
    '-o', '-',
  ];

  if (format === 'mp3') {
    args.push('-x', '--audio-format', 'mp3');
  } else {
    let formatFilter = 'bestvideo+bestaudio/best';
    if (quality === '1080') formatFilter = 'bestvideo[height<=1080]+bestaudio/best[height<=1080]/best';
    else if (quality === '720') formatFilter = 'bestvideo[height<=720]+bestaudio/best[height<=720]/best';
    else if (quality === '480') formatFilter = 'bestvideo[height<=480]+bestaudio/best[height<=480]/best';
    else if (quality === '360') formatFilter = 'bestvideo[height<=360]+bestaudio/best[height<=360]/best';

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
