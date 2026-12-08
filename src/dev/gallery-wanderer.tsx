// Галерея: цвет плаща странницы у костра — варианты рядом, на холмах долины, с огнём.

import type { Feather } from '../logic/pigeons';
import { PIGEON_COLORS, PIGEON_SIZES } from '../model/types';
import { PALETTE } from '../ui/palette';
import { CampfireArt } from '../ui/valley/campfire-art';
import type { HairColors } from '../ui/cloak-art';
import { WandererArt, type CloakColors } from '../ui/valley/wanderer-art';

const FEATHERS: Feather[] = Array.from({ length: 24 }, (_, i) => ({
  pigeonId: `cloak-${i}`,
  color: i % 9 === 4 ? 'gold' : PIGEON_COLORS[i % PIGEON_COLORS.length]!,
  size: PIGEON_SIZES[i % PIGEON_SIZES.length]!,
}));

const VARIANTS: { name: string; note: string; cloak: CloakColors }[] = [
  { name: 'Было: льняной', note: 'для сравнения', cloak: { fill: '#cdbfa8', line: '#a8977c' } },
  { name: 'Ночной синий', note: 'тёплый огонь и холодный плащ; все перья видны', cloak: { fill: '#34507e', line: '#233a5e' } },
  { name: 'Васильковый', note: 'светлее и веселее ночного', cloak: { fill: '#4a6fb5', line: '#34528a' } },
  { name: 'Терракота', note: 'в тон резинке и огню, против зелени холмов', cloak: { fill: '#b04f33', line: '#83361f' } },
  { name: 'Вишня', note: 'глубокий тёплый, перья светятся', cloak: { fill: '#8c2f3f', line: '#65202c' } },
  { name: 'Морская волна (выбран)', note: 'спокойный, темнее холмов', cloak: { fill: '#2e7d7a', line: '#1f5a58' } },
  { name: 'Горчица', note: 'солнечный, но воротник почти сливается', cloak: { fill: '#c58a1f', line: '#95661a' } },
];

/** Странница с костром на кусочке долины: перед ней огонь, за ней ближние холмы. view — рамка, по умолчанию вся сцена. */
function CampTile({
  cloak,
  stage,
  feathers,
  hair,
  view = '-26 -46 84 52',
}: {
  cloak: CloakColors;
  stage: number;
  feathers: number;
  hair?: HairColors;
  view?: string;
}) {
  return (
    <svg viewBox={view} aria-hidden="true">
      <rect x="-26" y="-46" width="84" height="52" fill={PALETTE.valleyNear} />
      <path d="M-26 -10 C0 -16 30 -14 58 -8 L58 6 L-26 6 Z" fill={PALETTE.valleyFront} />
      <WandererArt feathers={FEATHERS.slice(0, feathers)} stage={stage} x={0} y={0} cloak={cloak} hair={hair} />
      <CampfireArt level="full" x={38} y={0} />
    </svg>
  );
}

export function WandererSection() {
  return (
    <section class="card">
      <h2>Плащ странницы: цвет</h2>
      <p class="muted small">
        В каждой строке: плащ без перьев, с первыми перьями и на поздней стадии — с воротником. Перья бывают сизые, белые,
        розовые, сиреневые и золотые; плащ не должен их прятать. Цвет общий для костра и голубятни.
      </p>
      {VARIANTS.map((v) => (
        <div key={v.name}>
          <h3 class="gallery__row-title">
            {v.name} <span class="muted small">— {v.note}</span>
          </h3>
          <div class="gallery__cloaks">
            <CampTile cloak={v.cloak} stage={0} feathers={0} />
            <CampTile cloak={v.cloak} stage={2} feathers={8} />
            <CampTile cloak={v.cloak} stage={4} feathers={24} />
          </div>
        </div>
      ))}
    </section>
  );
}

const SEA: CloakColors = { fill: '#2e7d7a', line: '#1f5a58' };

const HAIR_VARIANTS: { name: string; note: string; hair: HairColors }[] = [
  { name: 'Было: светлые', note: 'на холмах контраст 1,1–1,5', hair: { fill: '#e3c48a', line: '#bf9a5a' } },
  { name: 'Светлые, контур темнее', note: 'цвет тот же, край головы чёткий', hair: { fill: '#e3c48a', line: '#8f6a35' } },
  { name: 'Пшеничные (выбраны)', note: 'светлые, но насыщеннее и золотистее', hair: { fill: '#e8b860', line: '#9c6a2a' } },
  { name: 'Медовые', note: 'тёплый блонд, отделяется от травы оттенком', hair: { fill: '#d9a253', line: '#8a5a22' } },
  { name: 'Медные', note: 'рыжая героиня; ярче всего на зелени и с морской волной', hair: { fill: '#c0662f', line: '#7f3c17' } },
];

export function HairColorSection() {
  return (
    <section class="card">
      <h2>Волосы странницы: цвет</h2>
      <p class="muted small">
        Плащ — морская волна. В каждой строке: голова крупно на фоне холмов, странница у костра с первыми перьями и на
        поздней стадии. Цвет общий для костра и голубятни.
      </p>
      {HAIR_VARIANTS.map((v) => (
        <div key={v.name}>
          <h3 class="gallery__row-title">
            {v.name} <span class="muted small">— {v.note}</span>
          </h3>
          <div class="gallery__cloaks gallery__cloaks--hair">
            <CampTile cloak={SEA} stage={2} feathers={8} hair={v.hair} view="-13 -44 26 28" />
            <CampTile cloak={SEA} stage={2} feathers={8} hair={v.hair} />
            <CampTile cloak={SEA} stage={4} feathers={24} hair={v.hair} />
          </div>
        </div>
      ))}
    </section>
  );
}

const style = document.getElementById('gallery-wanderer-style') ?? Object.assign(document.createElement('style'), { id: 'gallery-wanderer-style' });
style.textContent = `
  .gallery__cloaks { display: grid; grid-template-columns: repeat(3, minmax(0, 260px)); gap: 12px; margin-bottom: 12px; }
  .gallery__cloaks svg { border-radius: 8px; }
  .gallery__cloaks--hair { grid-template-columns: 130px repeat(2, minmax(0, 260px)); align-items: end; }
`;
document.head.append(style);
