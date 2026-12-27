# The music of the film: python3 -I tools/video/music.py <the original recording> <out.wav>
# The song of the film, played once from the start: the groove comes in at 8 s, where the film starts to explain the keys, stops for the catnip at 24 s and is back at 30 s.
# One join, at 53.5 s, takes it to its own last notes for the end card. Nothing is laid over it.
import sys, subprocess
src, out = sys.argv[1:3]
af = '[0:a]aresample=48000,asplit[a][b];[a]atrim=0.05:53.55,asetpts=PTS-STARTPTS[x];[b]atrim=58.80:64.6,asetpts=PTS-STARTPTS[y];[x][y]acrossfade=d=0.03:c1=qsin:c2=qsin,volume=3.4dB,apad=whole_dur=59,atrim=0:59[o]'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-filter_complex', af, '-map', '[o]', '-ac', '2', '-c:a', 'pcm_s16le', out], check=True); print(out)
