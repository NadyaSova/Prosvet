// Галерея: места для растений разнесены по высоте (25.12.2026, SLOT_Y в src/logic/valley-district.ts).
// Вся панорама (прокручивается вбок): отмеченные места и долина, где растения стоят на всех местах.

import type { Completion } from '../logic/rewards';
import { createRng } from '../logic/rng';
import { CAPACITY, emptyValley, plantForCompletion } from '../logic/valley';
import { SLOTS, WORLD } from '../logic/valley-district';
import { BRANCHES, type ValleyState } from '../model/types';
import { SCENE_HEIGHT, ValleyScene } from '../ui/valley/ValleyView';

const NOW = new Date(2026, 11, 1, 12, 0).getTime();

function grown(n: number): ValleyState {
  let v = emptyValley();
  for (let i = 0; i < n; i++) {
    const c: Completion = { kind: 'timed', branch: BRANCHES[i % BRANCHES.length]!, minutes: [5, 15, 30][i % 3]!, full: true };
    v = plantForCompletion(v, c, NOW - (n - i) * 86_400_000, createRng(i + 1))?.valley ?? v;
  }
  return v;
}

const ZOOM = 3.2;
const VIEW_TOP = WORLD.height - SCENE_HEIGHT;
const SIZE = { width: `${WORLD.width * ZOOM}px`, height: `${SCENE_HEIGHT * ZOOM}px` };

/** Тумана нет: видны все места. */
const EMPTY: ValleyState = { ...emptyValley(), openedTo: WORLD.width + 200 };
const FULL = grown(CAPACITY);

function Panorama({ valley, marks }: { valley: ValleyState; marks?: boolean }) {
  return (
    <div class="gallery__slot-scroll">
      <div style={{ position: 'relative', ...SIZE }}>
        <ValleyScene valley={valley} fire="full" feathers={[]} cloakStage={0} fresh={null} style={SIZE} />
        {marks && (
          <svg viewBox={`0 ${VIEW_TOP} ${WORLD.width} ${SCENE_HEIGHT}`} style={{ position: 'absolute', inset: 0, ...SIZE }} aria-hidden="true">
            {SLOTS.map((s, i) => (
              <circle key={i} cx={s.x} cy={s.y} r="2" fill="#c0392b" stroke="#fff" stroke-width="0.6" />
            ))}
          </svg>
        )}
      </div>
    </div>
  );
}

export function SlotHeightsSection() {
  return (
    <section class="card">
      <h2>Места для растений: разная высота у соседей</h2>
      <p class="muted">Панорама прокручивается вбок. Сверху — все места, снизу — долина, где они заняты.</p>
      <Panorama valley={EMPTY} marks />
      <Panorama valley={FULL} />
    </section>
  );
}

const style = document.getElementById('gallery-slot-heights-style') ?? Object.assign(document.createElement('style'), { id: 'gallery-slot-heights-style' });
style.textContent = `
  .gallery__slot-scroll { overflow-x: auto; border-radius: 8px; margin-top: 12px; }
  .gallery .gallery__slot-scroll svg { max-width: none; }
`;
document.head.append(style);
