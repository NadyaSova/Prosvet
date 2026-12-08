import { describe, expect, it } from 'vitest';
import type { StreakState } from '../model/types';
import { reminderPlan } from './reminders';
import { recordActivity } from './streak';
import phrases from '../data/phrases.json';

const D = 20_000;
const empty: StreakState = { startDay: null, lastActiveDay: null, extraDays: 0, logs: 0, milestoneReached: 0 };

function activeOn(...days: number[]): StreakState {
  return days.reduce((s, d) => recordActivity(s, d).streak, empty);
}

const titles = (plan: ReturnType<typeof reminderPlan>) => plan.map((r) => [r.day, r.title]);

describe('план напоминаний о костре', () => {
  it('серии нет — напоминать не о чем', () => {
    expect(reminderPlan(empty, D)).toEqual([]);
  });

  it('после дела в день D — по одному напоминанию в D+1…D+3 и «погас» в D+4', () => {
    expect(titles(reminderPlan(activeOn(D), D))).toEqual([
      [D + 1, 'Костёр горит'],
      [D + 2, 'Костёр притих'],
      [D + 3, 'Костёр на углях'],
      [D + 4, 'Костёр погас'],
    ]);
  });

  it('прошедшие дни в план не попадают', () => {
    expect(titles(reminderPlan(activeOn(D), D + 2))).toEqual([
      [D + 2, 'Костёр притих'],
      [D + 3, 'Костёр на углях'],
      [D + 4, 'Костёр погас'],
    ]);
  });

  it('поленья продлевают напоминания', () => {
    const s = { ...activeOn(D), logs: 2 };
    expect(titles(reminderPlan(s, D))).toEqual([
      [D + 1, 'Костёр горит'],
      [D + 2, 'Костёр притих'],
      [D + 3, 'Костёр на углях'],
      [D + 4, 'Сгорело полено'],
      [D + 5, 'Сгорело полено'],
      [D + 6, 'Костёр погас'],
    ]);
  });

  it('костёр погас давно — «погас» больше не напоминается', () => {
    expect(reminderPlan(activeOn(D), D + 5)).toEqual([]);
  });

  it('тексты — фразы из общего пула, и они сменяются по дням', () => {
    const all = Object.values(phrases).flat();
    const bodies = [D, D + 1, D + 2].flatMap((d) => reminderPlan({ ...activeOn(d), logs: 2 }, d).map((r) => r.body));
    for (const body of bodies) expect(all).toContain(body);
    expect(new Set(bodies).size).toBeGreaterThan(6);
  });

  it('в день дела напоминания нет', () => {
    expect(reminderPlan(activeOn(D, D + 2), D + 2)[0]?.day).toBe(D + 3);
  });
});
