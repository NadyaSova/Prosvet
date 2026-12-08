import { describe, expect, it } from 'vitest';
import { BALANCE } from '../config/balance';
import { createPlayer } from '../model/player';
import type { PlayerState, TaskTemplate, ValleyState } from '../model/types';
import { goldGoal, previewReward } from './preview';
import { applyCompletion } from './rewards';
import { createRng } from './rng';
import { CAPACITY, emptyValley, plantForCompletion } from './valley';

const NOW = new Date(2026, 11, 8, 12, 0).getTime();
const timed = (id: string, branch: TaskTemplate['branch'], minutes: 5 | 10 | 15 | 20 | 30): TaskTemplate =>
  ({ id, branch, kind: 'timed', minutes, onBoard: true, title: id }) as TaskTemplate;
const player = (gold: number, extra: Partial<PlayerState> = {}): PlayerState => ({ ...createPlayer(), gold, ...extra });

function fullValley(): ValleyState {
  let v = emptyValley();
  for (let i = 0; i < CAPACITY; i++) v = plantForCompletion(v, { kind: 'timed', branch: 'call', minutes: 5, full: true }, NOW + i, createRng(i))!.valley;
  return v;
}

describe('награда до выполнения', () => {
  it('опыт и золото — те же, что даст задание, сделанное целиком', () => {
    for (const task of [timed('hunt-browse', 'hunt', 20), timed('threads-write', 'threads', 20)]) {
      const p = previewReward(task, player(0), emptyValley());
      const done = applyCompletion(player(0), { kind: 'timed', branch: task.branch, minutes: 20, full: true, factor: task.id === 'threads-write' ? 1.5 : undefined }, NOW, createRng(1));
      expect(p.xp).toBe(done.report.xp);
      expect(p.gold).toBe(done.report.gold - done.report.lootGold);
    }
    expect(previewReward(timed('threads-write', 'threads', 20), player(0), emptyValley()).xp).toBe(30);
  });

  it('мгновенное задание: опыт, золото и звезда мероприятия из конфига', () => {
    const event = { id: 'threads-event', branch: 'threads', kind: 'instant', instant: 'event', onBoard: false, title: 'e' } as TaskTemplate;
    const p = previewReward(event, player(0), emptyValley());
    expect(p).toMatchObject({ xp: BALANCE.xp.instant.event, gold: BALANCE.gold.instant.event, stars: BALANCE.tasks.instantStars.event });
  });

  it('полоса опыта — опыт ветки на текущем уровне; хватает до следующего — новый уровень', () => {
    const step = BALANCE.xp.levelStep;
    const xp = { ...createPlayer().xp, hunt: step + 70 }; // второй уровень, 70 из 100
    const p = previewReward(timed('hunt-review', 'hunt', 15), player(0, { xp }), emptyValley()).xpBar;
    expect(p).toEqual({ branch: 'hunt', level: 2, before: 70, after: 85, max: 2 * step, levelUp: false });
    const up = previewReward(timed('hunt-apply', 'hunt', 30), player(0, { xp }), emptyValley()).xpBar;
    expect(up).toMatchObject({ before: 70, after: 100, levelUp: true });
  });
});

describe('цель золота', () => {
  const cheapest = Math.min(...Object.values(BALANCE.shop.plants));

  it('не хватает ни на что — цель самый дешёвый товар, «ещё N»', () => {
    const g = goldGoal(player(0), emptyValley(), 5)!;
    expect(g.good.price).toBe(cheapest);
    expect(g).toMatchObject({ before: 0, after: 5, affordable: false, left: cheapest - 5 });
  });

  it('задание открывает несколько товаров — цель самый дорогой из них', () => {
    // 20 → 40: открываются подсолнухи (25) и сирень (35), рябина (40) — тоже ровно.
    const g = goldGoal(player(20), emptyValley(), 20)!;
    expect(g.good.id).toBe('rowan');
    expect(g).toMatchObject({ affordable: true, left: 0 });
  });

  it('то, на что уже хватает, целью не бывает', () => {
    const g = goldGoal(player(30), emptyValley(), 0)!;
    expect(g.good.price).toBeGreaterThan(30);
  });

  it('купленные вещи лагеря и полный район не в счёт', () => {
    const v = { ...fullValley(), camp: ['lantern' as const] };
    const g = goldGoal(player(50), v, 15)!;
    // Саженцам негде расти, фонарь уже есть — ближайший котелок.
    expect(g.good.id).toBe('kettle');
  });

  it('покупать нечего — цели нет', () => {
    const v = { ...fullValley(), camp: ['lantern', 'kettle', 'tent'] as ValleyState['camp'] };
    expect(goldGoal(player(10_000), v, 0)).toBeNull();
  });
});

describe('растение в долине', () => {
  it('вид и размер — как у растения, которое вырастет; новый вид считается', () => {
    const p = previewReward(timed('hunt-browse', 'hunt', 20), player(0), emptyValley()).plant;
    expect(p).toEqual({ kind: 'pine', size: 'medium', newKind: true, kinds: 1, total: 12 });
  });

  it('такой вид уже растёт — число видов не меняется', () => {
    const v = plantForCompletion(emptyValley(), { kind: 'timed', branch: 'hunt', minutes: 5, full: true }, NOW, createRng(1))!.valley;
    const p = previewReward(timed('hunt-browse', 'hunt', 20), player(0), v).plant;
    expect(p).toMatchObject({ kind: 'pine', newKind: false, kinds: 1 });
  });

  it('район полон — растения нет', () => {
    expect(previewReward(timed('hunt-browse', 'hunt', 20), player(0), fullValley()).plant).toBeNull();
  });
});
