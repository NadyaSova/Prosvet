// «Мои задания» — то, что пользователь записала себе на потом (docs/phase1-plan.md, «Мои задания»).
// Список по порядку: первые BALANCE.board.size висят на доске, остальные лежат в стопке.
// Пока в списке есть хоть одно задание, стандартных на доске нет. Чистые функции: id и время — в параметрах.

import { BALANCE } from '../config/balance';
import type { BoardTask, Branch, MyTask, TaskMinutes } from '../model/types';

/** Что пользователь вписывает в форме. minutes: null — без времени, таймер просто идёт. */
export interface MyTaskInput {
  title: string;
  branch: Branch;
  minutes: TaskMinutes | null;
}

/** Новое задание — в конец стопки. */
export function addMyTask(list: readonly MyTask[], input: MyTaskInput, id: string, now: number): MyTask[] {
  return [...list, { ...input, title: input.title.trim(), id, createdAt: now }];
}

/** Правка: место в списке прежнее. */
export function editMyTask(list: readonly MyTask[], id: string, input: MyTaskInput): MyTask[] {
  return list.map((t) => (t.id === id ? { ...t, ...input, title: input.title.trim() } : t));
}

export function removeMyTask(list: readonly MyTask[], id: string): MyTask[] {
  return list.filter((t) => t.id !== id);
}

/** «Оставить» после выполнения: записка возвращается в конец стопки. */
export function returnMyTask(list: readonly MyTask[], task: MyTask): MyTask[] {
  return [...removeMyTask(list, task.id), task];
}

/** Задания на доске. */
export const onBoard = (list: readonly MyTask[]): MyTask[] => list.slice(0, BALANCE.board.size);

/** Задания в стопке. */
export const inStack = (list: readonly MyTask[]): MyTask[] => list.slice(BALANCE.board.size);

/** «Другие задания»: те, что на доске, уходят в конец стопки. Если стопки нет, менять нечего. */
export function nextMyTasks(list: readonly MyTask[]): readonly MyTask[] {
  return list.length > BALANCE.board.size ? [...inStack(list), ...onBoard(list)] : list;
}

/** В том виде, в каком задания рисует доска. */
export function toBoardTask(t: MyTask): BoardTask {
  const base = { id: t.id, branch: t.branch, title: t.title, onBoard: true };
  return t.minutes === null ? { ...base, kind: 'open' } : { ...base, kind: 'timed', minutes: t.minutes };
}
