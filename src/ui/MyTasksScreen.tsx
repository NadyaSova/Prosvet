// «Мои задания» (#/my): всё, что записано на потом, — что висит на доске и что лежит в стопке.
// Нажатие на задание открывает его записку поверх списка (#/my/<id>): там «Начать», «Изменить» и «Удалить».
// Корзина в строке удаляет сразу из списка, с подтверждением.

import { inStack, onBoard, toBoardTask } from '../logic/my-tasks';
import type { RewardPreview } from '../logic/preview';
import type { BoardTask, MyTask } from '../model/types';
import { BackBar, TaskMeta } from './common';
import { go } from './router';
import { TaskNote } from './TaskNote';

interface Props {
  tasks: readonly MyTask[];
  /** Открытая записка. */
  openId: string | null;
  rewardOf: (t: BoardTask) => RewardPreview | undefined;
  onStart: (t: BoardTask) => void;
  /** Спрашивает подтверждение сам. */
  onDelete: (id: string) => void;
}

export function MyTasksScreen({ tasks, openId, rewardOf, onStart, onDelete }: Props) {
  const opened = tasks.find((t) => t.id === openId);
  const note = opened && toBoardTask(opened);
  const groups = [
    { name: 'На доске', list: onBoard(tasks) },
    { name: 'В стопке', list: inStack(tasks) },
  ].filter((g) => g.list.length > 0);

  return (
    <main class="screen">
      <BackBar title="Мои задания">
        <button type="button" class="icon-button" aria-label="Записать задание" onClick={() => go('custom')}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <path d="M12 5.5v13M5.5 12h13" />
          </svg>
        </button>
      </BackBar>

      {groups.map((g) => (
        <section class="card my-tasks" key={g.name}>
          <h2>{g.name}</h2>
          {g.list.map((t) => (
            <div class={`my-tasks__row task--${t.branch}`} key={t.id}>
              <button type="button" class="my-tasks__open" onClick={() => go(`my/${encodeURIComponent(t.id)}`)}>
                <span class="task__title">{t.title}</span>
                <TaskMeta task={toBoardTask(t)} />
              </button>
              <button type="button" class="icon-button my-tasks__delete" aria-label={`Удалить «${t.title}»`} onClick={() => onDelete(t.id)}>
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10.2 10.5v5.5M13.8 10.5v5.5" />
                </svg>
              </button>
            </div>
          ))}
        </section>
      ))}
      {tasks.length === 0 && <p class="phrase">Здесь пусто. На доске висят обычные задания.</p>}

      {note && (
        <TaskNote task={note} reward={rewardOf(note)} onStart={onStart} onDelete={() => onDelete(note.id)} back="Вернуть в список" own />
      )}
    </main>
  );
}
