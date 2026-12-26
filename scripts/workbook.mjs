import { filmEdition, worksheets, worksheet } from './film-book.mjs';
// Keep the screen and print editions in one order. Page numbers are resolved after
// planning the sections so that reordering a lesson also updates the cross-references.
const fields = {
  composition: '構図',
  photography: '写真',
  painting: '絵画',
  cinema: '映画',
};
const pad = (n) => String(n).padStart(2, '0');

export function workbook(entries, lessons, glossary, esc, film = false) {
  if (film) ({ entries, lessons, glossary } = filmEdition(entries, lessons, glossary));
  const bookTitle = film ? '映画の撮影ノート' : '観察ノート';
  const chapterLink = (id) => link('lesson-' + id, lessons.find((l) => l.id === id).titleJa);
  const sheetLinks = () =>
    '<div class="index-links">' +
    worksheets.map(([key, name]) => link('work-' + key, name + '　' + folio('work-' + key))).join('') +
    '</div>';
  const indexGroups = [];
  const columns = [];
  for (const [field, name] of Object.entries(fields)) {
    const group = entries.filter((e) => e.discipline === field);
    const size = film ? 20 : 16;
    for (let i = 0; i < group.length; i += size) {
      columns.push({ name, rows: group.slice(i, i + size) });
    }
  }
  for (let i = 0; i < columns.length; i += 2) {
    const pair = columns.slice(i, i + 2);
    const start = pair[0].rows[0].id;
    const end = pair.at(-1).rows.at(-1).id;
    indexGroups.push({
      pair,
      name: pair.every((c) => c.name === '映画')
        ? '映画　' + start + ' – ' + end
        : pair.map((c) => c.name).join('・'),
    });
  }
  const indexLinks = () =>
    indexGroups
      .map(({ name }, i) => link('index-' + (i + 1), name + '　' + folio('index-' + (i + 1))))
      .join('');

  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const pages = [];
  const termSheets = new Map();
  const numbers = new Map();
  function add(key, kind, render) {
    pages.push({ key, kind, render });
    numbers.set(key, pages.length);
  }
  const folio = (key) => pad(numbers.get(key));
  const link = (key, text) => `<a href="#${key}">${esc(text)}</a>`;
  const picture = (image) =>
    `<img width="1672" height="941" src="${esc(image.image)}" alt="${esc(image.altJa)}">`;
  const covers = lessons.map((lesson) => byId.get(lesson.coverId).study);
  const chapter = (i) => `第 ${pad(i + 1)} 章　${esc(lessons[i].titleJa)}`;
  const view = (entry) => `<a class="screen" href="/entries/${entry.id}/">図鑑で開く</a>`;
  const running = (
    title,
    extra = '',
  ) => `<header class="running"><a class="brand" href="#contents">Miramenta</a>
    <span>${title}</span>${extra}</header>`;
  const marker = (letter) => `<b class="marker ${letter}">${letter}</b>`;
  function reference(id) {
    const entry = byId.get(id);
    return `<a class="ref" href="#${id}"><span class="code">${entry.id}</span>
      <span>${esc(entry.titleJa)}</span><span class="pg">${folio(id)}</span></a>`;
  }

  add(
    'cover',
    'cover',
    () => `<div class="cover-line"><span>${film ? '映画教室　撮影と編集' : '構図　写真　絵画　映画'}</span><span lang="en">${film ? 'FILM SCHOOL' : 'VISUAL ATLAS'}</span></div>
    <h1 lang="en">Miramenta</h1>
    <div class="cover-img">${picture(covers[0])}</div>
    <div class="cover-type"><p>${bookTitle}</p>
      <div>${lessons.length} 章でたどる、${entries.length} の技法<br>
      <span lang="en">A FIELD GUIDE TO SEEING</span></div>
    </div>
    <p class="cover-note">二つの図から一つを選び、そう見えた理由を言葉にする。<br>手を動かして、次の一枚で試してみる。</p>
    <div class="name-line">名前 <span></span>記録を始めた日 <span></span></div>`,
  );

  const toc = (items) =>
    `<div class="toc">${items
      .map((lesson) => {
        const i = lessons.indexOf(lesson);
        return `<a href="#lesson-${lesson.id}">
      ${picture(covers[i])}<div><strong>${chapter(i)}</strong>
      <p>${esc(lesson.introJa)}</p></div><span class="pg">${folio('lesson-' + lesson.id)}</span></a>`;
      })
      .join('')}</div>`;
  add(
    'contents',
    'contents',
    () => `${running('目次')}
    <h2>このノートの使い方</h2>
    <p>気になる章から、作例を一枚選びます。各技法のページでは、解説を紙で隠して先に図を見ましょう。問いに合う図に丸を付け、手掛かりを余白に書き込みます。最後に章末で答えを確かめ、制作課題に進みます。</p>

    ${toc(lessons.slice(0, 8))}
    ${film ? '<h3>撮影と編集の記入用紙</h3>' + sheetLinks() : '<p class="following">' + link('film', '第 09 – 11 章　映画教室と記入用紙　→　p. ' + folio('film')) + '</p>'}
    <div class="term-links">基礎用語　${Object.entries(fields)
      .filter(([key]) => !film || key === 'cinema')
      .map(([key, label]) => link('terms-' + key + '-1', label + ' ' + folio('terms-' + key + '-1')))
      .join('')}</div>

    <div class="index-links">分野別索引　${indexLinks()}</div>
    <p class="fine">A と B は、表現の目的に応じて選べる二つの条件です。比較図は違いを読み取るための模式図です。カラー作例には本図鑑用に AI で生成した画像を使用しています。</p>`,
  );

  function illustration(study) {
    const marks = study.points.map(({ x, y, markerX, markerY }, i) => {
      const dx = (markerX - x) * 3.2,
        dy = (markerY - y) * 1.8;
      const gap = 4 / Math.hypot(dx, dy);
      return `<g>
        <line x1="${x * 3.2 + dx * gap}" y1="${y * 1.8 + dy * gap}" x2="${markerX * 3.2}" y2="${markerY * 1.8}"/>
        <circle cx="${x * 3.2}" cy="${y * 1.8}" r="4" fill="none"/>
        <circle cx="${markerX * 3.2}" cy="${markerY * 1.8}" r="7.5" fill="#ac3416"/>
        <text x="${markerX * 3.2}" y="${markerY * 1.8 + 2.9}" font-size="8.4" text-anchor="middle" font-weight="bold" stroke="none" fill="white">${i + 1}</text>
      </g>`;
    });
    return `<div class="marked">${picture(study)}
      <svg aria-hidden="true" viewBox="0 0 320 180" stroke="white" stroke-width=".8">${marks.join('')}</svg>
      </div>`;
  }

  function opening(lesson, i) {
    const study = covers[i];
    const caption = study.priorFrame
      ? `<div class="two-shots"><figure>${picture(study.priorFrame)}<figcaption>前の場面　待合室</figcaption></figure>
        <figure>${illustration(study)}<figcaption>次の場面　駅のホーム</figcaption></figure></div>`
      : illustration(study);
    return `${running('作例研究', `<a class="screen" href="/#studies/${lesson.coverId}">作例を操作する</a>`)}
      <h2><span class="big-no">${pad(i + 1)}</span> ${esc(lesson.titleJa)}</h2>
      <div class="opening-photo">${caption}</div>
      <div class="credit"><strong>${esc(study.titleJa)}</strong><span class="fine">生成作例　/　${lesson.coverId}</span></div>
      <div class="points">${study.points
        .map(
          (point, j) => `<div>
        <h3><b>${j + 1}</b>${esc(point.labelJa)}</h3><p>${esc(point.textJa)}</p>
        </div>`,
        )
        .join('')}</div>
      <div class="trial"><h3>紙で試す</h3><p>${esc(lesson.observeJa)}</p></div>
      <div class="chapter-list">${lesson.ids.map(reference).join('')}</div>`;
  }

  function card(lesson, i, id, j) {
    const e = byId.get(id);
    const { singleVariableAB: ab, check, promptVocabulary: p } = e;
    const answer = 'answers-' + lesson.id;
    const captions = ['A', 'B']
      .map((letter, k) => {
        const label = k ? ab.afterLabel : ab.beforeLabel;
        return `<figure><img width="640" height="360" src="/api/v1/plates/${id}-${letter.toLowerCase()}.svg" alt="${esc(k ? ab.afterAltJa : ab.beforeAltJa)}">
        <figcaption>${marker(letter)}${esc(label)}</figcaption></figure>`;
      })
      .join('');
    const vocabulary = (title, a, b) => `<div class="words">
      <h4>${title}</h4>
      <div lang="en"><b>A</b> ${esc(a)}</div>
      <div lang="en"><b>B</b> ${esc(b)}</div></div>`;
    return `${running(`<a href="#lesson-${lesson.id}">${chapter(i)}</a>`, view(e))}
      <div class="technique"><h3 class="sheet-title">${esc(e.titleJa)}</h3>
        <span class="code">${fields[e.discipline]}　${id}</span></div>
      <p class="subtitle" lang="en">${esc(e.titleEn)}</p>
      <div class="question"><strong>問 ${pad(j + 1)}</strong><p>${esc(check.questionJa)}</p></div>
      <div class="duo">${captions}</div>
      <div class="write-line">選んだ図　A　・　B　　手掛かり<span></span>
        ${link(answer, '解答 p. ' + folio(answer))}</div>
      <div class="conditions">
        <div><b>変えるもの</b> ${esc(ab.variable)}</div>
        <div><b>揃える条件</b> ${esc(ab.fixedJa)}</div>
      </div>
      <p class="summary">${esc(e.summaryJa)}</p>
      <div class="look"><div><h4>見比べるポイント</h4><p>${esc(ab.visualDiffJa)}</p></div>
      <div><h4>うまくいかないとき</h4><p>${esc(ab.commonFailureJa)}</p></div></div>
      <div class="trial"><h4>実際に試す</h4><p>${esc(e.practiceJa)}</p></div>
      <div class="prompt-set">
      ${vocabulary('画像', p.beforeImagePrompt, p.imagePrompt)}
      ${vocabulary('動画', p.beforeVideoPrompt, p.videoPrompt)}
      </div>`;
  }

  function solutions(lesson, i) {
    return `${running(`<a href="#lesson-${lesson.id}">${chapter(i)}</a>`)}
      <h3 class="sheet-title">解答と制作課題</h3>
      <ol>${lesson.ids
        .map((id, j) => {
          const { check } = byId.get(id);
          return `<li><a href="#${id}">問 ${pad(j + 1)} ${marker(check.target)}</a>
        <p>${esc(check.reasonJa)}</p></li>`;
        })
        .join('')}</ol>
      <div class="trial"><h4>制作課題</h4><p>${esc(lesson.projectJa)}</p></div>
      <h4>できたら確かめる</h4><p>${esc(lesson.reflectJa)}</p>
      <div class="notes" aria-hidden="true"><span></span><span></span><span></span></div>`;
  }

  function fieldSheets() {
    worksheets.forEach(([key, name], i) => {
      add(
        'work-' + key,
        'worksheet',
        () =>
          running(
            '映画教室　／　記入用紙 0' + (i + 1),
            '<a class="screen" href="/#cinema/' + ['camera', 'dialogue', 'edit'][i] + '">実習を開く</a>',
          ) +
          '<h2>' +
          name +
          '</h2>' +
          worksheet(key, { byId, chapterLink, picture, link }),
      );
    });
  }
  lessons.forEach((lesson, i) => {
    if (!film && i === 8) {
      add(
        'film',
        'contents',
        () => `${running('映画教室', '<a class="screen" href="/film/">映画の分冊を開く</a>')}
        <h2>撮影から編集へ</h2>
        <div class="film-cover">${picture(byId.get('CN-021').study)}</div>
        <p>浮き輪の向こうの船、窓口の二人、残された封筒。港を舞台に、動きと視点と時間を設計します。記入用紙は何度でも印刷して、撮影の前と後に見比べてください。</p>
        ${toc(lessons.slice(8))}
        <h3>記入用紙</h3>${sheetLinks()}
        <div class="index-links">${link('contents', '全体の目次へ')}${link('terms-cinema-1', '映画のことば　' + folio('terms-cinema-1'))}${link('index-3', '映画の続き　' + folio('index-3'))}</div>
        <p class="fine">カラー作例は本図鑑用に AI で生成した画像です。カメラの動きは机の上で小さく再現できます。移動する際は足元と周囲を確かめ、画面を見ながら後ろへ歩くのは避けましょう。</p>`,
      );
      fieldSheets();
    }
    add('lesson-' + lesson.id, 'opening', () => opening(lesson, i));
    lesson.ids.forEach((id, j) => add(id, 'card', () => card(lesson, i, id, j)));
    add('answers-' + lesson.id, 'answers', () => solutions(lesson, i));
  });

  if (film) fieldSheets();
  for (const [group, label] of Object.entries(fields)) {
    const terms = glossary.filter((term) => term.discipline === group);
    const count = Math.ceil(terms.length / 4);
    for (let i = 0; i < count; i++) {
      const key = 'terms-' + group + '-' + (i + 1);
      const slice = terms.slice(4 * i, 4 * i + 4);
      for (const term of slice) termSheets.set(term.id, key);
      add(
        key,
        'terms',
        () => `${running('基礎用語　/　' + label + '　' + (i + 1) + ' / ' + count)}
        <h2>${label}のことば <span class="fine">${pad(i * 4 + 1)} – ${pad(i * 4 + slice.length)}</span></h2>
        ${slice
          .map((term) => {
            const example = byId.get(term.entryIds[0]);
            return `<section>
            <h3>${esc(term.titleJa)} <span class="fine">${esc(term.readingJa)}</span></h3>
            <span lang="en">${esc(term.titleEn)}</span>
            <div class="term-topic">
              <div>
                <p>${esc(term.definitionJa)}</p>
                <p class="try">${esc(term.tryJa)}</p>
              </div>
              <a href="#${example.id}">
                <img width="640" height="360" src="/api/v1/plates/${example.id}-b.svg" alt="${esc(example.singleVariableAB.afterAltJa)}">
                <span>B　${esc(example.titleJa)}</span>
              </a>
            </div>
            <div class="term-refs">図版　${term.entryIds.map((id) => link(id, id + '　p. ' + folio(id))).join('')}</div>
          </section>`;
          })
          .join('')}`,
      );
    }
  }

  function termPages(id) {
    const related = glossary.filter((term) => term.entryIds.includes(id));
    const sheets = new Set(related.map((term) => termSheets.get(term.id)));
    return `<span class="term-pages">関連用語　${[...sheets].map((sheet) => link(sheet, 'p. ' + folio(sheet))).join(' ・ ')}</span>`;
  }

  for (const [i, { pair, name }] of indexGroups.entries()) {
    add(
      'index-' + (i + 1),
      'index',
      () => `${running('分野別索引　' + (i + 1) + ' / ' + indexGroups.length)}
      <h2>${name}</h2>
      <div class="indexes">${pair
        .map(
          ({ name, rows }) => `<section><h3>${name}　${rows[0].id} – ${rows.at(-1).id}</h3>
        ${rows.map((e) => reference(e.id)).join('')}</section>`,
        )
        .join('')}</div>
      <div class="index-links">${film ? sheetLinks() : indexLinks()} ${link('contents', '目次へ')}</div>
      <p class="fine">図版の下の英語は、生成用プロンプトに使える表現です。同じ被写体の説明に A と B をそれぞれ加えて比べます。生成結果はモデルや設定でも変わります。</p>
      <p class="fine" lang="en">Miramenta　/　© 2026 Josh Temple　/　MIT License</p>`,
    );
  }

  return `<!doctype html>
    <html lang="ja"><head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Miramenta ${bookTitle}</title>
      <meta name="description" content="図を見比べて答えを選び、制作で試す。A4で印刷できる観察ノートです。">
      <link rel="icon" href="/favicon.svg">
      <link rel="stylesheet" href="/workbook.css">
      <script src="/workbook.js" defer></script>
    </head><body class="${film ? 'film-book' : 'full-book'}">
    <nav aria-label="観察ノート" class="toolbar screen">
      <a href="${film ? '/#cinema' : '/#practice'}">${film ? '映画教室へ' : '見る練習へ'}</a>${link('contents', '目次')} ${link('index-1', '索引')}
      <button hidden data-print="all">全 ${pages.length} ページを印刷</button>
    </nav>
    <main>${pages
      .map(
        ({ key, kind, render }, i) => `<article id="${key}" class="page ${kind}">
      <div class="body">${render()}</div>
      <footer>${link('contents', 'Miramenta　/　' + bookTitle)}
      ${kind === 'card' ? termPages(key) : ''}
      <button hidden class="screen" data-print="single">このページを印刷</button>
      <span class="pg">${pad(i + 1)}</span></footer>
    </article>`,
      )
      .join('\n')}</main></body></html>`;
}
