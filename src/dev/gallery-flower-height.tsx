// Галерея: подсолнухи и лён ниже (правка 22.12.2026) — рядом с маленькими деревьями, как в долине.

import type { PlantKind, PlantSize } from '../model/types';
import { plantName } from '../ui/labels';
import { PALETTE } from '../ui/palette';
import { PlantArt } from '../ui/valley/plant-art';

const STEP = 26;

/** Растение в ряду: вид, размер, сид. */
type Item = [PlantKind, PlantSize, number];

/** Растения в ряд на траве. */
function Row({ items }: { items: Item[] }) {
  const w = STEP * (items.length + 1);
  return (
    <svg class="gallery__flower-row" viewBox={`0 -30 ${w} 34`} aria-hidden="true">
      <rect x="0" y="-30" width={w} height="30" fill="var(--color-sky)" />
      <rect x="0" y="0" width={w} height="4" fill={PALETTE.valleyMid} />
      {items.map(([kind, size, seed], i) => (
        <g key={i} transform={`translate(${STEP * (i + 1)} 0)`}>
          <PlantArt kind={kind} size={size} seed={seed} />
        </g>
      ))}
    </svg>
  );
}

const FLOWERS: PlantKind[] = ['sunflower', 'flax', 'flowers'];
const SMALL_TREES: PlantKind[] = ['apple', 'hazel', 'rowan', 'oak', 'birch'];
const SIZES: PlantSize[] = ['small', 'medium', 'large'];

export function FlowerHeightSection() {
  return (
    <section class="card">
      <h2>Подсолнухи и лён ниже</h2>
      <p class="muted small">
        Правка 22.12: подсолнух был до ~18,6 единиц вместе с головкой, лён — до ~13,6, а маленькая яблоня и орешник — около 12–13. Теперь
        подсолнух — стебель 8 вместо 14, головка чуть меньше (верх — не выше ~11,5); лён — стебель 6,5 вместо 10 (верх — не выше ~9,4). Ширина
        та же. Цветы Разведки (~6,5) не менялись.
      </p>
      {FLOWERS.map((kind) => (
        <div key={kind}>
          <h3 class="gallery__row-title">
            {plantName({ kind, size: 'medium' })}: маленькие, средние, большие — между маленькими деревьями
          </h3>
          <Row
            items={[
              ...SIZES.flatMap((size, j): Item[] => [
                [SMALL_TREES[(j * 2) % SMALL_TREES.length]!, 'small', 3 + j],
                [kind, size, 1 + j],
                [kind, size, 11 + j],
              ]),
              [SMALL_TREES[1]!, 'small', 9],
            ]}
          />
        </div>
      ))}
      <h3 class="gallery__row-title">Вперемешку: маленькие деревья всех видов и большие подсолнухи и лён</h3>
      <Row
        items={SMALL_TREES.flatMap((tree, i): Item[] => [
          [tree, 'small', 20 + i],
          [i % 2 ? 'flax' : 'sunflower', 'large', 30 + i],
        ])}
      />
    </section>
  );
}

const style = document.getElementById('gallery-flower-height-style') ?? Object.assign(document.createElement('style'), { id: 'gallery-flower-height-style' });
style.textContent = `
  .gallery .gallery__flower-row { border-radius: 8px; margin-bottom: 12px; }
`;
document.head.append(style);
