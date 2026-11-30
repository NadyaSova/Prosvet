// Растения долины по виду и размеру. Плоский стиль эскиза docs/reference-valley.svg.
// Сид растения даёт разброс: высота, оттенок, форма кроны — каждое дерево чуть своё, но одинаковое между запусками.
// Начало координат — у корня, растение растёт вверх (отрицательный y).

import { createRng, pickFrom, type Rng } from '../../logic/rng';
import type { PlantKind, PlantSize } from '../../model/types';
import { PALETTE } from '../palette';

const TRUNK = PALETTE.bark;

/** Высота дерева по размеру (в единицах долины, на переднем плане). */
export const TREE_HEIGHT: Record<PlantSize, number> = { small: 16, medium: 29, large: 42 };

/** Деревья качаются; цветы и кусты — нет. */
export function sways(kind: PlantKind, size: PlantSize): boolean {
  return size !== 'small' && !['flowers', 'bush', 'flax', 'lilac', 'sunflower'].includes(kind);
}

export function vary(rng: Rng, base: number, spread = 0.12): number {
  return base * (1 - spread + rng() * spread * 2);
}

function Pine({ h, rng }: { h: number; rng: Rng }) {
  const color = pickFrom([PALETTE.shadowGreen, '#45734f', '#3a6345', '#4e7a57'], rng);
  const tiers = h > 30 ? 3 : 2;
  const trunk = h * 0.16;
  const crown = h - trunk * 0.6;
  return (
    <>
      <rect x={-h * 0.045} y={-trunk * 2} width={h * 0.09} height={trunk * 2} fill={TRUNK} />
      {Array.from({ length: tiers }, (_, i) => {
        const apex = -h + (i * crown * 0.3);
        const base = apex + crown * (tiers === 3 ? 0.42 : 0.55);
        const half = h * (0.2 + i * 0.07) * vary(rng, 1, 0.08);
        return <polygon key={i} points={`0,${apex} ${-half},${base} ${half},${base}`} fill={color} />;
      })}
    </>
  );
}

function RoundCrown({ h, rng, colors, trunkW }: { h: number; rng: Rng; colors: string[]; trunkW: number }) {
  const r = h * vary(rng, 0.3, 0.1);
  const cy = -h + r;
  const lean = (rng() - 0.5) * r * 0.3;
  return (
    <>
      <rect x={-trunkW / 2} y={-h * 0.45} width={trunkW} height={h * 0.45} fill={TRUNK} />
      <circle cx={lean} cy={cy} r={r} fill={colors[0]} />
      <circle cx={lean - r * 0.68} cy={cy + r * 0.45} r={r * vary(rng, 0.66)} fill={colors[1]} />
      <circle cx={lean + r * 0.68} cy={cy + r * 0.38} r={r * vary(rng, 0.6)} fill={colors[2]} />
    </>
  );
}

const OAK_COLORS = [
  ['#6e9b5a', '#5e8a4e', '#7faa66'],
  ['#7fae6e', '#6c9c5e', '#89b877'],
  ['#739f5c', '#628f52', '#86b26c'],
];

function Birch({ h, rng }: { h: number; rng: Rng }) {
  const colors = pickFrom(
    [
      ['#a6c77a', '#93b86a'],
      ['#b5d18a', '#9fc174'],
      ['#c2d78a', '#a9c777'],
    ],
    rng,
  );
  const trunkH = h * 0.62;
  const w = Math.max(1.6, h * 0.07);
  return (
    <>
      <ellipse cx={0} cy={-h * 0.68} rx={h * vary(rng, 0.2)} ry={h * 0.32} fill={colors[0]} />
      <ellipse cx={h * 0.1} cy={-h * 0.55} rx={h * 0.13} ry={h * 0.2} fill={colors[1]} />
      <rect x={-w / 2} y={-trunkH} width={w} height={trunkH} fill="#efe9dc" />
      <path
        d={`M${-w / 2} ${-trunkH * 0.25} h${w * 0.6} M${w / 2} ${-trunkH * 0.5} h${-w * 0.6} M${-w / 2} ${-trunkH * 0.75} h${w * 0.5}`}
        stroke="#4b463f"
        stroke-width={Math.max(0.6, h * 0.025)}
      />
    </>
  );
}

// Ива плакучая. Крона — несколько куполов («клубов»), с каждого свисают пряди: тёмные сзади, светлые спереди.
// Прядь — узкая капля с закруглённым верхом. Размеры формы — в долях высоты дерева h, корень в (0, 0), верх — y = −1.

/** Клуб кроны: x — середина, top — верх купола, rx — полуширина, ry — высота купола, tip — докуда свисают пряди. */
type WillowClump = { x: number; top: number; rx: number; ry: number; tip: number };
/** Ветка — квадратичная кривая: начало, изгиб, конец; w — толщина относительно ствола. */
type WillowLimb = [x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number];
export type WillowForm = { name: string; clumps: WillowClump[]; limbs: WillowLimb[] };

/** Четыре формы ивы, у каждого дерева одна из них по сиду. */
export const WILLOW_FORMS: WillowForm[] = [
  {
    name: 'широкая, два купола',
    clumps: [
      { x: -0.44, top: -0.74, rx: 0.13, ry: 0.09, tip: -0.26 },
      { x: -0.22, top: -0.88, rx: 0.24, ry: 0.12, tip: -0.32 },
      { x: 0.2, top: -1.0, rx: 0.25, ry: 0.14, tip: -0.24 },
      { x: 0.43, top: -0.8, rx: 0.13, ry: 0.09, tip: -0.18 },
    ],
    limbs: [
      [0, 0, -0.02, -0.2, 0, -0.38, 1],
      [0, -0.38, -0.1, -0.55, -0.22, -0.8, 0.65],
      [0, -0.38, 0.08, -0.6, 0.2, -0.9, 0.7],
      [-0.06, -0.55, -0.25, -0.6, -0.4, -0.7, 0.4],
      [0.07, -0.56, 0.26, -0.62, 0.4, -0.74, 0.4],
    ],
  },
  {
    name: 'высокая, крона прядями',
    clumps: [
      { x: -0.27, top: -0.78, rx: 0.1, ry: 0.08, tip: -0.2 },
      { x: -0.05, top: -1.0, rx: 0.14, ry: 0.1, tip: -0.36 },
      { x: 0.17, top: -0.9, rx: 0.12, ry: 0.09, tip: -0.12 },
      { x: 0.33, top: -0.72, rx: 0.08, ry: 0.07, tip: -0.26 },
    ],
    limbs: [
      [0, 0, -0.02, -0.1, -0.02, -0.18, 1],
      [-0.02, -0.18, -0.09, -0.5, -0.06, -0.88, 0.7],
      [-0.02, -0.18, 0.1, -0.4, 0.16, -0.82, 0.65],
      [-0.07, -0.55, -0.16, -0.62, -0.26, -0.72, 0.4],
      [0.11, -0.5, 0.22, -0.56, 0.32, -0.66, 0.4],
    ],
  },
  {
    name: 'зонтик, толстый ствол',
    clumps: [
      { x: -0.5, top: -0.7, rx: 0.12, ry: 0.08, tip: -0.3 },
      { x: -0.26, top: -0.9, rx: 0.27, ry: 0.14, tip: -0.4 },
      { x: 0.02, top: -0.98, rx: 0.2, ry: 0.12, tip: -0.56 },
      { x: 0.27, top: -0.92, rx: 0.27, ry: 0.14, tip: -0.36 },
      { x: 0.52, top: -0.68, rx: 0.11, ry: 0.08, tip: -0.32 },
    ],
    limbs: [
      [0, 0, 0.03, -0.18, 0, -0.32, 1.3],
      [0, -0.32, -0.15, -0.4, -0.44, -0.64, 0.6],
      [0, -0.32, -0.06, -0.6, -0.22, -0.86, 0.7],
      [0, -0.32, 0.08, -0.58, 0.22, -0.86, 0.7],
      [0, -0.32, 0.2, -0.4, 0.46, -0.64, 0.6],
    ],
  },
  {
    name: 'круглая, перевитый ствол',
    clumps: [
      { x: -0.36, top: -0.78, rx: 0.1, ry: 0.08, tip: -0.46 },
      { x: -0.18, top: -0.9, rx: 0.2, ry: 0.11, tip: -0.5 },
      { x: 0.02, top: -1.0, rx: 0.18, ry: 0.11, tip: -0.6 },
      { x: 0.2, top: -0.92, rx: 0.2, ry: 0.11, tip: -0.48 },
      { x: 0.38, top: -0.78, rx: 0.1, ry: 0.08, tip: -0.44 },
    ],
    limbs: [
      [-0.03, 0, 0.16, -0.3, -0.1, -0.7, 0.6],
      [0.03, 0, -0.16, -0.32, 0.12, -0.72, 0.6],
      [-0.1, -0.7, -0.2, -0.76, -0.32, -0.8, 0.35],
      [0.12, -0.72, 0.22, -0.78, 0.34, -0.8, 0.35],
    ],
  },
];

/** Прядь: верх закруглён (x, y — центр верха), книзу сужается в острый кончик, кончик уходит на dx в сторону. */
function willowStrand(x: number, y: number, len: number, w: number, dx: number): string {
  const tx = x + dx;
  const ty = y + len;
  const f = (n: number) => n.toFixed(2);
  return (
    `M${f(x - w)} ${f(y)} A${f(w)} ${f(w)} 0 0 1 ${f(x + w)} ${f(y)} ` +
    `C${f(x + w)} ${f(y + len * 0.45)} ${f(tx + w * 0.35)} ${f(y + len * 0.8)} ${f(tx)} ${f(ty)} ` +
    `C${f(tx - w * 0.35)} ${f(y + len * 0.8)} ${f(x - w)} ${f(y + len * 0.45)} ${f(x - w)} ${f(y)} Z`
  );
}

/** Цвета ивы: пряди сзади, купол, пряди спереди, блик. */
const WILLOW_COLORS = [
  ['#7da55a', '#98bf68', '#b0cf78', '#c6de8e'],
  ['#86ab5c', '#a2c56c', '#bad57e', '#cfe395'],
  ['#77a058', '#8fb964', '#a8cb74', '#bfd98a'],
];

/** form — чтобы показать нужную форму в галерее; без неё форму выбирает сид. */
export function Willow({ h, rng, form: given }: { h: number; rng: Rng; form?: WillowForm }) {
  const form = given ?? pickFrom(WILLOW_FORMS, rng);
  const [back, mid, front, light] = pickFrom(WILLOW_COLORS, rng) as [string, string, string, string];
  const flip = rng() < 0.5 ? 1 : -1; // зеркально — чтобы одинаковые формы не стояли одинаково
  const X = (x: number) => x * h * flip;
  const Y = (y: number) => y * h;
  const w = Math.max(0.8, h * 0.042);
  const step = Math.max(w * 2.3, h * 0.075);
  const trunkW = Math.max(1.4, h * 0.075);

  const backStrands: string[] = [];
  const frontStrands: string[] = [];
  for (const c of form.clumps) {
    const cx = X(c.x);
    const half = c.rx * h;
    const n = Math.max(2, Math.round((half * 2) / step));
    // Сзади — по всей ширине клуба, до самого низа; крайние отходят наружу.
    for (let i = 0; i < n; i++) {
      const x = cx + (i / (n - 1) - 0.5) * 2 * half * 0.9;
      const top = Y(c.top + c.ry * 1.2);
      const tip = Y(c.tip) * vary(rng, 1, 0.18);
      backStrands.push(willowStrand(x, top, tip - top, w * vary(rng, 1.05, 0.1), x * 0.12));
    }
    // Спереди — между задними, начинаются на куполе и короче.
    for (let i = 0; i < n - 1; i++) {
      const x = cx + ((i + 0.5) / (n - 1) - 0.5) * 2 * half * 0.85;
      const top = Y(c.top + c.ry * 0.55);
      const bottom = Y(c.top + c.ry * 2);
      const tip = bottom + (Y(c.tip) - bottom) * vary(rng, 0.6, 0.3);
      frontStrands.push(willowStrand(x, top, tip - top, w * 0.9, x * 0.06));
    }
  }
  const highest = form.clumps.reduce((a, b) => (b.top < a.top ? b : a));

  return (
    <>
      <path d={backStrands.join(' ')} fill={back} />
      {form.limbs.map(([x0, y0, cx, cy, x1, y1, k], i) => (
        <path
          key={i}
          d={`M${X(x0)} ${Y(y0)} Q${X(cx)} ${Y(cy)} ${X(x1)} ${Y(y1)}`}
          stroke={TRUNK}
          stroke-width={trunkW * k}
          stroke-linecap="round"
          fill="none"
        />
      ))}
      {form.clumps.map((c, i) => (
        <ellipse key={i} cx={X(c.x)} cy={Y(c.top + c.ry)} rx={c.rx * h} ry={c.ry * h} fill={mid} />
      ))}
      <path d={frontStrands.join(' ')} fill={front} />
      <ellipse
        cx={X(highest.x) - flip * highest.rx * h * 0.3}
        cy={Y(highest.top + highest.ry * 0.45)}
        rx={highest.rx * h * 0.45}
        ry={highest.ry * h * 0.3}
        fill={light}
      />
    </>
  );
}

const PETALS = [PALETTE.petalPink, PALETTE.glow, PALETTE.petalLilac, PALETTE.sun, '#ffffff'];

function Flowers({ size, rng }: { size: PlantSize; rng: Rng }) {
  const n = { small: 3, medium: 5, large: 7 }[size];
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = (i - (n - 1) / 2) * 2.4 + (rng() - 0.5) * 1.5;
        const stem = vary(rng, 5, 0.3);
        return (
          <g key={i}>
            <line x1={x} y1={0} x2={x + (rng() - 0.5) * 1.5} y2={-stem} stroke={PALETTE.hillNear} stroke-width="0.7" />
            <circle cx={x} cy={-stem} r={vary(rng, 1.5, 0.2)} fill={pickFrom(PETALS, rng)} />
          </g>
        );
      })}
    </>
  );
}

function Bush({ size, rng, blossoms }: { size: PlantSize; rng: Rng; blossoms: string[] | null }) {
  const r = { small: 4, medium: 5.5, large: 7.5 }[size] * vary(rng, 1, 0.1);
  const colors = pickFrom(
    [
      ['#79a863', '#6c9c5e', '#86b46e'],
      ['#6f9e5d', '#5f8d52', '#7eac67'],
    ],
    rng,
  );
  const dots = blossoms ? (size === 'large' ? 9 : 6) : size === 'large' ? 6 : 0;
  const dotColors = blossoms ?? [PALETTE.petalPink, '#ffffff', PALETTE.glow];
  return (
    <>
      <circle cx={-r * 0.75} cy={-r * 0.55} r={r * 0.7} fill={colors[1]} />
      <circle cx={r * 0.75} cy={-r * 0.55} r={r * 0.65} fill={colors[2]} />
      <circle cx={0} cy={-r * 0.85} r={r * 0.85} fill={colors[0]} />
      {Array.from({ length: dots }, (_, i) => (
        <circle
          key={i}
          cx={(rng() - 0.5) * r * 2.2}
          cy={-r * (0.3 + rng() * 1.1)}
          r={blossoms ? vary(rng, 0.9) : 0.7}
          fill={pickFrom(dotColors, rng)}
        />
      ))}
    </>
  );
}

// Яркий васильково-синий: голубой на зелёном холме терялся.
const FLAX_BLUES = ['#3d7bf2', '#2f6be0', '#5a92fa'];
/** Тёмная кайма цветка и стеблей — отделяет их от зелёного фона. */
const FLAX_EDGE = '#24406e';
const FLAX_STEM_EDGE = '#34522c';
/** Стебли и листья светлые, соломенно-зелёные: тёмно-зелёные сливались с холмом. */
const FLAX_STEM = '#cdd67e';

/** Цветок льна: пять синих лепестков в тёмной кайме вокруг жёлтой серединки. */
function FlaxFlower({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  const petals = [0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const;
  });
  return (
    <>
      {petals.map(([cx, cy], i) => (
        <circle key={`e${i}`} cx={cx} cy={cy} r={r * 0.85 + 0.22} fill={FLAX_EDGE} />
      ))}
      {petals.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={r * 0.85} fill={color} />
      ))}
      <circle cx={x} cy={y} r={r * 0.5} fill="#ffe680" />
    </>
  );
}

/** Линия стебля: тёмная подложка и светлая линия поверх. */
function FlaxStem({ d, w }: { d: string; w: number }) {
  return (
    <>
      <path d={d} stroke={FLAX_STEM_EDGE} stroke-width={w + 0.5} stroke-linecap="round" fill="none" />
      <path d={d} stroke={FLAX_STEM} stroke-width={w} stroke-linecap="round" fill="none" />
    </>
  );
}

/**
 * Лён (Нити: из льна прядут нити) — куртинка тонких стеблей с синими цветками.
 * Как цветы Разведки, растёт числом стеблей, а не высотой.
 */
function Flax({ size, rng }: { size: PlantSize; rng: Rng }) {
  const n = { small: 4, medium: 6, large: 9 }[size];
  const r = 1.15;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = (i - (n - 1) / 2) * 2.5 + (rng() - 0.5) * 1.2;
        const h = vary(rng, 10, 0.2);
        const lean = (rng() - 0.5) * 2.2;
        const tx = x + lean;
        const color = pickFrom(FLAX_BLUES, rng);
        const side = rng() < 0.5 ? -1 : 1;
        // У части стеблей сбоку второй цветок или бутон.
        const twig = rng();
        const fx = x + lean * 0.8 + side * 2;
        const fy = -h * 0.78;
        const lx = x + lean * 0.15 + side * 0.9;
        const ly = -h * 0.4;
        return (
          <g key={i}>
            <FlaxStem d={`M${x} 0 Q${x + lean * 0.2} ${-h * 0.5} ${tx} ${-h}`} w={0.6} />
            <ellipse
              cx={lx}
              cy={ly}
              rx={1.4}
              ry={0.4}
              fill={FLAX_STEM}
              stroke={FLAX_STEM_EDGE}
              stroke-width="0.25"
              transform={`rotate(${side * -35} ${lx} ${ly})`}
            />
            {twig < 0.6 && <FlaxStem d={`M${x + lean * 0.6} ${-h * 0.62} L${fx} ${fy}`} w={0.45} />}
            {twig < 0.35 && <FlaxFlower x={fx} y={fy} r={r * 0.85} color={pickFrom(FLAX_BLUES, rng)} />}
            {twig >= 0.35 && twig < 0.6 && (
              <ellipse cx={fx} cy={fy} rx={0.55} ry={0.85} fill="#5a92fa" stroke={FLAX_EDGE} stroke-width="0.25" />
            )}
            <FlaxFlower x={tx} y={-h} r={r} color={color} />
          </g>
        );
      })}
    </>
  );
}

const HAZEL_COLORS = [
  ['#557f45', '#679552', '#7ba862'],
  ['#5a8648', '#6c9a55', '#82ad66'],
  ['#52793f', '#62904c', '#76a35c'],
];

/** Шары кроны орешника в долях высоты: x, y, радиус, слой (0 — сзади, 2 — спереди, светлый). */
const HAZEL_CROWN: [number, number, number, 0 | 1 | 2][] = [
  [-0.37, -0.56, 0.17, 0],
  [0.38, -0.58, 0.16, 0],
  [-0.2, -0.68, 0.22, 1],
  [0.17, -0.7, 0.23, 1],
  [0, -0.8, 0.2, 1],
  [-0.1, -0.88, 0.12, 2],
  [0.26, -0.79, 0.11, 2],
];

/**
 * Орешник (Ремесло: «орешки знаний») — несколько тонких стволов из одного корня,
 * широкая неровная крона и гроздья орехов в зелёных обёртках по нижнему краю.
 */
function Hazel({ h, rng }: { h: number; rng: Rng }) {
  const colors = pickFrom(HAZEL_COLORS, rng);
  const flip = rng() < 0.5 ? 1 : -1;
  const X = (x: number) => x * h * flip;
  const w = Math.max(0.9, h * 0.045);
  const stems = h > 20 ? 4 : 3;
  const nut = Math.max(0.8, h * 0.036);
  const clusters = h > 20 ? [-0.3, 0.02, 0.3] : [-0.22, 0.2];
  return (
    <>
      {Array.from({ length: stems }, (_, j) => {
        const k = j - (stems - 1) / 2;
        const top = -h * vary(rng, 0.55, 0.1);
        const tx = k * h * 0.17 + (rng() - 0.5) * h * 0.05;
        return (
          <path
            key={j}
            d={`M${X(k * 0.02)} 0 Q${X(k * 0.04)} ${top * 0.5} ${X(tx / h)} ${top}`}
            stroke={TRUNK}
            stroke-width={w * (j % 2 ? 0.8 : 1)}
            stroke-linecap="round"
            fill="none"
          />
        );
      })}
      {HAZEL_CROWN.map(([x, y, r, layer], i) => (
        <circle key={i} cx={X(x)} cy={y * h} r={h * vary(rng, r, 0.1)} fill={colors[layer]} />
      ))}
      {clusters.map((cx, i) => {
        const x = X(cx + (rng() - 0.5) * 0.06);
        const y = -h * vary(rng, 0.47, 0.06);
        const count = rng() < 0.5 ? 2 : 3;
        return (
          <g key={i}>
            {Array.from({ length: count }, (_, m) => {
              const nx = x + (m - (count - 1) / 2) * nut * 1.5;
              const ny = y + (m === 1 ? nut * 0.4 : 0);
              return (
                <g key={m}>
                  <ellipse cx={nx} cy={ny + nut * 0.4} rx={nut * 0.8} ry={nut} fill={m % 2 ? '#9a6a35' : '#b47e43'} />
                  <ellipse cx={nx - nut * 0.25} cy={ny + nut * 0.1} rx={nut * 0.25} ry={nut * 0.35} fill="#d9b37a" />
                  <ellipse cx={nx} cy={ny - nut * 0.45} rx={nut * 0.95} ry={nut * 0.5} fill="#c3d68a" />
                </g>
              );
            })}
          </g>
        );
      })}
    </>
  );
}

/** Рябина: стройная, крона вытянута вверх и светлая, ягоды — оранжево-красными гроздьями. */
function Rowan({ h, rng }: { h: number; rng: Rng }) {
  const colors = pickFrom(
    [
      ['#93ba68', '#80a95a', '#a2c678'],
      ['#9cbf6c', '#88ae5e', '#aacb7c'],
      ['#7fa95a', '#6d9750', '#8fb868'],
      ['#a9c06a', '#97ae5c', '#b8cc7c'],
    ],
    rng,
  );
  const w = Math.max(1.4, h * 0.06);
  const lean = (rng() - 0.5) * h * 0.12;
  const berry = Math.max(0.65, h * 0.026);
  // Крона: главный овал (верх — на высоте дерева) и два боковых, их место и величина у каждого дерева свои.
  const ry = h * vary(rng, 0.28, 0.12);
  const rx = h * vary(rng, 0.17, 0.18);
  const cy = -h + ry;
  const trunkTop = cy + ry * 0.6;
  const flip = rng() < 0.5 ? 1 : -1;
  // Низ бокового овала не опускается ниже главного — иначе он «свисает».
  const lobes = [-1, 1].map((side) => {
    const lry = h * vary(rng, 0.19, 0.18);
    return {
      x: lean + side * flip * h * vary(rng, 0.13, 0.25),
      y: Math.min(cy + ry * vary(rng, 0.3, 0.5), cy + ry * 0.92 - lry),
      rx: h * vary(rng, 0.11, 0.22),
      ry: lry,
    };
  });
  // Иногда сверху сбоку ещё одна ветка с листвой.
  const top = rng() < 0.5 ? { x: lean + flip * h * 0.1, y: cy - ry * 0.25, rx: h * 0.09, ry: h * 0.14 } : null;
  // Гроздь — щиток из ягод, свисает с края кроны. Грозди идут сверху вниз, по очереди с разных сторон.
  const n = h > 20 ? 3 + Math.floor(rng() * 3) : 2 + Math.floor(rng() * 2);
  const clusters = Array.from({ length: n }, (_, i) => {
    const side = (i % 2 ? 1 : -1) * flip;
    const dx = side * rx * vary(rng, 0.6, 0.45);
    // Гроздь целиком внутри главного овала: её низ не ниже края кроны в этом месте.
    const edge = cy + ry * Math.sqrt(1 - (dx / rx) ** 2);
    const y = cy - ry * 0.55 + (n > 1 ? i / (n - 1) : 0.5) * ry * 1.0 + (rng() - 0.5) * berry * 2;
    return {
      x: lean + dx,
      y: Math.min(y, edge - berry * 4),
      tilt: (rng() - 0.5) * 50,
      size: rng() < 0.5 ? 5 : 6,
    };
  });
  const berries = [
    [0, 0],
    [-1.1, 0.5],
    [1.1, 0.5],
    [-0.55, 1.3],
    [0.55, 1.3],
    [0, 2.1],
  ];
  return (
    <>
      <rect x={-w / 2} y={trunkTop} width={w} height={-trunkTop} fill={TRUNK} />
      <path
        d={`M0 ${trunkTop * 0.75} L${flip * h * 0.12} ${trunkTop * 1.2}`}
        stroke={TRUNK}
        stroke-width={w * 0.6}
        stroke-linecap="round"
      />
      <ellipse cx={lobes[0]!.x} cy={lobes[0]!.y} rx={lobes[0]!.rx} ry={lobes[0]!.ry} fill={colors[1]} />
      <ellipse cx={lobes[1]!.x} cy={lobes[1]!.y} rx={lobes[1]!.rx} ry={lobes[1]!.ry} fill={colors[2]} />
      {top && <ellipse cx={top.x} cy={top.y} rx={top.rx} ry={top.ry} fill={colors[2]} />}
      <ellipse cx={lean} cy={cy} rx={rx} ry={ry} fill={colors[0]} />
      {clusters.map((c, k) => (
        <g key={k} transform={`rotate(${c.tilt.toFixed(1)} ${c.x.toFixed(2)} ${c.y.toFixed(2)})`}>
          {berries.slice(0, c.size).map(([dx, dy], i) => (
            <circle key={i} cx={c.x + dx! * berry * 1.5} cy={c.y + dy! * berry * 1.4} r={berry} fill={i % 2 ? '#c2421f' : '#e65a2a'} />
          ))}
        </g>
      ))}
    </>
  );
}

/** У маленькой яблони три яблока: внизу, посередине и сверху. */
const SMALL_APPLES = [
  [-0.28, -0.5],
  [0.26, -0.64],
  [-0.12, -0.84],
];

/** Яблоня: низкая и раскидистая, кривой ствол, крона — пышный купол из нескольких шаров, крупные яблоки с бликом. */
function AppleTree({ h, rng }: { h: number; rng: Rng }) {
  const colors = pickFrom(
    [
      [PALETTE.leaf, PALETTE.leafDark, PALETTE.leafLight],
      ['#669a55', '#568a48', '#76a860'],
    ],
    rng,
  );
  const w = Math.max(2, h * 0.11);
  const fruit = Math.max(1.2, h * 0.055);
  // Шары кроны: два нижних по бокам темнее, сверху — светлее. Вместе — широкий купол с неровным краем.
  const balls = [
    { x: -0.3, y: -0.52, r: 0.2, c: colors[1] },
    { x: 0.31, y: -0.53, r: 0.19, c: colors[1] },
    { x: 0, y: -0.62, r: 0.27, c: colors[0] },
    { x: -0.18, y: -0.8, r: 0.18, c: colors[0] },
    { x: 0.17, y: -0.79, r: 0.17, c: colors[2] },
  ];
  const apples = [
    [-0.32, -0.5],
    [-0.1, -0.44],
    [0.2, -0.48],
    [0.36, -0.58],
    [0.04, -0.68],
    [-0.22, -0.74],
    [0.2, -0.84],
  ];
  return (
    <>
      <path
        d={`M0 0 Q${-w * 0.6} ${-h * 0.2} ${w * 0.2} ${-h * 0.42} M${w * 0.1} ${-h * 0.32} L${h * 0.16} ${-h * 0.5} M${-w * 0.1} ${-h * 0.3} L${-h * 0.15} ${-h * 0.48}`}
        stroke={TRUNK}
        stroke-width={w}
        stroke-linecap="round"
        fill="none"
      />
      {balls.map((b, i) => (
        <circle key={i} cx={b.x * h} cy={b.y * h} r={h * vary(rng, b.r, 0.08)} fill={b.c} />
      ))}
      {(h > 20 ? apples : SMALL_APPLES).map(([ax, ay], i) => {
        const x = ax! * h + (rng() - 0.5) * fruit;
        const y = ay! * h + (rng() - 0.5) * fruit;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={fruit} fill={i === 3 ? '#e9a23b' : PALETTE.apple} />
            <circle cx={x - fruit * 0.35} cy={y - fruit * 0.35} r={fruit * 0.3} fill="#ffffff" opacity="0.55" />
          </g>
        );
      })}
    </>
  );
}

function Sunflower({ size, rng }: { size: PlantSize; rng: Rng }) {
  const n = size === 'large' ? 3 : 2;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = (i - (n - 1) / 2) * 4 + (rng() - 0.5);
        const h = vary(rng, 14, 0.15);
        return (
          <g key={i}>
            <line x1={x} y1={0} x2={x} y2={-h} stroke={PALETTE.hillNear} stroke-width="0.9" />
            <ellipse cx={x + 1.6} cy={-h * 0.45} rx={1.8} ry={0.8} fill="#6c9c5e" transform={`rotate(-25 ${x + 1.6} ${-h * 0.45})`} />
            <circle cx={x} cy={-h} r={2.6} fill="#f2c14e" />
            <circle cx={x} cy={-h} r={1.2} fill="#7a4e2d" />
          </g>
        );
      })}
    </>
  );
}

/** Рисунок растения. Масштаб по глубине и место задаёт долина. */
export function PlantArt({ kind, size, seed }: { kind: PlantKind; size: PlantSize; seed: number }) {
  const rng = createRng(seed);
  const h = vary(rng, TREE_HEIGHT[size]);
  switch (kind) {
    case 'pine':
      return <Pine h={h * 1.1} rng={rng} />;
    case 'oak':
      return <RoundCrown h={h} rng={rng} colors={pickFrom(OAK_COLORS, rng)} trunkW={Math.max(2, h * 0.11)} />;
    case 'birch':
      return <Birch h={h * 1.05} rng={rng} />;
    case 'willow':
      return <Willow h={h} rng={rng} />;
    case 'flowers':
      return <Flowers size={size} rng={rng} />;
    case 'bush':
      return <Bush size={size} rng={rng} blossoms={null} />;
    case 'flax':
      return <Flax size={size} rng={rng} />;
    case 'hazel':
      return <Hazel h={h * 0.9} rng={rng} />;
    case 'lilac':
      return <Bush size="large" rng={rng} blossoms={['#b58bd1', '#9b72c0', PALETTE.petalLilac]} />;
    case 'rowan':
      return <Rowan h={h} rng={rng} />;
    case 'apple':
      return <AppleTree h={h * 0.85} rng={rng} />;
    case 'sunflower':
      return <Sunflower size={size} rng={rng} />;
  }
}
