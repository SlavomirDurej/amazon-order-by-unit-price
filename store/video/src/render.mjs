// Renders film.html frame by frame with headless Chrome and pipes it to ffmpeg.
//   node render.mjs still 3.2 12.5 ...   PNG stills into --out dir (default ./stills)
//   node render.mjs video [from to ...]   silent picture track -> build/picture.mp4 + build/sfx.json;
//                                         with times (seconds), only redraws the 3 s chunks they touch
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const FPS = 60, WORKERS = +process.env.WORKERS || 16;

async function open(scale) {
  const dir = mkdtempSync(join(tmpdir(), 'film-'));
  const p = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--hide-scrollbars', '--no-first-run', '--allow-file-access-from-files', '--disable-background-timer-throttling', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const port = await new Promise((ok, no) => { let s = ''; p.stderr.on('data', (d) => { s += d; const m = s.match(/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); }); setTimeout(() => no(new Error('Chrome did not start')), 20000); });
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let n = 0; const wait = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)(m); wait.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') console.error('PAGE ERROR', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
  const send = (method, params = {}) => new Promise((ok) => { wait.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: scale, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(join(here, 'film.html')).href });
  const ev = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
  for (let i = 0; !(await ev('!!window.ready')); i++) { if (i > 100) throw new Error('page not ready'); await new Promise((r) => setTimeout(r, 100)); }
  await ev('window.ready');
  const shot = async (t, format) => { await ev(`window.seek(${t})`); return Buffer.from((await send('Page.captureScreenshot', { format, ...(format === 'jpeg' ? { quality: 96 } : {}) })).result.data, 'base64'); };
  return { ev, shot, close: async () => { ws.close(); p.kill(); await new Promise((r) => setTimeout(r, 400)); try { rmSync(dir, { recursive: true, force: true }); } catch {} } };
}

const [mode, ...rest] = process.argv.slice(2);
if (mode === 'still') {
  const oi = rest.indexOf('--out'), out = oi >= 0 ? rest.splice(oi, 2)[1] : join(here, 'stills'); mkdirSync(out, { recursive: true });
  const ts = rest.map(Number), k = Math.min(6, ts.length);
  await Promise.all(Array.from({ length: k }, async (_, w) => { const b = await open(1); for (let i = w; i < ts.length; i += k) writeFileSync(join(out, `t${ts[i].toFixed(2).padStart(5, '0')}.png`), await b.shot(ts[i], 'png')); await b.close(); }));
} else {
  const build = join(here, '..', 'build'); mkdirSync(build, { recursive: true });
  const probe = await open(1); const total = await probe.ev('TIMING.total');
  writeFileSync(join(build, 'sfx.json'), JSON.stringify(await probe.ev('SFX'))); await probe.close();
  const frames = Math.round(total * FPS), CH = 180, jobs = []; for (let a = 0; a < frames; a += CH) jobs.push([a, Math.min(a + CH, frames)]);
  const parts = jobs.map((_, i) => join(build, `p${String(i).padStart(3, '0')}.mp4`)); const ranges = []; for (let i = 0; i + 1 < rest.length; i += 2) ranges.push([+rest[i] * FPS, +rest[i + 1] * FPS]);
  const todo = jobs.map((_, i) => i).filter((i) => !ranges.length || !existsSync(parts[i]) || ranges.some(([a, z]) => a < jobs[i][1] && z >= jobs[i][0]));
  let next = 0, done = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(WORKERS, todo.length) }, async () => {
    const b = await open(2);
    while (next < todo.length) {
      const j = todo[next++], [a, z] = jobs[j];
      // drawn at 2x and scaled down: smooth edges and sub-pixel motion
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=1920:1080:flags=lanczos:in_color_matrix=bt601:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '13', '-g', '60', '-bf', '2', '-threads', '3', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', parts[j]].map(String), { stdio: ['pipe', 'inherit', 'inherit'] });
      const end = new Promise((ok, no) => ff.on('close', (c) => (c ? no(new Error('ffmpeg ' + c)) : ok())));
      for (let f = a; f < z; f++) { if (!ff.stdin.write(await b.shot(f / FPS, 'jpeg'))) await new Promise((r) => ff.stdin.once('drain', r)); }
      ff.stdin.end(); await end; done += z - a; console.log(`${done}/${todo.reduce((s, i) => s + jobs[i][1] - jobs[i][0], 0)} frames, ${Math.round((Date.now() - t0) / 1000)}s`);
    }
    await b.close();
  }));
  writeFileSync(join(build, 'parts.txt'), parts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(build, 'parts.txt'), '-c', 'copy', join(build, 'picture.mp4')]);
  rmSync(join(build, 'parts.txt'));
}
process.exit(0);
