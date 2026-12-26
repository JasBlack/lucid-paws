#!/bin/bash
# refresh publish/ from the working tree: page, code, assets, vendored libraries; nothing else
cd "$(dirname "$0")/../.."; mkdir -p publish
rsync -a --delete --exclude '*.txt' js/ publish/js/ 2>/dev/null || { rm -rf publish/js; cp -r js publish/js; }
cp index.html publish/index.html; mkdir -p publish/assets/levels; cp assets/cat.json assets/cat-data.js assets/cat-shell.js assets/statue-data.js publish/assets/; cp assets/levels/*.jpg publish/assets/levels/ 2>/dev/null
if ls assets/relics/*.js >/dev/null 2>&1; then rm -rf publish/assets/relics; mkdir -p publish/assets/relics; cp assets/relics/*.js publish/assets/relics/; fi
if ls assets/landmarks/*.js >/dev/null 2>&1; then rm -rf publish/assets/landmarks; mkdir -p publish/assets/landmarks; cp assets/landmarks/*.js publish/assets/landmarks/; fi
# three.js extras that the code imports, and theirs
want=$(grep -rhoE "three/addons/[A-Za-z0-9_/.-]+\.js" js | sort -u); for f in $want; do t=vendor/${f/three\/addons/three/addons}; mkdir -p "publish/$(dirname $t)"; cp $t publish/$t; grep -hE "from '\.\.?/" $t && echo "CHECK: $t imports more files"; done
(cd publish; find . -type f | sort | wc -l; du -sh . | cut -f1)
