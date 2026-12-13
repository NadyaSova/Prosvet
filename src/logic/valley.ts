// Долина: что где растёт. SPEC.md §6, §12.2–§12.3.
// Чистые функции: время и генератор случайных чисел — в параметрах. Рисунок — отдельно (ui/valley),
// он видит только sceneOf().

import { BALANCE } from '../config/balance';
import {
  BRANCHES,
  DECOR_KINDS,
  PLANT_KINDS,
  type Branch,
  type BranchXp,
  type Boss,
  type CampKind,
  type DecorKind,
  type GardenKind,
  type LandmarkKind,
  type PlantKind,
  type PlantSize,
  type ValleyDecor,
  type ValleyPlant,
  type ValleyState,
} from '../model/types';
import { fogDensity, gardenView, type GardenView } from './bosses';
import type { Completion } from './rewards';
import type { Rng } from './rng';
import {
  CAMP_SPOTS,
  DECOR_ANCHORS,
  FRONT_GARDEN_SITES,
  GARDEN_SITES,
  gardenBlocksLandmark,
  gardenHalfWidth,
  gardenPatch,
  gardensOverlap,
  LANDMARK_SITES,
  landmarkHalfWidth,
  MIST_START_X,
  PLANT_REACH,
  plantScale,
  riverX,
  slotsUnder,
  slotsUnderGarden,
  SLOTS,
  WORLD,
  type Band,
  type GardenSite,
  type LandmarkSite,
} from './valley-district';

export function emptyValley(): ValleyState {
  return { plants: [], decor: [], camp: [], landmarks: [], gardens: [] };
}

/** Сколько мест для растений в районе. Часть из них может занять сооружение босса (blockedSlots). */
export const CAPACITY = SLOTS.length;

/** Места растений под сооружениями и местами боссов: туда не сажают. */
export function blockedSlots(v: ValleyState): Set<number> {
  const blocked = new Set<number>();
  for (const l of v.landmarks) {
    const site = LANDMARK_SITES[l.site];
    if (site) for (const i of slotsUnder(site)) blocked.add(i);
  }
  for (const g of v.gardens) {
    const site = GARDEN_SITES[g.site];
    if (site) for (const i of slotsUnderGarden(site)) blocked.add(i);
  }
  return blocked;
}

/** Свободные места для растений: не заняты растением и не под сооружением. По порядку открытия. */
function freeSlots(v: ValleyState): number[] {
  const taken = new Set(v.plants.map((p) => p.slot));
  const blocked = blockedSlots(v);
  const free: number[] = [];
  for (let i = 0; i < SLOTS.length; i++) if (!taken.has(i) && !blocked.has(i)) free.push(i);
  return free;
}

/** Сколько растений поместится в район всего: уже выросшие и свободные места. */
export function districtCapacity(v: ValleyState): number {
  return v.plants.length + freeSlots(v).length;
}

/**
 * Порода по ветке (SPEC.md §6, docs/phase2-plan.md §4.9). Разведка растит цветы и кусты.
 * Зов, Нити и Ремесло выбрала пользователь (24.11.2026). Берёза раньше была у Облика.
 */
const BRANCH_TREES: Record<Exclude<Branch, 'scouting'>, PlantKind> = {
  chronicle: 'oak',
  hunt: 'pine',
  call: 'birch',
  threads: 'flax',
  prep: 'willow',
  craft: 'hazel',
};

export function plantKindFor(branch: Branch, size: PlantSize): PlantKind {
  if (branch === 'scouting') return size === 'small' ? 'flowers' : 'bush';
  return BRANCH_TREES[branch];
}

/** Размер растения по заданию: короткое и мгновенное — маленькое, 10–15 минут — среднее, 25 и больше — большое. */
export function plantSize(c: Completion): PlantSize {
  // Мероприятие — крупное дело: большое растение.
  if (c.kind === 'instant') return c.instant === 'event' ? 'large' : 'small';
  if (c.minutes >= BALANCE.valley.largeFromMinutes) return 'large';
  if (c.minutes >= BALANCE.valley.mediumFromMinutes) return 'medium';
  return 'small';
}

export function isDistrictOpen(v: ValleyState): boolean {
  return freeSlots(v).length === 0;
}

/** Какие слои любит растение. Чем больше число, тем охотнее. */
const BAND_LIKES: Record<PlantKind, Partial<Record<Band, number>>> = {
  pine: { far: 2, mid: 1 },
  oak: { mid: 2, near: 1 },
  birch: { near: 2, mid: 1 },
  willow: { near: 1, front: 1 },
  flowers: { front: 2, near: 1 },
  bush: { near: 2, front: 1 },
  flax: { front: 2, near: 1 },
  hazel: { near: 2, mid: 1 },
  rowan: { near: 2, mid: 1 },
  apple: { mid: 2, near: 1 },
  lilac: { near: 2, front: 1 },
  sunflower: { front: 2, near: 1 },
};

function slotScore(kind: PlantKind, slot: number): number {
  const s = SLOTS[slot]!;
  let score = BAND_LIKES[kind][s.band] ?? 0;
  if (kind === 'willow') {
    const d = Math.abs(s.x - riverX(s.y));
    score += d < 40 ? 3 : d < 90 ? 1 : 0;
  }
  return score;
}

/** Растение, которому ищут место: вид, размер, сид; id — если оно уже растёт в долине (себе оно не сосед). */
export type PlantToPlace = Pick<ValleyPlant, 'kind' | 'size' | 'seed'> & { id?: string };

/** Размах растения в стороны на этом месте, в единицах мира. */
function reach(kind: PlantKind, size: PlantSize, slot: number): number {
  return PLANT_REACH[kind][size] * plantScale(SLOTS[slot]!.y);
}

/**
 * Насколько растению на этом месте тесно: на сколько единиц мира ближе, чем нужно, стоит самый тесный сосед.
 * 0 и меньше — просторно. Нужное расстояние — сумма размахов обоих (BALANCE.valley.spacing), и чем больше
 * разница глубины, тем оно меньше (BALANCE.valley.spacingDepth).
 */
export function crowding(v: ValleyState, plant: PlantToPlace, slot: number): number {
  const s = SLOTS[slot]!;
  const own = reach(plant.kind, plant.size, slot);
  let worst = -Infinity;
  for (const p of v.plants) {
    if (p.id === plant.id) continue;
    const o = SLOTS[p.slot];
    if (!o) continue;
    const depth = Math.max(0, 1 - Math.abs(o.y - s.y) / BALANCE.valley.spacingDepth);
    const need = (own + reach(p.kind, p.size, p.slot)) * BALANCE.valley.spacing * depth;
    worst = Math.max(worst, need - Math.abs(o.x - s.x));
  }
  return worst;
}

/**
 * Место для растения. Из нескольких ближайших свободных мест (по порядку открытия), где оно не теснит соседей,
 * — самое подходящее по слою; из равных выбирает сид. Просторных мест не осталось — самое просторное из свободных.
 * null — район полон.
 */
export function chooseSlot(v: ValleyState, plant: PlantToPlace): number | null {
  const free = freeSlots(v);
  if (free.length === 0) return null;
  const roomy = free.filter((i) => crowding(v, plant, i) <= 0).slice(0, BALANCE.valley.slotChoice);
  if (roomy.length === 0) {
    let best = free[0]!;
    for (const i of free) if (crowding(v, plant, i) < crowding(v, plant, best)) best = i;
    return best;
  }
  const top = Math.max(...roomy.map((i) => slotScore(plant.kind, i)));
  const tied = roomy.filter((i) => slotScore(plant.kind, i) === top);
  return tied[plant.seed % tied.length]!;
}

function newSeed(rng: Rng): number {
  return Math.floor(rng() * 4_294_967_296) >>> 0;
}

/**
 * Куда можно посадить семя или саженец (номера мест): свободные места в открытой части долины,
 * а если их там мало — ещё ближайшие свободные у края тумана. Пусто — район полон.
 */
export function plantChoices(v: ValleyState): number[] {
  // Место у самого края тумана видно плохо — оставляем запас.
  const edge = mistFrontier(v) - 20;
  const open: number[] = [];
  const beyond: number[] = [];
  for (const i of freeSlots(v)) {
    if (SLOTS[i]!.x < edge) open.push(i);
    else beyond.push(i);
  }
  return [...open, ...beyond.slice(0, Math.max(0, BALANCE.valley.minChoices - open.length))].sort((a, b) => a - b);
}

function addPlant(
  v: ValleyState,
  kind: PlantKind,
  size: PlantSize,
  now: number,
  rng: Rng,
  extra: { branch?: Branch; id?: string; slot?: number } = {},
): { valley: ValleyState; plant: ValleyPlant } | null {
  const seed = newSeed(rng);
  const slot = extra.slot ?? chooseSlot(v, { kind, size, seed });
  if (slot === null) return null;
  const plant: ValleyPlant = { id: extra.id ?? `plant-${now}-${slot}`, kind, size, slot, seed, plantedAt: now };
  if (extra.branch) plant.branch = extra.branch;
  return { valley: { ...v, plants: [...v.plants, plant] }, plant };
}

/** Засчитанное задание выращивает растение своей ветки. null — район полон. */
export function plantForCompletion(
  v: ValleyState,
  c: Completion,
  now: number,
  rng: Rng,
): { valley: ValleyState; plant: ValleyPlant } | null {
  const size = plantSize(c);
  return addPlant(v, plantKindFor(c.branch, size), size, now, rng, { branch: c.branch });
}

/** Семя из карты добычи или саженец из лавки: растение, которому пользователь выбирает место. */
export function isPlantItem(item: string): item is PlantKind {
  return (
    (PLANT_KINDS as readonly string[]).includes(item) &&
    ((BALANCE.loot.seeds as readonly string[]).includes(item) || item in BALANCE.shop.plants)
  );
}

export function isDecorItem(item: string): item is DecorKind {
  return (DECOR_KINDS as readonly string[]).includes(item);
}

/** Можно ли сейчас посадить предмет из запаса: растению нужно свободное место, редкости — нет. */
export function canPlantItem(v: ValleyState, item: string): boolean {
  if (isDecorItem(item)) return true;
  return isPlantItem(item) && !isDistrictOpen(v);
}

/** Место выбирает пользователь: семенам, саженцам и светлячкам. Олень и радуга встают на свои места сами. */
export function choosesSpot(item: string): boolean {
  return isPlantItem(item) || item === 'fireflies';
}

/**
 * Куда можно выпустить светлячков (номера мест DECOR_ANCHORS.fireflies, слева направо): свободные места
 * в открытой части долины; если там всё занято — ближайшее свободное у края тумана; если заняты все места —
 * любое открытое, облако там станет больше.
 */
export function fireflyChoices(v: ValleyState): number[] {
  const spots = DECOR_ANCHORS.fireflies;
  const taken = new Set(v.decor.filter((d) => d.kind === 'fireflies').map((d) => d.anchor % spots.length));
  const edge = mistFrontier(v) - 20;
  const byX = spots.map((_, i) => i).sort((a, b) => spots[a]!.x - spots[b]!.x);
  const open = byX.filter((i) => spots[i]!.x < edge);
  const free = byX.filter((i) => !taken.has(i));
  const freeOpen = free.filter((i) => spots[i]!.x < edge);
  if (freeOpen.length) return freeOpen;
  if (free.length) return free.slice(0, 1);
  return open.length ? open : byX;
}

/**
 * Сажает семя или саженец (на место slot, если оно среди plantChoices; без slot — место выбирает приложение)
 * или ставит редкость. Светлячкам slot — номер места из fireflyChoices (без slot — первое из них).
 * null — такого предмета нет, растению негде расти или место не подходит.
 */
export function plantItem(
  v: ValleyState,
  item: string,
  now: number,
  rng: Rng,
  slot?: number,
): { valley: ValleyState; object: ValleyPlant | ValleyDecor } | null {
  if (isDecorItem(item)) {
    const count = v.decor.filter((d) => d.kind === item).length;
    let anchor = count % DECOR_ANCHORS[item].length;
    if (item === 'fireflies') {
      const choices = fireflyChoices(v);
      if (slot !== undefined && !choices.includes(slot)) return null;
      anchor = slot ?? choices[0]!;
    }
    const decor: ValleyDecor = {
      id: `${item}-${now}-${count}`,
      kind: item,
      anchor,
      seed: newSeed(rng),
      plantedAt: now,
    };
    return { valley: { ...v, decor: [...v.decor, decor] }, object: decor };
  }
  if (!isPlantItem(item)) return null;
  if (slot !== undefined && !plantChoices(v).includes(slot)) return null;
  const r = addPlant(v, item, 'medium', now, rng, { slot });
  return r && { valley: r.valley, object: r.plant };
}

/** Ставит вещь лагеря. null — такая уже есть. */
export function addCampItem(v: ValleyState, kind: CampKind): ValleyState | null {
  if (v.camp.includes(kind)) return null;
  return { ...v, camp: [...v.camp, kind] };
}

/** Долина для того, что сыграно до её появления: по опыту веток, вперемешку. */
export function valleyFromXp(xp: BranchXp, rng: Rng): ValleyState {
  const left = Object.fromEntries(
    BRANCHES.map((b) => [b, Math.floor(Math.max(0, xp[b] ?? 0) / BALANCE.valley.xpPerStartPlant)]),
  ) as Record<Branch, number>;
  let v = emptyValley();
  let i = 0;
  while (BRANCHES.some((b) => left[b] > 0)) {
    for (const b of BRANCHES) {
      if (left[b] <= 0) continue;
      left[b]--;
      const r = addPlant(v, plantKindFor(b, 'medium'), 'medium', 0, rng, { branch: b, id: `start-${i++}` });
      if (!r) return v;
      v = r.valley;
    }
  }
  return v;
}

/** Граница тумана (мировой x): всё левее открыто. Район полон — тумана нет. */
export function mistFrontier(v: ValleyState): number {
  if (isDistrictOpen(v)) return WORLD.width + 200;
  let x = Math.max(MIST_START_X, v.openedTo ?? 0);
  for (const p of v.plants) x = Math.max(x, SLOTS[p.slot]!.x + 36);
  // Сооружение босса стоит на открытой земле, под своим туманом: общий туман за ним.
  for (const l of v.landmarks) {
    const site = LANDMARK_SITES[l.site];
    if (site) x = Math.max(x, site.x + landmarkHalfWidth(site) + 30);
  }
  // Место бесконечного босса — тоже на открытой земле.
  for (const g of v.gardens) {
    const site = GARDEN_SITES[g.site];
    if (site) x = Math.max(x, site.x + gardenHalfWidth(site) + 30);
  }
  return x;
}

/** У каких боссов сооружение стоит в долине: конечные в работе и победы. Отпущенные уходят вместе с туманом. */
function hasLandmark(b: Boss): boolean {
  return b.kind === 'finite' && b.place.landmark !== undefined && (b.status === 'active' || b.status === 'won');
}

/** У каких боссов место растёт в долине: бесконечные в работе и в архиве (место и элементы остаются). */
function hasGarden(b: Boss): boolean {
  return b.kind === 'endless' && b.place.garden !== undefined && (b.status === 'active' || b.status === 'archived');
}

/** Сколько из этих мест растений уже заняты растениями. Сооружение и место ставятся туда, где таких меньше всего. */
function plantsOn(v: ValleyState, slots: readonly number[]): number {
  const taken = new Set(v.plants.map((p) => p.slot));
  return slots.filter((i) => taken.has(i)).length;
}

/** Свободное место для сооружения: не занято и не под местом бесконечного босса. Меньше растений, ближе к лагерю. */
function chooseLandmarkSite(v: ValleyState): number | null {
  const used = new Set(v.landmarks.map((l) => l.site));
  let best: number | null = null;
  let bestUnder = Infinity;
  for (let i = 0; i < LANDMARK_SITES.length; i++) {
    if (used.has(i) || v.gardens.some((g) => gardenBlocksLandmark(g.site, i))) continue;
    const under = plantsOn(v, slotsUnder(LANDMARK_SITES[i]!));
    if (under < bestUnder) [best, bestUnder] = [i, under];
  }
  return best;
}

/**
 * Свободное место для бесконечного босса: сначала на ближней полосе (там оно не мешает сооружениям), потом
 * на холмах. Из свободных — где меньше растений, из таких — ближе к лагерю.
 */
function chooseGardenSite(v: ValleyState): number | null {
  const free = (i: number) =>
    !v.gardens.some((g) => g.site === i || gardensOverlap(g.site, i)) && !v.landmarks.some((l) => gardenBlocksLandmark(i, l.site));
  const pick = (from: number, to: number) => {
    let best: number | null = null;
    let bestUnder = Infinity;
    for (let i = from; i < to; i++) {
      if (!free(i)) continue;
      const under = plantsOn(v, slotsUnderGarden(GARDEN_SITES[i]!));
      // Ближе к лагерю — по x: номера мест идут не слева направо (GARDEN_SITES).
      if (under < bestUnder || (under === bestUnder && GARDEN_SITES[i]!.x < GARDEN_SITES[best!]!.x)) [best, bestUnder] = [i, under];
    }
    return best;
  };
  return pick(0, FRONT_GARDEN_SITES) ?? pick(FRONT_GARDEN_SITES, GARDEN_SITES.length);
}

/**
 * Растения, которые оказались на пятне нового места, пересаживаются на свободные места — как новое растение
 * той же породы (chooseSlot). Пересаживать некуда (долина открыта) — растение остаётся, рисуется позади места.
 */
function moveFromGarden(v: ValleyState, site: GardenSite): ValleyState {
  const under = new Set(slotsUnderGarden(site));
  let out = v;
  for (const p of v.plants) {
    if (!under.has(p.slot)) continue;
    const slot = chooseSlot(out, p);
    if (slot === null) break;
    out = { ...out, plants: out.plants.map((q) => (q.id === p.id ? { ...q, slot } : q)) };
  }
  return out;
}

/**
 * Сооружения и места боссов в долине — по боссам. Новому конечному боссу — место для сооружения, отпущенному —
 * убрать. Новому бесконечному — место в долине; оно остаётся навсегда, и в архиве тоже. Ставятся по порядку
 * создания боссов. Мест нет — сооружение или место ждёт, пока освободится (босс работает и без него).
 * Ничего не изменилось — та же долина.
 */
export function syncBossPlaces(v: ValleyState, bosses: readonly Boss[]): ValleyState {
  const wanted = new Map(bosses.filter((b) => hasLandmark(b) || hasGarden(b)).map((b) => [b.id, b]));
  const is = (id: string, test: (b: Boss) => boolean) => {
    const b = wanted.get(id);
    return b !== undefined && test(b);
  };
  const landmarks = v.landmarks.filter((l) => is(l.bossId, hasLandmark) && LANDMARK_SITES[l.site]);
  const gardens = v.gardens.filter((g) => is(g.bossId, hasGarden) && GARDEN_SITES[g.site]);
  const placed = new Set([...landmarks, ...gardens].map((x) => x.bossId));
  const missing = [...wanted.values()].filter((b) => !placed.has(b.id)).sort((a, b) => a.createdAt - b.createdAt);
  if (missing.length === 0 && landmarks.length === v.landmarks.length && gardens.length === v.gardens.length) return v;
  let out: ValleyState = { ...v, landmarks, gardens };
  for (const b of missing) {
    if (b.kind === 'finite') {
      const site = chooseLandmarkSite(out);
      if (site !== null) out = { ...out, landmarks: [...out.landmarks, { bossId: b.id, site }] };
    } else {
      const site = chooseGardenSite(out);
      if (site !== null) out = moveFromGarden({ ...out, gardens: [...out.gardens, { bossId: b.id, site }] }, GARDEN_SITES[site]!);
    }
  }
  return out;
}

// Пересадка. Решение пользователя (04.12.2026): пересадить можно всё заработанное в долине — растения, оленя,
// светлячков, сооружения и места боссов. Радуга одна, над рекой; вещи лагеря стоят у костра — их не двигают.

/** Что стоит в долине и что с ним можно сделать. id — у растения и редкости свой, у сооружения и места — босса. */
export interface ValleyObjectRef {
  id: string;
  type: 'plant' | 'decor' | 'landmark' | 'garden';
}

/** Место, куда можно пересадить: номер в списке мест этого вида объектов и точка на земле. */
export interface MoveSpot {
  spot: number;
  x: number;
  y: number;
}

function findObject(v: ValleyState, id: string): ValleyObjectRef | null {
  if (v.plants.some((p) => p.id === id)) return { id, type: 'plant' };
  if (v.decor.some((d) => d.id === id)) return { id, type: 'decor' };
  if (v.landmarks.some((l) => l.bossId === id)) return { id, type: 'landmark' };
  if (v.gardens.some((g) => g.bossId === id)) return { id, type: 'garden' };
  return null;
}

/**
 * Куда можно пересадить объект: свободные места его вида в открытой части долины, по правилам, по которым
 * он встал бы туда сам. Растению — свободные места растений; оленю — свободные места у воды; светлячкам —
 * свободные места светлячков; сооружению и месту босса — свободные места, где они не налезают на другие.
 * Пусто — пересаживать некуда (или объект нельзя пересадить: радуга).
 */
export function moveSpots(v: ValleyState, id: string): MoveSpot[] {
  const edge = mistFrontier(v) - 20;
  const ref = findObject(v, id);
  const at = (list: readonly { x: number; y: number }[]) => list.map((s, spot) => ({ spot, x: s.x, y: s.y }));
  switch (ref?.type) {
    case 'plant':
      return freeSlots(v)
        .filter((i) => SLOTS[i]!.x < edge)
        .map((i) => ({ spot: i, x: SLOTS[i]!.x, y: SLOTS[i]!.y }));
    case 'decor': {
      const d = v.decor.find((x) => x.id === id)!;
      if (d.kind === 'rainbow') return [];
      const anchors = DECOR_ANCHORS[d.kind];
      const taken = new Set(v.decor.filter((x) => x.kind === d.kind).map((x) => x.anchor % anchors.length));
      // Места оленя все у воды, открыты с самого начала.
      return at(anchors).filter((s) => !taken.has(s.spot) && (d.kind === 'deer' || s.x < edge));
    }
    case 'landmark':
      return at(LANDMARK_SITES).filter(
        (s) => s.x < edge && !v.landmarks.some((l) => l.site === s.spot) && !v.gardens.some((g) => gardenBlocksLandmark(g.site, s.spot)),
      );
    case 'garden':
      return at(GARDEN_SITES).filter(
        (s) =>
          s.x < edge &&
          // На своё же место не пересаживают, а с соседним своё прежнее не спорит: оно освободится.
          !v.gardens.some((g) => g.site === s.spot || (g.bossId !== id && gardensOverlap(g.site, s.spot))) &&
          !v.landmarks.some((l) => gardenBlocksLandmark(s.spot, l.site)),
      );
    default:
      return [];
  }
}

/**
 * Что в долине можно пересадить прямо сейчас (есть хоть одно место) и где оно стоит: для меток на рисунке.
 * Сооружения и места — только боссов из списка (в рисунке их нет без босса).
 */
export function movables(v: ValleyState, bosses: readonly Boss[] = []): (ValleyObjectRef & { x: number; y: number })[] {
  const scene = sceneOf(v, bosses);
  const all = [
    ...scene.plants.map((p) => ({ id: p.id, type: 'plant' as const, x: p.x, y: p.y })),
    ...scene.decor.map((d) => ({ id: d.id, type: 'decor' as const, x: d.x, y: d.y })),
    ...scene.landmarks.map((l) => ({ id: l.bossId, type: 'landmark' as const, x: l.x, y: l.y })),
    ...scene.gardens.map((g) => ({ id: g.bossId, type: 'garden' as const, x: g.x, y: g.y })),
  ];
  return all.filter((o) => moveSpots(v, o.id).length > 0);
}

/**
 * Пересаживает объект на место spot из moveSpots. Растения с нового места бесконечного босса пересаживаются сами,
 * как при его появлении. Туман назад не наползает (openedTo). null — объекта нет или место не подходит.
 */
export function moveObject(v: ValleyState, id: string, spot: number): ValleyState | null {
  const ref = findObject(v, id);
  if (!ref || !moveSpots(v, id).some((s) => s.spot === spot)) return null;
  const out: ValleyState = { ...v, openedTo: Math.max(v.openedTo ?? 0, mistFrontier(v)) };
  switch (ref.type) {
    case 'plant':
      return { ...out, plants: v.plants.map((p) => (p.id === id ? { ...p, slot: spot } : p)) };
    case 'decor':
      return { ...out, decor: v.decor.map((d) => (d.id === id ? { ...d, anchor: spot } : d)) };
    case 'landmark':
      return { ...out, landmarks: v.landmarks.map((l) => (l.bossId === id ? { ...l, site: spot } : l)) };
    case 'garden':
      return moveFromGarden({ ...out, gardens: v.gardens.map((g) => (g.bossId === id ? { ...g, site: spot } : g)) }, GARDEN_SITES[spot]!);
  }
}

/** Где в долине сооружение босса. undefined — не стоит (отпущен, бесконечный или все места заняты). */
export function landmarkSite(v: ValleyState, bossId: string): LandmarkSite | undefined {
  const l = v.landmarks.find((x) => x.bossId === bossId);
  return l && LANDMARK_SITES[l.site];
}

/** Где в долине место бесконечного босса. undefined — не растёт (конечный или все места заняты). */
export function gardenSite(v: ValleyState, bossId: string): GardenSite | undefined {
  const g = v.gardens.find((x) => x.bossId === bossId);
  return g && GARDEN_SITES[g.site];
}

export interface ScenePlant extends ValleyPlant {
  x: number;
  y: number;
  /** Порядок рисования по глубине: обычно y (дальние раньше ближних). */
  depth: number;
  scale: number;
}

export interface SceneDecor extends ValleyDecor {
  x: number;
  y: number;
  /** Сколько таких же редкостей уже стоит на этом месте (вторая радуга — двойная). */
  layer: number;
}

export interface SceneCamp {
  kind: CampKind;
  x: number;
  y: number;
}

/** Сооружение босса для рисунка: где, какое и сколько над ним тумана. */
export interface SceneLandmark extends LandmarkSite {
  bossId: string;
  kind: LandmarkKind;
  seed: number;
  /** Плотность тумана сейчас: 1 — сплошной, 0 — нет (победа). */
  fog: number;
  /** Плотность до последнего подхода или до победы — от неё туман редеет в анимации. */
  fogBefore: number;
  won: boolean;
  /** Сколько подходов было. 0 — босс только что заведён. */
  sessions: number;
}

/** Место бесконечного босса для рисунка: где, какое и сколько в нём элементов (как в gardenView). */
export interface SceneGarden extends GardenSite {
  bossId: string;
  kind: GardenKind;
  seed: number;
  view: GardenView;
  /** Как было до последнего подхода — от этого вида проявляется новый элемент. null — подходов не было. */
  before: GardenView | null;
  /** Сколько подходов было. 0 — босс только что заведён. */
  sessions: number;
  /** Верх пятна земли: растения, которые остались на пятне, рисуются раньше места. */
  back: number;
}

export interface ValleyScene {
  plants: ScenePlant[];
  decor: SceneDecor[];
  camp: SceneCamp[];
  landmarks: SceneLandmark[];
  gardens: SceneGarden[];
  mistX: number;
  open: boolean;
}

function sceneGardens(v: ValleyState, bosses: readonly Boss[]): SceneGarden[] {
  const out: SceneGarden[] = [];
  for (const g of v.gardens) {
    const site = GARDEN_SITES[g.site];
    const b = bosses.find((x) => x.id === g.bossId);
    if (!site || !b || !hasGarden(b)) continue;
    const n = b.sessions.length;
    const p = gardenPatch(site);
    out.push({
      ...site,
      bossId: b.id,
      kind: b.place.garden!,
      seed: b.place.seed,
      view: gardenView(b),
      before: n > 0 ? gardenView({ ...b, sessions: b.sessions.slice(0, n - 1) }) : null,
      sessions: n,
      back: p.cy - p.ry,
    });
  }
  return out;
}

function sceneLandmarks(v: ValleyState, bosses: readonly Boss[]): SceneLandmark[] {
  const out: SceneLandmark[] = [];
  for (const l of v.landmarks) {
    const site = LANDMARK_SITES[l.site];
    const b = bosses.find((x) => x.id === l.bossId);
    if (!site || !b || !hasLandmark(b)) continue;
    const won = b.status === 'won';
    const active = { ...b, status: 'active' as const };
    const fogBefore = won
      ? fogDensity(active)
      : fogDensity({ ...active, sessions: b.sessions.slice(0, Math.max(0, b.sessions.length - 1)) });
    out.push({ ...site, bossId: b.id, kind: b.place.landmark!, seed: b.place.seed, fog: fogDensity(b), fogBefore, won, sessions: b.sessions.length });
  }
  return out;
}

/**
 * Всё, что нужно рисунку: объекты с мировыми координатами (дальние раньше ближних), сооружения и места боссов
 * и граница тумана.
 */
export function sceneOf(v: ValleyState, bosses: readonly Boss[] = []): ValleyScene {
  const plants = v.plants
    .filter((p) => SLOTS[p.slot])
    .map((p) => {
      const s = SLOTS[p.slot]!;
      return { ...p, x: s.x, y: s.y, depth: s.y, scale: plantScale(s.y) };
    })
    .sort((a, b) => a.y - b.y);
  const perAnchor = new Map<string, number>();
  const decor = v.decor.map((d) => {
    const anchors = DECOR_ANCHORS[d.kind];
    const a = anchors[d.anchor % anchors.length]!;
    const key = `${d.kind}-${d.anchor}`;
    const layer = perAnchor.get(key) ?? 0;
    perAnchor.set(key, layer + 1);
    return { ...d, x: a.x, y: a.y, layer };
  });
  const camp = v.camp.map((kind) => ({ kind, ...CAMP_SPOTS[kind] }));
  const gardens = sceneGardens(v, bosses);
  // Растение, которому не нашлось места при появлении места босса (долина открыта), стоит на пятне земли —
  // рисуется раньше места, как будто позади него.
  for (const g of gardens) {
    const under = new Set(slotsUnderGarden(g));
    for (const p of plants) if (under.has(p.slot)) p.depth = Math.min(p.depth, g.back - 0.1);
  }
  return { plants, decor, camp, landmarks: sceneLandmarks(v, bosses), gardens, mistX: mistFrontier(v), open: isDistrictOpen(v) };
}

/** Последнее посаженное растение — к нему прокручивается панорама. */
export function latestPlant(v: ValleyState): ValleyPlant | undefined {
  return v.plants.reduce<ValleyPlant | undefined>(
    (best, p) =>
      !best || p.plantedAt > best.plantedAt || (p.plantedAt === best.plantedAt && p.slot > best.slot) ? p : best,
    undefined,
  );
}
