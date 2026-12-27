"""Build a native 16-scene 24 fps Video Editing project. All media links are relative."""

import bpy
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from cuts import *

file = TIMELINES / 'Miramenta-Edits.blend'
app = bpy.context
instructions = bpy.data.texts.new('READ ME')
instructions.write("""MIRAMENTA / EDIT ROOM
16 timelines · 24.000 fps
Scene selector → top right
Frame numbers start at 0.

CN-021  A / B / C / D
CN-004  Same / Cross / Wide
CN-011  Repeat / Match / Skip
CN-015  J / Sync / L
CN-033  Letter / Clock / Train

V1   Picture on channel 2
A1   WAV on channel 1
     CN-015 only

Home = fit strips in view.
See Cut-list.csv for IN/OUT.
OUT in the CSV is exclusive.
Keep folders 01, 02, 03, 06
together. See LICENSE.

Miramenta 0.3.0 / MIT
Copyright (c) 2026 Josh Temple
""")
instructions.use_fake_user = True
for area in app.screen.areas:
    if area.type == 'FILE_BROWSER':
        area.type = 'TEXT_EDITOR'
        space = area.spaces.active
        space.text = instructions
        space.show_line_numbers = False
        space.show_syntax_highlight = False
        space.font_size = 13
        space.top = 0
        instructions.cursor_set(0)
    if area.type == 'SEQUENCE_EDITOR':
        space = area.spaces.active
        space.show_region_ui = False
        if hasattr(space, 'show_seconds'):
            space.show_seconds = False


def relative(path):
    return '//../' + path.relative_to(KIT).as_posix()


# Establish the project root before importing audio. Both the sound datablock
# and the sequence strip retain their own paths in Blender 4.3.
app.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(file), compress=True, relative_remap=False)
for j, (slug, e) in enumerate(edits.items()):
    scene = app.scene if j == 0 else bpy.data.scenes.new(slug)
    scene.name = slug
    scene['Study'] = e.title
    scene['Master'] = 'Source OUT is exclusive. Preview begins at 0.'
    scene.frame_start = 0
    scene.frame_end = e.frames - 1
    scene.sync_mode = 'AUDIO_SYNC'
    scene.view_settings.view_transform = 'Standard'
    scene.render.use_sequencer = True
    scene.render.fps = 24
    scene.render.fps_base = 1
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    scene.render.filepath = '//renders/' + slug + '_'
    scene.render.image_settings.file_format = 'FFMPEG'
    scene.render.ffmpeg.format = 'MPEG4'
    scene.render.ffmpeg.codec = 'H264'
    scene.render.ffmpeg.constant_rate_factor = 'HIGH'
    scene.render.ffmpeg.audio_codec = 'AAC' if e.cue is not None else 'NONE'
    scene.render.ffmpeg.audio_mixrate = 48000
    scene.render.ffmpeg.audio_channels = 'MONO'
    seq = scene.sequence_editor_create()
    for i, (dst, key, src, n) in enumerate(e.clips()):
        name = media(key).stem
        clip = seq.sequences.new_movie(name, relative(media(key)), 2, dst - src)
        assert clip.frame_duration == sources[key].frames, (slug, key, clip.frame_duration)
        clip.frame_offset_start = src
        clip.frame_offset_end = sources[key].frames - src - n
        assert clip.frame_final_start == dst and clip.frame_final_end == dst + n, (
            key,
            dst,
            clip.frame_final_start,
        )
        clip.color_tag = ['COLOR_05', 'COLOR_02', 'COLOR_05'][i]
        clip.select = False
        clip.filepath = relative(media(key))
        if dst:
            scene.timeline_markers.new('Cut · ' + name, frame=dst)
    if e.cue is not None:
        audio = seq.sequences.new_sound('PCM · ' + slug, relative(e.soundtrack(slug)), 1, 0)
        assert audio.frame_final_duration == 144
        audio.sound.filepath = relative(e.soundtrack(slug))
        audio.show_waveform = True
        audio.select = False
        scene.timeline_markers.new('Mix · ' + str(e.cue * 2000), frame=e.cue)
    elif slug == 'CN-021-A':
        scene.timeline_markers.new('24 mm', frame=67)
        scene.timeline_markers.new('> 2%', frame=70)
    scene.frame_set(0)

app.window.scene = bpy.data.scenes['CN-021-A']
bpy.ops.file.make_paths_relative()
bpy.ops.wm.save_as_mainfile(filepath=str(file), compress=True, relative_remap=False)
print('READY', file, len(bpy.data.scenes))
