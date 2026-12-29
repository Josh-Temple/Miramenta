#!/usr/bin/env bash
# Build in a fresh checkout. Nothing is downloaded, pushed or posted by this script.
set -euo pipefail
cd "$(dirname "$0")"
unset PYTHONOPTIMIZE
export OPENBLAS_NUM_THREADS=1
if [ "$#" -gt 1 ]; then echo 'Usage: bash make.sh [reader.html]' >&2; exit 2; fi
for tool in blender ffmpeg ffprobe node npm python; do
    command -v "$tool" >/dev/null
done
python -c 'import numpy, scipy, moderngl, opentimelineio, pymupdf; assert __debug__'
mkdir -p out/proof out/work
if [ "$#" -eq 1 ]; then
    reader=$1
    test -r "$reader"
else
    reader="$PWD/out/work/Miramenta.html"
    (cd .. && npm run export:reader -- "$reader")
fi
node tools/export.mjs "$reader"

for scene in harbour counter station_set; do
    blender -b --factory-startup -noaudio -t 3 --python-exit-code 1 -P "blender/$scene.py"
done
python tools/render.py 01_Harbour A:0-95 B:0-95 C:0-95 D:0-95 --force
python tools/render.py 02_Counter C1:0-23 C2:0-23 C3:0-23 W:0-23 V:24-75 D:24-75 --force
python tools/render.py 03_Platform Room:0-95 Platform:48-143 --force
python tools/encode.py
python tools/gauge.py
python tools/interchange.py
python tools/verify_media.py
blender -b --factory-startup --app-template Video_Editing -noaudio -t 3 --python-exit-code 1 -P blender/edit_room.py
bash tools/check-assembly.sh

python tools/web.py
python tools/sequence.py
node docs/workshop.mjs
node docs/pan.mjs
python tools/pan_kit.py
node docs/guide.mjs
node tools/export-room.mjs
node docs/plan-examples.mjs
python tools/check_kit.py --pack
node pilot/export.mjs
node pilot/test.mjs
node pilot/test-ui.mjs
python tools/camera_zip.py
(
    cd ..
    npm run build
    npm run test:pan
    npm run test:discovery
    npm run test:direction
    npm run test:sequence
    npm run test:sequence -- --kit production/out/kit
    npm run test:camera -- --kit production/out/kit
    npm run test:studio -- --kit production/out/kit --realtime
    npm run test:studio -- --realtime
)
echo 'PASS · Full resolution kit in production/out/kit · website in dist'
