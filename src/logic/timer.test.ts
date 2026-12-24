import { describe, expect, it } from 'vitest';
import { BALANCE } from '../config/balance';
import {
  CORRECTION_MAX,
  CORRECTION_MIN,
  canPause,
  correctSettlement,
  elapsedMs,
  nudgeMinutes,
  endsAt,
  isFinished,
  isOpen,
  limitAt,
  overtimeMs,
  pauseTimer,
  reachedLimit,
  remainingMs,
  resumeTimer,
  settleTimer,
  startTimer,
} from './timer';

const MIN = 60_000;
const T0 = 1_800_000_000_000;

describe('таймер по меткам времени', () => {
  it('считает время от старта', () => {
    const t = startTimer('x', 15, T0);
    expect(elapsedMs(t, T0 + 5 * MIN)).toBe(5 * MIN);
    expect(remainingMs(t, T0 + 5 * MIN)).toBe(10 * MIN);
    expect(endsAt(t)).toBe(T0 + 15 * MIN);
  });

  it('запланированное время кончается ровно по истечении, даже если приложение было закрыто', () => {
    const t = startTimer('x', 15, T0);
    expect(isFinished(t, T0 + 15 * MIN - 1)).toBe(false);
    expect(isFinished(t, T0 + 15 * MIN)).toBe(true);
    expect(settleTimer(t, T0 + 15 * MIN)).toEqual({ minutes: 15, full: true });
  });

  it('после конца считает переработку: целые минуты сверх плана засчитываются', () => {
    const t = startTimer('x', 15, T0);
    expect(remainingMs(t, T0 + 20 * MIN)).toBe(0);
    expect(overtimeMs(t, T0 + 20 * MIN)).toBe(5 * MIN);
    expect(settleTimer(t, T0 + 27 * MIN + 59_000)).toEqual({ minutes: 27, full: true });
    expect(reachedLimit(t, T0 + 27 * MIN)).toBe(false);
  });

  it('дальше предела не считает: забытый таймер', () => {
    const t = startTimer('x', 15, T0);
    const max = BALANCE.timer.maxMinutes;
    expect(limitAt(t)).toBe(T0 + max * MIN);
    expect(reachedLimit(t, T0 + max * MIN - 1)).toBe(false);
    expect(reachedLimit(t, T0 + max * MIN)).toBe(true);
    expect(elapsedMs(t, T0 + 10 * max * MIN)).toBe(max * MIN);
    expect(settleTimer(t, T0 + 10 * max * MIN)).toEqual({ minutes: max, full: true });
  });

  it('задание длиннее предела считает своё время, без переработки', () => {
    const long = BALANCE.timer.maxMinutes + 60;
    const t = startTimer('x', long, T0);
    expect(reachedLimit(t, T0 + long * MIN - 1)).toBe(false);
    expect(settleTimer(t, T0 + 2 * long * MIN)).toEqual({ minutes: long, full: true });
  });

  it('часы, переведённые назад, не дают отрицательного времени', () => {
    const t = startTimer('x', 15, T0);
    expect(elapsedMs(t, T0 - 10 * MIN)).toBe(0);
  });
});

describe('пауза', () => {
  it('время на паузе не идёт', () => {
    let t = startTimer('x', 15, T0);
    t = pauseTimer(t, T0 + 5 * MIN);
    expect(elapsedMs(t, T0 + 50 * MIN)).toBe(5 * MIN);
    expect(isFinished(t, T0 + 50 * MIN)).toBe(false);
    expect(endsAt(t)).toBeNull();
    t = resumeTimer(t, T0 + 20 * MIN);
    expect(elapsedMs(t, T0 + 20 * MIN)).toBe(5 * MIN);
    expect(endsAt(t)).toBe(T0 + 30 * MIN);
  });

  it('пауз сколько угодно, все вычитаются', () => {
    let t = startTimer('x', 15, T0);
    t = resumeTimer(pauseTimer(t, T0 + MIN), T0 + 2 * MIN);
    t = resumeTimer(pauseTimer(t, T0 + 3 * MIN), T0 + 10 * MIN);
    expect(canPause(t, T0 + 11 * MIN)).toBe(true);
    t = pauseTimer(t, T0 + 11 * MIN);
    expect(elapsedMs(t, T0 + 99 * MIN)).toBe(3 * MIN);
  });

  it('паузу можно поставить и в переработке', () => {
    let t = startTimer('x', 5, T0);
    expect(canPause(t, T0 + 8 * MIN)).toBe(true);
    t = resumeTimer(pauseTimer(t, T0 + 8 * MIN), T0 + 30 * MIN);
    expect(overtimeMs(t, T0 + 31 * MIN)).toBe(4 * MIN);
    expect(limitAt(t)).toBe(T0 + 22 * MIN + BALANCE.timer.maxMinutes * MIN);
  });

  it('нельзя поставить на паузу таймер, дошедший до предела', () => {
    const t = startTimer('x', 5, T0);
    expect(canPause(t, T0 + BALANCE.timer.maxMinutes * MIN)).toBe(false);
  });
});

describe('«закончила раньше»', () => {
  it('засчитывает целые отработанные минуты', () => {
    const t = startTimer('x', 30, T0);
    expect(settleTimer(t, T0 + 12 * MIN + 59_000)).toEqual({ minutes: 12, full: false });
  });

  it('меньше минуты — нечего засчитывать', () => {
    const t = startTimer('x', 30, T0);
    expect(settleTimer(t, T0 + 59_000)).toBeNull();
  });

  it('учитывает паузу', () => {
    let t = startTimer('x', 30, T0);
    t = pauseTimer(t, T0 + 10 * MIN);
    t = resumeTimer(t, T0 + 40 * MIN);
    expect(settleTimer(t, T0 + 45 * MIN)).toEqual({ minutes: 15, full: false });
  });
});

describe('правка времени', () => {
  const t = startTimer('x', 30, T0);

  it('меньше запланированного — как «закончила раньше», столько же и больше — полное', () => {
    expect(correctSettlement(t, 10)).toEqual({ minutes: 10, full: false });
    expect(correctSettlement(t, 30)).toEqual({ minutes: 30, full: true });
    expect(correctSettlement(t, 45)).toEqual({ minutes: 45, full: true });
  });

  it('не выходит за пределы', () => {
    expect(correctSettlement(t, 0)).toEqual({ minutes: CORRECTION_MIN, full: false });
    expect(correctSettlement(t, 10_000).minutes).toBe(CORRECTION_MAX);
    expect(correctSettlement(t, 12.6).minutes).toBe(13);
  });

  it('«−» и «+» — шагом 5 с выравниванием, внизу — по минуте', () => {
    expect(nudgeMinutes(23, 1)).toBe(25);
    expect(nudgeMinutes(25, 1)).toBe(30);
    expect(nudgeMinutes(23, -1)).toBe(20);
    expect(nudgeMinutes(25, -1)).toBe(20);
    expect(nudgeMinutes(7, -1)).toBe(5);
    expect(nudgeMinutes(5, -1)).toBe(4);
    expect(nudgeMinutes(2, -1)).toBe(1);
    expect(nudgeMinutes(1, -1)).toBe(CORRECTION_MIN);
    expect(nudgeMinutes(3, 1)).toBe(5);
    expect(nudgeMinutes(CORRECTION_MAX, 1)).toBe(CORRECTION_MAX);
  });
});

describe('задание без времени', () => {
  const t = startTimer('my-1', 0, T0);
  const loot = BALANCE.timer.openLootFromMinutes;

  it('идёт вверх до предела', () => {
    expect(isOpen(t)).toBe(true);
    expect(isOpen(startTimer('x', 15, T0))).toBe(false);
    expect(elapsedMs(t, T0 + 40 * MIN)).toBe(40 * MIN);
    expect(reachedLimit(t, T0 + 40 * MIN)).toBe(false);
    expect(reachedLimit(t, T0 + BALANCE.timer.maxMinutes * MIN)).toBe(true);
  });

  it('засчитываются целые минуты, карта добычи — не за любую мелочь', () => {
    expect(settleTimer(t, T0 + MIN - 1)).toBeNull();
    expect(settleTimer(t, T0 + (loot - 1) * MIN)).toEqual({ minutes: loot - 1, full: false });
    expect(settleTimer(t, T0 + 23.5 * MIN)).toEqual({ minutes: 23, full: true });
  });

  it('паузы не считаются', () => {
    const resumed = resumeTimer(pauseTimer(t, T0 + 10 * MIN), T0 + 30 * MIN);
    expect(settleTimer(resumed, T0 + 32 * MIN)).toEqual({ minutes: 12, full: true });
  });

  it('правка времени: то же правило карты', () => {
    expect(correctSettlement(t, loot - 1).full).toBe(false);
    expect(correctSettlement(t, loot).full).toBe(true);
  });
});
