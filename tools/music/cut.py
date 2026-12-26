# Cuts the recorded tracks into seamless loops for the game: python3 -I tools/music/cut.py <folder with the original mp3s> <out folder> [name...]
# For each track it looks for two places that sound alike, a loop's length apart, lines them up to the sample and fades one into the other.
# The file holds the loop plus a second of it on either side, so that the seam of the mp3 itself is never heard: loop from PAD to PAD + length.
# Needs ffmpeg, numpy and scipy. Prints one line of json per track: length of the loop, how alike the seam is, key and tempo.
import sys, json, subprocess, os, tempfile, numpy as np
from scipy.signal import stft
SR, PAD, LUFS = 44100, 1.0, -17
#        title of the original                shortest, longest loop, earliest and latest start in seconds
TRACKS = {
  'golden':   ('Hold on a Sec', 60, 112, 0, 24),
  'market':   ('A Good Bass for Gambling', 60, 118, 0, 30),
  'harbour':  ('Sunday Dub', 60, 118, 0, 40),
  'tower':    ('3 am West End', 70, 120, 14, 90),
  'snow':     ('Kalimba Relaxation Music', 60, 120, 8, 90),
  'domes':    ('Bass Meant Jazz', 60, 120, 0, 60),
  'night':    ('Study and Relax', 60, 120, 0, 60),
  'balloons': ('City Sunshine', 60, 120, 4, 50),
  'tram':     ('Martini Sunset', 60, 120, 0, 40),
  'dream':    ('Soundtrack From the Starcourt Mall', 60, 120, 0, 60),
  'bigred':   ('Funkeriffic', 60, 118, 0, 60),
  'endless':  ('Downtown Boogie', 60, 112, 2, 30),
  'trip':     ('Infinite Wonder', 50, 100, 2, 60),
  'chase':    ('Patron Saint of Heists', 45, 90, 0, 60),
}
N = 'C C# D D# E F F# G G# A A# B'.split()
MA = np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]); MI = np.array([6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
def ff(*a, **k): return subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True, capture_output=True, **k).stdout
def cut(name, src, out):
  title, lo, hi, s0, s1 = TRACKS[name]; f = os.path.join(src, title + '.mp3'); x = np.frombuffer(ff('-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'), np.float32).reshape(-1, 2).astype(np.float64)
  m = x.mean(1); H = 1024; fr, t, Z = stft(m, SR, nperseg=4096, noverlap=4096 - H); S = np.abs(Z); dt = H / SR
  # what a listener compares: the notes, the colour, and where the hits fall
  b = np.unique(np.round(np.geomspace(4, 1200, 72)).astype(int)); F = np.log1p(np.array([S[a:c].mean(0) for a, c in zip(b[:-1], b[1:])]) / S.mean() * 4); on = np.maximum(np.diff(F, axis=1, prepend=F[:, :1]), 0) * 2.5; X = np.vstack([F - F.mean(1, keepdims=True), on - on.mean(1, keepdims=True)]).T
  w = int(3.2 / dt); W = X.shape[0]; best = []
  for L in range(int(lo / dt), int(hi / dt)):
    a, c = X[:W - L], X[L:]; num = np.cumsum((a * c).sum(1)); na = np.cumsum((a * a).sum(1)); nc = np.cumsum((c * c).sum(1)); i0, i1 = max(w, int(s0 / dt)), min(int(s1 / dt), len(num) - w - 1)
    if i1 <= i0: continue
    i = np.arange(i0, i1); q = (num[i + w] - num[i - w]) / np.sqrt((na[i + w] - na[i - w]) * (nc[i + w] - nc[i - w]) + 1e-9); k = int(q.argmax()); best.append((q[k] + .0004 * L * dt, q[k], i0 + k, L))
  _, q, i, L = max(best); s, L = i * H, L * H
  # to the sample
  R = 2205; r = m[s - R * 2:s + R * 2]; cs = [np.dot(r, m[s + L + d - R * 2:s + L + d + R * 2]) / (np.linalg.norm(m[s + L + d - R * 2:s + L + d + R * 2]) + 1e-9) for d in range(-R, R)]; d = int(np.argmax(cs)) - R; L += d; wave = cs[d + R] / (np.linalg.norm(r) + 1e-9)
  f2 = int(SR * (.03 if wave > .9 else .35 if q > .5 else 2.5)); body = x[s:s + L].copy(); u = np.linspace(0, 1, f2)[:, None]; g = (u, 1 - u) if wave > .9 else (np.sin(u * np.pi / 2), np.cos(u * np.pi / 2)); body[-f2:] = x[s + L - f2:s + L] * g[1] + x[s - f2:s] * g[0]
  p = int(PAD * SR); y = np.vstack([body[-p:], body, body[:p]]); wav = os.path.join(tempfile.mkdtemp(), 'a.f32'); y.astype(np.float32).tofile(wav); raw = ['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', wav]
  j = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *raw, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary')[-1]; I = float(j.split('I:')[1].split()[0]); pk = float(j.split('Peak:')[1].split()[0]); gain = min(LUFS - I, -1.2 - pk)
  ff(*raw, '-af', f'volume={gain:.2f}dB', '-c:a', 'libmp3lame', '-b:a', '112k', '-map_metadata', '-1', os.path.join(out, name + '.mp3'))
  ch = np.zeros(12)
  for n, h in enumerate(fr):
    if 60 < h < 1800: ch[int(round(12 * np.log2(h / 261.63))) % 12] += np.sqrt(S[n]).mean()
  key = sorted(((np.corrcoef(np.roll(M, n), ch)[0, 1], N[n] + z) for n in range(12) for M, z in ((MA, ''), (MI, 'm'))), reverse=True)[:3]
  o = on.sum(0); o -= o.mean(); ac = np.correlate(o, o, 'full')[len(o) - 1:]; lag = np.arange(1, len(ac)); bpm = 60 / (lag * dt); ok = (bpm > 60) & (bpm < 180); B = bpm[ok][np.argmax(ac[1:][ok] * np.exp(-.5 * (np.log2(bpm[ok] / 100) / .7) ** 2))]
  print(json.dumps({'name': name, 'title': title, 'start': round(s / SR, 3), 'len': round(L / SR, 4), 'alike': round(float(q), 3), 'wave': round(float(wave), 3), 'gain': round(gain, 1), 'lufs': round(I + gain, 1), 'key': [f'{k} {c:.2f}' for c, k in key], 'bpm': round(float(B), 1), 'kB': os.path.getsize(os.path.join(out, name + '.mp3')) // 1024}), flush=True)
if __name__ == '__main__':
  src, out, *only = sys.argv[1:]; os.makedirs(out, exist_ok=True)
  for n in only or TRACKS: cut(n, src, out)
