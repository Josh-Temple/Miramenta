"""Encode each camera only once. Assemble all edits by stream copy at verified IDRs."""

from cuts import *
from shutil import copyfile
import argparse
import subprocess


def ff(*args):
    subprocess.run(['ffmpeg', '-hide_banner', '-v', 'error', '-y', *map(str, args)], check=True)


def codec(key, crf):
    keys = sorted({src_in for ed in edits.values() for _, k, src_in, _ in ed.clips() if key == k})
    idrs = '+'.join('eq(n,' + str(n) + ')' for n in keys)
    return [
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-threads',
        3,
        '-crf',
        crf,
        '-g',
        12,
        '-bf',
        0,
        '-sc_threshold',
        0,
        '-force_key_frames',
        'expr:' + idrs,
        '-x264-params',
        'open-gop=0:rc-lookahead=0:sync-lookahead=0:mbtree=0',
        '-colorspace',
        'bt709',
        '-color_trc',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_range',
        'tv',
        '-video_track_timescale',
        24000,
        '-movflags',
        '+faststart',
    ]


def assemble(slug, edit, source, target):
    pieces = ['ffconcat version 1.0']
    for dst, key, src, n in edit.clips():
        part = WORK / f'{slug}-{dst:03}.mp4'
        ff(
            '-ss',
            f'{src / FPS:.9f}',
            '-i',
            source(key),
            '-frames:v',
            n,
            '-c',
            'copy',
            '-video_track_timescale',
            24000,
            part,
        )
        pieces.append('file ' + part.name)
    playlist = WORK / 'cuts.ffconcat'
    playlist.write_text('\n'.join(pieces) + '\n')
    wav = edit.soundtrack(slug)
    audio = ['-i', wav, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '160k'] if wav else []
    ff(
        '-f',
        'concat',
        '-i',
        playlist,
        *audio,
        '-c:v',
        'copy',
        '-video_track_timescale',
        24000,
        '-movflags',
        '+faststart',
        target,
    )


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument(
        '--reuse',
        action='store_true',
        help='Reuse already encoded sources, e.g. after a change to the edit list.',
    )
    options = ap.parse_args()

    for name in SETS:
        copyfile(OUT / 'cad' / (name + '.blend'), KIT / '05_Blender' / (name + '.blend'))

    for key, s in sources.items():
        src = OUT / 'raw' / s.folder / (camera(key) + '_%03d.png')
        print('ENCODE', media(key).name, s.frames, 'frames.', flush=True)
        if media(key).exists() and options.reuse:
            continue
        tmp = WORK / media(key).name
        ff(
            '-framerate',
            FPS,
            '-start_number',
            s.first,
            '-i',
            src,
            '-frames:v',
            s.frames,
            '-vf',
            'format=gbrp,zscale=matrixin=gbr:transferin=iec61966-2-1:primariesin=709:rangein=full:'
            'matrix=709:transfer=709:primaries=709:range=limited:dither=none,format=yuv420p,setsar=1',
            *codec(key, 14),
            tmp,
        )
        tmp.replace(media(key))

    for slug, edit in edits.items():
        if len(edit.shots) > 1:
            print('EDIT', slug, flush=True)
            assemble(slug, edit, media, edit.file(slug))
