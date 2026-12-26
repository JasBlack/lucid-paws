#!/bin/bash
# all headless checks of one level: domes-run.sh domes|harbour
cd "$(dirname "$0")/../.."; export NODE_NO_WARNINGS=1
nice -n 5 node tools/dev/bot.mjs $1 0 99 1; timeout 170 nice -n 5 node tools/dev/record.mjs $1; [ -n "$2" ] && { nice -n 5 node tools/dev/audit.mjs $1 60 1; for m in "1 pounce" .75; do echo "== director $m"; nice -n 5 node tools/dev/director.mjs $1 $m | tail -${3:-14}; done; }
