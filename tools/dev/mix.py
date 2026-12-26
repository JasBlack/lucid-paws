# python3 -I tools/dev/mix.py <outDir> [other outDir to compare]: loudness (BS.1770), true peak, balance, clicks, DC of what mix.mjs rendered
import sys, json, glob, os, subprocess, numpy as np
from scipy.signal import lfilter, resample_poly, butter, sosfilt
SR = 48000
def K(x):
    x = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=0)
    return lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], x, axis=0)
db = lambda p: -0.691 + 10 * np.log10(np.maximum(p, 1e-12))
def blocks(x, w, hop):
    p = (K(x) ** 2).sum(axis=1); c = np.concatenate([[0], np.cumsum(p)]); w = int(w * SR); hop = int(hop * SR); i = np.arange(0, max(1, len(x) - w + 1), hop); return (c[np.minimum(i + w, len(x))] - c[i]) / w
def integrated(x):
    b = blocks(x, .4, .1); g = b[db(b) > -70]
    if not len(g): return -99
    g = g[db(g) > db(g.mean()) - 10]; return float(db(g.mean()))
mom = lambda x: float(db(blocks(np.vstack([np.zeros((SR // 5, 2)), x, np.zeros((SR // 2, 2))]), .4, .02)).max())
short = lambda x: float(db(blocks(x, 3, .1)).max())
tp = lambda x: float(20 * np.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max() + 1e-9))
def bands(x):
    m = np.fft.rfft(x.mean(axis=1) + 1e-9); p = np.abs(m) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); t = p[(f > 30)].sum(); return [10 * np.log10(p[(f >= a) & (f < b)].sum() / t + 1e-9) for a, b in ((30, 120), (120, 500), (500, 2000), (2000, 5000), (5000, 20000))]
def click(x):  # the biggest jump from one sample to the next in the first and last 4 ms, against the peak
    n = SR * 4 // 1000; pk = np.abs(x).max() + 1e-9; nz = np.nonzero(np.abs(x).max(axis=1) > pk * 1e-3)[0]
    if not len(nz): return 0, 0
    a, z = nz[0], nz[-1]; d = lambda s: float(np.abs(np.diff(s, axis=0)).max() / pk) if len(s) > 1 else 0
    return d(x[max(0, a - 2):a + n // 4]), d(x[max(0, z - n):z + 2])
def load(p): return np.fromfile(p, np.float32).reshape(-1, 2).astype(np.float64)
def measure(d):
    R = {}
    for q in sorted(glob.glob(d + '/sfx*.json')):
        x = load(q.replace('.json', '.f32'))
        for l, t, n in json.load(open(q)): y = x[int((t - .02) * SR):int((t + n + .2) * SR)]; a, z = click(y); R[l] = dict(kind='sfx', lufs=mom(y), tp=tp(y), b=bands(y), on=a, off=z, dc=float(np.abs(y.mean(axis=0)).max()))
    for q in sorted(glob.glob(d + '/*.f32')):
        n = os.path.basename(q)[:-4]
        if n.startswith('sfx'): continue
        x = load(q); y = x[int((8 if n.startswith('chase') else 5) * SR):] if n[:4] not in ('busy', 'chai') else x; R[n] = dict(kind=n.split('-')[0], lufs=integrated(y), tp=tp(x), b=bands(y), short=short(y), dc=float(np.abs(y.mean(axis=0)).max()), step=float(np.abs(np.diff(x, axis=0)).max()))
    return R
if __name__ == '__main__':
    A = measure(sys.argv[1]); B = measure(sys.argv[2]) if len(sys.argv) > 2 else None
    print('name                loud LUFS  peak dBTP | <120 -500  -2k  -5k  -20k dB of the whole | start/end jump, DC, 3 s max' + ('   || then: loud peak -5k' if B else ''))
    for k, r in A.items():
        e = f"{r['on']:.2f}/{r['off']:.2f}" if 'on' in r else f"3s {r['short']:.1f}"
        print(f"{k:20s}{r['lufs']:7.1f}{r['tp']:10.1f}   | " + ' '.join(f'{v:5.1f}' for v in r['b']) + f" | {e} {r['dc']:.4f}" + (f"   || {B[k]['lufs']:6.1f} {B[k]['tp']:6.1f} {B[k]['b'][3]:6.1f}" if B and k in B else ''))
