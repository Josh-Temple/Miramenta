// All chapter offsets are frame counts. Use this for both the MP4 and the
// offline player so neither carries a second list of lesson IDs or start times.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

export const fps = 24;
export const timing = { prompt: 3, motion: 4, answer: 7 };

export function filmTimeline() {
  const data = (name) => JSON.parse(readFileSync('data/' + name + '.json', 'utf8'));
  const units = data('lessons').filter((l) => ['camera', 'viewpoint', 'editing'].includes(l.id));
  const byId = new Map(data('entries').map((e) => [e.id, e]));
  const segments = [];
  let frameCount = 0;
  function add(title, seconds, info) {
    const frames = seconds * fps;
    segments.push({ title, start: frameCount, frames, ...info });
    frameCount += frames;
  }
  const cover = byId.get('CN-033').study.inserts[0];
  add('映画教室　カメラワークから編集まで', 6, {
    image: cover.image,
    heading: 'カメラワークから編集まで',
    info: 'A と B を見比べて、問いに合う画を選びます。',
    tag: '映画教室　／　24 の技法',
  });
  for (const [i, l] of units.entries()) {
    const tag = '第 ' + (i + 1) + ' 章　／　' + l.titleJa;
    add(tag, 5, {
      image: byId.get(l.coverId).study.image,
      heading: l.titleJa,
      info: [
        '位置、向き、画角。何が変わったかを探します。',
        '二人の目と封筒の動きを追ってみましょう。',
        '見る順番と、画面に残す長さを比べます。',
      ][i],
      tag: '映画教室　／　第 ' + (i + 1) + ' 章',
    });
    for (const id of l.ids) {
      const entry = byId.get(id);
      assert.equal(entry.motion.fps, fps);
      assert.ok(entry.motion.durationSeconds <= timing.motion);
      add(id + ' ' + entry.titleJa, timing.prompt + timing.motion + timing.answer, { entry, tag, group: i });
    }
  }
  add('次の一枚へ', 6, {
    image: byId.get('CN-033').study.inserts[2].image,
    heading: '同じ場面を、二つの撮り方で。',
    info: '一つだけ条件を変え、変わったことを言葉にしよう。',
    tag: '映画教室　／　実践',
  });
  return { segments, frameCount };
}
