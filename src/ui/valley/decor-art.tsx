// Редкости из карты добычи: олень у воды, светлячки, радуга над рекой.

import { createRng } from '../../logic/rng';
import type { SceneDecor } from '../../logic/valley';
import { depthScale, OBJECT_SCALE, riverX, watersideX } from '../../logic/valley-district';
import { PALETTE } from '../palette';

/** Рога тёмные: светлые терялись на светлых холмах (22.12.2026). Толщина ствола и отростков. */
export const DEER_ANTLERS = { color: '#5b3b25', beam: 1.15, tine: 0.85 };

/** Рисунок оленя: копыта в (0, 0), смотрит вправо. Благородный олень с ветвистыми рогами, голова поднята. */
export function DeerArt({ antlers = DEER_ANTLERS }: { antlers?: typeof DEER_ANTLERS }) {
  const coat = '#a8693f';
  const light = '#d1a477';
  return (
    <g>
      {/* дальние ноги */}
      <g stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M5.4 -14 L5.9 -7 M-4.8 -14 L-6.2 -6" stroke="#7e4b2f" stroke-width="1.6" />
        <path d="M5.9 -7.4 L6.3 -0.4 M-6.2 -6 L-5.1 -0.4" stroke="#3a281b" stroke-width="1.05" />
      </g>
      {/* туловище, бедро, светлое брюхо, хвост */}
      <path
        d="M-9.6 -16.6 C-10 -20.6 -6.6 -21.6 -2 -21.2 L4 -21.6 C7.4 -22 9.6 -19.6 9.2 -16.2 C8.8 -13.6 7 -12.8 5 -12.9 L-2.5 -12.6 C-6 -12.4 -9.2 -13.2 -9.6 -16.6 Z"
        fill={coat}
      />
      <ellipse cx="-6.6" cy="-16" rx="3.4" ry="4.8" fill={coat} />
      <path d="M-3.4 -12.8 C-0.6 -13.8 2.6 -13.8 5.4 -13.1 C2.6 -12.5 -0.6 -12.5 -3.4 -12.8 Z" fill={light} />
      <path d="M-9.2 -19.6 C-10.6 -19 -10.6 -16.8 -9.6 -16 C-9 -17.2 -9 -18.4 -9.2 -19.6 Z" fill="#efe0c4" />
      {/* шея и светлая лохматая грудь */}
      <path d="M2.8 -20.8 C4.6 -25 6.4 -28.4 8 -31 L11.6 -30.6 C12 -26 11.6 -20.5 9.2 -15.8 Z" fill={coat} />
      <path d="M11.4 -28.8 C11.7 -24.5 11.2 -20 9.2 -16 L8.5 -17 L9 -19 L8.4 -20.8 L9.2 -22.8 L8.8 -25 L9.8 -26.8 Z" fill={light} />
      {/* ближние ноги: светлее, голени тёмные */}
      <g stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M7.6 -14.4 L7.9 -7 M-7.2 -14 L-8.8 -6" stroke="#94593a" stroke-width="1.8" />
        <path d="M7.9 -7.4 L7.6 -0.4 M-8.8 -6 L-7.8 -0.4" stroke="#4a3222" stroke-width="1.15" />
      </g>
      {/* голова с рогами */}
      <g transform="translate(0 -3.4)">
        <g stroke={antlers.color} stroke-linecap="round" fill="none">
          <path d="M9.2 -30.2 C7 -33 4.6 -35 3 -41 M10.6 -30.4 C12.2 -33.4 13.6 -36.6 14.4 -41.4" stroke-width={antlers.beam} />
          <path
            d="M8 -31.8 L10 -33.6 M6 -33.9 L3.6 -35.2 M4.4 -36.6 L6.2 -39.4 M3 -41 L1.6 -42.8 M3 -41 L4 -43.4 M12.4 -34.2 L15.2 -35.2 M13.4 -36.6 L11.6 -39 M14 -38.8 L16.2 -40.6 M14.4 -41.4 L13.6 -43.6 M14.4 -41.4 L15.6 -43.2"
            stroke-width={antlers.tine}
          />
        </g>
        <path d="M10.6 -29.6 Q12.4 -32.6 13.6 -32.4 Q13 -30.6 11.4 -29 Z" fill="#8f5733" />
        <path d="M7.6 -28.2 C8 -30.4 10.6 -30.8 12 -29.6 L15.2 -27.4 C15.8 -26.8 15.4 -26 14.6 -25.9 L12 -25.7 C10.4 -25.6 9 -26 8 -26.8 Z" fill={coat} />
        <path d="M12.4 -26 C13.4 -25.6 14.4 -25.6 14.8 -26.1 L12.2 -26.4 Z" fill={light} />
        <path d="M9 -29.2 Q6.4 -32.6 5.4 -31.6 Q6.6 -29.6 8.4 -28.4 Z" fill="#9a5e38" />
        <circle cx="15" cy="-26.9" r="0.7" fill="#2b1d14" />
        <circle cx="11.2" cy="-28.5" r="0.5" fill="#2b1d14" />
      </g>
    </g>
  );
}

/** Олень в долине мельче рисунка: холка — примерно треть средней яблони. */
export const DEER_SCALE = 0.6;

function Deer({ d }: { d: SceneDecor }) {
  // Стоит у воды и смотрит в сторону реки.
  const side = riverX(d.y) < d.x ? 1 : -1;
  const face = -side;
  // Второй олень на том же месте встаёт рядом, тоже у кромки: дальше или ближе по берегу.
  const y = d.y + (d.layer % 2 ? 1 : -1) * Math.ceil(d.layer / 2) * 6;
  const x = d.layer ? watersideX(y, side) : d.x;
  const k = depthScale(y) * DEER_SCALE * OBJECT_SCALE;
  return (
    <g transform={`translate(${x} ${y}) scale(${face * k} ${k})`}>
      <DeerArt />
    </g>
  );
}

/** Облако светлячков: полуоси, высота середины над травой, сколько огоньков. В единицах у переднего края. */
const FIREFLY_CLOUD = { rx: 19, ry: 10, lift: 15, count: 15 } as const;

interface Firefly {
  x: number;
  y: number;
  /** Размер огонька: 0,6–1,3. */
  s: number;
  /** Мерцание и полёт: длительность и сдвиг по времени, в секундах. */
  blink: number;
  blinkAt: number;
  drift: number;
  driftAt: number;
  back: boolean;
}

/**
 * Огоньки облака. Гуще к середине, не ближе 3,4 друг к другу — без кучек и без рядов.
 * Два-три отбились от облака и летают по краю.
 */
function fireflies(seed: number): Firefly[] {
  const rng = createRng(seed);
  const { rx, ry, count } = FIREFLY_CLOUD;
  const out: Firefly[] = [];
  const add = (x: number, y: number, s: number) =>
    out.push({ x, y, s, blink: 2.6 + rng() * 2.4, blinkAt: -rng() * 5, drift: 5 + rng() * 4, driftAt: -rng() * 9, back: rng() < 0.5 });
  for (let tries = 0; out.length < count && tries < 300; tries++) {
    const a = rng() * Math.PI * 2;
    const r = Math.pow(rng(), 0.75);
    const x = Math.cos(a) * r * rx;
    const y = Math.sin(a) * r * ry;
    if (out.some((p) => Math.hypot(p.x - x, p.y - y) < 3.4)) continue;
    // Ближе к середине — крупнее и ярче.
    add(x, y, 1.3 - r * 0.5 - rng() * 0.15);
  }
  const strays = 2 + Math.floor(rng() * 2);
  for (let i = 0; i < strays; i++) {
    const a = rng() * Math.PI * 2;
    const r = 1.2 + rng() * 0.3;
    add(Math.cos(a) * r * rx, Math.sin(a) * r * ry - 2, 0.6 + rng() * 0.15);
  }
  return out;
}

/**
 * Облако светлячков над травой: место — в (0, 0), облако висит над ним. Мягкое свечение вокруг,
 * огоньки мерцают и медленно кружат. Второе облако на том же месте (layer 1) — рядом: облако становится больше.
 */
export function FirefliesArt({ seed, layer = 0 }: { seed: number; layer?: number }) {
  const { rx, ry, lift } = FIREFLY_CLOUD;
  const side = seed % 2 ? 1 : -1;
  const cx = layer * side * rx * 0.75;
  const cy = -lift - layer * 3;
  const haze = `firefly-haze-${seed}-${layer}`;
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <defs>
        <radialGradient id={haze}>
          <stop offset="0" stop-color={PALETTE.glow} stop-opacity="0.32" />
          <stop offset="0.5" stop-color={PALETTE.glow} stop-opacity="0.14" />
          <stop offset="1" stop-color={PALETTE.glow} stop-opacity="0" />
        </radialGradient>
      </defs>
      <ellipse rx={rx * 1.5} ry={ry * 1.6} fill={`url(#${haze})`} />
      {fireflies(seed + layer).map((f, i) => (
        <g
          key={i}
          class="firefly-drift"
          style={{ animationDuration: `${f.drift.toFixed(2)}s`, animationDelay: `${f.driftAt.toFixed(2)}s`, animationDirection: f.back ? 'reverse' : 'normal' }}
        >
          <g class="firefly" style={{ animationDuration: `${f.blink.toFixed(2)}s`, animationDelay: `${f.blinkAt.toFixed(2)}s` }}>
            <circle cx={f.x.toFixed(2)} cy={f.y.toFixed(2)} r={(2.6 * f.s).toFixed(2)} fill={PALETTE.glow} opacity="0.3" />
            <circle cx={f.x.toFixed(2)} cy={f.y.toFixed(2)} r={(1.3 * f.s).toFixed(2)} fill={PALETTE.glow} opacity="0.55" />
            <circle cx={f.x.toFixed(2)} cy={f.y.toFixed(2)} r={(0.7 * f.s).toFixed(2)} fill="#fffbe6" />
          </g>
        </g>
      ))}
    </g>
  );
}

function Fireflies({ d }: { d: SceneDecor }) {
  const k = depthScale(d.y) * OBJECT_SCALE;
  return (
    <g transform={`translate(${d.x} ${d.y}) scale(${k.toFixed(3)})`}>
      <FirefliesArt seed={d.seed} layer={d.layer} />
    </g>
  );
}

const RAINBOW = [PALETTE.petalPink, PALETTE.sun, PALETTE.glow, PALETTE.hillFar, PALETTE.river, PALETTE.petalLilac];

/** Радуга; вторая — внешняя дуга, двойная радуга. */
export function Rainbow({ d }: { d: SceneDecor }) {
  if (d.layer > 1) return null;
  const r0 = d.layer === 0 ? 70 : 88;
  return (
    <g opacity={d.layer === 0 ? 0.55 : 0.35} fill="none" stroke-width="3">
      {RAINBOW.map((c, i) => {
        // Во второй дуге цвета идут в обратном порядке — как у настоящей двойной радуги.
        const r = r0 - (d.layer === 0 ? i : RAINBOW.length - 1 - i) * 3;
        return <path key={c} d={`M${d.x - r} ${d.y} A${r} ${r} 0 0 1 ${d.x + r} ${d.y}`} stroke={c} />;
      })}
    </g>
  );
}

export function DecorArt({ d }: { d: SceneDecor }) {
  switch (d.kind) {
    case 'deer':
      return <Deer d={d} />;
    case 'fireflies':
      return <Fireflies d={d} />;
    case 'rainbow':
      return <Rainbow d={d} />;
  }
}
