#!/bin/bash
# The whole film. Steps can be run one by one, broken runs go on where they stopped.
#   tools/video/build.sh frames [shot,shot|all]   the pictures, JOBS (default 2) browsers at a time; `again` as third word films those shots afresh
#   tools/video/build.sh words                    keys, captions, title and end card as transparent pictures
#   tools/video/build.sh sound                    music from the recordings in SONGS, effects from the game's own synthesiser, by the events of the filmed runs
#   tools/video/build.sh cut                      puts it together: tmp/video/lucid-paws-demo-16x9.mp4
#   tools/video/build.sh all                      everything
# TALL=1 makes the upright film, 1080x1920, in a folder of its own
# W=1920 picture width (640 for a rough cut), Q=med picture quality, CRF=16, OUT=where the film goes, RUN=prefix for browser commands, SONGS=folder with the original mp3s (CREDITS.md)
set -e; cd "$(dirname "$0")/../.."; W=${W:-1920}; Q=${Q:-med}; JOBS=${JOBS:-2}; if [ -n "$TALL" ]; then [ $W = 1920 ] && W=1080; H=$((W * 16 / 9)); D=tmp/video/tall$W; OUT=${OUT:-tmp/video/lucid-paws-demo-9x16.mp4}; TALL=tall; else H=$((W * 9 / 16)); D=tmp/video/$W; OUT=${OUT:-tmp/video/lucid-paws-demo-16x9.mp4}; fi; mkdir -p $D
ids() { node --input-type=module -e "import { SHOTS } from './tools/video/shots.js'; console.log(SHOTS.map(s => s.id + ' ' + Math.round(s.len * 30)).join('\n'))"; }
frames() { local want=${1:-all}; ids | while read -r s n; do [[ $want == all || ,$want, == *,$s,* ]] && echo "$s"; done | xargs -P "$JOBS" -I{} sh -c "$RUN node tools/video/record.cjs {} w=$W q=$Q out=$D $TALL ${2:-} || echo 'FAILED {}'"; }
words() { $RUN node tools/video/overlay.cjs $D $D/words $W - $TALL; }
sound() { mkdir -p $D/sound; python3 -I tools/video/music.py "${SONGS:-tmp/music}" $D/sound/music.wav; $RUN node tools/video/sound.cjs $D $D/sound; }
cut() { local bad=0; : > $D/list.txt; while read -r s n; do for i in $(seq -f %05g 1 "$n"); do f=$D/$s/$i.jpg; [ -f $f ] || { echo "missing $f"; bad=1; break; }; printf "file '%s'\nduration 0.033333333\n" "$s/$i.jpg" >> $D/list.txt; done; done < <(ids); [ $bad = 0 ]
  # sound first: the effects on top of the band (the band ducks a little under them), then loudness for the web: -14 LUFS, true peak under -1
  local L=$(ids | awk '{n += $2} END {printf "%.4f", n / 30}')
  local mix="[0:a]volume=${MUSIC_DB:--4}dB,asplit=1[m];[1:a]volume=${FX_DB:-1}dB,asplit=2[e][k];[m][k]sidechaincompress=threshold=0.05:ratio=2.2:attack=8:release=160:makeup=1[d];[d][e]amix=2:normalize=0,atrim=0:$L,afade=t=out:st=$(echo "$L - .9" | bc):d=0.9,highpass=f=28"
  ffmpeg -v error -y -i $D/sound/music.wav -i $D/sound/effects.wav -filter_complex "$mix[o]" -map "[o]" -ar 48000 $D/sound/mix.wav
  local I=$(ffmpeg -hide_banner -nostats -i $D/sound/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p'); v() { echo "$I" | sed -n "s/.*\"$1\" : \"\(.*\)\".*/\1/p"; }
  local g=$(echo "-14 - ($(v input_i))" | bc)
  for t in 1 2 3; do ffmpeg -v error -y -i $D/sound/mix.wav -af "volume=${g}dB,aresample=192000,alimiter=limit=0.8:attack=3:release=60:level=0,aresample=48000" $D/sound/master.wav; local got=$(ffmpeg -hide_banner -nostats -i $D/sound/master.wav -af ebur128=peak=true -f null - 2>&1 | sed -n 's/^ *I: *\(-[0-9.]*\) LUFS/\1/p' | tail -1); g=$(echo "$g + (-14 - ($got))" | bc); done
  ffmpeg -hide_banner -nostats -i $D/sound/master.wav -af ebur128=peak=true -f null - 2>&1 | grep -E '^ *(I|Peak|LRA):'
  ffmpeg -v error -y -r 30 -f concat -safe 0 -i $D/list.txt -framerate 30 -i $D/words/%05d.png -i $D/sound/master.wav -filter_complex "[0:v]setpts=N/30/TB,scale=$W:$H:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv444p[a];[1:v]setpts=N/30/TB[b];[a][b]overlay=0:0:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a -r 30 -c:v libx264 -preset ${PRESET:-slow} -crf ${CRF:-16} -profile:v high -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -g 60 -c:a aac -b:a 256k -shortest -movflags +faststart "$OUT"
  ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,duration -of csv=p=0 "$OUT"; ls -la "$OUT"; }
case ${1:-all} in frames) frames "$2" "$3";; words) words;; sound) sound;; cut) cut;; all) frames all; words; sound; cut;; *) sed -n 2,10p "$0";; esac
