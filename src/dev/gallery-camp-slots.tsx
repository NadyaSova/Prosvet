// Галерея: два новых места для растений слева от странницы (22.12.2026, EXTRA_SLOTS в src/logic/valley-district.ts).
// Показано в настоящей долине — кусок панорамы у лагеря: пусто, места отмечены, растения на них.

import type { Completion } from '../logic/rewards';
import { createRng } from '../logic/rng';
import { addCampItem, emptyValley, plantForCompletion } from '../logic/valley';
import { SLOTS, WORLD } from '../logic/valley-district';
import { BRANCHES, type PlantKind, type PlantSize, type ValleyState } from '../model/types';
import { SCENE_HEIGHT, ValleyScene } from '../ui/valley/ValleyView';

const NOW = new Date(2026, 11, 1, 12, 0).getTime();
const NEW = [SLOTS.length - 2, SLOTS.length - 1];

function grown(n: number): ValleyState {
  let v = emptyValley();
  for (let i = 0; i < n; i++) {
    const c: Completion = { kind: 'timed', branch: BRANCHES[i % BRANCHES.length]!, minutes: [5, 15, 30][i % 3]!, full: true };
    v = plantForCompletion(v, c, NOW - (n - i) * 86_400_000, createRng(i + 1))?.valley ?? v;
  }
  return addCampItem(v, 'tent') ?? v;
}

const BASE = grown(40);

/** Долина с растениями на новых местах. */
function withNew(plants: [PlantKind, PlantSize][]): ValleyState {
  return {
    ...BASE,
    plants: [
      ...BASE.plants,
      ...plants.map(([kind, size], i) => ({ id: `new-${i}`, kind, size, slot: NEW[i]!, seed: 7 + i * 13, plantedAt: NOW })),
    ],
  };
}

/** Кусок панорамы у лагеря, в мировых единицах. */
const CROP = { x: 0, y: 140, w: 150, h: 100 };
const ZOOM = 3.2;
const VIEW_TOP = WORLD.height - SCENE_HEIGHT;

function Crop({ valley, marks }: { valley: ValleyState; marks?: boolean }) {
  const size = { width: `${WORLD.width * ZOOM}px`, height: `${SCENE_HEIGHT * ZOOM}px` };
  return (
    <div class="gallery__camp-crop" style={{ width: `${CROP.w * ZOOM}px`, height: `${CROP.h * ZOOM}px` }}>
      <div style={{ position: 'relative', marginLeft: `${-CROP.x * ZOOM}px`, marginTop: `${-(CROP.y - VIEW_TOP) * ZOOM}px`, ...size }}>
        <ValleyScene valley={valley} fire="full" feathers={[]} cloakStage={0} fresh={null} style={size} />
        {marks && (
          <svg viewBox={`0 ${VIEW_TOP} ${WORLD.width} ${SCENE_HEIGHT}`} style={{ position: 'absolute', inset: 0, ...size }} aria-hidden="true">
            {NEW.map((i) => (
              <circle key={i} cx={SLOTS[i]!.x} cy={SLOTS[i]!.y} r="2.5" fill="none" stroke="#c0392b" stroke-width="0.6" stroke-dasharray="1 0.8" />
            ))}
          </svg>
        )}
      </div>
    </div>
  );
}

const VARIANTS: { title: string; valley: ValleyState; marks?: boolean }[] = [
  { title: 'было: слева от странницы пусто (красным — новые места)', valley: BASE, marks: true },
  { title: 'маленькие: подсолнух и цветы', valley: withNew([['sunflower', 'small'], ['flowers', 'small']]) },
  { title: 'средние: берёза и орешник', valley: withNew([['birch', 'medium'], ['hazel', 'medium']]) },
  { title: 'большие: дуб и ива', valley: withNew([['oak', 'large'], ['willow', 'large']]) },
];

export function CampSlotsSection() {
  return (
    <section class="card">
      <h2>Два новых места для растений слева от странницы</h2>
      <p class="muted">
        На ближнем холме, примерно на трети высоты долины снизу: у самого края (x 12) и ближе к страннице (x 38). Палатка
        стоит впереди них.
      </p>
      <div class="gallery__camp-row">
        {VARIANTS.map((v) => (
          <figure key={v.title}>
            <Crop valley={v.valley} marks={v.marks} />
            <figcaption class="muted small">{v.title}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

const style = document.getElementById('gallery-camp-slots-style') ?? Object.assign(document.createElement('style'), { id: 'gallery-camp-slots-style' });
style.textContent = `
  .gallery__camp-row { display: flex; flex-wrap: wrap; gap: 16px; }
  .gallery__camp-crop { overflow: hidden; border-radius: 8px; }
  .gallery .gallery__camp-crop svg { width: auto; max-width: none; }
`;
document.head.append(style);
