# The music of the film: python3 -I tools/video/music.py <folder with the original mp3s> <out.wav>
# "A Good Bass for Gambling" runs at 120 beats a minute, so every whole second of the film is a beat and every second one a bar. The film gets its opening, its fullest part and its own ending;
# the catnip gets "Infinite Wonder", under which the band drifts away into an echo.
import sys, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt
SR = 48000; src, out = sys.argv[1:3]
def ff(*a, **k): return subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True, capture_output=True, **k).stdout
def track(n): return np.frombuffer(ff('-i', os.path.join(src, n + '.mp3'), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'), np.float32).reshape(-1, 2).astype(np.float64)
BAND, WONDER, FIRST, BAR = track('A Good Bass for Gambling'), track('Infinite Wonder'), .035, 4 * 60 / 120.04
LEN = 59.0; y = np.zeros((int(LEN * SR), 2))
def put(x, at, frm, dur, fi, fo, g=1.0):   # x from second frm, dur long, at second at; fades of fi and fo seconds
  a, n = int(frm * SR), int(dur * SR); s = x[a:a + n].copy() * g; n = len(s); i, o = int(fi * SR), int(fo * SR)
  if i: s[:i] *= np.sin(np.linspace(0, np.pi / 2, i))[:, None]
  if o: s[-o:] *= np.cos(np.linspace(0, np.pi / 2, o))[:, None]
  p = int(at * SR); s = s[:max(0, len(y) - p)]; y[p:p + len(s)] += s; return s
bar = lambda n: FIRST + n * BAR
E = .012                                                                       # a hair before the beat, so that no attack is cut
put(BAND, 0, bar(1), 24, .004, .02)                                           # 0 to 24: hello, and how to play (the band comes in with its second bar)
last = BAND[int((bar(13) - .5) * SR):int(bar(13) * SR)].copy(); last *= np.sin(np.linspace(0, np.pi, len(last)))[:, None]; lp = butter(2, 1800, fs=SR, output='sos')
for k in range(1, 7): last = sosfilt(lp, last, axis=0) * .62; p = int((23.5 + k * .5) * SR); y[p:p + len(last)] += last[:, ::-1] if k % 2 else last   # the last beat goes round and round, darker each time
rms = lambda x: np.sqrt((x ** 2).mean()); w = WONDER[int(40 * SR):int(47 * SR)]; put(WONDER, 24 - E, 40, 6.25, .25, .5, .85 * rms(BAND[int(8 * SR):int(24 * SR)]) / rms(w))   # 24 to 30: catnip
put(BAND, 30 - E, bar(40) - E, 20 + E, E, .02)                                 # 30 to 50: the places, the band at its fullest
put(BAND, 50 - E, bar(71) - E, 9, E, .3)                                       # 50 to the end: the piece's own ending
y *= .8 / np.abs(y).max(); ff('-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s16le', out, input=y.astype(np.float32).tobytes()); print(out, f'{len(y) / SR:.1f} s')
