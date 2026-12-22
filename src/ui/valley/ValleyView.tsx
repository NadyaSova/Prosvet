// Долина — панорама на 4,4 экрана, листается вбок. Крупно, с увеличением — ValleyScreen. Рисует только то, что дала модель (sceneOf):
// рельеф и места — из logic/valley-district.ts, растения и редкости — из состояния долины.
// Графику можно заменить (например, спрайтами), не трогая игровую логику. SPEC.md §12.3.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Feather } from '../../logic/pigeons';
import { createRng } from '../../logic/rng';
import type { FireLevel } from '../../logic/streak';
import {
  districtCapacity,
  fireflyChoices,
  gardenSite,
  landmarkSite,
  latestPlant,
  mistFrontier,
  plantChoices,
  sceneOf,
  type SceneGarden,
  type SceneLandmark,
  type ScenePlant,
} from '../../logic/valley';
import {
  BANDS,
  CAMP,
  DECOR_ANCHORS,
  depthScale,
  hillTop,
  OBJECT_SCALE,
  RIVER,
  riverWidth,
  riverX,
  SLOTS,
  VIEW_WIDTH,
  WORLD,
  type Band,
} from '../../logic/valley-district';
import type { Boss, ValleyState } from '../../model/types';
import { plural } from '../format';
import { CampArt } from './camp-art';
import { CampfireArt } from './campfire-art';
import { DecorArt } from './decor-art';
import { ValleyGardenArt } from './garden-scene';
import { LandmarkMistGradient, ValleyLandmarkArt } from './landmark-scene';
import { PlantArt, sways } from './plant-art';
import { WandererArt } from './wanderer-art';
import { PALETTE } from '../palette';

const { width: W, height: H } = WORLD;
/**
 * Верх неба обрезан: в кадре от этой высоты. Пропорции кадра — в .valley (styles.css);
 * поменяли VIEW_TOP — поменять и VIEW_WIDTH (logic/valley-district.ts), чтобы карточка осталась прежней.
 */
const VIEW_TOP = 54;

/** Рассвет: солнце встаёт слева, в ложбине дальних холмов; нижнюю половину закрывают холмы. */
const SUN = { x: 46, y: hillTop('far', 46) + 1, r: 20 } as const;

const HILL_COLORS: Record<Band, string> = {
  far: PALETTE.valleyFar,
  mid: PALETTE.valleyMid,
  near: PALETTE.valleyNear,
  front: PALETTE.valleyFront,
};

function hillPath(band: Band): string {
  let d = `M0 ${H} L0 ${hillTop(band, 0).toFixed(1)}`;
  for (let x = 16; x <= W; x += 16) d += ` L${x} ${hillTop(band, x).toFixed(1)}`;
  return `${d} L${W} ${H} Z`;
}

function riverPath(): string {
  const start = hillTop('far', riverX(RIVER.fromY)) + 3;
  const left: string[] = [];
  const right: string[] = [];
  for (let y = start; y <= H + 4; y += 4) {
    const x = riverX(y);
    const half = riverWidth(y) / 2;
    left.push(`${(x - half).toFixed(1)} ${y.toFixed(1)}`);
    right.unshift(`${(x + half).toFixed(1)} ${y.toFixed(1)}`);
  }
  return `M${riverX(start).toFixed(1)} ${(start - 1).toFixed(1)} L${left.join(' L')} L${right.join(' L')} Z`;
}

/** Палатка и фонарь крупнее холмов, как всё в долине (OBJECT_SCALE): растут от точки на земле (x, y). */
function grown(x: number, y: number): string {
  return `translate(${x} ${y}) scale(${OBJECT_SCALE}) translate(${-x} ${-y})`;
}

/** Засохшие деревья в тумане — постоянные места по всей панораме. */
const DEAD_TREES = (() => {
  const rng = createRng(31);
  const list: { x: number; y: number; h: number }[] = [];
  for (let x = 320; x < W - 6; x += 44 + rng() * 14) {
    const band = BANDS[1 + Math.floor(rng() * 3)]!;
    list.push({ x, y: hillTop(band, x) + 6 + rng() * 10, h: 14 + rng() * 14 });
  }
  return list;
})();

/** Облачка тумана вдоль его края и сверху. Координаты — от границы тумана. */
const MIST_PUFFS = Array.from({ length: 18 }, (_, i) => ({
  cx: i * 62 + (i % 3) * 9 + 20,
  cy: 104 + (i % 4) * 5,
  rx: 46 + (i % 2) * 10,
  ry: 17 + (i % 3) * 3,
}));

const STATIC_LAYERS = {
  hills: BANDS.map((b) => ({ band: b, d: hillPath(b) })),
  river: riverPath(),
};

export interface SceneProps {
  valley: ValleyState;
  /** Боссы — для сооружений и мест в долине: вид, сид, туман, число элементов. */
  bosses?: readonly Boss[];
  fire: FireLevel;
  feathers: readonly Feather[];
  cloakStage: number;
  /** Только что посаженное растение или редкость — для анимации роста. */
  fresh: string | null;
}

const NO_BOSSES: readonly Boss[] = [];

/** Место, которое можно выбрать: номер и точка на земле. label — для чтения с экрана (без него — «Место N»). */
export interface PickSpot {
  id: number;
  x: number;
  y: number;
  label?: string;
}

/**
 * Выбор на картине: места кружками, нажатие — в onPick (id — номер места).
 * objects — это метки у того, что можно пересадить, а не свободные места; from — что пересаживают сейчас,
 * нажатие на него — в onFrom (оставить на месте).
 */
export interface ScenePick {
  spots: readonly PickSpot[];
  onPick: (id: number) => void;
  objects?: boolean;
  from?: { x: number; y: number };
  onFrom?: () => void;
}

/** Куда можно поставить предмет из запаса: места растений семени и саженцу, места светлячков — светлячкам. */
export function pickSpots(valley: ValleyState, item: string): PickSpot[] {
  if (item === 'fireflies') return fireflyChoices(valley).map((id) => ({ id, ...DECOR_ANCHORS.fireflies[id]! }));
  return plantChoices(valley).map((id) => ({ id, x: SLOTS[id]!.x, y: SLOTS[id]!.y }));
}

/** Растение, сооружение или место босса — для рисования по глубине. */
interface DepthItem {
  y: number;
  plant?: ScenePlant;
  landmark?: SceneLandmark;
  garden?: SceneGarden;
}

/** Высота кадра в единицах мира (верх неба обрезан). */
export const SCENE_HEIGHT = H - VIEW_TOP;

/**
 * Куда смотреть в панораме: на только что выросшее, иначе на последнее растение, иначе на лагерь.
 * Координаты мира; y — от верха кадра (обрезанное небо уже вычтено), у растения — его основание.
 */
export function focusOf(valley: ValleyState, fresh: string | null): { x: number; y: number } {
  const scene = sceneOf(valley);
  const latest = latestPlant(valley);
  const p =
    (fresh
      ? (scene.plants.find((q) => q.id === fresh) ?? scene.decor.find((d) => d.id === fresh) ?? landmarkSite(valley, fresh) ?? gardenSite(valley, fresh))
      : undefined) ?? (latest ? SLOTS[latest.slot]! : { x: 0, y: CAMP.y });
  return { x: p.x, y: p.y - VIEW_TOP };
}

/**
 * Облёт при входе (22.12.2026): от лагеря к краю тумана и обратно к лагерю.
 * Бывает при запуске приложения и при возврате в него после FLYOVER.awayMs в фоне: Android часто
 * не закрывает страницу, даже если убрать приложение из списка недавних. Возврат на главный экран
 * с других экранов облёт не повторяет.
 */
let flyoverPending = true;
let hiddenAt = 0;
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt >= FLYOVER_AWAY_MS) flyoverPending = true;
  });
}

/**
 * Пауза у лагеря перед стартом и у тумана перед возвратом, время на экран пути — в миллисекундах.
 * Длительность прохода — по ширине пути, без пределов: скорость одна при любой открытой части (22.12.2026).
 */
const FLYOVER = { pauseMs: 700, msPerScreen: 1400 } as const;

/** Сколько приложение должно пробыть в фоне, чтобы при возврате облёт повторился. */
const FLYOVER_AWAY_MS = 60_000;

/** Какая доля экрана видна правее края тумана в дальней точке облёта. */
const FLYOVER_MIST_SHARE = 0.25;

/** Мягкий разгон и торможение (как easeInOutSine): в середине пути скорость в 1,6 раза выше средней. */
const FLYOVER_EASING = 'cubic-bezier(0.37, 0, 0.63, 1)';

/**
 * Облёт от левого края к краю тумана (mistX — мировая координата) и обратно.
 * Панорама не прокручивается, а сдвигается целиком (transform): сдвиг делает сам браузер, отдельно от кода,
 * поэтому облёт не дёргается, пока приложение занято. Возвращает отмену: панорама встаёт к лагерю.
 */
function flyOver(el: HTMLElement, mistX: number): (() => void) | undefined {
  const scene = el.firstElementChild as SVGElement | null;
  if (!scene || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const view = el.clientWidth;
  const far = Math.min(el.scrollWidth - view, (mistX * view) / VIEW_WIDTH - view * (1 - FLYOVER_MIST_SHARE));
  if (far < view / 2) return; // открыто меньше полутора экранов — облетать нечего
  const pass = (far / view) * FLYOVER.msPerScreen;
  const total = 2 * pass + FLYOVER.pauseMs;
  el.scrollLeft = 0;
  const at = (x: number) => `translateX(${-x}px)`;
  const anim = scene.animate(
    [
      { offset: 0, transform: at(0), easing: FLYOVER_EASING },
      { offset: pass / total, transform: at(far) },
      { offset: (pass + FLYOVER.pauseMs) / total, transform: at(far), easing: FLYOVER_EASING },
      { offset: 1, transform: at(0) },
    ],
    { duration: total, delay: FLYOVER.pauseMs },
  );
  const events = ['pointerdown', 'touchstart', 'wheel'];
  const detach = () => {
    for (const type of events) el.removeEventListener(type, hold);
  };
  // Тронули панораму — облёт останавливается там, где был: сдвиг превращается в прокрутку.
  const hold = () => {
    const x = -new DOMMatrixReadOnly(getComputedStyle(scene).transform).m41;
    detach();
    anim.cancel();
    el.scrollLeft = x;
  };
  for (const type of events) el.addEventListener(type, hold, { passive: true });
  anim.finished.then(detach, () => {});
  return () => {
    detach();
    anim.cancel();
  };
}

/** Панорама в карточке главного экрана: видно VIEW_WIDTH единиц, остальное листается вбок. */
export function ValleyView(props: SceneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  // Панорама останавливается на левом крае, с лагерем (11.12.2026); при входе в приложение — после облёта до тумана и обратно.
  // Только что выросшее — исключение: панорама листается к нему, чтобы рост был виден.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (props.fresh) {
      flyoverPending = false;
      const k = el.clientWidth / VIEW_WIDTH;
      el.scrollLeft = Math.max(0, focusOf(props.valley, props.fresh).x * k - el.clientWidth / 2);
      return;
    }
    el.scrollLeft = 0;
    let cancel: (() => void) | undefined;
    const tryFly = () => {
      if (!flyoverPending || document.visibilityState !== 'visible') return;
      flyoverPending = false;
      const { valley, bosses = NO_BOSSES } = propsRef.current;
      cancel?.();
      cancel = flyOver(el, sceneOf(valley, bosses).mistX);
    };
    // Ушли в фон посреди облёта — панорама встаёт к лагерю; вернулись — облёт заново, если пора.
    const onVisibility = () => {
      if (document.visibilityState === 'visible') return tryFly();
      cancel?.();
      cancel = undefined;
    };
    tryFly();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      cancel?.();
    };
  }, [props.fresh]);

  return (
    <div class="valley" ref={scrollRef}>
      <ValleyScene {...props} />
    </div>
  );
}

/** Сама картина долины. Размер задаёт обёртка (style или CSS класса valley__scene). */
export function ValleyScene({
  valley,
  bosses = NO_BOSSES,
  fire,
  feathers,
  cloakStage,
  fresh,
  style,
  pick,
}: SceneProps & {
  style?: Record<string, string>;
  /** Выбор места для семени, саженца, светлячков или того, что пересаживают; или выбор, что пересадить. */
  pick?: ScenePick;
}) {
  const scene = useMemo(() => sceneOf(valley, bosses), [valley, bosses]);

  // Туман отходит медленно: сначала там, где был до нового растения, сооружения или места босса, потом на новом месте.
  const before = useMemo(() => {
    if (!fresh) return scene.mistX;
    const newLandmark = scene.landmarks.some((l) => l.bossId === fresh && !l.won && l.sessions === 0);
    const newGarden = scene.gardens.some((g) => g.bossId === fresh && g.sessions === 0);
    return mistFrontier({
      ...valley,
      plants: valley.plants.filter((p) => p.id !== fresh),
      landmarks: newLandmark ? valley.landmarks.filter((l) => l.bossId !== fresh) : valley.landmarks,
      gardens: newGarden ? valley.gardens.filter((g) => g.bossId !== fresh) : valley.gardens,
    });
  }, [valley, fresh, scene]);

  // Растения, сооружения и места — вперемешку по глубине: дальние раньше ближних.
  const objects = useMemo(
    () =>
      [
        ...scene.plants.map((p): DepthItem => ({ y: p.depth, plant: p })),
        ...scene.landmarks.map((l): DepthItem => ({ y: l.y, landmark: l })),
        ...scene.gardens.map((g): DepthItem => ({ y: g.y, garden: g })),
      ].sort((a, b) => a.y - b.y),
    [scene],
  );
  const [mistX, setMistX] = useState(before);
  useEffect(() => {
    if (mistX === scene.mistX) return;
    const id = setTimeout(() => setMistX(scene.mistX), 600);
    return () => clearTimeout(id);
  }, [mistX, scene.mistX]);

  const n = scene.plants.length;
  const plants = `${n} ${plural(n, ['растение', 'растения', 'растений'])}`;
  const label = scene.open
    ? `Долина открыта: ${plants}, тумана больше нет`
    : `Долина: ${plants} из ${districtCapacity(valley)}, остальное пока в тумане`;

  return (
    <svg
      class="valley__scene"
      viewBox={`0 ${VIEW_TOP} ${W} ${H - VIEW_TOP}`}
      role="img"
      aria-label={label}
      style={style}
    >
      <defs>
        <linearGradient id="mist-edge" gradientUnits="userSpaceOnUse" x1="-60" y1="0" x2="12" y2="0">
          <stop offset="0" stop-color="#cfcfd3" stop-opacity="0" />
          <stop offset="1" stop-color="#cfcfd3" stop-opacity="0.9" />
        </linearGradient>
        {scene.landmarks.length > 0 && <LandmarkMistGradient />}
        {/* Небо: голубое сверху, к горизонту (верх дальних холмов, y ≈ 112) — тёплый свет. */}
        <linearGradient id="valley-sky" gradientUnits="userSpaceOnUse" x1="0" y1={VIEW_TOP} x2="0" y2="120">
          <stop offset="0" stop-color={PALETTE.skyTop} />
          <stop offset="0.55" stop-color={PALETTE.skyMid} />
          <stop offset="1" stop-color={PALETTE.skyHorizon} />
        </linearGradient>
        {/* Свет рассвета вокруг солнца: тает к краям. */}
        <radialGradient id="valley-dawn">
          <stop offset="0" style={{ stopColor: 'var(--color-sun)', stopOpacity: 0.55 }} />
          <stop offset="1" style={{ stopColor: 'var(--color-sun)', stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width={W} height={H} fill="url(#valley-sky)" />
      <ellipse cx={SUN.x} cy={SUN.y} rx="150" ry="56" fill="url(#valley-dawn)" />
      <circle cx={SUN.x} cy={SUN.y} r={SUN.r} fill="var(--color-sun)" />
      <g fill={PALETTE.paper} opacity="0.7" aria-hidden="true">
        <ellipse cx="470" cy="72" rx="26" ry="7" />
        <ellipse cx="488" cy="67" rx="14" ry="7" />
        <ellipse cx="690" cy="86" rx="30" ry="8" />
        <ellipse cx="708" cy="80" rx="16" ry="8" />
        <ellipse cx="880" cy="66" rx="22" ry="6" />
      </g>
      <g fill="none" stroke="#7a6e62" stroke-width="1.2">
        <path d="M150 72 q6 -6 12 0 q6 -6 12 0" />
        <path d="M84 84 q3.5 -3.5 7 0 q3.5 -3.5 7 0" />
        <path d="M540 66 q4 -4 8 0 q4 -4 8 0" />
        <path d="M780 62 q5 -5 10 0 q5 -5 10 0" />
      </g>
      {scene.decor.filter((d) => d.kind === 'rainbow').map((d) => (
        <g key={d.id} class={d.id === fresh ? 'decor--new' : undefined}>
          <DecorArt d={d} />
        </g>
      ))}
      {STATIC_LAYERS.hills.map((h) => (
        <path key={h.band} d={h.d} fill={HILL_COLORS[h.band]} />
      ))}
      <path d={STATIC_LAYERS.river} fill="var(--color-river)" />

      {objects.map(({ plant: p, landmark: l, garden: g }) =>
        g ? (
          // Новый подход — новый ключ: проявление нового элемента начинается заново.
          <ValleyGardenArt key={`garden-${g.bossId}-${g.sessions}`} g={g} fresh={g.bossId === fresh} />
        ) : l ? (
          <ValleyLandmarkArt key={`boss-${l.bossId}`} l={l} fresh={l.bossId === fresh} />
        ) : (
          <g key={p!.id} transform={`translate(${p!.x} ${p!.y}) scale(${p!.scale.toFixed(3)})`}>
            <g class={p!.id === fresh ? 'plant plant--new' : 'plant'}>
              <g
                class={sways(p!.kind, p!.size) ? 'plant__sway' : undefined}
                style={{ animationDelay: `${-((p!.seed % 6000) / 1000).toFixed(2)}s` }}
              >
                <PlantArt kind={p!.kind} size={p!.size} seed={p!.seed} />
              </g>
            </g>
          </g>
        ),
      )}
      {scene.decor.filter((d) => d.kind === 'deer').map((d) => (
        <g key={d.id} class={d.id === fresh ? 'decor--new' : undefined}>
          <DecorArt d={d} />
        </g>
      ))}

      {scene.camp.filter((c) => c.kind === 'tent').map((c) => (
        <g key={c.kind} transform={grown(c.x, c.y)}>
          <CampArt item={c} />
        </g>
      ))}
      {/* Странница, костёр и котелок над ним — в прежнем размере (решение пользователя, 13.12.2026). */}
      <WandererArt feathers={feathers} stage={cloakStage} x={CAMP.wandererX} y={CAMP.y} />
      <CampfireArt level={fire} x={CAMP.fireX} y={CAMP.y} />
      {scene.camp.filter((c) => c.kind !== 'tent').map((c) => (
        <g key={c.kind} transform={c.kind === 'kettle' ? undefined : grown(c.x, c.y)}>
          <CampArt item={c} />
        </g>
      ))}

      {scene.decor.filter((d) => d.kind === 'fireflies').map((d) => (
        <g key={d.id} class={d.id === fresh ? 'decor--new' : undefined}>
          <DecorArt d={d} />
        </g>
      ))}

      <g class="valley__mist" style={{ transform: `translateX(${mistX}px)` }} aria-hidden="true">
        <rect x="-60" y="112" width={W + 400} height={H - 112} fill="url(#mist-edge)" />
        {MIST_PUFFS.map((m, i) => (
          <ellipse key={i} cx={m.cx} cy={m.cy} rx={m.rx} ry={m.ry} fill="#d3d3d6" opacity="0.9" />
        ))}
        <ellipse cx="-4" cy="150" rx="30" ry="26" fill="#d0d0d3" opacity="0.75" />
        <ellipse cx="-8" cy="196" rx="34" ry="28" fill="#cbcbcf" opacity="0.75" />
        <ellipse cx="-2" cy="232" rx="30" ry="18" fill="#d0d0d3" opacity="0.75" />
      </g>
      <g stroke="#a3a3a8" stroke-width="2" stroke-linecap="round" fill="none" aria-hidden="true">
        {DEAD_TREES.filter((t) => t.x > mistX + 14).map((t) => (
          <path
            key={t.x}
            d={`M${t.x} ${t.y} l0 ${-t.h} M${t.x} ${t.y - t.h * 0.55} l-7 -7 M${t.x} ${t.y - t.h * 0.75} l7 -8`}
          />
        ))}
      </g>

      {pick && (
        <g class="valley__pick">
          {pick.from && (
            // Что пересаживают: золотое кольцо у основания. Нажатие на него — оставить на месте.
            <g
              transform={`translate(${pick.from.x} ${pick.from.y})`}
              class={pick.onFrom ? 'pick-spot' : undefined}
              role={pick.onFrom ? 'button' : undefined}
              aria-label={pick.onFrom ? 'Оставить на месте' : undefined}
              onClick={pick.onFrom}
            >
              {pick.onFrom && <circle r={11 * depthScale(pick.from.y)} fill="transparent" />}
              <circle r={5.5 * depthScale(pick.from.y)} fill="none" stroke={PALETTE.gold} stroke-width="1.6" />
            </g>
          )}
          {pick.spots.map((s) => {
            const k = depthScale(s.y);
            return (
              <g
                key={s.id}
                class="pick-spot"
                transform={`translate(${s.x} ${s.y})`}
                role="button"
                aria-label={s.label ?? `Место ${s.id + 1}`}
                onClick={() => pick.onPick(s.id)}
              >
                {/* Зона нажатия больше видимого кружка. */}
                <circle r={11 * k} fill="transparent" />
                {pick.objects ? (
                  // Метка у того, что можно пересадить: золотое кольцо у основания.
                  <circle class="pick-spot__ring" r={5.5 * k} fill={PALETTE.gold} fill-opacity="0.25" stroke={PALETTE.gold} stroke-width="1.4" />
                ) : (
                  <>
                    <circle class="pick-spot__ring" r={4.5 * k} fill={PALETTE.paper} fill-opacity="0.55" stroke={PALETTE.paper} stroke-width="1.2" />
                    <circle r={1.4 * k} fill={PALETTE.barkDark} opacity="0.6" />
                  </>
                )}
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
}
