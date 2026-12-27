#!/bin/bash
# The whole film. Steps can be run one by one, broken runs go on where they stopped.
#   tools/video/build.sh frames [shot,shot|all]   the pictures, JOBS (default 2) browsers at a time; `again` as third word films those shots afresh
#   tools/video/build.sh words                    keys, captions, title and end card as transparent pictures
#   tools/video/build.sh sound                    music from the recording in SONG, effects from the game's own synthesiser, by the events of the filmed runs
#   tools/video/build.sh mix                      the sound alone: music and effects, mastered
#   tools/video/build.sh cut                      puts it together: tmp/video/lucid-paws-<cut>-16x9.mp4
#   tools/video/build.sh all                      everything
# CUT=long (default) or short: which of the two films (CUTS in shots.js). `frames` films the shots of both, whole
# TALL=1 makes the upright film, 1080x1920, in a folder of its own
# W=1920 picture width (640 for a rough cut), Q=med picture quality, FRAMES=folder of the pictures, CRF=16, OUT=where the film goes, RUN=prefix for browser commands, SONG=the original recording of the song (CREDITS.md)
export CUT=${CUT:-long}; set -e; cd "$(dirname "$0")/../.."; W=${W:-1920}; Q=${Q:-med}; JOBS=${JOBS:-2}; if [ -n "$TALL" ]; then [ $W = 1920 ] && W=1080; H=$((W * 16 / 9)); D=tmp/video/tall$W; OUT=${OUT:-tmp/video/lucid-paws-$CUT-9x16.mp4}; TALL=tall; else H=$((W * 9 / 16)); D=tmp/video/$W; OUT=${OUT:-tmp/video/lucid-paws-$CUT-16x9.mp4}; fi; D=${FRAMES:-$D}; mkdir -p $D
all() { node --input-type=module -e "import { SHOTS } from './tools/video/shots.js'; console.log(SHOTS.map(s => s.id).join('\n'))"; }
ids() { node --input-type=module -e "import { film, SHOTS } from './tools/video/shots.js'; console.log(film('$CUT').shots.map(s => { const o = Math.round(s.off * 30), n = Math.round(SHOTS.find(q => q.id === s.id).len * 30); return [s.id, Math.min(Math.round(s.len * 30), n - o), o].join(' '); }).join('\n'))"; }   # shot, frames, first frame
song() { node --input-type=module -e "import { film } from './tools/video/shots.js'; console.log(film('$CUT').song.map(p => p.join('-')).join(','))"; }
frames() { local want=${1:-all}; all | while read -r s; do [[ $want == all || ,$want, == *,$s,* ]] && echo "$s"; done | xargs -P "$JOBS" -I{} sh -c "$RUN node tools/video/record.cjs {} w=$W q=$Q out=$D $TALL ${2:-} || echo 'FAILED {}'"; }
words() { $RUN node tools/video/overlay.cjs $D $D/words-$CUT $W - $TALL; }
sound() { mkdir -p $D/sound-$CUT; python3 -I tools/video/music.py "${SONG:-tmp/music/song.mp3}" $D/sound-$CUT/music.wav "$(song)"; $RUN node tools/video/sound.cjs $D $D/sound-$CUT; }
mix() { # the effects quietly under the music, then loudness for the web: -14 LUFS, true peak under -1
local L=$(ids | awk '{n += $2} END {printf "%.4f", n / 30}')
  local mix="[0:a]volume=${MUSIC_DB:-0}dB[m];[1:a]volume=${FX_DB:--4}dB[e];[m][e]amix=2:normalize=0,atrim=0:$L,afade=t=out:st=$(echo "$L - .9" | bc):d=0.9,highpass=f=28"
  ffmpeg -v error -y -i $D/sound-$CUT/music.wav -i $D/sound-$CUT/effects.wav -filter_complex "$mix[o]" -map "[o]" -ar 48000 $D/sound-$CUT/mix.wav
  local I=$(ffmpeg -hide_banner -nostats -i $D/sound-$CUT/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p'); v() { echo "$I" | sed -n "s/.*\"$1\" : \"\(.*\)\".*/\1/p"; }
  local g=$(echo "-14 - ($(v input_i))" | bc)
  for t in 1 2 3; do ffmpeg -v error -y -i $D/sound-$CUT/mix.wav -af "volume=${g}dB,aresample=192000,alimiter=limit=0.8:attack=3:release=60:level=0,aresample=48000" $D/sound-$CUT/master.wav; local got=$(ffmpeg -hide_banner -nostats -i $D/sound-$CUT/master.wav -af ebur128=peak=true -f null - 2>&1 | sed -n 's/^ *I: *\(-[0-9.]*\) LUFS/\1/p' | tail -1); g=$(echo "$g + (-14 - ($got))" | bc); done
  ffmpeg -hide_banner -nostats -i $D/sound-$CUT/master.wav -af ebur128=peak=true -f null - 2>&1 | grep -E '^ *(I|Peak|LRA):'; }
cut() { mix; local bad=0; : > $D/list-$CUT.txt; while read -r s n o; do for i in $(seq -f %05g $((o + 1)) $((o + n))); do f=$D/$s/$i.jpg; [ -f $f ] || { echo "missing $f"; bad=1; break; }; printf "file '%s'\nduration 0.033333333\n" "$s/$i.jpg" >> $D/list-$CUT.txt; done; done < <(ids); [ $bad = 0 ]
  ffmpeg -v error -y -r 30 -f concat -safe 0 -i $D/list-$CUT.txt -framerate 30 -i $D/words-$CUT/%05d.png -i $D/sound-$CUT/master.wav -filter_complex "[0:v]setpts=N/30/TB,scale=$W:$H:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv444p[a];[1:v]setpts=N/30/TB[b];[a][b]overlay=0:0:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a -r 30 -c:v libx264 -preset ${PRESET:-slow} -crf ${CRF:-16} -profile:v high -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -g 60 -c:a aac -b:a 256k -shortest -movflags +faststart "$OUT"
  ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,duration -of csv=p=0 "$OUT"; ls -la "$OUT"; }
case ${1:-all} in frames) frames "$2" "$3";; words) words;; sound) sound;; mix) mix;; cut) cut;; all) frames all; words; sound; cut;; *) sed -n 2,10p "$0";; esac
