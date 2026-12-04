// Галерея: причёска странницы — HeroineHead из src/ui/cloak-art.tsx, в голубятне и у костра.

import type { Feather } from '../logic/pigeons';
import { PIGEON_COLORS, PIGEON_SIZES } from '../model/types';
import { CloakArt } from '../ui/cloak-art';
import { WandererArt } from '../ui/valley/wanderer-art';

const FEATHERS: Feather[] = Array.from({ length: 24 }, (_, i) => ({
  pigeonId: `hair-${i}`,
  color: i % 9 === 4 ? 'gold' : PIGEON_COLORS[i % PIGEON_COLORS.length]!,
  size: PIGEON_SIZES[i % PIGEON_SIZES.length]!,
}));

export function HairSection() {
  return (
    <section class="card">
      <h2>Причёска странницы: низкий хвост на плече</h2>
      <p class="muted">
        Хвост собран у шеи простой резинкой и лежит на правом плече. Слева направо: плащ в голубятне на ранней стадии,
        на поздней (с воротником) и странница у костра крупно.
      </p>
      <div class="gallery__hair-row">
        <figure>
          <CloakArt feathers={FEATHERS.slice(0, 8)} stage={1} />
        </figure>
        <figure>
          <CloakArt feathers={FEATHERS} stage={4} />
        </figure>
        <figure>
          <svg viewBox="-24 -46 48 50" aria-hidden="true">
            <rect x="-24" y="-46" width="48" height="50" fill="var(--color-sky)" />
            <rect x="-24" y="0" width="48" height="4" fill="var(--color-hill-near)" />
            <WandererArt feathers={FEATHERS.slice(0, 12)} stage={2} x={0} y={0} />
          </svg>
        </figure>
      </div>
    </section>
  );
}

const style = document.getElementById('gallery-hair-style') ?? Object.assign(document.createElement('style'), { id: 'gallery-hair-style' });
style.textContent = `
  .gallery__hair-row { display: grid; grid-template-columns: repeat(3, minmax(0, 220px)); gap: 16px; align-items: end; }
`;
document.head.append(style);
