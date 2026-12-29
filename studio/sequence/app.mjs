import { kitUrl } from '../release.mjs';
import {
  FPS,
  FRAMES,
  frame,
  initial,
  parse,
  serial,
  values,
  delta,
  select,
  cutAt,
  short,
  describe,
  cueText,
  table,
  csv,
  prompts,
  notes,
  paper,
} from './study.mjs';

const local = __LOCAL_CUTS__;
const $ = (id) => document.getElementById(id);
const text = (id, s) => ($(id).textContent = s);
const press = (el, value) => el.setAttribute('aria-pressed', String(value));
const movie = $('film'),
  screen = $('clean'),
  theatre = $('theatre');
let state = initial(),
  slow = false,
  cc = false,
  epoch = 0,
  playJob = 0,
  scheduled = null;
const edit = () => state.pair[state.slot];
const src = (ed) => (local ? '' : '/studio/media/') + ed.slug + '.mp4' + (local ? '' : '?v=' + ed.revision);
function jump(id) {
  const el = $(id);
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'start' });
}
function addButton(parent, label, handler) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.onclick = handler;
  $(parent).append(b);
  return b;
}
function download(name, kind, content) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: kind }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
function theme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  press($('theme'), dark);
}
let dark = matchMedia('(prefers-color-scheme: dark)').matches;
if (!local)
  try {
    dark = { dark: true, light: false }[localStorage.getItem('miramenta-theme')] ?? dark;
  } catch {}
theme(dark);
$('theme').onclick = () => theme(document.documentElement.dataset.theme !== 'dark');
$('toNotes').onclick = () => jump('work');
$('toTable').onclick = () => jump('decisionList');
for (const id of ['back', 'return']) $(id).onclick = () => jump('picture');
document.querySelector('.skip').onclick = (e) => {
  e.preventDefault();
  jump('picture');
};
$('share').hidden = local;
// Keep the online archive address out of exported classroom files.
$('material').href = __LOCAL_CUTS__ ? '../FILES.html' : kitUrl;
function updateLink() {
  text('feedback', '');
  $('shareUrl').hidden = true;
  if (local) return;
  const url = '#' + serial(state);
  if (location.hash !== url)
    try {
      history.replaceState(history.state, '', url);
    } catch {}
}
function setCaption(ed, k) {
  const label = k < ed.cue ? '［時計が刻む音］' : '［列車の走行音］';
  text('caption', label);
  $('caption').hidden = !cc;
}
// Native text tracks also provide the sound cues when the OS owns the player.
function captions(video, ed) {
  const track = video.querySelector('track') || document.createElement('track');
  track.kind = 'captions';
  track.srclang = 'ja';
  track.label = '日本語・環境音';
  const t = '00:00:0' + (ed.cue / 24).toFixed(3);
  const vtt =
    'WEBVTT\n\n00:00:00.000 --> ' +
    t +
    '\n［時計が刻む音］\n\n' +
    t +
    ' --> 00:00:07.000\n［列車の走行音］\n';
  track.src = 'data:text/vtt;charset=utf-8,' + encodeURIComponent(vtt);
  if (!track.parentNode) video.append(track);
  track.track.mode = video === screen && cc ? 'showing' : 'disabled';
}
const markers = ['待合室', '乗客', '係員', '引き', '手元', 'ホーム'].map((name, i) => {
  const b = addButton('strip', name, () => seek(edit().cuts[i].dest));
  b.title = frame(edit().cuts[i].dest) + '　' + name;
  return b;
});
function display(k) {
  state.k = Math.max(0, Math.min(k, FRAMES - 1));
  const ed = edit(),
    c = cutAt(ed, state.k);
  k = state.k;
  $('position').value = k;
  $('position').setAttribute('aria-valuetext', frame(k) + '　' + c.label);
  text('frame', frame(k) + ' / 167');
  text('burn', '案 ' + (state.slot ? 'B' : 'A') + '　' + frame(k));
  $('needle').style.left = ((k + 0.5) / FRAMES) * 100 + '%';
  text(
    'current',
    short(c) + '　素材 ' + frame(c.first + k - c.dest) + '　／　' + (k < ed.cue ? '時計' : '列車'),
  );
  text('clock', '00:00:0' + Math.floor(k / 24) + ':' + String(k % 24).padStart(2, '0'));
  $('prev').disabled = k === 0;
  $('next').disabled = k === FRAMES - 1;
  markers.forEach((b, i) => press(b, ed.cuts[i] === c));
  setCaption(ed, k);
}
function unwatch() {
  if (scheduled !== null) {
    if (movie.cancelVideoFrameCallback) movie.cancelVideoFrameCallback(scheduled);
    else cancelAnimationFrame(scheduled);
    scheduled = null;
  }
}
function watch(job) {
  if (job !== playJob || movie.paused) return;
  const tick = (t) => {
    if (job !== playJob || movie.paused) return;
    const k = Math.floor(t * FPS + 1e-5);
    if (k !== state.k) display(k);
    watch(job);
  };
  scheduled = movie.requestVideoFrameCallback
    ? movie.requestVideoFrameCallback((_, data) => tick(data.mediaTime))
    : requestAnimationFrame(() => tick(movie.currentTime));
}
function stop() {
  playJob++;
  unwatch();
  movie.pause();
  text('play', '再生');
}
function align() {
  if (movie.readyState < 1) return;
  // Seek inside the sample, away from adjacent frame boundaries.
  const time = (state.k + 0.25) / FPS;
  if (Math.abs(movie.currentTime - time) > 1e-5) movie.currentTime = time;
}
function seek(k) {
  stop();
  display(k);
  align();
  updateLink();
}
function cue(k) {
  seek(k);
  jump('picture');
}
movie.onended = () => seek(FRAMES - 1);
movie.onpause = () => {
  if (movie.paused) {
    unwatch();
    text('play', '再生');
    updateLink();
  }
};
movie.onerror = () => {
  stop();
  text(
    'videoError',
    local
      ? '動画を開けません。08_Sequenceのすべての映像と一緒に展開してください。'
      : '動画を開けません。接続を確認するか、MP4を保存して再生してください。',
  );
};
async function play(fromStart = false) {
  if (!fromStart && !movie.paused) {
    seek(state.k);
    return;
  }
  stop();
  const job = playJob;
  if (fromStart || state.k === FRAMES - 1) display(0);
  // While metadata is still loading, currentTime sets the default start
  // position. Switching edits and pressing play immediately must keep the cut.
  movie.currentTime = state.k / FPS;
  movie.playbackRate = slow ? 0.5 : 1;
  text('play', '停止');
  try {
    await movie.play();
    if (job === playJob) {
      watch(job);
      text('play', '停止');
    }
  } catch {
    if (job === playJob) {
      stop();
      text('videoError', '再生できませんでした。もう一度再生ボタンを押すか、MP4でお試しください。');
    }
  }
}
$('play').onclick = () => play();
$('watch').onclick = () => {
  jump('picture');
  play(true);
};
$('position').oninput = (e) => seek(+e.target.value);
$('prev').onclick = () => seek(state.k - 1);
$('next').onclick = () => seek(state.k + 1);
$('slow').onclick = () => {
  slow = !slow;
  movie.playbackRate = slow ? 0.5 : 1;
  press($('slow'), slow);
};
$('mute').onclick = () => {
  movie.muted = !movie.muted;
  press($('mute'), movie.muted);
};
$('cc').onclick = () => {
  cc = !cc;
  press($('cc'), cc);
  setCaption(edit(), state.k);
};
for (const b of document.querySelectorAll('[data-cue]')) b.onclick = () => cue(+b.dataset.cue);
$('soundCue').onclick = () => cue(edit().cue - 12);
const controls = [];
for (const [key, items] of Object.entries(values)) {
  for (const [value, label] of items) {
    const b = addButton(key, label, () => {
      if (edit()[key] === value) return;
      state.pair[state.slot] = select(edit(), key, value);
      refresh();
    });
    controls.push({ b, key, value });
  }
}
$('a').onclick = () => {
  state.slot = 0;
  refresh();
};
$('b').onclick = () => {
  state.slot = 1;
  refresh();
};
$('clone').onclick = () => {
  state.pair[1 - state.slot] = edit();
  state.slot = 1 - state.slot;
  refresh();
};
$('reset').onclick = () => {
  state = initial();
  refresh();
};
function explain(ed) {
  const same = ed.axis === 'C2';
  text(
    'axisText',
    same
      ? '乗客は右、係員は左を向く。二人が向き合う関係を、引きに切る前に伝えられるか。'
      : '二人とも右を向く。見ている相手が変わったように読めるか。出力F072で引きに戻ります。',
  );
  const change = {
    22: '2コマ戻し、動作を重ねます。封筒の動きに重みが出るか。',
    24: '同じ時系列の次のコマ。画角が変わっても手が滑らかに動くか。',
    26: '2コマ飛ばします。受け取る手が急に離れて見えるか。',
  };
  text('firstText', '画の切点は出力F096。' + change[ed.first]);
  text(
    'kindText',
    {
      J: 'F060で列車音へ。手渡しの前に、係員の顔から出発を予感させます。',
      S: 'F120で画と音を一緒にホームへ。受け取る間は時計の音が続きます。',
      L: 'F132まで時計の音を残します。列車が映ってから半秒間、窓口の時間を引きずるか。',
    }[ed.kind],
  );
  text('soundCue', '切替の半秒前へ　' + frame(ed.cue - 12) + ' ↑');
  text(
    'description',
    '待合室の時計と鞄。右を向く乗客の寄りに続き、係員が' +
      (same ? '左' : '右') +
      'を向く。窓口の引きで係員から乗客へ赤い封筒が渡る。手元の寄りの後、ホームに列車が見える。' +
      cueText(ed) +
      '台詞はありません。',
  );
}
function refresh() {
  stop();
  const ed = edit(),
    slot = state.slot;
  text('notice', '');
  text('selection', '編集中　' + (slot ? 'B' : 'A'));
  text('clone', slot ? 'BをAへ写す' : 'AをBへ写す');
  press($('a'), slot === 0);
  press($('b'), slot === 1);
  for (const { b, key, value } of controls) press(b, ed[key] === value);
  text('difference', delta(state.pair));
  $('sound').style.gridTemplateColumns = ed.cue + 'fr ' + (FRAMES - ed.cue) + 'fr';
  text(
    'decisions',
    '案 ' + (slot ? 'B' : 'A') + '　／　' + describe(ed) + '。' + cueText(ed) + ' OUTのコマは含みません。',
  );
  $('edl').innerHTML = table(ed);
  explain(ed);
  if (movie.getAttribute('src') !== src(ed)) {
    const request = ++epoch;
    text('videoError', '');
    movie.onloadedmetadata = () => {
      if (request === epoch && movie.paused) align();
    };
    captions(movie, ed);
    movie.src = src(ed);
    $('clip').href = src(ed);
    $('clip').download = ed.slug + '.mp4';
  }
  display(state.k);
  align();
  updateLink();
}
function load() {
  const raw = location.hash.slice(1);
  const data = parse(raw);
  state = data || initial();
  refresh();
  if (raw && !data) text('notice', 'URLの編集条件を復元できません。最初の2案を開きました。');
}
window.addEventListener('hashchange', load);
window.addEventListener('pagehide', () => {
  stop();
  screen.pause();
});
load();

// Screen a single full-speed cut. No slot name, answers or explanatory copy
// are visible while the audience is watching or describing what they saw.
const curtain = (message) => {
  text('cueCard', message);
  theatre.classList.remove('rolling');
  screen.pause();
  $('start').focus();
};
$('screening').onclick = () => {
  seek(state.k);
  if (screen.getAttribute('src') !== src(edit())) screen.src = src(edit());
  captions(screen, edit());
  screen.playbackRate = 1;
  screen.muted = movie.muted;
  theatre.showModal();
  text('start', '上映する');
  curtain('7秒　／　' + (screen.muted ? '消音' : '音あり') + (cc ? '・字幕あり' : ''));
};
$('start').onclick = async () => {
  if (!theatre.open) return;
  screen.currentTime = 0;
  theatre.classList.add('rolling');
  $('close').focus({ preventScroll: true });
  try {
    await screen.play();
  } catch {
    if (theatre.open) curtain('再生できませんでした。もう一度お試しください。');
  }
};
screen.onended = () => {
  text('start', 'もう一度');
  curtain('上映終了');
};
screen.onerror = () => {
  if (theatre.open) curtain('動画を開けません。');
};
$('close').onclick = () => theatre.close();
theatre.onclose = () => {
  screen.pause();
  theatre.classList.remove('rolling');
};
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (!movie.paused) seek(state.k);
  if (theatre.open) curtain('一時中断');
});
$('csv').onclick = () => download(edit().slug + '.csv', 'text/csv;charset=utf-8', csv(edit()));
$('share').onclick = async () => {
  seek(state.k);
  const encoded = serial(state);
  const url = location.origin + location.pathname + '#' + encoded;
  try {
    await navigator.clipboard.writeText(url);
    if (serial(state) === encoded)
      text('feedback', '2案と表示コマのURLをコピーしました。記入内容は含みません。');
  } catch {
    if (serial(state) !== encoded) return;
    $('shareUrl').value = url;
    $('shareUrl').hidden = false;
    $('shareUrl').select();
    text('feedback', 'このURLをコピーしてください。記入内容は含みません。');
  }
};
$('txt').onclick = () => {
  const lines = [
    '渡すか、乗るか　／　Miramenta',
    '7秒　24 fps　48 kHz',
    notes(state.pair),
    ...Object.entries(prompts).map(([id, prompt]) => '\n' + prompt + '\n' + $(id).value.trim()),
  ];
  download('Miramenta-Notes.txt', 'text/plain;charset=utf-8', lines.join('\r\n') + '\r\n');
  text('feedback', '案と記入内容を含むテキストの保存を開始しました。共有範囲にご注意ください。');
};
function print() {
  seek(state.k);
  $('paper').innerHTML = paper(state);
  if ($('include').checked)
    for (const el of $('paper').querySelectorAll('[data-note]')) {
      el.textContent = $(el.dataset.note).value.trim();
    }
}
window.addEventListener('beforeprint', print);
window.addEventListener('afterprint', () => $('paper').replaceChildren());
$('print').onclick = () => window.print();
