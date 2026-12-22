// Галерея: олень у воды (22.12.2026). Было: места в стороне от реки, светлые рога терялись на холмах.
// Стало: передние копыта в паре шагов от воды (watersideX в src/logic/valley-district.ts), рога тёмные (DEER_ANTLERS).
// Показано в настоящей долине — кусок панорамы у реки, со всеми тремя оленями.

import type { Completion } from '../logic/rewards';
import { createRng } from '../logic/rng';
import { emptyValley, plantForCompletion, plantItem } from '../logic/valley';
import { depthScale, OBJECT_SCALE, riverX, WORLD } from '../logic/valley-district';
import { BRANCHES, type ValleyState } from '../model/types';
import { PALETTE } from '../ui/palette';
import { DEER_SCALE, DeerArt } from '../ui/valley/decor-art';
import { SCENE_HEIGHT, ValleyScene } from '../ui/valley/ValleyView';

const NOW = new Date(2026, 11, 1, 12, 0).getTime();

/** Места и рога до правки. */
const OLD_SPOTS = [
  { x: 288, y: 214 },
  { x: 198, y: 172 },
  { x: 262, y: 152 },
];
const OLD_ANTLERS = { color: '#cfae84', beam: 0.9, tine: 0.65 };

function grown(n: number): ValleyState {
  let v = emptyValley();
  for (let i = 0; i < n; i++) {
    const c: Completion = { kind: 'timed', branch: BRANCHES[i % BRANCHES.length]!, minutes: [5, 15, 30][i % 3]!, full: true };
    v = plantForCompletion(v, c, NOW - (n - i) * 86_400_000, createRng(i + 1))?.valley ?? v;
  }
  return v;
}

const TREES = grown(40);
const WITH_DEER = (() => {
  let v = TREES;
  for (let i = 0; i < 3; i++) v = plantItem(v, 'deer', NOW + i, createRng(i + 7))?.valley ?? v;
  return v;
})();

/** Кусок панорамы у реки, в мировых единицах. */
const CROP = { x: 170, y: 120, w: 150, h: 106 };
const ZOOM = 3.2;
const VIEW_TOP = WORLD.height - SCENE_HEIGHT;

/** Олень до правки: прежнее место, светлые рога. */
function OldDeer({ x, y }: { x: number; y: number }) {
  const face = riverX(y) < x ? -1 : 1;
  const k = depthScale(y) * DEER_SCALE * OBJECT_SCALE;
  return (
    <g transform={`translate(${x} ${y}) scale(${face * k} ${k})`}>
      <DeerArt antlers={OLD_ANTLERS} />
    </g>
  );
}

function Crop({ old }: { old?: boolean }) {
  const size = { width: `${WORLD.width * ZOOM}px`, height: `${SCENE_HEIGHT * ZOOM}px` };
  return (
    <div class="gallery__deer-crop" style={{ width: `${CROP.w * ZOOM}px`, height: `${CROP.h * ZOOM}px` }}>
      <div style={{ position: 'relative', marginLeft: `${-CROP.x * ZOOM}px`, marginTop: `${-(CROP.y - VIEW_TOP) * ZOOM}px`, ...size }}>
        <ValleyScene valley={old ? TREES : WITH_DEER} fire="full" feathers={[]} cloakStage={0} fresh={null} style={size} />
        {old && (
          <svg viewBox={`0 ${VIEW_TOP} ${WORLD.width} ${SCENE_HEIGHT}`} style={{ position: 'absolute', inset: 0, ...size }} aria-hidden="true">
            {OLD_SPOTS.map((s) => (
              <OldDeer key={s.y} {...s} />
            ))}
          </svg>
        )}
      </div>
    </div>
  );
}

export function DeerSection() {
  return (
    <section class="card">
      <h2>Олень у воды: ближе к реке, рога тёмные</h2>
      <p class="muted">
        Было: олени стояли в стороне от реки, а светлые рога сливались со светлыми холмами. Стало: на всех трёх местах
        передние копыта в паре шагов от воды, рога тёмно-коричневые и чуть толще.
      </p>
      <h3 class="gallery__row-title">Крупно</h3>
      <div class="gallery__deer-big">
        <figure>
          <svg viewBox="-14 -50 34 52" aria-hidden="true">
            <rect x="-14" y="-50" width="34" height="52" fill={PALETTE.valleyMid} />
            <DeerArt antlers={OLD_ANTLERS} />
          </svg>
          <figcaption class="muted small">было</figcaption>
        </figure>
        <figure>
          <svg viewBox="-14 -50 34 52" aria-hidden="true">
            <rect x="-14" y="-50" width="34" height="52" fill={PALETTE.valleyMid} />
            <DeerArt />
          </svg>
          <figcaption class="muted small">стало</figcaption>
        </figure>
      </div>
      <h3 class="gallery__row-title">В долине у реки, все три места</h3>
      <div class="gallery__deer-row">
        <figure>
          <Crop old />
          <figcaption class="muted small">было</figcaption>
        </figure>
        <figure>
          <Crop />
          <figcaption class="muted small">стало</figcaption>
        </figure>
      </div>
    </section>
  );
}

const style = document.getElementById('gallery-deer-style') ?? Object.assign(document.createElement('style'), { id: 'gallery-deer-style' });
style.textContent = `
  .gallery__deer-big { display: grid; grid-template-columns: repeat(2, minmax(120px, 240px)); gap: 16px; margin-bottom: 12px; }
  .gallery__deer-row { display: flex; flex-wrap: wrap; gap: 16px; }
  .gallery__deer-crop { overflow: hidden; border-radius: 8px; }
  .gallery .gallery__deer-crop svg { width: auto; max-width: none; }
`;
document.head.append(style);
