"""Source handles and edit decisions. Frames are 0-based and OUT is exclusive."""

from pathlib import Path
from dataclasses import dataclass

OUT = Path(__file__).resolve().parents[1] / 'out'
KIT = OUT / 'kit'
WORK = OUT / 'work'
PROOF = OUT / 'proof'
FPS = 24
RATE = 48000
SETS = ['01_Harbour', '02_Counter', '03_Platform']
TIMELINES = KIT / '06_Timelines'
REFERENCES = KIT / '07_Reference'
CHARTS = KIT / '04_Charts'


@dataclass(frozen=True)
class Source:
    set_no: int
    study: str
    first: int
    frames: int
    title: str

    @property
    def folder(self):
        return SETS[self.set_no - 1]


sources = {
    'A': Source(1, 'CN-021', 0, 96, '35 → 24 mm・1.60 m'),
    'B': Source(1, 'CN-021', 0, 96, '35 → 24.5 mm・1.20 m'),
    'C': Source(1, 'CN-021', 0, 96, '35 → 21 mm・1.60 m'),
    'D': Source(1, 'CN-021', 0, 96, '40 → 24 mm・1.60 m'),
    'C1': Source(2, 'CN-004', 0, 24, '乗客の寄り'),
    'C2': Source(2, 'CN-004', 0, 24, '係員の寄り・手前側'),
    'C3': Source(2, 'CN-004', 0, 24, '係員の寄り・奥側'),
    'W': Source(2, 'CN-004', 0, 24, '奥側の全景'),
    'V': Source(2, 'CN-011', 24, 52, '受け渡し・引き'),
    'Detail': Source(2, 'CN-011', 24, 52, '受け渡し・手元'),
    'Room': Source(3, 'CN-015', 0, 96, '待合室'),
    'Platform': Source(3, 'CN-015', 48, 96, 'ホーム'),
}


def camera(key):
    return 'D' if key == 'Detail' else key


def media(key):
    s = sources[key]
    return KIT / s.folder / (s.study + '-' + camera(key) + '.mp4')


def wave(take):
    return KIT / SETS[2] / ('CN-015-' + take + '.wav')


@dataclass(frozen=True)
class Edit:
    title: str
    shots: list
    cue: int | None = None

    @property
    def frames(self):
        return sum(n for _, _, n in self.shots)

    def clips(self):
        start = 0
        for key, src, n in self.shots:
            assert 0 <= src < src + n <= sources[key].frames
            yield start, key, src, n
            start += n

    def file(self, slug):
        if len(self.shots) == 1:
            return media(self.shots[0][0])
        return REFERENCES / (slug + '.mp4')

    def soundtrack(self, slug):
        if self.cue is not None:
            return wave(slug.split('-')[-1])


def whole(*keys):
    return [(key, 0, sources[key].frames) for key in keys]


edits = {
    **{
        'CN-021-' + key: Edit(title, whole(key))
        for key, title in zip('ABCD', ['当初の案', '移動を短く', '広角を使う', '構図を変える'])
    },
    'CN-004-Same': Edit('同じ側でつなぐ', whole('C1', 'C2')),
    'CN-004-Cross': Edit('軸を越えて直結', whole('C1', 'C3')),
    'CN-004-Wide': Edit('全景を挟む', whole('C1', 'W', 'C3')),
    'CN-011-Repeat': Edit('2コマ戻す', [('V', 0, 24), ('Detail', 22, 24)]),
    'CN-011-Match': Edit('連続', [('V', 0, 24), ('Detail', 24, 24)]),
    'CN-011-Skip': Edit('2コマ進める', [('V', 0, 24), ('Detail', 26, 24)]),
    'CN-015-J': Edit('J カット', [('Room', 0, 72), ('Platform', 24, 72)], 60),
    'CN-015-Sync': Edit('同時', [('Room', 0, 72), ('Platform', 24, 72)], 72),
    'CN-015-L': Edit('L カット', [('Room', 0, 72), ('Platform', 24, 72)], 84),
    # Use the very same 24 frames, including a blink, on both sides of each insert.
    'CN-033-Letter': Edit('封筒', [('C1', 0, 24), ('Detail', 24, 24), ('C1', 0, 24)]),
    'CN-033-Clock': Edit('待合室', [('C1', 0, 24), ('Room', 0, 24), ('C1', 0, 24)]),
    'CN-033-Train': Edit('列車', [('C1', 0, 24), ('Platform', 24, 24), ('C1', 0, 24)]),
}
