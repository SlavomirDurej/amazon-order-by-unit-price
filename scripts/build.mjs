// Packages the extension (manifest.json, icons/, src/) into dist/<name>-<version>.zip for the Chrome Web Store
// (or for drag-and-drop install). Uses the tar that ships with Windows 10+ (bsdtar),
// which can write zip files; no npm dependencies.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const out = join(root, 'dist', `amazon-sort-by-unit-price-${manifest.version}.zip`);

mkdirSync(join(root, 'dist'), { recursive: true });
if (existsSync(out)) rmSync(out);

const sysTar = 'C:\\Windows\\System32\\tar.exe';
const tar = process.platform === 'win32' && existsSync(sysTar) ? sysTar : 'tar';
const args = process.platform === 'win32' || tar === sysTar
  ? ['-a', '-c', '-f', out, 'manifest.json', 'icons', 'src']
  : ['--format=zip', '-c', '-f', out, 'manifest.json', 'icons', 'src'];

execFileSync(tar, args, { cwd: root, stdio: 'inherit' });
console.log('Built ' + out);
