"""Mixes voice, music and effects under the picture: ../unit-price-sorter-explainer.mp4"""
import json, subprocess, pathlib, sys
S = pathlib.Path(__file__).parent; A = S / 'audio'; T = A / 'takes'; B = S.parent / 'build'
total = json.loads((S / 'timing.js').read_text(encoding='utf-8').split('=', 1)[1].rstrip(';\n'))['total']
MUSIC_AT = -.45  # so the bass comes in as the browser window lands
# effect: (take, peak the sample is brought to in dB, seconds from sample start to its hit)
FX = {'pop': ('pop3', -17, None), 'click': ('click3', -12, None), 'whoosh': ('whoosh3', -19, .30), 'typing': ('typing4', -17, 0),
      'shuffle': ('shuffle2', -15, 0), 'chime': ('chime3', -17, None), 'thud': ('thud2', -17, None)}
def probe(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '48000', '-'], capture_output=True).stdout
    import array; a = array.array('f', raw); pk = max(map(abs, a)); on = next(i for i, x in enumerate(a) if abs(x) > pk * .1) / 48000
    import math; return 20 * math.log10(pk), on
info = {k: probe(T / f'{v[0]}.mp3') for k, v in FX.items()}
fx = json.load(open(B / 'sfx.json'))
inp, fc, labels = [], [], []
inp += ['-i', A / 'voice.wav', '-i', T / 'music-B.mp3']
for i, k in enumerate(FX): inp += ['-i', T / f'{FX[k][0]}.mp3']
idx = {k: i + 2 for i, k in enumerate(FX)}
for k in FX:
    use = [e for e in fx if e['name'] == k]
    fc.append(f'[{idx[k]}:a]aresample=48000,aformat=channel_layouts=stereo,asplit={len(use)}' + ''.join(f'[{k}{j}]' for j in range(len(use))))
    for j, e in enumerate(use):
        pk, on = info[k]; lead = FX[k][2] if FX[k][2] is not None else on
        at = max(0, e['t'] - lead + (.12 if k == 'whoosh' else 0)); gain = FX[k][1] - pk + e['gain']
        fc.append(f'[{k}{j}]volume={gain:.1f}dB,adelay={round(at*1000)}:all=1[{k}{j}o]'); labels.append(f'[{k}{j}o]')
fc.append(''.join(labels) + f'amix=inputs={len(labels)}:normalize=0,highpass=f=70,apad=whole_dur={total}[fx]')
fc.append('[0:a]highpass=f=75,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=140:makeup=1.6,volume=3dB,asplit[vo][key]')
fc.append(rf'[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim=start={-MUSIC_AT},asetpts=PTS-STARTPTS,equalizer=f=2200:t=q:w=0.9:g=-3.5,volume=exp(if(lt(t\,33.8)\,-7.5\,-11)*0.11512925):eval=frame,afade=t=in:d=0.5,afade=t=out:st={total-1.4:.2f}:d=1.4,apad=whole_dur={total}[mu]')
fc.append('[mu][key]sidechaincompress=threshold=0.03:ratio=3.5:attack=60:release=450[duck]')
fc.append(f'[vo][duck][fx]amix=inputs=3:normalize=0,atrim=0:{total}[mix]')
B.mkdir(exist_ok=True)
def run(extra, out, cap=False): return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', *map(str, inp), '-filter_complex', ';'.join(fc) + extra, '-map', '[o]', *out], capture_output=True, text=True, encoding='utf-8')
r = run(';[mix]loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json[o]', ['-f', 'null', '-'])
if r.returncode: sys.exit(r.stderr[-1500:])
m = json.loads(r.stderr[r.stderr.rindex('{'):r.stderr.rindex('}') + 1]); print('before:', m['input_i'], 'LUFS, peak', m['input_tp'])
r = run(f";[mix]volume={-14 - float(m['input_i']):.2f}dB,alimiter=limit=0.80:attack=4:release=60:level=0,aresample=48000[o]", ['-ar', '48000', B / 'mix.wav'])
if r.returncode: sys.exit(r.stderr[-1500:])
if '--audio' not in sys.argv:
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', B / 'picture.mp4', '-i', B / 'mix.wav', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', '-shortest', S.parent / 'unit-price-sorter-explainer.mp4'], check=True)
