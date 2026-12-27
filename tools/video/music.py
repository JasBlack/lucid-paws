# The music of a film: python3 -I tools/video/music.py <the original recording> <out.wav> <from-to,from-to,..>
# The parts of the song one after the other, with joins of 30 ms on the beat. Which parts, and why there: CUTS in shots.js. Nothing is laid over it.
import sys, subprocess
src, out, parts = sys.argv[1:4]
P = [tuple(map(float, p.split('-'))) for p in parts.split(',')]; n = len(P); total = sum(b - a for a, b in P)
f = f'[0:a]aresample=48000,asplit={n}' + ''.join(f'[i{k}]' for k in range(n)) + ';' + ''.join(f'[i{k}]atrim={a}:{b + (.03 if k < n - 1 else 0)},asetpts=PTS-STARTPTS[p{k}];' for k, (a, b) in enumerate(P)); last = 'p0'
for k in range(1, n): f += f'[{last}][p{k}]acrossfade=d=0.03:c1=qsin:c2=qsin[x{k}];'; last = f'x{k}'
f += f'[{last}]afade=t=in:d=0.03,volume=3.4dB,apad=whole_dur={total + 1:.2f}[o]'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-filter_complex', f, '-map', '[o]', '-ac', '2', '-c:a', 'pcm_s16le', out], check=True); print(out, round(total, 2), 's')
