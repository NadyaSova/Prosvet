import { describe, expect, it } from 'vitest';
import type { MyTask } from '../model/types';
import { addMyTask, editMyTask, inStack, nextMyTasks, onBoard, removeMyTask, returnMyTask, toBoardTask } from './my-tasks';

const make = (n: number): MyTask[] =>
  Array.from({ length: n }, (_, i) => ({ id: `my-${i}`, title: `Задание ${i}`, branch: 'prep', minutes: 25, createdAt: i }));
const ids = (list: readonly MyTask[]) => list.map((t) => t.id.slice(3)).join('');

describe('мои задания', () => {
  it('новое ложится в конец, лишние пробелы убираются', () => {
    const list = addMyTask(make(3), { title: '  Повторить индексы ', branch: 'craft', minutes: null }, 'my-9', 5);
    expect(ids(list)).toBe('0129');
    expect(list[3]).toEqual({ id: 'my-9', title: 'Повторить индексы', branch: 'craft', minutes: null, createdAt: 5 });
  });

  it('на доске первые три, остальные в стопке', () => {
    expect(ids(onBoard(make(5)))).toBe('012');
    expect(ids(inStack(make(5)))).toBe('34');
    expect(ids(onBoard(make(2)))).toBe('01');
    expect(inStack(make(3))).toEqual([]);
  });

  it('«другие задания» идут по кругу', () => {
    let list: readonly MyTask[] = make(7);
    list = nextMyTasks(list);
    expect(ids(onBoard(list))).toBe('345');
    list = nextMyTasks(list);
    expect(ids(onBoard(list))).toBe('601');
  });

  it('три задания или меньше — менять нечего', () => {
    const list = make(3);
    expect(nextMyTasks(list)).toBe(list);
  });

  it('правка не меняет место, удаление освобождает его следующему', () => {
    const list = editMyTask(make(4), 'my-1', { title: 'Другое', branch: 'hunt', minutes: 10 });
    expect(ids(list)).toBe('0123');
    expect(list[1]).toMatchObject({ title: 'Другое', branch: 'hunt', minutes: 10, createdAt: 1 });
    expect(ids(onBoard(removeMyTask(list, 'my-1')))).toBe('023');
  });

  it('«Оставить» возвращает в конец стопки и не дублирует', () => {
    const [first, ...rest] = make(4);
    expect(ids(returnMyTask(rest, first!))).toBe('1230');
    expect(ids(returnMyTask(make(4), first!))).toBe('1230');
  });

  it('для доски: со временем — таймерное, без времени — open', () => {
    const [t] = make(1);
    expect(toBoardTask(t!)).toMatchObject({ kind: 'timed', minutes: 25 });
    expect(toBoardTask({ ...t!, minutes: null })).toMatchObject({ kind: 'open' });
  });
});
