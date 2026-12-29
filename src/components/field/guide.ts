import { version } from '../../../package.json';
import scenes from '../../../data/field-scenes.json';
import { BY_ID } from '../../data/entries';
import { assetPath } from '../../data/edition';

export const SCENES = scenes.map((scene) => {
  const source =
    scene.image && scene.altJa
      ? { image: assetPath(scene.image), altJa: scene.altJa }
      : BY_ID.get(scene.coverId)!.study!;
  return {
    ...scene,
    image: source.image,
    altJa: source.altJa,
    entries: scene.ids.map((id) => BY_ID.get(id)!),
  };
});
export const fieldUrl = (id = '') => '/#field' + (id ? '/' + id : '');
export const fieldEdition = 'v' + version + ' 試用版　編集上の比較例。実機での測定・外部査読は未実施。';
export const pageNumber = (n: number) => String(n).padStart(2, '0');
