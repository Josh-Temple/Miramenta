"""Open a copy of the distributable project at another location and render cut boundaries."""

import sys
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from cuts import *

folder = Path(bpy.data.filepath).parent.parent
output = PROOF / 'boundaries'
output.mkdir(exist_ok=True)
assert len(bpy.data.scenes) == 16
assert set(bpy.data.scenes.keys()) == set(edits)
assert all(t.name == 'READ ME' for t in bpy.data.texts)
assert not bpy.data.libraries
assert not bpy.utils.blend_paths(absolute=False, packed=False, local=True) or all(
    path.startswith('//../') for path in bpy.utils.blend_paths(absolute=False, packed=False, local=True)
)
assert not bpy.ops.file.report_missing_files.poll() or bpy.ops.file.report_missing_files() == {'FINISHED'}
for slug, e in edits.items():
    scene = bpy.data.scenes[slug]
    assert (scene.frame_start, scene.frame_end, scene.render.fps, scene.render.fps_base) == (
        0,
        e.frames - 1,
        24,
        1,
    )
    assert scene.render.resolution_x == 1920 and scene.render.resolution_y == 1080
    seq = scene.sequence_editor.sequences
    assert len(seq) == len(e.shots) + int(e.cue is not None)
    points = set()
    for strip, (dst, key, start, n) in zip(
        sorted([s for s in seq if s.type == 'MOVIE'], key=lambda s: s.frame_final_start),
        e.clips(),
        strict=True,
    ):
        path = Path(bpy.path.abspath(strip.filepath)).resolve()
        assert path.is_file() and path == folder / media(key).relative_to(KIT), path
        assert strip.frame_final_start == dst and strip.frame_final_end == dst + n
        assert strip.frame_offset_start == start and strip.frame_duration == sources[key].frames
        assert strip.frame_final_duration == n and not strip.mute and strip.channel == 2
        points.update([dst, dst + n - 1])
    if e.cue is not None:
        (a,) = (s for s in seq if s.type == 'SOUND')
        path = Path(bpy.path.abspath(a.sound.filepath)).resolve()
        assert path.is_file() and path == folder / e.soundtrack(slug).relative_to(KIT)
        assert a.frame_final_start == 0 and a.frame_final_duration == 144 and not a.mute and a.volume == 1.0
    bpy.context.window.scene = scene
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.compression = 1
    for k in sorted(points):
        scene.frame_set(k)
        path = output / f'{slug}-{k:03}.png'
        scene.render.filepath = str(path)
        assert bpy.ops.render.render(scene=slug, write_still=True) == {'FINISHED'}
        assert path.is_file()
    print('VSE RENDER', slug, sorted(points), flush=True)
print('PASS · native edit project with relative paths and 16 sequences')
