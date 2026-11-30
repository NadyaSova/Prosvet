// Галерея: семь веток фазы 2 — цвета (чипы и записки) и растения новых веток в трёх размерах.

import type { Completion } from '../logic/rewards';
import { createRng } from '../logic/rng';
import { emptyValley, plantForCompletion } from '../logic/valley';
import { WORLD } from '../logic/valley-district';
import { BRANCHES, type Branch, type PlantKind, type PlantSize, type ValleyState } from '../model/types';
import { SCENE_HEIGHT, ValleyScene, ValleyView } from '../ui/valley/ValleyView';
import { BranchChip } from '../ui/common';
import { BRANCH_NAMES } from '../ui/labels';
import { PlantArt } from '../ui/valley/plant-art';

const SIZES: PlantSize[] = ['small', 'medium', 'large'];
const SIZE_NAMES: Record<PlantSize, string> = { small: 'короткое', medium: '10–15 мин', large: '25+ мин' };

const NEW_PLANTS: { kind: PlantKind; label: string }[] = [
  { kind: 'birch', label: 'Зов — берёза' },
  { kind: 'flax', label: 'Нити — лён' },
  { kind: 'hazel', label: 'Ремесло — орешник' },
];

/** Растение на кусочке травы, как в долине; крупнее, чем в долине. */
function PlantTile({ kind, size, seed }: { kind: PlantKind; size: PlantSize; seed: number }) {
  return (
    <svg class="gallery__tree" viewBox="-24 -46 48 50" aria-hidden="true">
      <rect x="-24" y="-46" width="48" height="46" fill="var(--color-sky)" />
      <rect x="-24" y="0" width="48" height="4" fill="var(--color-hill-mid)" />
      <PlantArt kind={kind} size={size} seed={seed} />
    </svg>
  );
}

/** Лён на траве холма — проверить, виден ли он на зелёном, как в долине. */
function FlaxOnHill({ hill, size, seed }: { hill: string; size: PlantSize; seed: number }) {
  return (
    <svg class="gallery__tree" viewBox="-24 -26 48 30" aria-hidden="true">
      <rect x="-24" y="-26" width="48" height="30" fill={hill} />
      <PlantArt kind="flax" size={size} seed={seed} />
    </svg>
  );
}

export function BranchesSection() {
  return (
    <section class="card">
      <h2>Семь веток</h2>
      <div class="gallery__chips">
        {BRANCHES.map((b) => (
          <BranchChip key={b} branch={b} />
        ))}
      </div>
      <div class="gallery__inks">
        {BRANCHES.map((b) => (
          <span key={b} class={`task--${b} gallery__ink`}>
            <i class="gallery__pin" />
            {BRANCH_NAMES[b]}
          </span>
        ))}
      </div>
      {NEW_PLANTS.map(({ kind, label }) => (
        <div key={kind}>
          <h3 class="gallery__row-title">{label}</h3>
          <div class="gallery__grid gallery__grid--three">
            {SIZES.map((size, i) => (
              <figure key={size}>
                <PlantTile kind={kind} size={size} seed={[11, 47, 2026][i]!} />
                <figcaption class="muted small">{SIZE_NAMES[size]}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

const NOW = new Date(2026, 10, 30, 12, 0).getTime();
const DAY = 86_400_000;

/** Долина, где через раз — лён (Нити), а между ним — деревья других веток, всех трёх размеров. */
function flaxValley(n: number): ValleyState {
  const others: Branch[] = ['chronicle', 'call', 'prep', 'hunt', 'craft', 'scouting'];
  let v = emptyValley();
  for (let i = 0; i < n; i++) {
    const branch = i % 2 === 0 ? 'threads' : others[(i >> 1) % others.length]!;
    const c: Completion = { kind: 'timed', branch, minutes: [5, 15, 30][i % 3]!, full: true };
    v = plantForCompletion(v, c, NOW - (n - i) * DAY, createRng(i + 1))?.valley ?? v;
  }
  return v;
}

const FLAX_VALLEY = flaxValley(24);

const HILLS = [
  { color: 'var(--color-hill-mid)', name: 'средний холм' },
  { color: 'var(--color-hill-near)', name: 'ближний холм' },
];

/** Лён (Нити) на траве холмов, в трёх размерах. */
export function FlaxSection() {
  return (
    <section class="card">
      <h2>Лён</h2>
      {HILLS.map((hill) => (
        <div key={hill.name}>
          <h3 class="gallery__row-title">На траве: {hill.name}</h3>
          <div class="gallery__grid gallery__grid--three">
            {SIZES.map((size, i) => (
              <figure key={size}>
                <FlaxOnHill hill={hill.color} size={size} seed={[11, 47, 2026][i]!} />
                <figcaption class="muted small">{SIZE_NAMES[size]}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      ))}
      <h3 class="gallery__row-title">В долине, рядом с деревьями</h3>
      <p class="muted small">Слева — как на главном экране телефона, в настоящем размере (листается вбок). Справа — та же долина целиком.</p>
      <div class="gallery__phones">
        <figure class="gallery__phone">
          <ValleyView valley={FLAX_VALLEY} fire="full" feathers={[]} cloakStage={0} fresh={null} />
        </figure>
        <div style={{ overflowX: 'auto', flex: '1 1 400px' }}>
          <ValleyScene
            valley={FLAX_VALLEY}
            fire="full"
            feathers={[]}
            cloakStage={0}
            fresh={null}
            style={{ width: `${WORLD.width}px`, height: `${SCENE_HEIGHT}px` }}
          />
        </div>
      </div>
    </section>
  );
}
