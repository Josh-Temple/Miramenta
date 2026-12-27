#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Test at another path with non-ASCII characters and a space.
mkdir -p out/proof
test_dir=$(mktemp -d "out/proof/編集 試験.XXXXXXXX")
cleanup_assembly_copy() { rm -rf -- "$test_dir"; }
trap cleanup_assembly_copy EXIT
cp -R out/kit/. "$test_dir/"
blender -b --factory-startup --disable-autoexec -noaudio -t 3 \
    "$test_dir/06_Timelines/Miramenta-Edits.blend" --python-exit-code 1 -P blender/check_edit.py
python tools/verify_boundary.py

