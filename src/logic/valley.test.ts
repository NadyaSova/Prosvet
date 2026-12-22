import { describe, expect, it } from 'vitest';
import { DEFAULT_TASKS } from '../data/default-tasks';
import { createPlayer } from '../model/player';
import type { BranchXp, ValleyState } from '../model/types';
import { completeInstantTask, ensureBoard, finishTimedTask, plantFromInventory, returnOverduePigeons, sendPigeon, startTimedTask, type GameState } from './game';
import { createLoft } from './pigeons';
import type { Completion } from './rewards';
import { createRng } from './rng';
import { BALANCE } from '../config/balance';
import {
  addCampItem,
  CAPACITY,
  canPlantItem,
  chooseSlot,
  choosesSpot,
  crowding,
  emptyValley,
  fireflyChoices,
  isDistrictOpen,
  mistFrontier,
  movables,
  moveObject,
  moveSpots,
  plantForCompletion,
  plantChoices,
  plantItem,
  plantKindFor,
  plantSize,
  sceneOf,
  valleyFromXp,
} from './valley';
import { CAMP_SPOTS, DECOR_ANCHORS, MIST_START_X, riverWidth, riverX, SLOTS, WORLD } from './valley-district';

const NOW = new Date(2026, 10, 23, 12, 0).getTime();
const MIN = 60_000;
const timed = (minutes: number, branch: Completion['branch'] = 'call', full = true): Completion => ({ kind: 'timed', branch, minutes, full });

/** Долина, где заняты все места. */
function fullValley(): ValleyState {
  let v = emptyValley();
  for (let i = 0; i < CAPACITY; i++) v = plantForCompletion(v, timed(5), NOW + i, createRng(i))!.valley;
  return v;
}

describe('район', () => {
  it('около 120 мест, все разные и внутри панорамы', () => {
    expect(CAPACITY).toBeGreaterThanOrEqual(100);
    expect(CAPACITY).toBeLessThanOrEqual(140);
    expect(new Set(SLOTS.map((s) => `${s.x}:${s.y}`)).size).toBe(CAPACITY);
    for (const s of SLOTS) {
      expect(s.x).toBeGreaterThan(0);
      expect(s.x).toBeLessThan(WORLD.width);
      expect(s.y).toBeLessThan(WORLD.height);
    }
  });

  it('в реке ничего не растёт', () => {
    for (const s of SLOTS) expect(Math.abs(s.x - riverX(s.y))).toBeGreaterThan(riverWidth(s.y) / 2);
  });

  it('места открываются от лагеря вправо', () => {
    const firstTen = SLOTS.slice(0, 10).map((s) => s.x);
    // Последние места — добавленные у лагеря (EXTRA_SLOTS в valley-district.ts): они вне порядка открытия.
    const lastTen = SLOTS.slice(-12, -2).map((s) => s.x);
    expect(Math.max(...firstTen)).toBeLessThan(Math.min(...lastTen));
  });
});

describe('что вырастает', () => {
  it('порода — по ветке, Разведка растит цветы и кусты', () => {
    expect(plantKindFor('chronicle', 'large')).toBe('oak');
    expect(plantKindFor('call', 'small')).toBe('birch');
    expect(plantKindFor('prep', 'medium')).toBe('willow');
    expect(plantKindFor('hunt', 'small')).toBe('pine');
    expect(plantKindFor('threads', 'large')).toBe('flax');
    expect(plantKindFor('craft', 'small')).toBe('hazel');
    expect(plantKindFor('scouting', 'small')).toBe('flowers');
    expect(plantKindFor('scouting', 'large')).toBe('bush');
  });

  it('размер — по длительности: до 5 минут и мгновенные — маленькое, 10–15 — среднее, 25+ — большое', () => {
    expect(plantSize(timed(5))).toBe('small');
    expect(plantSize({ kind: 'instant', branch: 'chronicle', instant: 'journal' })).toBe('small');
    expect(plantSize(timed(10))).toBe('medium');
    expect(plantSize(timed(15))).toBe('medium');
    expect(plantSize(timed(25))).toBe('large');
    expect(plantSize(timed(60))).toBe('large');
    // «Закончила раньше» — по засчитанным минутам.
    expect(plantSize(timed(7, 'call', false))).toBe('small');
  });

  it('растение занимает свободное место, сид стабилен при том же генераторе', () => {
    const a = plantForCompletion(emptyValley(), timed(30, 'chronicle'), NOW, createRng(5))!;
    const b = plantForCompletion(emptyValley(), timed(30, 'chronicle'), NOW, createRng(5))!;
    expect(a.plant).toEqual(b.plant);
    expect(a.plant).toMatchObject({ kind: 'oak', size: 'large', branch: 'chronicle', plantedAt: NOW });
    const next = plantForCompletion(a.valley, timed(30, 'chronicle'), NOW + 1, createRng(6))!;
    expect(next.plant.slot).not.toBe(a.plant.slot);
  });

  it('ива ищет место у реки, сосна — на дальних холмах', () => {
    // Туман отступил до реки: среди ближайших свободных мест есть и речные, и дальние.
    let v = emptyValley();
    for (let i = 0; i < 25; i++) v = plantForCompletion(v, timed(5, 'chronicle'), NOW + i, createRng(i))!.valley;
    const willow = SLOTS[chooseSlot(v, { kind: 'willow', size: 'small', seed: 1 })!]!;
    const pine = SLOTS[chooseSlot(v, { kind: 'pine', size: 'small', seed: 1 })!]!;
    const toRiver = (s: { x: number; y: number }) => Math.abs(s.x - riverX(s.y));
    expect(toRiver(willow)).toBeLessThan(90);
    expect(pine.band).toBe('far');
  });

  it('новое растение не встаёт вплотную к соседям, пока есть просторные места', () => {
    let v = emptyValley();
    for (let i = 0; i < 30; i++) {
      const r = plantForCompletion(v, timed(i % 3 === 0 ? 30 : 15, i % 2 ? 'chronicle' : 'prep'), NOW + i, createRng(i))!;
      expect(crowding(v, r.plant, r.plant.slot)).toBeLessThanOrEqual(0);
      v = r.valley;
    }
  });

  it('большие деревья стоят дальше друг от друга, чем маленькие', () => {
    const grow = (minutes: number) => {
      let v = emptyValley();
      for (let i = 0; i < 12; i++) v = plantForCompletion(v, timed(minutes, 'chronicle'), NOW + i, createRng(i))!.valley;
      return mistFrontier(v);
    };
    expect(grow(30)).toBeGreaterThan(grow(5));
  });

  it('из равных мест выбирает сид: растения одного вида встают по-разному', () => {
    const v = plantForCompletion(emptyValley(), timed(5), NOW, createRng(1))!.valley;
    const slots = new Set([1, 2, 3, 4, 5, 6].map((seed) => chooseSlot(v, { kind: 'birch', size: 'small', seed })));
    expect(slots.size).toBeGreaterThan(1);
  });

  it('просторных мест нет — растение всё равно садится, и долина заполняется целиком', () => {
    let v = emptyValley();
    for (let i = 0; i < CAPACITY; i++) v = plantForCompletion(v, timed(30, 'prep'), NOW + i, createRng(i))!.valley;
    expect(isDistrictOpen(v)).toBe(true);
  });

  it('район полон — растения больше не сажаются', () => {
    const v = fullValley();
    expect(v.plants).toHaveLength(CAPACITY);
    expect(new Set(v.plants.map((p) => p.slot)).size).toBe(CAPACITY);
    expect(isDistrictOpen(v)).toBe(true);
    expect(plantForCompletion(v, timed(30), NOW, createRng(1))).toBeNull();
  });
});

describe('туман', () => {
  it('сначала открыт только лагерь, с каждым растением туман отступает, полный район — тумана нет', () => {
    let v = emptyValley();
    expect(mistFrontier(v)).toBe(MIST_START_X);
    let last = mistFrontier(v);
    for (let i = 0; i < 40; i++) {
      v = plantForCompletion(v, timed(15, 'hunt'), NOW + i, createRng(i))!.valley;
      const x = mistFrontier(v);
      expect(x).toBeGreaterThanOrEqual(last);
      last = x;
    }
    expect(last).toBeGreaterThan(MIST_START_X);
    // Все растения — в открытой части.
    for (const p of sceneOf(v).plants) expect(p.x).toBeLessThan(mistFrontier(v));
    expect(mistFrontier(fullValley())).toBeGreaterThan(WORLD.width);
  });
});

describe('семена и редкости', () => {
  it('семя сажается на свободное место, редкость места растений не занимает', () => {
    const seed = plantItem(emptyValley(), 'rowan', NOW, createRng(1))!;
    expect(seed.valley.plants).toHaveLength(1);
    expect(seed.object).toMatchObject({ kind: 'rowan', size: 'medium' });
    const deer = plantItem(seed.valley, 'deer', NOW, createRng(2))!;
    expect(deer.valley.plants).toHaveLength(1);
    expect(deer.valley.decor).toHaveLength(1);
  });

  it('редкости одного вида встают на разные места, по кругу', () => {
    let v = emptyValley();
    const anchors: number[] = [];
    for (let i = 0; i < DECOR_ANCHORS.deer.length + 1; i++) {
      const r = plantItem(v, 'deer', NOW + i, createRng(i))!;
      v = r.valley;
      anchors.push((r.object as { anchor: number }).anchor);
    }
    expect(anchors).toEqual([0, 1, 2, 0]);
    expect(sceneOf(v).decor.map((d) => d.layer)).toEqual([0, 0, 0, 1]);
  });

  it('светлячки встают на выбранное место; занятое не предлагается', () => {
    const v = emptyValley();
    const choices = fireflyChoices(v);
    const spots = DECOR_ANCHORS.fireflies;
    // Пустая долина: свободные места левее края тумана, слева направо.
    expect(choices.length).toBeGreaterThanOrEqual(2);
    for (const i of choices) expect(spots[i]!.x).toBeLessThan(mistFrontier(v));
    expect(choices.map((i) => spots[i]!.x)).toEqual([...choices.map((i) => spots[i]!.x)].sort((a, b) => a - b));

    const pick = choices.at(-1)!;
    const r = plantItem(v, 'fireflies', NOW, createRng(1), pick)!;
    expect(r.object).toMatchObject({ kind: 'fireflies', anchor: pick });
    expect(fireflyChoices(r.valley)).not.toContain(pick);
    expect(plantItem(r.valley, 'fireflies', NOW, createRng(2), pick)).toBeNull();
    expect(plantItem(v, 'fireflies', NOW, createRng(2), 99)).toBeNull();
  });

  it('светлячкам в открытой части негде — ближайшее место у тумана, а когда заняты все — облако растёт', () => {
    const spots = DECOR_ANCHORS.fireflies;
    let v = emptyValley();
    const open = fireflyChoices(v);
    for (const i of open) v = plantItem(v, 'fireflies', NOW + i, createRng(i), i)!.valley;
    const next = fireflyChoices(v);
    expect(next).toHaveLength(1);
    expect(spots[next[0]!]!.x).toBe(Math.min(...spots.filter((_, i) => !open.includes(i)).map((s) => s.x)));

    let all = emptyValley();
    for (let i = 0; i < spots.length; i++) all = plantItem(all, 'fireflies', NOW + i, createRng(i), fireflyChoices(all)[0])!.valley;
    expect(new Set(all.decor.map((d) => d.anchor)).size).toBe(spots.length);
    const again = fireflyChoices(all);
    expect(again.length).toBeGreaterThan(0);
    all = plantItem(all, 'fireflies', NOW, createRng(1), again[0])!.valley;
    expect(Math.max(...sceneOf(all).decor.map((d) => d.layer))).toBe(1);
  });

  it('место выбирают семенам, саженцам и светлячкам; олень и радуга встают сами', () => {
    expect(['rowan', 'flowers', 'fireflies'].map(choosesSpot)).toEqual([true, true, true]);
    expect(['deer', 'rainbow', 'oak'].map(choosesSpot)).toEqual([false, false, false]);
  });

  it('вторая радуга — двойная', () => {
    let v = plantItem(emptyValley(), 'rainbow', NOW, createRng(1))!.valley;
    v = plantItem(v, 'rainbow', NOW + 1, createRng(2))!.valley;
    expect(sceneOf(v).decor.map((d) => d.layer)).toEqual([0, 1]);
  });

  it('место для семени: свободные места в открытой части, у края тумана — не меньше нескольких', () => {
    // Пустая долина: открыт только лагерь, свободные места — левее края тумана.
    const empty = plantChoices(emptyValley());
    expect(empty.length).toBeGreaterThanOrEqual(BALANCE.valley.minChoices);
    for (const i of empty) expect(SLOTS[i]!.x).toBeLessThan(MIST_START_X);

    let v = emptyValley();
    for (let i = 0; i < 30; i++) v = plantForCompletion(v, timed(5), NOW + i, createRng(i))!.valley;
    const taken = new Set(v.plants.map((p) => p.slot));
    const choices = plantChoices(v);
    expect(choices.length).toBeGreaterThanOrEqual(BALANCE.valley.minChoices);
    for (const i of choices) expect(taken.has(i)).toBe(false);
    expect(plantChoices(fullValley())).toEqual([]);
  });

  it('семя сажается на выбранное место; занятое или чужое место не подходит', () => {
    const v = plantForCompletion(emptyValley(), timed(5), NOW, createRng(1))!.valley;
    const [first, , third] = plantChoices(v);
    const r = plantItem(v, 'sunflower', NOW, createRng(2), third)!;
    expect(r.object).toMatchObject({ kind: 'sunflower', slot: third });
    expect(plantItem(r.valley, 'rowan', NOW, createRng(3), third)).toBeNull();
    expect(plantItem(v, 'rowan', NOW, createRng(3), v.plants[0]!.slot)).toBeNull();
    expect(plantItem(v, 'rowan', NOW, createRng(3), 9999)).toBeNull();
    // Цветы из лавки — тоже саженец.
    expect(plantItem(v, 'flowers', NOW, createRng(3), first)?.object).toMatchObject({ kind: 'flowers', slot: first });
    // Растения веток семенами не бывают.
    expect(plantItem(v, 'oak', NOW, createRng(3), first)).toBeNull();
  });

  it('вещи лагеря стоят на своих местах, каждая одна', () => {
    const v = addCampItem(emptyValley(), 'kettle')!;
    expect(addCampItem(v, 'kettle')).toBeNull();
    expect(sceneOf(v).camp).toEqual([{ kind: 'kettle', ...CAMP_SPOTS.kettle }]);
  });

  it('в полном районе семени негде расти, а редкость поставить можно', () => {
    const v = fullValley();
    expect(canPlantItem(v, 'apple')).toBe(false);
    expect(plantItem(v, 'apple', NOW, createRng(1))).toBeNull();
    expect(canPlantItem(v, 'fireflies')).toBe(true);
    expect(plantItem(v, 'unknown', NOW, createRng(1))).toBeNull();
  });
});

describe('пересадка', () => {
  function grown(n: number): ValleyState {
    let v = emptyValley();
    for (let i = 0; i < n; i++) v = plantForCompletion(v, timed(15, 'chronicle'), NOW + i, createRng(i))!.valley;
    return v;
  }

  it('растение пересаживается на свободное место в открытой части', () => {
    const v = grown(10);
    const p = v.plants[0]!;
    const spots = moveSpots(v, p.id);
    const taken = new Set(v.plants.map((q) => q.slot));
    expect(spots.length).toBeGreaterThan(0);
    for (const s of spots) {
      expect(taken.has(s.spot)).toBe(false);
      expect(s.x).toBeLessThan(mistFrontier(v));
    }
    const moved = moveObject(v, p.id, spots[0]!.spot)!;
    expect(moved.plants.find((q) => q.id === p.id)).toMatchObject({ ...p, slot: spots[0]!.spot });
    expect(moved.plants).toHaveLength(v.plants.length);
    // Занятое место и место в тумане не подходят.
    expect(moveObject(v, p.id, v.plants[1]!.slot)).toBeNull();
    expect(moveObject(v, 'нет такого', spots[0]!.spot)).toBeNull();
  });

  it('пересадили крайнее растение к лагерю — туман назад не наползает', () => {
    const v = grown(20);
    const edge = mistFrontier(v);
    const far = v.plants.reduce((a, b) => (SLOTS[a.slot]!.x > SLOTS[b.slot]!.x ? a : b));
    const near = moveSpots(v, far.id).reduce((a, b) => (a.x < b.x ? a : b));
    const moved = moveObject(v, far.id, near.spot)!;
    expect(mistFrontier(moved)).toBe(edge);
  });

  it('олень переходит на свободное место у воды, светлячки — на свободное место светлячков, радуга стоит', () => {
    let v = grown(10);
    v = plantItem(v, 'deer', NOW, createRng(1))!.valley;
    v = plantItem(v, 'rainbow', NOW, createRng(2))!.valley;
    v = plantItem(v, 'fireflies', NOW, createRng(3))!.valley;
    const [deer, rainbow, flies] = v.decor;
    expect(moveSpots(v, deer!.id).map((s) => s.spot)).toEqual([1, 2]);
    expect(moveObject(v, deer!.id, 2)!.decor[0]!.anchor).toBe(2);
    expect(moveSpots(v, rainbow!.id)).toEqual([]);
    const fly = moveSpots(v, flies!.id);
    expect(fly.map((s) => s.spot)).not.toContain(flies!.anchor);
    for (const s of fly) expect(s.x).toBeLessThan(mistFrontier(v));
    // Пересаживать некуда — в метках объекта нет.
    expect(movables(v).map((o) => o.id)).not.toContain(rainbow!.id);
    expect(movables(v).map((o) => o.id)).toContain(deer!.id);
  });
});

describe('долина для уже сыгранного', () => {
  const xp = (x: Partial<BranchXp>): BranchXp => ({ chronicle: 0, scouting: 0, hunt: 0, call: 0, threads: 0, prep: 0, craft: 0, ...x });

  it('по растению на каждые 15 опыта ветки, вперемешку', () => {
    const v = valleyFromXp(xp({ chronicle: 45, hunt: 20, scouting: 14 }), createRng(1));
    expect(v.plants.map((p) => p.kind).sort()).toEqual(['oak', 'oak', 'oak', 'pine']);
    expect(v.plants.slice(0, 2).map((p) => p.kind)).toEqual(['oak', 'pine']);
    expect(v.plants.every((p) => p.size === 'medium' && p.plantedAt === 0)).toBe(true);
    expect(new Set(v.plants.map((p) => p.id)).size).toBe(v.plants.length);
  });

  it('без опыта — пустая долина; очень много опыта — не больше района', () => {
    expect(valleyFromXp(xp({}), createRng(1))).toEqual(emptyValley());
    expect(valleyFromXp(xp({ hunt: 100_000 }), createRng(1)).plants).toHaveLength(CAPACITY);
  });
});

describe('долина в игре', () => {
  const PHRASE = () => 0; // карта «фраза + 5 золота»
  const byId = new Map(DEFAULT_TASKS.map((t) => [t.id, t]));

  function newGame(): GameState {
    return ensureBoard(
      { player: createPlayer(), board: { taskIds: [], rerolls: null }, timer: null, valley: emptyValley() },
      DEFAULT_TASKS,
      NOW,
      createRng(1),
    );
  }

  it('мгновенное задание выращивает растение своей ветки', () => {
    const journal = DEFAULT_TASKS.find((t) => t.kind === 'instant' && t.instant === 'journal')!;
    const r = completeInstantTask(newGame(), journal, DEFAULT_TASKS, NOW, PHRASE);
    expect(r.state.valley.plants).toHaveLength(1);
    expect(r.done.planted).toMatchObject({ kind: 'oak', size: 'small', branch: 'chronicle' });
    expect(r.done.districtOpened).toBe(false);
  });

  it('таймерное задание — растение по минутам; «закончила раньше» — по засчитанным', () => {
    const t = [...byId.values()].find((x) => x.kind === 'timed' && x.minutes === 30)!;
    if (t.kind !== 'timed') throw new Error();
    const g = startTimedTask(newGame(), { templateId: t.id, title: t.title, branch: t.branch, minutes: 30 }, NOW);
    const full = finishTimedTask(g, DEFAULT_TASKS, NOW + 30 * MIN, PHRASE)!;
    expect(full.done.planted?.size).toBe('large');
    const early = finishTimedTask(g, DEFAULT_TASKS, NOW + 12 * MIN, PHRASE)!;
    expect(early.done.planted?.size).toBe('medium');
  });

  it('голубь улетел — маленькая берёза (Зов)', () => {
    const r = sendPigeon(newGame(), createLoft(createRng(1)), 0, 'Ромашка', NOW, PHRASE, 'p1');
    expect(r.done.planted).toMatchObject({ kind: 'birch', size: 'small', branch: 'call' });
  });

  it('возврат голубя — не задание: растений не прибавляется', () => {
    const g = newGame();
    const p = { id: 'p', company: 'К', look: { pose: 'sit', size: 'small', color: 'white' }, sentAt: NOW, status: 'flying' } as const;
    const r = returnOverduePigeons(g, [p], NOW + 20 * 86_400_000);
    expect(r.feathers).toHaveLength(1);
    expect(r.state.valley).toBe(g.valley);
  });

  it('«Посадить» сажает предмет из запаса и убирает его оттуда', () => {
    const g: GameState = { ...newGame(), player: { ...createPlayer(), inventory: ['deer', 'apple', 'deer'] } };
    const r = plantFromInventory(g, 'deer', NOW, createRng(1))!;
    expect(r.state.player.inventory).toEqual(['apple', 'deer']);
    expect(r.state.valley.decor).toHaveLength(1);
    expect(plantFromInventory(g, 'rowan', NOW, createRng(1))).toBeNull();
    const full: GameState = { ...g, valley: fullValley() };
    expect(plantFromInventory(full, 'apple', NOW, createRng(1))).toBeNull();
  });

  it('семя из запаса — на выбранное место; неподходящее место оставляет семя в запасе', () => {
    const g: GameState = { ...newGame(), player: { ...createPlayer(), inventory: ['apple'] } };
    const slot = plantChoices(g.valley).at(-1)!;
    const r = plantFromInventory(g, 'apple', NOW, createRng(1), slot)!;
    expect(r.object).toMatchObject({ kind: 'apple', slot });
    expect(r.state.player.inventory).toEqual([]);
    expect(plantFromInventory(r.state, 'apple', NOW, createRng(1), slot)).toBeNull();
    expect(plantFromInventory(g, 'apple', NOW, createRng(1), 9999)).toBeNull();
  });

  it('последнее место в районе — долина открыта', () => {
    let v = emptyValley();
    for (let i = 0; i < CAPACITY - 1; i++) v = plantForCompletion(v, timed(5), NOW + i, createRng(i))!.valley;
    const journal = DEFAULT_TASKS.find((t) => t.kind === 'instant' && t.instant === 'journal')!;
    const r = completeInstantTask({ ...newGame(), valley: v }, journal, DEFAULT_TASKS, NOW, PHRASE);
    expect(r.done.districtOpened).toBe(true);
    const after = completeInstantTask(r.state, journal, DEFAULT_TASKS, NOW + 1, PHRASE);
    expect(after.done.planted).toBeNull();
    expect(after.done.districtOpened).toBe(false);
  });
});
