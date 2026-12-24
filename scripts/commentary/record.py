"""Records the commentary clips with Kokoro (Apache 2.0), an open text-to-speech model that runs offline.
Usage: pip install kokoro-onnx soundfile; record.py clips.json MODEL.onnx VOICES.bin WORKDIR OUTDIR
Finished clips are kept in WORKDIR, so an interrupted run carries on where it stopped."""
import sys, os, re, json, hashlib, subprocess
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
src, model, voices, work, out = sys.argv[1:6]
VOICE, LANG, RATE = 'bm_george', 'en-gb', 24000
os.makedirs(work, exist_ok=True); os.makedirs(out, exist_ok=True)
data = json.load(open(src)); clips, sets = data['clips'], data['sets']
say = dict(l.split(None, 1) for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pronounce.txt'), encoding='utf8').read().strip().split('\n'))
k = Kokoro(model, voices)
words = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
def number(m):
    n = int(m[0]); return words[n] if n < 20 else 'twenty thirty forty fifty sixty seventy eighty ninety'.split()[n // 10 - 2] + ('-' + words[n % 10] if n % 10 else '')
def phonemes(text):
    text = re.sub(r'\d+', number, text); text = re.sub(r'(crore) (\w+)', r'\1, \2', text); parts = []; run = ''
    for tok in re.findall(r"[\w'’-]+|[^\w\s]|\s+", text):
        if tok in say:
            if run.strip(): parts.append(k.tokenizer.phonemize(run.strip(), lang=LANG))
            parts.append(say[tok].strip()); run = ''
        elif not tok.strip(): run += tok
        elif re.match(r'[.,!?]', tok):
            if run.strip(): parts.append(k.tokenizer.phonemize(run.strip(), lang=LANG)); run = ''
            if parts: parts[-1] = parts[-1].rstrip('.,!? ') + tok
        else: run += tok
    if run.strip(): parts.append(k.tokenizer.phonemize(run.strip(), lang=LANG))
    return ' '.join(p.strip() for p in parts)
path = lambda i: os.path.join(work, hashlib.sha1((i + clips[i]).encode()).hexdigest() + '.wav')
for n, i in enumerate(clips):
    if os.path.exists(path(i)): continue
    a, r = k.create(phonemes(clips[i]), voice=VOICE, speed=1.06, lang=LANG, is_phonemes=True); assert r == RATE
    loud = np.where(np.abs(a) > 0.012)[0]; a = a[max(0, loud[0] - 500):loud[-1] + 1500]; a = a / np.abs(a).max() * 0.85; a[-600:] *= np.linspace(1, 0, 600)
    sf.write(path(i), a, RATE)
    if n % 50 == 0: print(n, len(clips), flush=True)
groups = {}
for i in clips: groups.setdefault(sets.get(i, 'common'), []).append(i)
index = {}; h = hashlib.sha1()
for g, ids in groups.items():
    t, buf, gap = 0, [], np.zeros(int(RATE * 0.25), 'float32')
    for i in ids:
        a, _ = sf.read(path(i), dtype='float32'); buf += [gap, a]; t += len(gap); index[i] = [g, round(t / RATE, 3), round(len(a) / RATE, 3)]; t += len(a)
    wav = os.path.join(work, g + '-all.wav'); sf.write(wav, np.concatenate(buf + [gap]), RATE)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '40k', '-ac', '1', os.path.join(out, g + '.mp3')], check=True); h.update(open(os.path.join(out, g + '.mp3'), 'rb').read())
json.dump({'v': h.hexdigest()[:10], 'files': list(groups), 'clips': index}, open(os.path.join(out, 'index.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
print('done', len(index), 'clips', len(groups), 'files')
