import { studies, takes, images } from './lessons.mjs';
import data from './cuts.json';
import { kitUrl } from './release.mjs';
import { defaults, harbour, serialize } from './plan/model.mjs';

const offline = import.meta.env.MODE === 'standalone';
const videoUrl = (e) => (offline ? e.path : '/studio/media/' + e.slug + '.mp4?v=' + e.revision);
const fieldUrl = (id) => '/#field/' + id;
const guideUrl = offline ? 'Miramenta-Shoot-Guide.pdf' : '/studio/Miramenta-Shoot-Guide.pdf';
const $ = (id) => document.getElementById(id);
const { edits, sources } = data;
const player = $('film'),
  other = $('alt'),
  show = $('show');
const range = $('frame');
const frameId = (k) => 'F' + String(k).padStart(3, '0');
const sceneId = (e) => e.slug.slice(0, 6);
const takeId = (e) => e.slug.slice(7);
const plans = (id) => edits.filter((e) => sceneId(e) === id);
const active = (el, state) => el.setAttribute('aria-pressed', String(state));
const current = (el, state) =>
  state ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current');
const set = (id, text) => {
  if ($(id).textContent !== text) $(id).textContent = text;
};
function node(type, text, cls) {
  const el = document.createElement(type);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function link(host, label, url, cls = '') {
  const a = node('a', label, cls);
  a.href = url;
  $(host).append(a);
  return a;
}
function action(host, label, run) {
  const b = node('button', label);
  b.type = 'button';
  b.addEventListener('click', run);
  $(host).append(b);
  return b;
}

let edit,
  study,
  frame = 0,
  comparison,
  speed = 1;
let callback,
  loading = true,
  failed = false,
  playing = false;
let requestId = 0;
const stats = [];
function cues() {
  const last = edit.frames - 1;
  if (edit.values) {
    return [
      [0, '始点'],
      [48, '中間'],
      ...(takeId(edit) === 'A'
        ? [
            [67, '広角端'],
            [70, '2%超'],
          ]
        : []),
      [last, '終点'],
    ];
  }
  if (edit.cue != null)
    return [
      [0, '頭'],
      [60, 'Jの音'],
      [72, '画'],
      [84, 'Lの音'],
      [last, '末尾'],
    ];
  if (study.id === 'CN-011')
    return [
      [0, '頭'],
      [23, '引きの末尾'],
      [24, '手元の頭'],
      [last, '末尾'],
    ];
  return [
    [0, '頭'],
    [23, '寄りの末尾'],
    [24, '次の画'],
    ...(edit.frames > 48 ? [[48, '最後の画']] : []),
    [last, '末尾'],
  ];
}
function makeTrack(parts) {
  const row = node('div', undefined, 'track');
  for (const [title, frames] of parts) {
    const cell = node('span', title);
    cell.style.flex = String(frames);
    row.append(cell);
  }
  $('tracks').append(row);
}
function cutLabel(key) {
  if (key === 'Room' || key === 'Platform') return sources[key].label;
  if (study.id === 'CN-033') return key === 'C1' ? '乗客' : key === 'Detail' ? '封筒' : key;
  if (key === 'Detail') return 'D 手元';
  if (key === 'V') return 'V 引き';
  if (key === 'W') return 'W 全景';
  return key;
}
function tracks() {
  $('cues').replaceChildren();
  for (const [k, label] of cues()) {
    const b = action('cues', frameId(k) + ' ' + label, () => seek(k));
    b.dataset.frame = k;
  }
  $('tracks').replaceChildren();
  if (edit.slug === 'CN-021-A')
    makeTrack([
      ['焦点距離を短くする', 67],
      ['24 mm 固定', 29],
    ]);
  else if (edit.values) makeTrack([[sources[takeId(edit)].label, 96]]);
  else makeTrack(edit.cuts.map((c) => [cutLabel(c.key), c.count]));
  if (edit.cue != null)
    makeTrack([
      ['時計', edit.cue],
      ['列車', edit.frames - edit.cue],
    ]);
}
function info(k) {
  const cut = edit.cuts.find((c) => k >= c.dst && k < c.dst + c.count);
  const key = cut.key;
  const src = sources[key];
  const local = cut.src + k - cut.dst;
  const photo = images[key] || study.brief;
  const currentFrame = frameId(k) + '　' + photo;
  if (edit.values) {
    const [x, ideal, lens, width, beacon, read] = edit.values[k];
    const delta = (width / edit.values[0][3] - 1) * 100;
    return {
      labels: ['前進', '設定 / 必要（mm）', '白線の中心間', '灯台高 / 始点'],
      values: [
        x.toFixed(3) + ' m',
        lens.toFixed(2) + ' / ' + ideal.toFixed(2),
        width.toFixed(1) + ' px',
        beacon.toFixed(1) + '%',
      ],
      basis:
        '出力幅1,920 pxの予測。始点比 ' +
        (delta > 0 ? '+' : '') +
        delta.toFixed(1) +
        '%。フルHDの映像から読んだ幅は ' +
        read.toFixed(2) +
        ' px。' +
        (edit.slug === 'CN-021-A' && k >= 67 ? '広角端で制限中。' : ''),
      description:
        frameId(k) +
        '　白線の予測幅は ' +
        width.toFixed(1) +
        ' px。灯台は開始時の ' +
        beacon.toFixed(1) +
        '%。無音。',
    };
  }
  if (edit.cue != null) {
    const label = k < edit.cue ? '時計の音' : k === edit.cue ? '音の交点' : '列車の音';
    return {
      labels: ['今の画', '今の音', '画の切点', '音の中心'],
      values: [src.label, label, 'F072', frameId(edit.cue)],
      basis:
        '音の中心は ' +
        (edit.cue * 2000).toLocaleString('ja-JP') +
        ' サンプル。前後5 msずつ音が重なります。48 kHz・0起点。',
      description: currentFrame + '　' + label + '。' + (k === edit.cue ? '時計から列車へ音が移る。' : ''),
    };
  }
  const face = key === 'C2' ? '左向き' : key === 'W' ? '向かい合う' : '右向き';
  if (study.id === 'CN-004')
    return {
      labels: ['カメラ', '立つ側', '画面の向き', '素材のコマ'],
      values: [key, ['C1', 'C2'].includes(key) ? '手前側' : '奥側', face, frameId(local)],
      basis: '手前と奥は乗客を撮るC1を基準に表示。全景Wも奥側から撮影しています。',
      description: currentFrame + '　無音。',
    };
  if (study.id === 'CN-011')
    return {
      labels: ['画角', '出力のコマ', '素材のコマ', '3Dシーン'],
      values: [key === 'V' ? 'V 引き' : 'D 手元', frameId(k), frameId(local), frameId(local + src.first)],
      basis:
        '動画素材のF000はBlenderシーンのF024。切点の出力F024で、手元の素材を何コマ目から使うかを変えます。',
      description: currentFrame + '　素材の' + frameId(local) + '。無音。',
    };
  return {
    labels: ['カット', '画の内容', '出力のコマ', '素材のコマ'],
    values: [Math.floor(k / 24) + 1 + ' / 3', cutLabel(key), frameId(k), frameId(local)],
    basis: '1カットは1秒。前後の横顔には同じ素材のF000〜F023を使います。全案とも無音です。',
    description: currentFrame + '　無音。',
  };
}
function display(k, force = false) {
  k = Math.min(edit.frames - 1, Math.max(0, Math.round(k)));
  if (!force && frame === k) return;
  frame = k;
  set('position', frameId(k));
  const setup = $('shotPlan');
  if (setup) setup.hash = serialize({ ...defaults, ...harbour[takeId(edit)] }, 0, k);
  set('elapsed', (k / 24).toFixed(2) + ' / ' + (edit.frames / 24).toFixed(2) + ' 秒');
  range.value = String(k);
  range.setAttribute('aria-valuetext', frameId(k) + '、全' + edit.frames + 'コマ');
  $('tracks').style.setProperty('--position', (100 * (k + 0.5)) / edit.frames + '%');
  $('back').disabled = !k && !playing;
  $('ahead').disabled = k === edit.frames - 1 && !playing;
  for (const b of $('cues').children) current(b, Number(b.dataset.frame) === k);
  const { labels, values, basis, description } = info(k);
  if (force) {
    stats.length = 0;
    $('stats').replaceChildren();
    labels.forEach((label) => {
      const pair = node('div');
      const dd = node('dd');
      pair.append(node('dt', label), dd);
      stats.push(dd);
      $('stats').append(pair);
    });
  }
  values.forEach((value, i) => {
    if (stats[i].textContent !== value) stats[i].textContent = value;
  });
  set('basis', basis);
  set('current', description);
}
function linkPosition() {
  if (!offline && edit) {
    try {
      history.replaceState(history.state, '', '#' + edit.slug + (frame ? '.' + frame : ''));
    } catch {}
  }
}
function controls() {
  set('playText', playing ? '停止' : '再生');
  set('playIcon', playing ? 'Ⅱ' : '▶');
  $('play').disabled = failed;
  $('screen').disabled = failed;
  $('compare').disabled = failed;
  $('back').disabled = !frame && !playing;
  $('ahead').disabled = frame === edit.frames - 1 && !playing;
}
function cancel() {
  if (callback !== undefined) {
    if (player.cancelVideoFrameCallback) player.cancelVideoFrameCallback(callback);
    else cancelAnimationFrame(callback);
    callback = undefined;
  }
}
function pause() {
  requestId++;
  playing = false;
  player.pause();
  cancel();
  if (edit) controls();
}
function follow() {
  if (!playing) return;
  if (player.requestVideoFrameCallback)
    callback = player.requestVideoFrameCallback((time, { mediaTime }) => {
      if (!playing) return;
      display(Math.round(mediaTime * 24));
      follow();
    });
  else
    callback = requestAnimationFrame(() => {
      if (!playing) return;
      display(Math.floor(player.currentTime * 24 + 1e-6));
      follow();
    });
}
function cueVideo(el, k) {
  if (el.readyState < 1 || el.error) return;
  // Seek just inside the requested frame so that timestamps such as 23/24
  // cannot fall on the previous sample when rounded by a browser.
  const at = k === 0 ? 0 : (k + 0.25) / 24;
  if (Math.abs(el.currentTime - at) > 0.0001) el.currentTime = at;
}
function seek(k) {
  pause();
  display(k);
  if (!loading) cueVideo(player, frame);
  if (comparison) cueVideo(other, frame);
  linkPosition();
}
async function toggle() {
  if (playing) {
    seek(frame);
    return;
  }
  if (failed) return;
  if (comparison) split(false);
  if (player.ended || frame === edit.frames - 1) seek(0);
  const ticket = ++requestId;
  set('warning', '');
  playing = true;
  controls();
  player.playbackRate = speed;
  try {
    await player.play();
    if (ticket === requestId) follow();
  } catch {
    if (ticket === requestId) {
      pause();
      if (!failed) set('warning', '再生を開始できませんでした。もう一度押すか、下のMP4を開いてください。');
    }
  }
}
player.addEventListener('loadedmetadata', () => {
  loading = false;
  if (frame) cueVideo(player, frame);
  player.playbackRate = speed;
});
player.addEventListener('ended', () => {
  pause();
  display(edit.frames - 1);
  linkPosition();
});
player.addEventListener('pause', () => {
  if (playing && player.paused && !player.ended) {
    pause();
    linkPosition();
  }
});
player.addEventListener('error', () => {
  if (!player.error) return;
  failed = true;
  pause();
  split(false);
  set(
    'error',
    offline
      ? '映像を開けません。ZIPをすべて展開し、フォルダの位置を確認してください。'
      : '映像を読み込めません。通信やMP4の再生環境を確認してください。',
  );
  $('error').hidden = false;
  link('error', 'MP4を直接開く', videoUrl(edit));
  action('error', 'もう一度読み込む', () => choose(edit, frame));
  $('answers').open = true;
  controls();
});
$('play').onclick = toggle;
$('back').onclick = () => seek(frame - 1);
$('ahead').onclick = () => seek(frame + 1);
range.oninput = () => seek(Number(range.value));
$('half').onclick = () => {
  speed = speed === 1 ? 0.5 : 1;
  player.playbackRate = speed;
  active($('half'), speed === 0.5);
};
$('loop').onclick = () => {
  player.loop = !player.loop;
  active($('loop'), player.loop);
};
$('silent').onclick = () => {
  player.muted = !player.muted;
  active($('silent'), player.muted);
};

// Compare paused frames. Browsers cannot guarantee that two playing video tags
// present the same frame at the same instant.
function boundary() {
  const pct = $('wipe').value;
  $('stage').style.setProperty('--wipe', pct + '%');
  set('wipeValue', pct + '%');
  if (comparison)
    $('wipe').setAttribute(
      'aria-valuetext',
      comparison.title + ' ' + pct + '%、' + edit.title + ' ' + (100 - pct) + '%',
    );
}
function split(on) {
  comparison = undefined;
  if (on) {
    seek(frame);
    const match = edit.values
      ? takeId(edit) === 'A'
        ? 'C'
        : 'A'
      : takeId(edit) === 'Match'
        ? 'Repeat'
        : 'Match';
    comparison = edits.find((e) => e.slug === study.id + '-' + match);
    other.preload = 'auto';
    other.src = videoUrl(comparison);
    set('left', comparison.title);
    set('right', edit.title);
    boundary();
  } else if (other.hasAttribute('src')) {
    other.removeAttribute('src');
    other.load();
  }
  for (const id of ['bar', 'compareBar', 'legends', 'alt']) $(id).hidden = !comparison;
  active($('compare'), Boolean(comparison));
  set('compare', comparison ? '重ね合わせを終了' : '同じコマで重ねる');
}
other.onloadedmetadata = () => {
  if (comparison) cueVideo(other, frame);
};
other.onerror = () => {
  if (!comparison) return;
  split(false);
  set('warning', '比較用の映像がありません。案を一つずつ切り替えてください。');
};
$('compare').onclick = () => split(!comparison);
$('wipe').oninput = boundary;
// Keep plan selection next to the player, including on compact screens.
const small = matchMedia('(max-width: 760px)');
function dock() {
  const prior = document.activeElement;
  const target = small.matches ? $('narrowChoices') : document.querySelector('.options');
  const pick = $('pick');
  if (pick.parentElement === target) return;
  target.prepend(pick);
  if (pick.contains(prior)) prior.focus({ preventScroll: true });
}
small.addEventListener('change', dock);
dock();
const dialog = $('screening');
function slate(text, button) {
  show.pause();
  show.hidden = true;
  $('slate').hidden = false;
  set('prompt', text);
  set('roll', button);
  if (dialog.open) $('roll').focus();
}
$('screen').onclick = () => {
  seek(frame);
  split(false);
  show.src = videoUrl(edit);
  show.muted = player.muted;
  show.playbackRate = 1;
  slate(
    edit.cue == null
      ? '映像を一度ご覧ください。'
      : show.muted
        ? '消音で上映します。音を聞くには、閉じて消音を解除してください。'
        : '音が出ます。音量を調整してから上映してください。',
    '上映する',
  );
  dialog.showModal();
  $('roll').focus();
};
$('roll').onclick = async () => {
  show.currentTime = 0;
  show.hidden = false;
  $('slate').hidden = true;
  $('close').focus({ preventScroll: true });
  try {
    await show.play();
  } catch {
    if (dialog.open && !show.hidden)
      slate('上映できませんでした。再生環境を確認してください。', 'もう一度試す');
  }
};
show.onended = () => slate(study.question, 'もう一度見る');
show.onerror = () => {
  if (dialog.open) slate('映像を開けませんでした。', 'もう一度試す');
};
$('close').onclick = () => dialog.close();
dialog.onclose = () => {
  show.pause();
  show.removeAttribute('src');
  show.load();
};
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (playing) seek(frame);
  if (dialog.open && !show.paused) slate('上映を中断しました。', '初めから見る');
});
window.addEventListener('pagehide', () => {
  pause();
  show.pause();
});
function resources() {
  const name = study.id;
  $('resources').replaceChildren();
  link('resources', '実習ガイド　' + study.pages + 'ページ', guideUrl + '#page=' + parseInt(study.pages, 10));
  link('resources', 'この案をMP4で開く', videoUrl(edit));
  if (name === 'CN-021') {
    link(
      'resources',
      'この案とコマから撮影設計票を作る',
      offline ? 'Miramenta-Camera.html' : '/studio/plan/',
    ).id = 'shotPlan';
    link(
      'resources',
      '撮影設計票の記入例（PDF）',
      (offline ? '' : '/studio/') + 'Miramenta-Camera-Examples.pdf',
    );
  }
  if (import.meta.env.MODE === 'standalone') {
    link('resources', 'この案のタイムライン（OTIO）', '06_Timelines/' + edit.slug + '.otio');
    link('resources','パンとシャッターの設計票','09_Pan/Miramenta-Pan.html');
    link('resources', '16案の編集プロジェクト（Blender）', '06_Timelines/Miramenta-Edits.blend');
    link('resources', '全案の編集表（CSV）', '06_Timelines/Cut-list.csv');
    if (edit.values) {
      link('resources', '図鑑の計算表（CSV）', edit.path.replace('.mp4', '.csv'));
      link('resources', '映像から測った白線の幅（CSV）', edit.path.replace('.mp4', '-decoded.csv'));
    } else if (name === 'CN-004') {
      link('resources', '撮影割り（CSV）', '02_Counter/' + edit.slug + '.csv');
    } else if (edit.cue != null) {
      link('resources', '音の切点表（CSV）', '03_Platform/CN-015-Cues.csv');
      for (const [id, t] of [
        [takeId(edit), 'この案の音声'],
        ['Clock', '時計だけ'],
        ['Train', '列車だけ'],
      ]) {
        link('resources', t + '（WAV）', '03_Platform/CN-015-' + id + '.wav');
      }
    }
    if (!edit.values) {
      for (const k of new Set(edit.cuts.map((c) => c.key))) {
        link('resources', '素材　' + sources[k].label + '（MP4）', sources[k].path);
      }
    }
    const sets = new Set(edit.cuts.map((c) => sources[c.key].path.split('/')[0]));
    for (const dir of sets)
      link(
        'resources',
        '3Dセット　' +
          { '01_Harbour': '港', '02_Counter': '窓口', '03_Platform': '待合室と駅' }[dir] +
          '（Blender）',
        '05_Blender/' + dir + '.blend',
      );
  } else {
    link('resources', '現場ノートで条件を変える', fieldUrl(name));
    link('resources', '撮影と編集の実習（PDF・4ページ）', '/studio/Miramenta-Workshop.pdf');
    link('resources', 'フルHD素材と編集データを入手', kitUrl);
    for (const id of study.links)
      link(
        'resources',
        '関連実習　' +
          id +
          '　' +
          {
            'CN-001': 'ズームと移動',
            'PH-001': '後退と切り抜き',
            'CN-011': '動作つなぎ',
            'CP-001': '視線の余白',
            'CN-004': '視線の軸',
            'CN-039': 'スロー再生',
            'CN-033': 'モンタージュ',
            'CN-015': '音の切点',
          }[id],
        fieldUrl(id),
      );
  }
  $('readout').replaceChildren();
  if (edit.values) $('readout').append(node('li', takes[takeId(edit)][1]));
  else
    for (const c of edit.cuts) {
      $('readout').append(
        node('li', frameId(c.dst) + '〜' + frameId(c.dst + c.count - 1) + '　' + images[c.key]),
      );
    }
  if (edit.cue != null)
    $('readout').append(
      node(
        'li',
        '音は時計から列車へ。切り替えの中心は' +
          frameId(edit.cue) +
          '、' +
          (edit.cue / 24).toFixed(1) +
          '秒。',
      ),
    );
}
function choose(next, k = 0) {
  pause();
  split(false);
  if (dialog.open) dialog.close();
  const entering = sceneId(next) !== study?.id;
  edit = next;
  study = studies.find((s) => s.id === sceneId(edit));
  const take = takeId(edit);
  const group = plans(study.id);
  const hasSound = edit.cue != null;
  if (entering) {
    $('variants').replaceChildren();
    for (const [i, e] of group.entries()) {
      const id = takeId(e);
      const button = action('variants', undefined, () => {
        const keep = edit.cue == null && study.id !== 'CN-033';
        choose(e, keep ? Math.min(frame, e.frames - 1) : 0);
        linkPosition();
      });
      const code = node('span', e.values ? id : String(i + 1).padStart(2, '0'), 'code');
      button.append(code, node('span', e.title), node('small', takes[id][0]));
    }
    $('answers').open = false;
    for (const key of ['ask', 'observe', 'task', 'exercise', 'note']) set(key, study[key]);
    set('heading', study.title);
    set('count', group.length + '案');
    set('visual', study.brief);
    $('compare').hidden = !edit.values && study.id !== 'CN-011';
    $('silent').hidden = !hasSound;
    for (const a of $('topics').children) current(a, a.dataset.id === study.id);
    $('field')?.setAttribute('href', fieldUrl(study.id));
    document.title = study.short + ' — 映画の実習室 — Miramenta';
  }
  for (const [i, b] of Array.from($('variants').children).entries()) active(b, group[i] === edit);
  set(
    'kicker',
    study.id + '  /  ' + edit.frames + ' FRAMES  /  24 FPS  /  ' + (hasSound ? '音あり' : '無音'),
  );
  set('idea', edit.title + '　' + takes[take][1]);
  set('duration', frameId(edit.frames - 1));
  range.max = String(edit.frames - 1);
  loading = true;
  failed = false;
  $('error').hidden = true;
  set('warning', '');
  player.setAttribute('aria-label', study.short + '　' + edit.title);
  tracks();
  resources();
  display(k, true);
  controls();
  player.src = videoUrl(edit);
  player.load();
}
function fromHash() {
  const spec = /^#(CN-\d{3})(?:-([a-zA-Z0-9]+))?(?:\.(\d{1,5}))?$/.exec(location.hash);
  const group = plans(spec?.[1]);
  const selected = group.find((e) => takeId(e) === spec?.[2]) ?? group[0] ?? edits[0];
  choose(selected, Number(spec?.[3] || 0));
}
$('share').hidden = offline;
$('share').onclick = (ev) => {
  ev.preventDefault();
  seek(frame);
  const url = new URL(location.href);
  url.hash = edit.slug + '.' + frame;
  try {
    history.replaceState(history.state, '', url.hash);
  } catch {}
  if (navigator.clipboard?.writeText)
    navigator.clipboard
      .writeText(url.href)
      .then(() => set('warning', 'このコマのURLをコピーしました。'))
      .catch(() => set('warning', 'アドレス欄からこのコマのURLをコピーできます。'));
  else set('warning', 'アドレス欄からこのコマのURLをコピーできます。');
};
document.querySelector('.skip').onclick = (ev) => {
  ev.preventDefault();
  $('deck').focus();
};
if (import.meta.env.MODE === 'standalone') {
  $('brand').href = '#CN-021';
  link('more','7秒の短編','08_Sequence/index.html');
  link('more', '編集表', '06_Timelines/Cut-list.csv');
  link('more', '実習ガイド', guideUrl);
  link('more', '素材一覧', 'FILES.html', 'download');
  link('license', 'MIT License', 'LICENSE');
  set(
    'edition',
    'フルHD版。素材と編集プロジェクトは同じフォルダ構成で保存してください。Blenderのシーン名で案を選べます。',
  );
} else {
  link('more','7秒の短編','/studio/sequence/');
  link('more', '現場ノート', '/#field').id = 'field';
  link('more', '実習ガイド', guideUrl);
  link('more', '素材一式を入手', kitUrl, 'download');
  link('license', '教材とソース', 'https://github.com/Josh-Temple/Miramenta');
  set(
    'edition',
    'Web版は960 × 540 px。素材一式にはフルHDの映像、WAV、編集表、OTIOとBlenderのプロジェクトが入っています。',
  );
}
for (const [i, s] of studies.entries()) {
  const a = link('topics', s.short, '#' + s.id);
  a.dataset.id = s.id;
  a.prepend(node('span', String(i + 1).padStart(2, '0')));
  a.onclick = (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
    if (location.hash === '#' + s.id) {
      ev.preventDefault();
      fromHash();
    }
  };
}
addEventListener('hashchange', fromHash);
fromHash();
