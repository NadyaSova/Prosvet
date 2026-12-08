// Галерея: все виды растений долины из src/ui/valley/plant-art.tsx — три размера и разброс по сидам.

import { PLANT_KINDS, PLANT_SIZES, type PlantKind, type PlantSize } from '../model/types';
import { plantName } from '../ui/labels';
import { PALETTE } from '../ui/palette';
import { PlantArt } from '../ui/valley/plant-art';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

/** Небо как в долине: голубое сверху, тёплое у горизонта. id у каждого рисунка свой. */
function Sky({ id, y1, y2 }: { id: string; y1: number; y2: number }) {
  return (
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={y1} x2="0" y2={y2}>
        <stop offset="0" stop-color={PALETTE.skyTop} />
        <stop offset="0.55" stop-color={PALETTE.skyMid} />
        <stop offset="1" stop-color={PALETTE.skyHorizon} />
      </linearGradient>
    </defs>
  );
}

/** Растение на кусочке травы, как в долине; крупнее, чем в долине. */
function PlantTile({ kind, size, seed }: { kind: PlantKind; size: PlantSize; seed: number }) {
  const sky = `sky-${kind}-${size}-${seed}`;
  return (
    <svg class="gallery__plant" viewBox="-26 -48 52 52" aria-hidden="true">
      <Sky id={sky} y1={-48} y2={0} />
      <rect x="-26" y="-48" width="52" height="48" fill={`url(#${sky})`} />
      <rect x="-26" y="0" width="52" height="4" fill={PALETTE.valleyMid} />
      <PlantArt kind={kind} size={size} seed={seed} />
    </svg>
  );
}

const STEP = 30;
const STRIP_WIDTH = STEP * (SEEDS.length + 1);

/** Средние растения с разными сидами в ряд на фоне долины: небо, дальние холмы, луг. */
function ValleyStrip({ kind }: { kind: PlantKind }) {
  const w = STRIP_WIDTH;
  return (
    <svg class="gallery__plant-strip" viewBox={`0 -50 ${w} 60`} aria-hidden="true">
      <Sky id={`sky-strip-${kind}`} y1={-50} y2={-14} />
      <rect x="0" y="-50" width={w} height="60" fill={`url(#sky-strip-${kind})`} />
      <path
        d={`M0 -12 C${w * 0.15} -26 ${w * 0.3} -24 ${w * 0.45} -14 S${w * 0.75} -28 ${w} -16 L${w} 10 L0 10 Z`}
        fill={PALETTE.valleyFar}
      />
      <path d={`M0 -2 C${w * 0.3} -7 ${w * 0.6} -6 ${w} -3 L${w} 10 L0 10 Z`} fill={PALETTE.valleyMid} />
      {SEEDS.map((seed, i) => (
        <g key={seed} transform={`translate(${STEP * (i + 1)} ${i % 2 ? 4 : 1})`}>
          <PlantArt kind={kind} size="medium" seed={seed} />
        </g>
      ))}
    </svg>
  );
}

export function PlantsSection() {
  return (
    <section class="card">
      <h2>Растения долины: все виды</h2>
      <p class="muted small">Слева — маленькое, среднее и большое (сид 47). Справа — средние с сидами 1–8 в ряд на фоне долины: как они различаются рядом друг с другом.</p>
      {PLANT_KINDS.map((kind) => (
        <div key={kind}>
          <h3 class="gallery__row-title">{plantName({ kind, size: 'medium' })}</h3>
          <div class="gallery__plants">
            {PLANT_SIZES.map((size) => (
              <figure key={size}>
                <PlantTile kind={kind} size={size} seed={47} />
                <figcaption class="muted small">{plantName({ kind, size })}</figcaption>
              </figure>
            ))}
            <ValleyStrip kind={kind} />
          </div>
        </div>
      ))}
    </section>
  );
}

const style = document.getElementById('gallery-plants-style') ?? Object.assign(document.createElement('style'), { id: 'gallery-plants-style' });
style.textContent = `
  .gallery__plants { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-start; margin-bottom: 12px; }
  .gallery__plants figure { width: 120px; }
  .gallery .gallery__plant-strip { flex: 1 1 360px; width: auto; min-width: 0; margin-left: 12px; border-radius: 8px; }
`;
document.head.append(style);
