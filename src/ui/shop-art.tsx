// Картинки товаров лавки и предметов запаса: те же рисунки, что в долине (растения, редкости, вещи лагеря),
// в маленькой рамке.

import { isDecorItem, isPlantItem, type SceneDecor } from '../logic/valley';
import type { Good } from '../logic/shop';
import { DECOR_ANCHORS } from '../logic/valley-district';
import { CampArt } from './valley/camp-art';
import { DecorArt } from './valley/decor-art';
import { PlantArt } from './valley/plant-art';

/** Постоянный сид: картинка товара одна и та же. */
const SEED = 20261124;

function decorScene(kind: SceneDecor['kind']): SceneDecor {
  const a = DECOR_ANCHORS[kind][0];
  return { id: kind, kind, anchor: 0, seed: SEED, plantedAt: 0, x: a.x, y: a.y, layer: 0 };
}

/** Рамка вокруг рисунка в координатах долины. */
const DECOR_VIEW: Record<SceneDecor['kind'], (x: number, y: number) => string> = {
  // Олень с рогами — до 34 единиц над копытами на первом месте у воды.
  deer: (x, y) => `${x - 14} ${y - 36} 24 38`,
  fireflies: (x, y) => `${x - 27} ${y - 29} 54 30`,
  rainbow: (x, y) => `${x - 74} ${y - 74} 148 78`,
};

export function GoodArt({ good }: { good: Good }) {
  let view: string;
  let art;
  switch (good.kind) {
    case 'plant':
      // Цветы низкие — рамка теснее, чтобы их было видно.
      view = good.id === 'flowers' ? '-9 -14 18 16' : '-15 -28 30 31';
      art = <PlantArt kind={good.id} size="medium" seed={SEED} />;
      break;
    case 'decor': {
      const d = decorScene(good.id);
      view = DECOR_VIEW[good.id](d.x, d.y);
      art = <DecorArt d={d} />;
      break;
    }
    case 'camp':
      view = '-23 -36 46 40';
      art = <CampArt item={{ kind: good.id, x: 0, y: 0 }} />;
      break;
  }
  return (
    <svg class={`good__art good__art--${good.kind}`} viewBox={view} aria-hidden="true">
      {art}
    </svg>
  );
}

/** Картинка предмета из запаса (семя, саженец, редкость): что из него выйдет в долине. */
export function ItemArt({ item }: { item: string }) {
  if (isDecorItem(item)) return <GoodArt good={{ kind: 'decor', id: item, price: 0 }} />;
  if (isPlantItem(item)) return <GoodArt good={{ kind: 'plant', id: item, price: 0 }} />;
  return null;
}
