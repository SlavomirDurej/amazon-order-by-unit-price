// Renders thumbnail.html -> ../youtube-thumbnail-1280x720.png (needs Chrome and, for the fonts, the internet).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), dir = mkdtempSync(join(tmpdir(), 'thumb-'));
execFileSync(process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', ['--headless=new', '--disable-gpu', '--hide-scrollbars',
  '--allow-file-access-from-files', `--user-data-dir=${dir}`, '--force-device-scale-factor=1', '--window-size=1280,720', '--virtual-time-budget=6000',
  `--screenshot=${join(here, '..', 'youtube-thumbnail-1280x720.png')}`, pathToFileURL(join(here, 'thumbnail.html')).href], { stdio: 'ignore' });
rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
