# drives the real player controller over every hop of the course: bash tools/dev/world_bot.sh [name filter]
cd "$(dirname "$0")/../.."; NODE_PATH=/opt/node22/lib/node_modules node tools/dev/play.cjs "q=low" /tmp/bot.png 320x180 "window.__only='$1';$(cat tools/dev/world_bot.js.txt)" | sed 's/","/\n/g'
