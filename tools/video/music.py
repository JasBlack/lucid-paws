# The music of the film: python3 -I tools/video/music.py <folder with the original mp3s> <out.wav>
# One piece, "City Sunshine", played once from one point to the end: no cuts, no second piece, nothing laid over it.
# It runs a semitone fast (90 beats a minute instead of 85), so that three bars last eight seconds. The film starts in its fifth bar: the soft opening lasts until the band
# comes in at 8 s, where the film starts to explain the keys, and the band steps back by itself for the cats and the end card.
import sys, os, subprocess, numpy as np
SR, SPEED, FROM, LEN = 48000, 90 / 85, .037 + 5 * 4 * 60 / 85, 59.0; src, out = sys.argv[1:3]
af = f'atrim=start={FROM - .004:.4f},asetpts=PTS-STARTPTS,asetrate={44100 * SPEED:.0f},aresample={SR},atrim=0:{LEN},afade=t=in:d=0.02,afade=t=out:st=55:d=3.2,volume=-3dB'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(src, 'City Sunshine.mp3'), '-af', 'aresample=44100,' + af, '-ac', '2', '-c:a', 'pcm_s16le', out], check=True); print(out)
