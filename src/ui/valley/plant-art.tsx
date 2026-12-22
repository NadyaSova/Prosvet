// Растения долины по виду и размеру. Плоский стиль эскиза docs/reference-valley.svg.
// Сид растения даёт разброс: высота, оттенок, форма кроны — каждое дерево чуть своё, но одинаковое между запусками.
// Начало координат — у корня, растение растёт вверх (отрицательный y).
//
// Правила стиля (решение пользователя, 08.12.2026):
// - Плоские фигуры без обводок и градиентов.
// - Листва в три тона: тёмный слева и снизу, средний, светлый справа и сверху. Свет — справа, где солнце на эскизе;
//   блик не отражается зеркально вместе с формой.
// - Листва темнее и живее бледных холмов долины (PALETTE.valley*): тёмный тон даёт контраст с любым холмом ≥ 2.
// - Радость — цветные акценты: плоды, ягоды, цветы, серёжки. Чем больше растение, тем их больше.
// - У большого растения не больше ~30 фигур; деталь не мельче ~1 единицы долины.

import { createRng, pickFrom, type Rng } from '../../logic/rng';
import type { PlantKind, PlantSize } from '../../model/types';
import { PALETTE } from '../palette';

const TRUNK = PALETTE.bark;

/** Три тона листвы: тёмный (тень), средний, светлый (свет справа). */
type Leaves = readonly [dark: string, mid: string, light: string];

/** Стебли цветов, льна и подсолнухов. */
const STEM = '#3d6b32';
/** Листья на стеблях: тёмный и светлый. */
const STEM_LEAF = '#598641';
const STEM_LEAF_LIGHT = '#7ca857';

/** Высота дерева по размеру (в единицах долины, на переднем плане). */
export const TREE_HEIGHT: Record<PlantSize, number> = { small: 16, medium: 29, large: 42 };

/** Деревья качаются; цветы и кусты — нет. */
export function sways(kind: PlantKind, size: PlantSize): boolean {
  return size !== 'small' && !['flowers', 'bush', 'flax', 'lilac', 'sunflower'].includes(kind);
}

export function vary(rng: Rng, base: number, spread = 0.12): number {
  return base * (1 - spread + rng() * spread * 2);
}

/** Сколько акцентов (плодов, шишек, серёжек) у дерева такой высоты: у маленького — нет. */
function accentCount(h: number, medium: number, large: number): number {
  return h > 34 ? large : h > 21 ? medium : 0;
}

/** Хвоя сосны: тёмная, средняя, светлая. Теплее и светлее прежней сине-зелёной, но темнее лиственных. */
const PINE_COLORS: readonly Leaves[] = [
  ['#315e39', '#467a48', '#68985d'],
  ['#3f6337', '#567e46', '#789c5b'],
];
/** Кора сосны — тёплая рыжая, светлая сторона справа. */
const PINE_BARK = '#965630';
const PINE_BARK_LIGHT = '#b7743d';

/**
 * Сосна (не ель): высокий рыжий ствол, хвоя — плоскими «облаками» на ветках, по очереди в разные стороны,
 * у каждого облака светлый верх справа. Шишки — под облаками.
 */
function Pine({ h, rng }: { h: number; rng: Rng }) {
  const [dark, mid, light] = pickFrom(PINE_COLORS, rng);
  const flip = rng() < 0.5 ? 1 : -1;
  const w = Math.max(1.4, h * 0.06);
  const topY = -h * 0.84;
  const tx = (rng() - 0.5) * h * 0.1;
  /** Где ствол на высоте y: он чуть изогнут к верхушке. */
  const trunkX = (y: number) => tx * (y / topY) ** 2;
  const n = h > 34 ? 4 : h > 21 ? 3 : 2;
  const pads = Array.from({ length: n }, (_, i) => {
    const rx = h * (0.13 + i * 0.035) * vary(rng, 1, 0.1);
    const ry = h * 0.075 * vary(rng, 1, 0.1);
    const y = -h + ry + i * h * (n > 2 ? 0.17 : 0.2);
    const side = i === 0 ? 0 : (i % 2 ? 1 : -1) * flip;
    return { x: trunkX(y) + side * h * vary(rng, 0.09, 0.2), y, rx, ry, side };
  });
  const cone = Math.max(1.4, h * 0.045);
  const cones = pads
    .slice(1)
    .reverse()
    .slice(0, accentCount(h, 2, 3))
    .map((p) => ({ x: p.x + p.side * p.rx * 0.35, y: p.y + p.ry * 0.7 }));
  const trunk = `M0 0 Q0 ${-h * 0.4} ${tx} ${topY}`;
  return (
    <>
      <path d={trunk} stroke={PINE_BARK} stroke-width={w} stroke-linecap="round" fill="none" />
      <path
        d={`M${w * 0.25} 0 Q${w * 0.25} ${-h * 0.4} ${tx + w * 0.2} ${topY}`}
        stroke={PINE_BARK_LIGHT}
        stroke-width={w * 0.35}
        stroke-linecap="round"
        fill="none"
      />
      {pads.slice(1).map((p, i) => (
        <path
          key={`b${i}`}
          d={`M${trunkX(p.y + p.ry * 1.5)} ${p.y + p.ry * 1.5} L${p.x} ${p.y + p.ry * 0.3}`}
          stroke={PINE_BARK}
          stroke-width={w * 0.5}
          stroke-linecap="round"
        />
      ))}
      {pads.map((p, i) => (
        <g key={i}>
          <ellipse cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill={dark} />
          <ellipse cx={p.x + p.rx * 0.1} cy={p.y - p.ry * 0.25} rx={p.rx * 0.8} ry={p.ry * 0.7} fill={mid} />
          <ellipse cx={p.x + p.rx * 0.38} cy={p.y - p.ry * 0.45} rx={p.rx * 0.4} ry={p.ry * 0.4} fill={light} />
        </g>
      ))}
      {cones.map((c, i) => (
        <g key={`c${i}`}>
          <ellipse cx={c.x} cy={c.y} rx={cone * 0.6} ry={cone} fill="#a5622b" />
          <ellipse cx={c.x + cone * 0.2} cy={c.y - cone * 0.25} rx={cone * 0.25} ry={cone * 0.5} fill="#cf8d4e" />
        </g>
      ))}
    </>
  );
}

const OAK_COLORS: readonly Leaves[] = [
  ['#466934', '#5e8842', '#85ad5a'],
  ['#3e6735', '#558644', '#7cab5c'],
  ['#4f6a31', '#6a893d', '#90ae57'],
];

/** Места желудей: [доля радиуса по x, по y] от центра кроны. Последний — в правом нижнем светлом круге. */
const OAK_ACORNS_MEDIUM: [number, number][] = [
  [-0.55, 0.2],
  [0.35, -0.5],
  [0.72, 0.48],
];
const OAK_ACORNS_LARGE: [number, number][] = [
  [-0.6, 0.3],
  [-0.15, -0.55],
  [0.4, -0.2],
  [0.75, 0.5],
];

/** Дуб: круглая крона — тёмная доля слева, светлая справа, блик сверху справа; жёлуди по всей кроне. */
function Oak({ h, rng }: { h: number; rng: Rng }) {
  const [dark, mid, light] = pickFrom(OAK_COLORS, rng);
  const trunkW = Math.max(2, h * 0.11);
  const r = h * vary(rng, 0.3, 0.1);
  const cy = -h + r;
  const lean = (rng() - 0.5) * r * 0.3;
  // Жёлуди крупные — чтобы их было видно на телефоне.
  const acorn = Math.max(1.6, h * 0.055);
  // Жёлуди раскиданы по всей кроне: места — в долях радиуса от центра кроны, у каждого дуба чуть сдвинуты.
  const spots = accentCount(h, 1, 2) === 2 ? OAK_ACORNS_LARGE : accentCount(h, 1, 2) === 1 ? OAK_ACORNS_MEDIUM : [];
  const acorns = spots.map(([u, v]) => ({
    x: lean + r * (u + (rng() - 0.5) * 0.12),
    y: cy + r * (v + (rng() - 0.5) * 0.12),
  }));
  return (
    <>
      <rect x={-trunkW / 2} y={-h * 0.45} width={trunkW} height={h * 0.45} fill={TRUNK} />
      <circle cx={lean} cy={cy} r={r} fill={mid} />
      <circle cx={lean - r * 0.68} cy={cy + r * 0.45} r={r * vary(rng, 0.66)} fill={dark} />
      <circle cx={lean + r * 0.68} cy={cy + r * 0.38} r={r * vary(rng, 0.6)} fill={light} />
      <circle cx={lean + r * 0.3} cy={cy - r * 0.35} r={r * 0.45} fill={light} />
      {acorns.map((a, i) => (
        <g key={i}>
          <ellipse cx={a.x} cy={a.y + acorn * 0.35} rx={acorn * 0.6} ry={acorn * 0.8} fill="#c8892c" />
          <ellipse cx={a.x} cy={a.y - acorn * 0.25} rx={acorn * 0.7} ry={acorn * 0.4} fill="#724b2b" />
        </g>
      ))}
    </>
  );
}

const BIRCH_COLORS: readonly Leaves[] = [
  ['#607c39', '#7e9b4d', '#a8c06e'],
  ['#597b3a', '#76994f', '#a0be6f'],
];

/** Места серёжек берёзы: [доля rx, доля ry] от центра кроны. У высокой — зигзагом сверху вниз, по очереди в разные стороны. */
const BIRCH_CATKINS_MEDIUM: [number, number][] = [
  [-0.5, -0.3],
  [0.45, -0.5],
  [0.5, 0.35],
];
const BIRCH_CATKINS_LARGE: [number, number][] = [
  [-0.15, -0.68],
  [0.5, -0.3],
  [-0.5, 0.08],
  [0.48, 0.5],
];

/** Берёза: белый ствол с чёрточками, лёгкая вытянутая крона, жёлтые серёжки по всей кроне. */
function Birch({ h, rng }: { h: number; rng: Rng }) {
  const [dark, mid, light] = pickFrom(BIRCH_COLORS, rng);
  const trunkH = h * 0.62;
  const w = Math.max(1.6, h * 0.07);
  const rx = h * vary(rng, 0.2);
  const ry = h * 0.32;
  const cy = -h * 0.68;
  const catkin = Math.max(1.6, h * 0.055);
  // Серёжки по всей кроне. Места — в долях полуосей кроны: ниже верха ствола (v > 0.19) только по бокам, мимо ствола.
  const spots = accentCount(h, 1, 2) === 2 ? BIRCH_CATKINS_LARGE : BIRCH_CATKINS_MEDIUM;
  const catkins = (accentCount(h, 1, 2) ? spots : []).map(([u, v]) => ({
    x: rx * (u + (rng() - 0.5) * 0.08),
    y: cy + ry * (v + (rng() - 0.5) * 0.08),
  }));
  return (
    <>
      <ellipse cx={0} cy={cy} rx={rx} ry={ry} fill={mid} />
      <ellipse cx={-h * 0.08} cy={-h * 0.55} rx={h * 0.12} ry={h * 0.18} fill={dark} />
      <ellipse cx={h * 0.08} cy={cy - ry * 0.25} rx={rx * 0.55} ry={ry * 0.5} fill={light} />
      <rect x={-w / 2} y={-trunkH} width={w} height={trunkH} fill="#efe9dc" />
      <path
        d={`M${-w / 2} ${-trunkH * 0.25} h${w * 0.6} M${w / 2} ${-trunkH * 0.5} h${-w * 0.6} M${-w / 2} ${-trunkH * 0.75} h${w * 0.5}`}
        stroke="#4b463f"
        stroke-width={Math.max(0.6, h * 0.025)}
      />
      {catkins.map((c, i) => (
        <ellipse key={i} cx={c.x} cy={c.y} rx={catkin * 0.42} ry={catkin} fill="#e0bf45" />
      ))}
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
const WILLOW_COLORS: readonly (readonly [string, string, string, string])[] = [
  ['#4a6830', '#64873d', '#81a34d', '#abc371'],
  ['#436631', '#5c853f', '#78a14f', '#a3c172'],
];

/** form — чтобы показать нужную форму в галерее; без неё форму выбирает сид. */
export function Willow({ h, rng, form: given }: { h: number; rng: Rng; form?: WillowForm }) {
  const form = given ?? pickFrom(WILLOW_FORMS, rng);
  const [back, mid, front, light] = pickFrom(WILLOW_COLORS, rng);
  const flip = rng() < 0.5 ? 1 : -1; // зеркально — чтобы одинаковые формы не стояли одинаково
  const X = (x: number) => x * h * flip;
  const Y = (y: number) => y * h;
  const w = Math.max(0.8, h * 0.042);
  const step = Math.max(w * 2.3, h * 0.075);
  const trunkW = Math.max(1.4, h * 0.075);

  const backStrands: string[] = [];
  const frontStrands: string[] = [];
  /** Концы передних прядей — там висят серёжки. */
  const tips: [number, number][] = [];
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
      tips.push([x + x * 0.06 * 0.6, top + (tip - top) * 0.6]);
    }
  }
  const highest = form.clumps.reduce((a, b) => (b.top < a.top ? b : a));
  // Серёжки — на части передних прядей, через одну, у большой ивы чаще.
  const catkins = h > 21 ? tips.filter((_, i) => i % (h > 34 ? 2 : 3) === 0) : [];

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
      {/* Блик — справа на самом высоком куполе: свет всегда справа, даже у отражённой формы. */}
      <ellipse
        cx={X(highest.x) + highest.rx * h * 0.3}
        cy={Y(highest.top + highest.ry * 0.45)}
        rx={highest.rx * h * 0.45}
        ry={highest.ry * h * 0.3}
        fill={light}
      />
      {catkins.map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={w * 0.55} ry={w * 1.1} fill="#ebd652" />
      ))}
    </>
  );
}

/** Цветы Разведки: лепестки и серединка. Тёмная серединка — у светлых цветов, жёлтая — у остальных. */
const FLOWER_COLORS: readonly (readonly [petal: string, center: string])[] = [
  ['#eb5e45', '#f7cd3a'], // коралловый
  ['#f7cd3a', '#8a5a2b'], // жёлтый
  ['#487cde', '#f7cd3a'], // синий
  ['#ec79a9', '#f7cd3a'], // розовый
  ['#faf5e6', '#e0a62a'], // белый
];

function Flowers({ size, rng }: { size: PlantSize; rng: Rng }) {
  const n = { small: 3, medium: 5, large: 7 }[size];
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = (i - (n - 1) / 2) * 2.4 + (rng() - 0.5) * 1.5;
        const stem = vary(rng, 5, 0.3);
        const tx = x + (rng() - 0.5) * 1.5;
        const [petal, center] = pickFrom(FLOWER_COLORS, rng);
        const r = vary(rng, 1.5, 0.2);
        return (
          <g key={i}>
            <line x1={x} y1={0} x2={tx} y2={-stem} stroke={STEM} stroke-width="0.7" />
            {i % 2 === 0 && (
              <ellipse cx={x + 0.8} cy={-stem * 0.3} rx={1.1} ry={0.45} fill={STEM_LEAF} transform={`rotate(-30 ${x + 0.8} ${-stem * 0.3})`} />
            )}
            <circle cx={tx} cy={-stem} r={r} fill={petal} />
            <circle cx={tx + r * 0.12} cy={-stem - r * 0.12} r={r * 0.42} fill={center} />
          </g>
        );
      })}
    </>
  );
}

const BUSH_COLORS: readonly Leaves[] = [
  ['#406733', '#598641', '#7ca857'],
  ['#4a6a31', '#62893f', '#86ab55'],
];

/** Цветки на кусте: лепесток и жёлтая серединка. */
const BLOSSOMS = ['#f89dc9', '#faf5e6', '#f4896f'];

/** Куст Разведки: три доли — тёмная слева, светлая справа; цветёт, у большого цветков больше. */
function Bush({ size, rng }: { size: PlantSize; rng: Rng }) {
  const r = { small: 4, medium: 5.5, large: 7.5 }[size] * vary(rng, 1, 0.1);
  const [dark, mid, light] = pickFrom(BUSH_COLORS, rng);
  const blossom = pickFrom(BLOSSOMS, rng);
  const n = { small: 2, medium: 4, large: 7 }[size];
  return (
    <>
      <circle cx={-r * 0.75} cy={-r * 0.55} r={r * 0.7} fill={dark} />
      <circle cx={0} cy={-r * 0.85} r={r * 0.85} fill={mid} />
      <circle cx={r * 0.75} cy={-r * 0.55} r={r * 0.65} fill={light} />
      <circle cx={r * 0.3} cy={-r * 1.2} r={r * 0.35} fill={light} />
      {Array.from({ length: n }, (_, i) => {
        const x = (i / Math.max(1, n - 1) - 0.5) * r * 2 + (rng() - 0.5) * r * 0.3;
        const y = -r * (0.4 + rng() * 0.9);
        const b = Math.max(1.3, r * 0.21);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={b} fill={blossom} />
            <circle cx={x + b * 0.1} cy={y - b * 0.1} r={b * 0.38} fill="#f2ce59" />
          </g>
        );
      })}
    </>
  );
}

/** Сирень: тёмная листва и над ней конусы соцветий — тёмно-лиловые, светлая сторона справа. */
function Lilac({ rng }: { rng: Rng }) {
  const r = 7.5 * vary(rng, 1, 0.1);
  const [dark, mid, light] = pickFrom(
    [
      ['#2f5f32', '#437b3e', '#60974d'],
      ['#355e30', '#4a7a3b', '#67964a'],
    ] as const,
    rng,
  );
  const [bloom, bloomLight] = pickFrom(
    [
      ['#8d56ac', '#be8edb'],
      ['#7f5bb8', '#b195e3'],
      ['#a15aa8', '#d090d6'],
    ] as const,
    rng,
  );
  const n = 5;
  return (
    <>
      <circle cx={-r * 0.75} cy={-r * 0.55} r={r * 0.7} fill={dark} />
      <circle cx={0} cy={-r * 0.85} r={r * 0.85} fill={mid} />
      <circle cx={r * 0.75} cy={-r * 0.55} r={r * 0.65} fill={light} />
      {Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1) - 0.5;
        const x = t * r * 1.9 + (rng() - 0.5) * r * 0.15;
        // Соцветия по краю купола: в середине выше, по бокам ниже.
        const y = -r * (1.35 - Math.abs(t) * 1.1) + (rng() - 0.5) * r * 0.1;
        const tilt = t * 40 + (rng() - 0.5) * 12;
        const len = r * vary(rng, 0.42, 0.15);
        const wid = len * 0.48;
        return (
          <g key={i} transform={`rotate(${tilt.toFixed(1)} ${x.toFixed(2)} ${y.toFixed(2)})`}>
            <path d={`M${x} ${y - len} Q${x + wid * 1.3} ${y + len * 0.2} ${x} ${y + len * 0.55} Q${x - wid * 1.3} ${y + len * 0.2} ${x} ${y - len} Z`} fill={bloom} />
            <path d={`M${x} ${y - len} Q${x + wid * 1.3} ${y + len * 0.2} ${x} ${y + len * 0.55} Z`} fill={bloomLight} />
          </g>
        );
      })}
    </>
  );
}

const FLAX_BLUES = ['#4c7dd9', '#3f73d4', '#5a87de'];

/** Пять лепестков цветка льна одним контуром: пять кругов вокруг серединки. */
function flaxPetals(x: number, y: number, r: number): string {
  const pr = r * 0.62;
  return [0, 1, 2, 3, 4]
    .map((i) => {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const cx = x + Math.cos(a) * r * 0.55;
      const cy = y + Math.sin(a) * r * 0.55;
      return `M${(cx - pr).toFixed(2)} ${cy.toFixed(2)} a${pr.toFixed(2)} ${pr.toFixed(2)} 0 1 0 ${(pr * 2).toFixed(2)} 0 a${pr.toFixed(2)} ${pr.toFixed(2)} 0 1 0 ${(-pr * 2).toFixed(2)} 0`;
    })
    .join(' ');
}

/**
 * Лён (Нити: из льна прядут нити) — куртинка тонких тёмных стеблей с синими цветками.
 * Как цветы Разведки, растёт числом стеблей, а не высотой.
 */
function Flax({ size, rng }: { size: PlantSize; rng: Rng }) {
  const n = { small: 4, medium: 6, large: 8 }[size];
  const r = 1.6;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = (i - (n - 1) / 2) * 2.5 + (rng() - 0.5) * 1.2;
        // Ниже маленьких деревьев (правка 22.12.2026: было 10 — лён бывал выше маленькой яблони).
        const h = vary(rng, 6.5, 0.2);
        const lean = (rng() - 0.5) * 2.2;
        const tx = x + lean;
        const side = rng() < 0.5 ? -1 : 1;
        const lx = x + lean * 0.15 + side * 0.9;
        const ly = -h * 0.4;
        return (
          <g key={i}>
            <path d={`M${x} 0 Q${x + lean * 0.2} ${-h * 0.5} ${tx} ${-h}`} stroke={STEM} stroke-width="0.6" stroke-linecap="round" fill="none" />
            {i % 2 === 0 && (
              <ellipse cx={lx} cy={ly} rx={1.4} ry={0.45} fill={STEM_LEAF} transform={`rotate(${side * -35} ${lx} ${ly})`} />
            )}
            <path d={flaxPetals(tx, -h, r)} fill={pickFrom(FLAX_BLUES, rng)} />
            <circle cx={tx} cy={-h} r={r * 0.28} fill="#f7cd3a" />
          </g>
        );
      })}
    </>
  );
}

const HAZEL_COLORS: readonly Leaves[] = [
  ['#3a652a', '#528438', '#71a342'],
  ['#3f672d', '#588739', '#78a645'],
  ['#35602a', '#4c7e37', '#6a9d42'],
];

/** Шары кроны орешника в долях высоты: x, y, радиус, слой (0 — сзади, тёмный; 1 — середина). Отражаются по сиду. */
const HAZEL_CROWN: [number, number, number, 0 | 1][] = [
  [-0.37, -0.56, 0.17, 0],
  [0.38, -0.58, 0.16, 0],
  [-0.2, -0.68, 0.22, 1],
  [0.17, -0.7, 0.23, 1],
  [0, -0.8, 0.2, 1],
];

/** Светлые шары — всегда справа, где свет: не отражаются. */
const HAZEL_LIGHT: [number, number, number][] = [
  [0.1, -0.86, 0.12],
  [0.3, -0.72, 0.12],
];

/**
 * Орешник (Ремесло: «орешки знаний») — несколько тонких стволов из одного корня,
 * широкая неровная крона и парочки орехов в светлых обёртках по всей кроне.
 */
function Hazel({ h, rng }: { h: number; rng: Rng }) {
  const colors = pickFrom(HAZEL_COLORS, rng);
  const flip = rng() < 0.5 ? 1 : -1;
  const X = (x: number) => x * h * flip;
  const w = Math.max(0.9, h * 0.045);
  const stems = h > 20 ? 4 : 3;
  const nut = Math.max(1.1, h * 0.042);
  // Парочки орехов по всей кроне: слева, справа и наверху; у маленького — две парочки. Так фигур не больше ~30.
  const clusters: [number, number][] =
    h > 20
      ? [
          [-0.24, -0.6],
          [0.22, -0.64],
          [-0.02, -0.8],
        ]
      : [
          [-0.18, -0.64],
          [0.16, -0.76],
        ];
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
      {HAZEL_LIGHT.map(([x, y, r], i) => (
        <circle key={`l${i}`} cx={x * h} cy={y * h} r={h * vary(rng, r, 0.1)} fill={colors[2]} />
      ))}
      {clusters.map(([cx, cy], i) => {
        const x = X(cx + (rng() - 0.5) * 0.06);
        const y = h * cy * vary(rng, 1, 0.05);
        const count = 2;
        return (
          <g key={i}>
            {Array.from({ length: count }, (_, m) => {
              const nx = x + (m - (count - 1) / 2) * nut * 1.5;
              const ny = y + (m === 1 ? nut * 0.4 : 0);
              return (
                <g key={m}>
                  <ellipse cx={nx} cy={ny + nut * 0.4} rx={nut * 0.8} ry={nut} fill="#a8661f" />
                  <ellipse cx={nx + nut * 0.25} cy={ny + nut * 0.15} rx={nut * 0.25} ry={nut * 0.35} fill="#dba15a" />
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

const ROWAN_COLORS: readonly Leaves[] = [
  ['#546d32', '#708c3e', '#95ad53'],
  ['#5d6e2f', '#7b8d3a', '#a1ae50'],
  ['#4f6c34', '#698a42', '#8dab58'],
];

/** Рябина: стройная, крона вытянута вверх, ягоды — оранжево-красными гроздьями. */
function Rowan({ h, rng }: { h: number; rng: Rng }) {
  const [dark, mid, light] = pickFrom(ROWAN_COLORS, rng);
  const w = Math.max(1.4, h * 0.06);
  const lean = (rng() - 0.5) * h * 0.12;
  const berry = Math.max(0.7, h * 0.028);
  // Крона: главный овал (верх — на высоте дерева) и два боковых, их место и величина у каждого дерева свои.
  const ry = h * vary(rng, 0.28, 0.12);
  const rx = h * vary(rng, 0.17, 0.18);
  const cy = -h + ry;
  const trunkTop = cy + ry * 0.6;
  const flip = rng() < 0.5 ? 1 : -1;
  // Низ бокового овала не опускается ниже главного — иначе он «свисает». Левый (на экране) — тёмный, правый — светлый.
  const lobes = [-1, 1].map((side) => {
    const lry = h * vary(rng, 0.19, 0.18);
    return {
      x: lean + side * h * vary(rng, 0.13, 0.25),
      y: Math.min(cy + ry * vary(rng, 0.3, 0.5), cy + ry * 0.92 - lry),
      rx: h * vary(rng, 0.11, 0.22),
      ry: lry,
      fill: side < 0 ? dark : light,
    };
  });
  // Иногда сверху справа ещё одна ветка с листвой.
  const top = rng() < 0.5 ? { x: lean + h * 0.1, y: cy - ry * 0.25, rx: h * 0.09, ry: h * 0.14 } : null;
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
      {lobes.map((l, i) => (
        <ellipse key={i} cx={l.x} cy={l.y} rx={l.rx} ry={l.ry} fill={l.fill} />
      ))}
      {top && <ellipse cx={top.x} cy={top.y} rx={top.rx} ry={top.ry} fill={light} />}
      <ellipse cx={lean} cy={cy} rx={rx} ry={ry} fill={mid} />
      <ellipse cx={lean + rx * 0.35} cy={cy - ry * 0.4} rx={rx * 0.4} ry={ry * 0.35} fill={light} />
      {clusters.map((c, k) => (
        <g key={k} transform={`rotate(${c.tilt.toFixed(1)} ${c.x.toFixed(2)} ${c.y.toFixed(2)})`}>
          {berries.slice(0, c.size).map(([dx, dy], i) => (
            <circle key={i} cx={c.x + dx! * berry * 1.5} cy={c.y + dy! * berry * 1.4} r={berry} fill={i % 2 ? '#c8401f' : '#ef6a2c'} />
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

const APPLE_COLORS: readonly Leaves[] = [
  ['#3b6432', '#538341', '#76a556'],
  ['#44672f', '#5d883d', '#80a952'],
];

/** Яблоня: низкая и раскидистая, кривой ствол, крона — пышный купол из нескольких шаров, крупные яблоки с бликом. */
function AppleTree({ h, rng }: { h: number; rng: Rng }) {
  const [dark, mid, light] = pickFrom(APPLE_COLORS, rng);
  const w = Math.max(2, h * 0.11);
  const fruit = Math.max(1.2, h * 0.055);
  // Шары кроны: слева снизу — тень, справа сверху — свет. Вместе — широкий купол с неровным краем.
  const balls = [
    { x: -0.3, y: -0.52, r: 0.2, c: dark },
    { x: 0.31, y: -0.53, r: 0.19, c: mid },
    { x: 0, y: -0.62, r: 0.27, c: mid },
    { x: -0.18, y: -0.8, r: 0.18, c: mid },
    { x: 0.17, y: -0.79, r: 0.17, c: light },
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
            <circle cx={x} cy={y} r={fruit} fill={i === 3 ? '#f0a032' : PALETTE.apple} />
            <circle cx={x + fruit * 0.35} cy={y - fruit * 0.35} r={fruit * 0.3} fill="#ffffff" opacity="0.55" />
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
        // Ниже маленьких деревьев (правка 22.12.2026: было 14 и головка 2,6 — подсолнух бывал выше дерева).
        const h = vary(rng, 8, 0.15);
        return (
          <g key={i}>
            <line x1={x} y1={0} x2={x} y2={-h} stroke={STEM} stroke-width="0.9" />
            <ellipse cx={x - 1.6} cy={-h * 0.35} rx={1.8} ry={0.8} fill={STEM_LEAF} transform={`rotate(25 ${x - 1.6} ${-h * 0.35})`} />
            <ellipse cx={x + 1.6} cy={-h * 0.5} rx={1.8} ry={0.8} fill={STEM_LEAF_LIGHT} transform={`rotate(-25 ${x + 1.6} ${-h * 0.5})`} />
            <circle cx={x} cy={-h} r={2.3} fill="#f6c330" />
            <circle cx={x} cy={-h} r={1.05} fill="#66442c" />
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
      return <Oak h={h} rng={rng} />;
    case 'birch':
      return <Birch h={h * 1.05} rng={rng} />;
    case 'willow':
      return <Willow h={h} rng={rng} />;
    case 'flowers':
      return <Flowers size={size} rng={rng} />;
    case 'bush':
      return <Bush size={size} rng={rng} />;
    case 'flax':
      return <Flax size={size} rng={rng} />;
    case 'hazel':
      return <Hazel h={h * 0.9} rng={rng} />;
    case 'lilac':
      return <Lilac rng={rng} />;
    case 'rowan':
      return <Rowan h={h} rng={rng} />;
    case 'apple':
      return <AppleTree h={h * 0.85} rng={rng} />;
    case 'sunflower':
      return <Sunflower size={size} rng={rng} />;
  }
}
