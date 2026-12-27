"""Render a chosen Blender camera without interactive graphics or external assets.

Usage: python tools/render.py 01_Harbour A:0,67,95 B:0-95 --width 960
Requires EGL/OpenGL 3.3 or newer. All animation is in the source model.
"""

import argparse
import subprocess
import time
from pathlib import Path

import moderngl as gl
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'out'
parser = argparse.ArgumentParser()
parser.add_argument('scene', choices=['01_Harbour', '02_Counter', '03_Platform'])
parser.add_argument('clips', nargs='+')
parser.add_argument('--width', type=int, default=1920)
parser.add_argument('--samples', type=int, default=4, choices=[1, 2, 4])
parser.add_argument('--force', action='store_true')
args = parser.parse_args()
scene = args.scene
width = args.width
height = round(width * 9 / 16)
dims = (width, height)
start = time.monotonic()
data = np.load(OUT / 'work' / (scene + '.npz'))
poses, projections, eyes = data['poses'], data['projections'], data['eyes']
cameras = list(data['cams'])
context = gl.create_standalone_context(backend='egl')
print(context.info['GL_RENDERER'], scene, cameras, dims, flush=True)
shader = (HERE / 'set.vert').read_text()
shadow_program = context.program(vertex_shader=shader, fragment_shader='#version 330\nvoid main(){}')
main = context.program(vertex_shader=shader, fragment_shader=(HERE / 'set.frag').read_text())
display = context.program(
    vertex_shader="""#version 330
out vec2 uv;
void main(){
    vec2 p=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
    gl_Position=vec4(2.*p-1.,0.,1.);
    uv=vec2(p.x,1.-p.y);
}""",
    fragment_shader=(HERE / 'finish.frag').read_text(),
)
display['layers'].value = 2
vbo = context.buffer(data['geometry'].astype('f').tobytes())
shape = context.vertex_array(main, [(vbo, '3f 3f 4f 4f', 'pos', 'normal', 'paint', 'surface')])
casters = context.vertex_array(shadow_program, [(vbo, '3f 12x 4f 16x', 'pos', 'paint')])
quad = context.vertex_array(display, [])
pose_tex = context.texture((4, poses.shape[1]), 4, dtype='f4')
pose_tex.filter = (gl.NEAREST, gl.NEAREST)
pose_tex.use(0)
main['poses'].value = 0
shadow_program['poses'].value = 0
main['atlas'].value = 1
sm = context.depth_texture((3072, 3072))
sm.filter = (gl.LINEAR, gl.LINEAR)
sm.repeat_x = sm.repeat_y = False
sm.compare_func = '<='
shadows = context.framebuffer(depth_attachment=sm)
multi = args.samples if args.samples > 1 else 0
colour = context.renderbuffer(dims, 4, samples=multi, dtype='f4')
depth = context.depth_renderbuffer(dims, samples=multi)
target = context.framebuffer([colour], depth)
tex = context.texture(dims, 4, dtype='f4')
tex.repeat_x = tex.repeat_y = False
tex.filter = (gl.LINEAR, gl.LINEAR)
single = context.framebuffer([tex])
final = context.simple_framebuffer(dims, components=4)
place = int(scene[:2])
main['place'].value = place


def normal(a):
    return a / np.linalg.norm(a)


def setup_light(key):
    # The three sets have different scales. The distant harbour is naturally hazy.
    pos, scale, direction = {
        1: ([0, 5, 1.2], 5.15, [-0.99, -0.65, 1.04]),
        2: ([0, 0.3, 1.32], 3.1, [-0.35, -0.94, 1.82]),
        3: ([0, 3, 1.51], 2.32, [-0.54, -0.8, 1.3])
        if key == 'Room'
        else ([38.6, 6.7, 1.34], 10.4, [-0.86, -1.15, 1.25]),
    }[place]
    sun = normal(np.array(direction, 'f'))
    x = normal(np.cross([0.0, 0.0, 1.0], sun))
    y = normal(np.cross(sun, x))
    m = np.eye(4, dtype='f')
    m[:3, :3] = np.array([x, y, -sun * 0.44]) / scale
    m[:3, 3] = -m[:3, :3] @ pos
    main['sun'].value = tuple(sun)
    main['scale'].value = scale
    main['shadowVP'].write(m.T.copy())
    shadow_program['vp'].write(m.T.copy())


def frame(k, cam, reuse):
    context.enable_only(gl.DEPTH_TEST)
    if not reuse:
        pose_tex.write(poses[k].transpose(0, 2, 1).copy())
        shadows.use()
        shadows.clear(depth=1.0)
        casters.render()
    sm.use(1)
    target.use()
    target.clear(0.59, 0.765, 0.85, 400.0, depth=1.0)
    projection = projections[k, cam]
    main['vp'].write(projection.T.copy())
    main['eye'].value = tuple(eyes[k, cam])
    shape.render()
    context.copy_framebuffer(single, target)
    context.enable_only(0)
    final.use()
    tex.use(2)
    display['focalPixels'].value = float(np.linalg.norm(projection[0, :3]) * width / 2)
    quad.render(mode=gl.TRIANGLES, vertices=3)
    return final.read(components=3, alignment=1)


def parts(sequence):
    for group in sequence.split(','):
        ns = list(map(int, group.split('-')))
        yield ns[0], ns[-1]


for spec in args.clips:
    key, seq = spec.split(':')
    j = cameras.index(key)
    setup_light(key)
    source = OUT / ('raw' if width == 1920 else 'shots') / scene
    source.mkdir(parents=True, exist_ok=True)
    for first, last in parts(seq):
        src = source / (key + '_%03d.png')
        if not args.force and all((source / f'{key}_{i:03}.png').exists() for i in range(first, last + 1)):
            continue
        # FFmpeg encodes the exact OpenGL RGB frames. There is no retiming or optical flow.
        cmd = [
            'ffmpeg',
            '-y',
            '-loglevel',
            'error',
            '-f',
            'rawvideo',
            '-pix_fmt',
            'rgb24',
            '-s',
            f'{width}x{height}',
            '-r',
            '24',
            '-i',
            'pipe:0',
            '-compression_level',
            '3',
            '-threads',
            '2',
            '-start_number',
            str(first),
            str(src),
        ]
        with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
            for k in range(first, last + 1):
                reuse = k > first and np.array_equal(poses[k], poses[k - 1])
                proc.stdin.write(frame(k, j, reuse))
                if k == first or k == last or k % 8 == 7:
                    print('FRAME', key, k, round(time.monotonic() - start, 2), 's', flush=True)
            proc.stdin.close()
            if proc.wait():
                raise RuntimeError(f'FFmpeg failed on {key}')
