// Таймер задания. SPEC.md §7.3.
// Время считается по сохранённым меткам, а не по setInterval: таймер переживает блокировку экрана,
// сворачивание и перезагрузку страницы. Все функции получают текущее время параметром.
// Решение пользователя 11.12.2026: пауз сколько угодно; после конца запланированного времени таймер
// считает дальше — переработка засчитывается, пока всё время не дойдёт до BALANCE.timer.maxMinutes.

import { BALANCE } from '../config/balance';

const MS_PER_MINUTE = 60_000;

export interface TimerState {
  templateId: string;
  startedAt: number;
  /** Запланированное время; 0 — задание без времени: таймер идёт вверх, пока его не остановят. */
  durationMs: number;
  /** Момент начала текущей паузы; null — таймер идёт. */
  pausedAt: number | null;
  /** Сколько всего длились завершённые паузы. */
  pausedMs: number;
}

export interface TimerSettlement {
  /** Засчитанные минуты. */
  minutes: number;
  /** true — запланированное время отработано; false — «закончила раньше». */
  full: boolean;
}

export function startTimer(templateId: string, minutes: number, now: number): TimerState {
  return {
    templateId,
    startedAt: now,
    durationMs: minutes * MS_PER_MINUTE,
    pausedAt: null,
    pausedMs: 0,
  };
}

/** Задание без времени. */
export const isOpen = (t: TimerState): boolean => t.durationMs === 0;

/** Полностью ли засчитано: отработан план, а без плана — хватает ли минут на карту добычи. */
function isFull(t: TimerState, minutes: number): boolean {
  return minutes >= (isOpen(t) ? BALANCE.timer.openLootFromMinutes : plannedMinutes(t));
}

/** Дольше таймер не считает: забытый таймер. Задание длиннее предела считает только своё время. */
export function limitMs(t: TimerState): number {
  return Math.max(t.durationMs, BALANCE.timer.maxMinutes * MS_PER_MINUTE);
}

/** Отработанное время (без пауз), вместе с переработкой; не больше предела и не меньше нуля. */
export function elapsedMs(t: TimerState, now: number): number {
  const until = t.pausedAt ?? now;
  const raw = until - t.startedAt - t.pausedMs;
  return Math.min(limitMs(t), Math.max(0, raw));
}

/** Сколько осталось до конца запланированного времени; после конца — 0. */
export function remainingMs(t: TimerState, now: number): number {
  return Math.max(0, t.durationMs - elapsedMs(t, now));
}

/** Переработка: сколько отработано сверх запланированного. */
export function overtimeMs(t: TimerState, now: number): number {
  return Math.max(0, elapsedMs(t, now) - t.durationMs);
}

/** Запланированное время отработано. Таймер при этом идёт дальше. */
export function isFinished(t: TimerState, now: number): boolean {
  return elapsedMs(t, now) >= t.durationMs;
}

/** Таймер дошёл до предела и больше не считает: задание засчитывается само. */
export function reachedLimit(t: TimerState, now: number): boolean {
  return elapsedMs(t, now) >= limitMs(t);
}

/** Когда закончится запланированное время (для уведомления). null — на паузе. */
export function endsAt(t: TimerState): number | null {
  if (t.pausedAt !== null) return null;
  return t.startedAt + t.pausedMs + t.durationMs;
}

/** Когда таймер дойдёт до предела. null — на паузе. */
export function limitAt(t: TimerState): number | null {
  if (t.pausedAt !== null) return null;
  return t.startedAt + t.pausedMs + limitMs(t);
}

export function canPause(t: TimerState, now: number): boolean {
  return t.pausedAt === null && !reachedLimit(t, now);
}

export function pauseTimer<T extends TimerState>(t: T, now: number): T {
  if (!canPause(t, now)) throw new Error('Паузу сейчас поставить нельзя');
  return { ...t, pausedAt: now };
}

export function resumeTimer<T extends TimerState>(t: T, now: number): T {
  if (t.pausedAt === null) return t;
  return { ...t, pausedAt: null, pausedMs: t.pausedMs + Math.max(0, now - t.pausedAt) };
}

/** Запланированные минуты таймера. */
export function plannedMinutes(t: TimerState): number {
  return Math.round(t.durationMs / MS_PER_MINUTE);
}

/** Пределы правки времени. */
export const CORRECTION_MIN = BALANCE.timer.minPartialMinutes;
export const CORRECTION_MAX = BALANCE.timer.maxCorrectedMinutes;

/**
 * Правка времени при остановке (docs/phase2-plan.md §3), в обе стороны: засчитываются вписанные минуты.
 * Запланированное время и больше — как полный таймер, с картой добычи; меньше — как «закончила раньше».
 */
export function correctSettlement(t: TimerState, minutes: number): TimerSettlement {
  const m = Math.min(CORRECTION_MAX, Math.max(CORRECTION_MIN, Math.round(minutes)));
  return { minutes: m, full: isFull(t, m) };
}

/**
 * Кнопки «−» и «+» в правке времени: шаг BALANCE.timer.correctionStep с выравниванием на кратное шагу
 * (23 → 25 или 20); на шаге и ниже «−» убавляет по минуте. Не выходит за пределы правки.
 */
export function nudgeMinutes(minutes: number, dir: 1 | -1): number {
  const step = BALANCE.timer.correctionStep;
  let next: number;
  if (dir > 0) next = minutes < step ? step : Math.floor(minutes / step) * step + step;
  else if (minutes <= step) next = minutes - 1;
  else next = Math.ceil(minutes / step) * step - step;
  return Math.min(CORRECTION_MAX, Math.max(CORRECTION_MIN, next));
}

/**
 * Итог таймера: запланированное время отработано — оно и целые минуты переработки;
 * закончила раньше — целые отработанные минуты.
 * Без времени — целые минуты; карта добычи от BALANCE.timer.openLootFromMinutes.
 * null — отработано меньше минимума, засчитывать нечего (как отмена).
 */
export function settleTimer(t: TimerState, now: number): TimerSettlement | null {
  const minutes = Math.floor(elapsedMs(t, now) / MS_PER_MINUTE);
  if (!isOpen(t) && isFinished(t, now)) return { minutes: Math.max(plannedMinutes(t), minutes), full: true };
  if (minutes < BALANCE.timer.minPartialMinutes) return null;
  return { minutes, full: isOpen(t) && isFull(t, minutes) };
}
