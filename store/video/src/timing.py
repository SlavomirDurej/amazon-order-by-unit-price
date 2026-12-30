"""Cuts the voiceover at its natural pauses, adds breathing room, and writes the
film's clock: audio/voice.wav, timing.js (word times for the animation) and captions."""
import json, subprocess, pathlib
A = pathlib.Path(__file__).parent / 'audio'
# (id, start, end in the raw take, extra silence before it)
SEGS = [('hook', 0, 8.88, .9), ('look', 8.88, 20.02, .35), ('problem', 20.02, 27.19, .45), ('reveal', 27.19, 31.43, .5),
        ('search', 31.43, 38.28, .9), ('sorted', 38.28, 41.36, .9), ('badges', 41.36, 48.72, .5), ('maths', 48.72, 54.29, .7),
        ('hover', 54.29, 56.81, .3), ('coffee', 56.81, 62.89, 1.9), ('grey', 62.89, 66.81, .3), ('private', 66.81, 70.95, .8),
        ('cta', 70.95, 76.24, .6)]
TAIL = 3.8
words = json.load(open(A / 'words.json', encoding='utf-8'))
t, segs, out, parts = 0, {}, [], []
for i, (name, a, b, gap) in enumerate(SEGS):
    t += gap; off = t - a
    segs[name] = [round(t, 3), round(t + b - a, 3)]
    out += [[w, round(s + off, 3), round(e + off, 3), name] for w, s, e in words if a <= s + .02 < b]
    parts.append(f'[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={b-a-.012:.3f}:d=0.012,adelay={round(t*1000)}|{round(t*1000)}[s{i}]')
    t += b - a
total = round(t + TAIL, 2)
assert len(out) == len(words)
fc = ';'.join(parts) + ';' + ''.join(f'[s{i}]' for i in range(len(SEGS))) + f'amix=inputs={len(SEGS)}:normalize=0,apad=whole_dur={total}[o]'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', A / 'takes/voice-B.mp3', '-filter_complex', fc.replace('atrim', 'aresample=48000,aformat=channel_layouts=stereo,atrim'), '-map', '[o]', '-ar', '48000', A / 'voice.wav'], check=True)
(A.parent / 'timing.js').write_text('window.TIMING = ' + json.dumps({'total': total, 'segs': segs, 'words': out}, ensure_ascii=False) + ';\n', encoding='utf-8')

# Captions: break at sentence ends, or at commas/length.
cues, cur = [], []
for w in out:
    cur.append(w); text = ' '.join(x[0] for x in cur)
    if w[0][-1] in '.?!' or (len(text) > 44 and w[0][-1] == ','):
        cues.append(cur); cur = []
f = lambda s: f'{int(s//3600):02}:{int(s//60)%60:02}:{int(s)%60:02},{int(s*1000)%1000:03}'
srt = ''
for i, c in enumerate(cues):
    end = min(c[-1][2] + .25, cues[i+1][0][1] - .02) if i + 1 < len(cues) else c[-1][2] + .6
    srt += f'{i+1}\n{f(c[0][1])} --> {f(end)}\n' + ' '.join(x[0] for x in c) + '\n\n'
(A.parent.parent / 'unit-price-sorter-explainer.srt').write_text(srt, encoding='utf-8')
print(total, json.dumps(segs)); print(srt[:900])
