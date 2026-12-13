// Галерея: долина крупнее (всё, что стоит в долине, ×1,3, кроме странницы, костра и котелка; небо обрезано сверху)
// и рассвет — солнце полукругом слева на горизонте.

import type { Completion } from '../logic/rewards';
import { createRng } from '../logic/rng';
import { emptyValley, plantForCompletion } from '../logic/valley';
import { WORLD } from '../logic/valley-district';
import { BRANCHES, type ValleyState } from '../model/types';
import { SCENE_HEIGHT, ValleyScene, ValleyView } from '../ui/valley/ValleyView';

const NOW = new Date(2026, 11, 11, 12, 0).getTime();
const DAY = 86_400_000;

/** Долина с растениями всех веток и всех трёх размеров. */
function grownValley(n: number): ValleyState {
  let v = emptyValley();
  for (let i = 0; i < n; i++) {
    const c: Completion = { kind: 'timed', branch: BRANCHES[i % BRANCHES.length]!, minutes: [5, 15, 30][i % 3]!, full: true };
    v = plantForCompletion(v, c, NOW - (n - i) * DAY, createRng(i + 1))?.valley ?? v;
  }
  return v;
}

/** С вещами лагеря из лавки: палатка и фонарь — ×1,3, странница, костёр и котелок — прежнего размера. */
const withCamp = (v: ValleyState): ValleyState => ({ ...v, camp: ['tent', 'lantern', 'kettle'] });

const VALLEYS = [
  { valley: withCamp(grownValley(6)), title: 'Начало: шесть растений, лагерь со всеми вещами' },
  { valley: grownValley(6), title: 'Начало: лагерь без вещей' },
  { valley: withCamp(grownValley(30)), title: 'Тридцать растений' },
];

export function ValleySizeSection() {
  return (
    <section class="card">
      <h2>Долина: крупнее, рассвет</h2>
      <p class="muted small">
        Слева — как на главном экране телефона, в настоящем размере (листается вбок). Справа — та же долина целиком.
      </p>
      {VALLEYS.map(({ valley, title }) => (
        <div key={title}>
          <h3 class="gallery__row-title">{title}</h3>
          <div class="gallery__phones">
            <figure class="gallery__phone">
              <ValleyView valley={valley} fire="full" feathers={[]} cloakStage={0} fresh={null} />
            </figure>
            <div style={{ overflowX: 'auto', flex: '1 1 400px' }}>
              <ValleyScene
                valley={valley}
                fire="full"
                feathers={[]}
                cloakStage={0}
                fresh={null}
                style={{ width: `${WORLD.width * 1.5}px`, height: `${SCENE_HEIGHT * 1.5}px` }}
              />
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}
