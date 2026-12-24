// Награда до выполнения: что даст задание с доски, если сделать его целиком. Решение пользователя (08.12.2026):
// на доске — короткая строка «+опыт +золото» и ярлычок, если станет по карману товар Лавки; в открытой записке —
// полосы опыта ветки и золота до ближайшей цели и растение, которое вырастет в долине.
// Чистые функции. Бонус за ответ при остановке и карта добычи случайны или зависят от ответа — их здесь нет.

import { BALANCE } from '../config/balance';
import { PLANT_KINDS, type Branch, type PlantKind, type PlantSize, type PlayerState, type TaskTemplate, type ValleyState } from '../model/types';
import { rewardFactor } from './game';
import { levelInfo } from './progression';
import { baseReward, type Completion } from './rewards';
import { GOODS, goodStatus, type Good } from './shop';
import { isDistrictOpen, plantKindFor, plantSize } from './valley';

/** Задание с доски, сделанное целиком: таймер дошёл до конца или мгновенное записано. */
export function fullCompletion(task: TaskTemplate): Completion {
  return task.kind === 'timed'
    ? { kind: 'timed', branch: task.branch, minutes: task.minutes, full: true, factor: rewardFactor(task.id) }
    : { kind: 'instant', branch: task.branch, instant: task.instant };
}

/** Опыт ветки на текущем уровне: было, станет, сколько нужно до следующего уровня. */
export interface XpPreview {
  branch: Branch;
  /** Уровень ветки сейчас; цель — следующий. */
  level: number;
  before: number;
  after: number;
  max: number;
  levelUp: boolean;
}

/**
 * Золото до цели в Лавке. price — цена цели; affordable — после задания хватит; left — сколько ещё не хватит.
 */
export interface GoldGoal {
  good: Good;
  before: number;
  after: number;
  affordable: boolean;
  left: number;
}

export interface PlantPreview {
  kind: PlantKind;
  size: PlantSize;
  /** Такого вида в долине ещё нет. */
  newKind: boolean;
  /** Сколько видов будет в долине после задания. */
  kinds: number;
  /** Сколько видов всего. */
  total: number;
}

export interface RewardPreview {
  xp: number;
  gold: number;
  stars: number;
  xpBar: XpPreview;
  /** null — в Лавке нечего купить за золото: всё куплено или район полон. */
  goal: GoldGoal | null;
  /** null — район полон, растение не вырастет. */
  plant: PlantPreview | null;
}

/**
 * Цель золота. Товары, которые можно купить (не куплены, есть место) и на которые пока не хватает.
 * Если после задания хватит хотя бы на один — цель самый дорогой из таких: самое крупное, что откроется.
 * Иначе — самый дешёвый: до него ближе всего. null — таких товаров нет.
 */
export function goldGoal(player: PlayerState, valley: ValleyState, gold: number): GoldGoal | null {
  const wallet = { player, valley };
  const wanted = GOODS.filter((g) => goodStatus(wallet, g) === 'gold');
  if (wanted.length === 0) return null;
  const after = player.gold + gold;
  const opened = wanted.filter((g) => g.price <= after);
  const good = opened.length
    ? opened.reduce((a, b) => (b.price > a.price ? b : a))
    : wanted.reduce((a, b) => (b.price < a.price ? b : a));
  return { good, before: player.gold, after, affordable: after >= good.price, left: Math.max(0, good.price - after) };
}

/** Награда задания без времени: сколько опыта и золота за каждые minutes минут — чтобы оба числа были целыми. */
export function openRate(): { minutes: number; xp: number; gold: number } {
  const minutes = Math.ceil(1 / BALANCE.gold.perTimedMinute);
  return { minutes, xp: minutes * BALANCE.xp.perTimedMinute, gold: minutes * BALANCE.gold.perTimedMinute };
}

export function previewReward(task: TaskTemplate, player: PlayerState, valley: ValleyState): RewardPreview {
  const c = fullCompletion(task);
  const { xp, gold, stars } = baseReward(c);
  const info = levelInfo(player.xp[task.branch]);
  const xpBar: XpPreview = {
    branch: task.branch,
    level: info.level,
    before: info.xpIntoLevel,
    after: info.xpIntoLevel + xp,
    max: info.xpForNext,
    levelUp: info.xpIntoLevel + xp >= info.xpForNext,
  };

  let plant: PlantPreview | null = null;
  if (!isDistrictOpen(valley)) {
    const size = plantSize(c);
    const kind = plantKindFor(task.branch, size);
    const have = new Set(valley.plants.map((p) => p.kind));
    const newKind = !have.has(kind);
    plant = { kind, size, newKind, kinds: have.size + (newKind ? 1 : 0), total: PLANT_KINDS.length };
  }

  return { xp, gold, stars, xpBar, goal: goldGoal(player, valley, gold), plant };
}
