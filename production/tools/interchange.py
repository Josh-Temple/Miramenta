"""OpenTimelineIO projects and application-neutral cut lists for all sixteen variants."""

from cuts import *
import opentimelineio as otio
import csv, json

S = otio.schema
T = otio.opentime.RationalTime
R = otio.opentime.TimeRange


def span(start, length, rate=FPS):
    return R(T(start, rate), T(length, rate))


def ref(file, total, rate=FPS):
    return S.ExternalReference(
        target_url='../' + file.relative_to(KIT).as_posix(), available_range=span(0, total, rate)
    )


def write_csv(file, rows):
    with file.open('w', encoding='utf-8-sig', newline='') as f:
        csv.writer(f).writerows(rows)


def slate(slug, ed):
    tl = S.Timeline(name=slug + ' · ' + ed.title, global_start_time=T(0, FPS))
    v = S.Track(name='V1', kind=S.TrackKind.Video)
    tl.tracks.append(v)
    for pos, key, start, n in ed.clips():
        v.append(
            S.Clip(
                name=media(key).stem,
                media_reference=ref(media(key), sources[key].frames),
                source_range=span(start, n),
            )
        )
        if pos > 0:
            v.markers.append(
                S.Marker(name='Cut · ' + media(key).stem, marked_range=span(pos, 1), color='GREEN')
            )
        rows.append(
            [slug, 'V1', media(key).relative_to(KIT).as_posix(), start, start + n, pos, pos + n, n, FPS, '']
        )
    if slug == 'CN-021-A':
        v.markers.append(S.Marker(name='Limit · 24 mm', marked_range=span(67, 1), color='YELLOW'))
        v.markers.append(S.Marker(name='Above 2%', marked_range=span(70, 1), color='RED'))
    if ed.cue is not None:
        file = ed.soundtrack(slug)
        a = S.Track(name='A1 · PCM mix', kind=S.TrackKind.Audio)
        tl.tracks.append(a)
        a.append(
            S.Clip(
                name=file.stem,
                media_reference=ref(file, 6 * RATE, RATE),
                source_range=span(0, 6 * RATE, RATE),
            )
        )
        a.markers.append(
            S.Marker(
                name=f'Crossfade centre · S{ed.cue * 2000}', marked_range=span(ed.cue, 1), color='ORANGE'
            )
        )
        rows.append(
            [
                slug,
                'A1',
                file.relative_to(KIT).as_posix(),
                0,
                ed.frames,
                0,
                ed.frames,
                ed.frames,
                FPS,
                ed.cue * 2000,
            ]
        )
    dest = TIMELINES / (slug + '.otio')
    otio.adapters.write_to_file(tl, str(dest))
    back = otio.adapters.read_from_file(str(dest))
    assert back.is_equivalent_to(tl)
    assert back.duration() == T(ed.frames, FPS)
    assert back.global_start_time == T(0, FPS)
    for tr in back.tracks:
        assert tr.duration() == T(ed.frames, FPS)
        for c in tr:
            assert (dest.parent / c.media_reference.target_url).resolve().is_file()
            assert c.available_range().start_time <= c.source_range.start_time
            assert c.available_range().end_time_exclusive() >= c.source_range.end_time_exclusive()
    for item, (dst, key, src, n) in zip(back.video_tracks()[0], ed.clips(), strict=True):
        assert item.range_in_parent() == span(dst, n)
        assert item.source_range == span(src, n)
    return dict(
        slug=slug,
        frames=ed.frames,
        title=ed.title,
        cue=ed.cue,
        path=str(ed.file(slug).relative_to(KIT)),
        cuts=[dict(dst=d, key=k, src=i, count=n) for d, k, i, n in ed.clips()],
    )


rows = [
    [
        '案',
        'トラック',
        'ファイル_キットのルートから',
        '素材IN',
        '素材OUT_含まない',
        '出力IN',
        '出力OUT_含まない',
        '長さ_コマ',
        'fps',
        '音の中心_48kHzサンプル',
    ]
]
manifest = [slate(slug, ed) for slug, ed in edits.items()]
(WORK / 'cuts.json').write_text(json.dumps(manifest, ensure_ascii=False))
write_csv(TIMELINES / 'Cut-list.csv', rows)
write_csv(
    TIMELINES / 'Sources.csv',
    [
        [
            'ファイル',
            '内容',
            'Blenderファイル',
            'カメラ',
            'シーンIN',
            'シーンOUT_含まない',
            '素材IN',
            '素材OUT_含まない',
            'fps',
        ]
    ]
    + [
        [
            str(media(key).relative_to(KIT)),
            s.title,
            s.folder + '.blend',
            camera(key),
            s.first,
            s.first + s.frames,
            0,
            s.frames,
            FPS,
        ]
        for key, s in sources.items()
    ],
)
print('Round-tripped', len(manifest), 'timelines,', len(rows) - 1, 'media references.')
