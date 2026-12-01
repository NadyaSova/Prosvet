// Галерея: светлячки. Прежний рисунок (копия, для сравнения) и новое облако из src/ui/valley/decor-art.tsx;
// места для светлячков в долине — их выбирают, как место для семени.

import type { ComponentChildren } from 'preact';
import type { Completion } from '../logic/rewards';
import { createRng } from '../logic/rng';
import { emptyValley, plantForCompletion, plantItem } from '../logic/valley';
import { DECOR_ANCHORS, WORLD } from '../logic/valley-district';
import { BRANCHES, type ValleyState } from '../model/types';
import { PALETTE } from '../ui/palette';
import { FirefliesArt } from '../ui/valley/decor-art';
import { PlantArt } from '../ui/valley/plant-art';
import { pickSpots, SCENE_HEIGHT, ValleyScene } from '../ui/valley/ValleyView';

const NOW = new Date(2026, 11, 1, 12, 0).getTime();

/** Светлячки до правки: шесть огоньков вразброс, без масштаба по глубине. Место — в (0, 0). */
function OldFireflies({ seed }: { seed: number }) {
  const rng = createRng(seed);
  return (
    <g>
      {Array.from({ length: 6 }, (_, i) => {
        const x = (rng() - 0.5) * 50;
        const y = -6 - rng() * 22;
        return (
          <g key={i} class="firefly" style={{ animationDelay: `${-rng() * 4}s` }}>
            <circle cx={x} cy={y} r="2.4" fill={PALETTE.glow} opacity="0.35" />
            <circle cx={x} cy={y} r="0.9" fill="#fff8d0" />
          </g>
        );
      })}
    </g>
  );
}

/** Кусочек вечерней травы с яблоней и облаком над местом (0, 0). */
function Tile({ children, dusk = false }: { children: ComponentChildren; dusk?: boolean }) {
  return (
    <svg viewBox="-40 -44 80 48" aria-hidden="true">
      <rect x="-40" y="-44" width="80" height="44" fill={dusk ? '#3f4a63' : 'var(--color-sky)'} />
      <rect x="-40" y="0" width="80" height="4" fill={dusk ? '#38553f' : 'var(--color-hill-near)'} />
      <g transform="translate(-30 0) scale(0.85)">
        <PlantArt kind="apple" size="medium" seed={11} />
      </g>
      {children}
    </svg>
  );
}

function grown(n: number): ValleyState {
  let v = emptyValley();
  for (let i = 0; i < n; i++) {
    const c: Completion = { kind: 'timed', branch: BRANCHES[i % BRANCHES.length]!, minutes: [5, 15, 30][i % 3]!, full: true };
    v = plantForCompletion(v, c, NOW - (n - i) * 86_400_000, createRng(i + 1))?.valley ?? v;
  }
  return v;
}

/** Долина из 60 растений, светлячки на двух местах; кружки — куда можно выпустить ещё. */
const VALLEY = (() => {
  let v = grown(60);
  v = plantItem(v, 'fireflies', NOW, createRng(5), 0)?.valley ?? v;
  v = plantItem(v, 'fireflies', NOW + 1, createRng(6), 3)?.valley ?? v;
  return v;
})();

/** Все восемь мест, по светлячкам на каждом — чтобы видеть, где они встают. */
const ALL = (() => {
  let v = grown(130);
  DECOR_ANCHORS.fireflies.forEach((_, i) => {
    v = plantItem(v, 'fireflies', NOW + i, createRng(i + 20), i)?.valley ?? v;
  });
  return v;
})();

const scene = (scale: number) => ({ width: `${WORLD.width * scale}px`, height: `${SCENE_HEIGHT * scale}px` });

export function FirefliesSection() {
  const seeds = [3, 17, 42];
  return (
    <section class="card">
      <h2>Светлячки: облако вместо россыпи</h2>
      <p class="muted">
        Облако: около пятнадцати огоньков, гуще к середине, и два-три отбившихся по краю. Вокруг — мягкое свечение.
        Каждый огонёк мерцает и медленно кружит на месте, у всех свой ритм.
      </p>

      <h3 class="gallery__row-title">Крупно: было и стало</h3>
      <div class="gallery__ff-row">
        <figure>
          <Tile>
            <OldFireflies seed={seeds[0]!} />
          </Tile>
          <figcaption class="muted small">было</figcaption>
        </figure>
        {seeds.map((s) => (
          <figure key={s}>
            <Tile>
              <g transform="scale(0.85)">
                <FirefliesArt seed={s} />
              </g>
            </Tile>
            <figcaption class="muted small">стало, сид {s}</figcaption>
          </figure>
        ))}
      </div>

      <h3 class="gallery__row-title">Вечером и два облака на одном месте</h3>
      <div class="gallery__ff-row">
        <figure>
          <Tile dusk>
            <g transform="scale(0.85)">
              <FirefliesArt seed={17} />
            </g>
          </Tile>
          <figcaption class="muted small">на тёмном — для сравнения</figcaption>
        </figure>
        <figure>
          <Tile>
            <g transform="scale(0.85)">
              <FirefliesArt seed={17} />
              <FirefliesArt seed={17} layer={1} />
            </g>
          </Tile>
          <figcaption class="muted small">заняты все места — облако растёт</figcaption>
        </figure>
      </div>

      <h3 class="gallery__row-title">В долине: светлячки на двух местах, кружки — куда можно выпустить ещё</h3>
      <p class="muted small">
        Как с семенами: «Добавить в долину» → экран «Долина» → «Куда выпустить светлячков? Нажми на светлый кружок».
        Предлагаются свободные места в открытой части долины.
      </p>
      <div style={{ overflowX: 'auto' }}>
        <ValleyScene
          valley={VALLEY}
          fire="full"
          feathers={[]}
          cloakStage={0}
          fresh={null}
          style={scene(1.4)}
          pick={{ spots: pickSpots(VALLEY, 'fireflies'), onPick: () => {} }}
        />
      </div>

      <h3 class="gallery__row-title">Все {DECOR_ANCHORS.fireflies.length} мест, светлячки на каждом</h3>
      <p class="muted small">Первые четыре — прежние места. Новые четыре — на ближнем холме, между сооружениями ближнего ряда.</p>
      <div style={{ overflowX: 'auto' }}>
        <ValleyScene valley={ALL} fire="full" feathers={[]} cloakStage={0} fresh={null} style={scene(1.4)} />
      </div>
    </section>
  );
}

const style = document.getElementById('gallery-ff-style') ?? Object.assign(document.createElement('style'), { id: 'gallery-ff-style' });
style.textContent = `
  .gallery__ff-row { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }
`;
document.head.append(style);
