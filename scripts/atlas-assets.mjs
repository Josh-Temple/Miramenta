import { sequencePage } from './sequence-page.mjs';
import { cameraPage, panPage } from './camera-page.mjs';
import { readingText, aliasesOf } from './vocabulary.mjs';
import checks from '../data/checks.json' with { type: 'json' };
import studio from '../data/studio.json' with { type: 'json' };
import { workbook } from './workbook.mjs';
import { renderPlates } from './render-plates.mjs';

export const escapeXml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export const json = (value) => JSON.stringify(value, null, 2) + '\n';
const sister = 'https://fragmenta-next.pages.dev';

function socialCard(id, section, title, subtitle, tagline, illustration) {
  // Allow for full-width Japanese glyphs and long English titles.
  const size = (text, max) => Math.min(max, Math.floor(1060 / Array.from(text).length));
  const picture = illustration
    .replace('<svg ', '<svg x="640" y="52" ')
    .replace('width="100%" height="100%"', 'width="496" height="279"');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#f8f7f3"/>
  ${picture}
  <g fill="#1d211f" font-family="Georgia, 'Yu Mincho', 'Noto Serif CJK JP', serif">
    <text x="62" y="140" font-size="77" letter-spacing="-3" font-weight="bold">Miramenta</text>
    <text x="66" y="298" fill="#b53618" font-family="monospace" font-size="26">${escapeXml(id)}　/　${escapeXml(section.toUpperCase())}</text>
    <path d="M64 368H1136" stroke="#b8b9b1" stroke-width="2"/>
    <text x="62" y="454" font-size="${size(title, 60)}" font-weight="bold">${escapeXml(title)}</text>
    <text x="64" y="502" font-size="28" fill="#62655f">${escapeXml(subtitle)}</text>
    <text x="64" y="570" font-size="${size(tagline, 28)}" font-family="sans-serif">${escapeXml(tagline)}</text>
  </g>
</svg>\n`;
}

// Each key is a public route. The Vite development server uses the same bytes as Pages.
export async function atlasAssets(entries, lessons, glossary, origin) {
  const assets = new Map();
  const layers = await renderPlates(entries);
  const catalog = {
    schemaVersion: '1.3.0',
    evidenceGuide: { verified: checks.verified, editorial: checks.editorial },
    site: 'Miramenta',
    origin,
    description:
      'Visual, Photography, Painting & Cinema Atlas for the AI Era — Sister site to Fragmenta NEXT',
    sisterSite: {
      name: 'Fragmenta NEXT',
      url: sister + '/',
      llmsTxt: sister + '/llms.txt',
      mcp: sister + '/mcp',
      scope: 'Web UI Patterns, Design Styles, CSS/Tailwind Tokens, Code Audit',
    },
    count: entries.length,
    glossaryUrl: '/api/v1/glossary.json',
    bookUrl: '/book/',
    filmUrl: '/film/',
    studioUrl: '/studio/',
    sequenceUrl: '/studio/sequence/',
    panUrl: '/studio/pan/',
    cameraPlanUrl: '/studio/plan/',
    cameraExamplesUrl: '/studio/Miramenta-Camera-Examples.pdf',
    cameraKitUrl: '/studio/Miramenta-Camera.zip',
    workshopUrl: '/studio/Miramenta-Workshop.pdf',
    screeningSheetUrl: '/studio/Miramenta-Screening.pdf',
    fieldUrl: '/#field',
    lessonsUrl: '/api/v1/lessons.json',
    entries: entries.map((entry, position) => {
      const { id, slug, discipline, status, titleJa, titleEn, taglineJa, keywords, promptVocabulary } = entry;
      const pair = layers.get(id);
      const lesson = lessons.find((unit) => unit.ids.includes(id));
      const beforeUrl = `/api/v1/plates/${id}-a.svg`;
      const afterUrl = `/api/v1/plates/${id}-b.svg`;
      const specUrl = `/api/v1/entries/${id}.json`;
      const ogImageUrl = `/social/${id}.svg`;
      assets.set(beforeUrl, pair.before);
      assets.set(afterUrl, pair.after);
      assets.set(specUrl, json(entry));
      assets.set(ogImageUrl, socialCard(id, discipline, titleJa, titleEn, taglineJa, pair.after));
      return {
        id,
        slug,
        discipline,
        status,
        titleJa,
        readingJa: entry.readingJa,
        titleEn,
        taglineJa,
        keywords,
        promptVocabulary,
        readingText: readingText(entry),
        searchAliases: aliasesOf(id),
        fieldUrl: '/#field/' + id,
        panUrl: ['CN-017', 'CN-024', 'CN-032'].includes(id) ? '/studio/pan/#' + id : undefined,
        sequenceUrl: ['CN-004', 'CN-011', 'CN-015', 'CN-033', 'CN-040'].includes(id)
          ? '/studio/sequence/'
          : undefined,
        studioUrl: studio[id] ? '/studio/#' + id : undefined,
        cameraPlanUrl: ['CN-001', 'CN-021', 'PH-001'].includes(id) ? '/studio/plan/' : undefined,
        fieldTitleJa: entry.fieldNote.titleJa,
        fieldScene: entry.fieldNote.project?.scene,
        fieldEdition: entry.fieldNote.edition,
        fieldEvidence: entry.fieldNote.evidence,
        checkScope: checks.scope.find((item) => item.ids.includes(id))?.detail ?? checks.editorial,
        fieldPage: position + 4,
        pageUrl: '/entries/' + id + '/',
        specUrl,
        ogImageUrl,
        beforeUrl,
        afterUrl,
        termIds: glossary.filter((term) => term.entryIds.includes(id)).map((term) => term.id),
        bookUrl: '/book/#' + id,
        lessonId: lesson.id,
        practiceUrl: '/#practice/' + lesson.id + '/' + id,
        ...(entry.motion ? { motionSeconds: entry.motion.durationSeconds } : {}),
        ...(entry.study ? { studyUrl: '/#studies/' + id } : {}),
      };
    }),
  };
  assets.set(
    '/social/home.svg',
    socialCard(
      'VISUAL ATLAS',
      'Miramenta',
      '構図・写真・絵画・映画の技法図鑑',
      'Composition, Photography, Painting & Cinema',
      `${entries.length} の技法を、図版と実践課題で見比べる`,
      layers.get(entries[0].id).after,
    ),
  );
  assets.set('/api/v1/catalog.json', json(catalog));
  assets.set(catalog.lessonsUrl, json(lessons));
  assets.set(catalog.glossaryUrl, json(glossary));
  assets.set('/book/index.html', workbook(entries, lessons, glossary, escapeXml));
  assets.set('/film/index.html', workbook(entries, lessons, glossary, escapeXml, true));
  assets.set('/studio/sequence/index.html', await sequencePage(origin));
  assets.set('/studio/pan/index.html', await panPage(origin));
  assets.set('/studio/plan/index.html', await cameraPage(origin));
  const pages = [
    origin + '/',
    origin + '/book/',
    origin + '/film/',
    origin + '/studio/',
    origin + '/studio/plan/',
    origin + '/studio/pan/',
    origin + '/studio/sequence/',
    ...catalog.entries.map((item) => origin + item.pageUrl),
  ];
  assets.set(
    '/sitemap.xml',
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...pages.map((url) => '  <url><loc>' + escapeXml(url) + '</loc></url>'),
      '</urlset>',
      '',
    ].join('\n'),
  );
  assets.set('/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
  assets.set(
    '/llms.txt',
    [
      '# Miramenta',
      '',
      '> A Japanese visual atlas of composition, photography, painting and cinema.',
      '> Compare one variable in two illustrations, then try an exercise. Choose A or B to suit the desired effect.',
      '',
      '## Sister site',
      '- [Fragmenta NEXT](' + sister + '/) covers web UI patterns and design styles.',
      '- [Fragmenta llms.txt](' + sister + '/llms.txt)',
      '- [Fragmenta MCP](' + sister + '/mcp)',
      '',
      '## Using the atlas',
      '- [Pan and shutter](/studio/pan/) distinguishes a target crossing from a frame inside tolerance. It compares screen motion, exposure blur and rolling shutter offsets.',
      '- [Camera planning sheet](/studio/plan/) compares focal length, camera travel and background scale. Custom gate, lens limits, frame rate and output crop. Results are projected estimates.',
      '- [Offline camera kit](/studio/Miramenta-Camera.zip) includes both planners, printable targets, CG widths and a local pan measurement tool. Its observation sheets are blank.',
      '- [Worked camera sheets](/studio/Miramenta-Camera-Examples.pdf) include seven examples with an index, including the four harbour CG checks.',
      '- [Screening sheet](/studio/Miramenta-Screening.pdf) links six seven-second cuts by QR code and has two blank response cards. Print single-sided.',
      '- [Four illustrated worksheets](/studio/Miramenta-Workshop.pdf) compare pan timing, rack focus, matching action across a cut, and J and L cuts in a seven-second film.',
      '- [Direct a seven-second film](/studio/sequence/) compares 18 edits of the same scene. Change screen direction, the handover cut and sound timing. Includes a blind screening, cut lists and a printable workshop.',
      '- [Cinema studio](/studio/) compares 16 original CG clips. Open /studio/#CN-021, CN-004, CN-011, CN-015 or CN-033 for a specific exercise.',
      '- [Film school workbook](/film/) includes cinema lessons and printable production sheets.',
      '- [Illustrated workbook](/book/) includes all technique pages, exercises, and chapter answer keys in print order.',
      '- [映画教室・カメラ実習](/#cinema) · [会話の撮影](/#cinema/dialogue) · [カット編集](/#cinema/edit)',
      '- [Catalog](/api/v1/catalog.json) and [lesson order](/api/v1/lessons.json)',
      '- Find a specification at /api/v1/entries/{ID}.json and the article at /entries/{ID}/.',
      '- Compare /api/v1/plates/{ID}-a.svg and /api/v1/plates/{ID}-b.svg.',
      '- [Glossary](/api/v1/glossary.json) includes Japanese readings, English names, definitions, experiments and entryIds.',
      '- Use singleVariableAB.beforeAltJa and afterAltJa for Japanese descriptions of the illustrations.',
      '- [Sitemap](/sitemap.xml)',
      '- [Field notes](/#field) include a decision, limits and a repeatable test for each technique. Open /#field/{ID} or read the fieldNote object in its entry JSON.',
      '- A fieldNote.project provides a detailed exercise with setup, comparison, handoff, limits and rationale. Notes are editorial examples. Calculations and diagrams are not measured results or third-party reviews.',
      '- [HTTP MCP](/mcp) offers search_miramenta, get_entry_spec and compose_visual_prompt.',
      '- Search accepts space-separated keywords. To compose A, include the relevant IDs in beforeIds as well as ids.',
      '- singleVariableAB.fixedJa describes controls. practiceJa contains the exercise. related lists recommended reading.',
      '- For animated comparisons, motion.cues gives the frames to inspect at motion.fps frames per second.',
      '- For self-study, show check.questionJa first. After the reader chooses A or B, reveal check.target and check.reasonJa.',
      '- Study images are AI-generated examples. Diagrams illustrate relationships qualitatively.',
      '',
      '## Practice and annotated studies',
      ...lessons.map(
        (l) =>
          `- [${l.titleJa}](/#practice/${l.id}/${l.ids[0]}) · [${l.coverId} ${entries.find((e) => e.id === l.coverId).study.titleJa}](/#studies/${l.coverId})`,
      ),
      '',
      '## Indexed entries',
      ...catalog.entries.map(
        (e) =>
          `- [${e.id} ${e.titleJa} (${e.titleEn})](${e.pageUrl}) · ${e.discipline} · [JSON](${e.specUrl})`,
      ),
      '',
    ].join('\n'),
  );
  return assets;
}
