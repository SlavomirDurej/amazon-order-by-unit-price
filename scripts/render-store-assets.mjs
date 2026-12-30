// Renders Chrome Web Store assets with headless Chrome (or Edge):
//   icons/icon{16,32,48,128}.png      from store/src/icon.svg  (needs Python + Pillow for resizing)
//   store/screenshots/screenshot-{1..4}.png   1280x800
//   store/promo/small-promo-440x280.png
// Usage: npm run assets   (set CHROME_PATH to override the browser)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const candidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const browser = candidates.find((p) => existsSync(p));
if (!browser) throw new Error('No Chrome/Edge found; set CHROME_PATH');

function shoot(page, query, out, w, h, transparent = false) {
  mkdirSync(dirname(out), { recursive: true });
  const url = pathToFileURL(join(root, 'store', 'src', page)).href + (query ? '?' + query : '');
  const args = [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${w},${h}`, '--virtual-time-budget=3000', `--screenshot=${out}`,
  ];
  if (transparent) args.push('--default-background-color=00000000');
  execFileSync(browser, [...args, url], { stdio: 'ignore' });
  console.log('  ' + out.slice(root.length + 1));
}

console.log('Icons');
const big = join(root, 'store', 'src', 'icon-512.png');
shoot('icon-render.html', '', big, 512, 512, true);
execFileSync('python', ['-c', `
from PIL import Image
import sys
src = Image.open(sys.argv[1]).convert('RGBA')
out = sys.argv[2]
src.resize((128, 128), Image.LANCZOS).save(out + '/icon128.png')
inner = src.crop((64, 64, 448, 448))  # drop the 16px store padding for small sizes
for s in (16, 32, 48):
    inner.resize((s, s), Image.LANCZOS).save(out + '/icon%d.png' % s)
`, big, join(root, 'icons')], { stdio: 'inherit' });
console.log('  icons/icon{16,32,48,128}.png');

console.log('Screenshots');
for (const n of [1, 2, 3, 4]) shoot('screenshot.html', 'shot=' + n, join(root, 'store', 'screenshots', `screenshot-${n}.png`), 1280, 800);

console.log('Promo tile');
shoot('promo.html', '', join(root, 'store', 'promo', 'small-promo-440x280.png'), 440, 280);
