// Своё задание. Два режима:
// «Буду делать» — текст, ветка, время или «Без времени»: «Записать на потом» кладёт его в «Мои задания»,
// «Начать сейчас» — туда же и сразу запускает таймер.
// «Уже сделала» — дело без таймера засчитывается сразу: текст, ветка, сколько минут заняло.
// Там же мероприятие (митап, конференция, вебинар) — мгновенное задание Нитей с крупной наградой и звездой.
// С task — правка записанного задания: та же форма с одной кнопкой «Сохранить».

import { useState } from 'preact/hooks';
import { BALANCE } from '../config/balance';
import type { MyTaskInput } from '../logic/my-tasks';
import { BRANCHES, TASK_MINUTES, type Branch, type MyTask, type TaskMinutes } from '../model/types';
import { BackBar } from './common';
import { BRANCH_NAMES } from './labels';

/** Уже сделанное: мероприятие или дело с веткой и минутами. */
export type DoneTaskInput =
  | { event: true; title: string }
  | { event: false; title: string; branch: Branch; minutes: TaskMinutes };

type Mode = 'plan' | 'done';

export function CustomTaskScreen({
  task,
  onSave,
  onStart,
  onDone,
}: {
  /** Правка этого задания. */
  task?: MyTask;
  /** «Записать на потом» или «Сохранить» при правке. */
  onSave: (input: MyTaskInput) => void;
  onStart: (input: MyTaskInput) => void;
  onDone: (input: DoneTaskInput) => void;
}) {
  const [mode, setMode] = useState<Mode>('plan');
  const [title, setTitle] = useState(task?.title ?? '');
  const [branch, setBranch] = useState<Branch | null>(task?.branch ?? null);
  /** null — без времени. */
  const [planned, setPlanned] = useState<TaskMinutes | null>(task?.minutes ?? null);
  const [spent, setSpent] = useState<TaskMinutes>(25);
  const [event, setEvent] = useState(false);

  const isEvent = mode === 'done' && event;
  const ready = title.trim() !== '' && (isEvent || branch !== null);

  const plan = (): MyTaskInput => ({ title: title.trim(), branch: branch!, minutes: planned });

  function submit() {
    if (!ready) return;
    const text = title.trim();
    if (mode === 'plan') onSave(plan());
    else if (event) onDone({ event: true, title: text });
    else onDone({ event: false, title: text, branch: branch!, minutes: spent });
  }

  const minutes = mode === 'plan' ? planned : spent;

  let placeholder = 'Например: повторить индексы в PostgreSQL';
  if (mode === 'done') placeholder = event ? 'Например: митап о платформенной разработке' : 'Например: созвонилась с бывшей коллегой';

  return (
    <main class="screen form-screen">
      <BackBar title={task ? 'Изменить задание' : 'Своё задание'} />
      {!task && (
        <div class="choices" role="group" aria-label="Что записать">
          {(
            [
              ['plan', 'Буду делать'],
              ['done', 'Уже сделала'],
            ] as const
          ).map(([m, label]) => (
            <button
              type="button"
              key={m}
              class={`choice ${mode === m ? 'choice--on' : ''}`}
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <form
        class="form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label class="field">
          <span class="field__label">{mode === 'plan' ? 'Что буду делать' : isEvent ? 'Где была' : 'Что сделала'}</span>
          <textarea
            rows={2}
            maxLength={200}
            value={title}
            onInput={(e) => setTitle(e.currentTarget.value)}
            placeholder={placeholder}
          />
        </label>

        {mode === 'done' && (
          <label class="check">
            <input type="checkbox" checked={event} onChange={(e) => setEvent(e.currentTarget.checked)} />
            <span>
              Это мероприятие: митап, конференция, вебинар
              <br />
              <span class="muted small">Нити, крупная награда и {BALANCE.tasks.instantStars.event} ★</span>
            </span>
          </label>
        )}

        {!isEvent && (
          <>
            <fieldset class="field">
              <legend class="field__label">Ветка</legend>
              <div class="choices">
                {BRANCHES.map((b) => (
                  <button
                    type="button"
                    key={b}
                    class={`choice chip--${b} ${branch === b ? 'choice--on' : ''}`}
                    aria-pressed={branch === b}
                    onClick={() => setBranch(b)}
                  >
                    {BRANCH_NAMES[b]}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset class="field">
              <legend class="field__label">{mode === 'plan' ? 'Сколько минут' : 'Сколько минут заняло'}</legend>
              <div class="choices">
                {mode === 'plan' && (
                  <button
                    type="button"
                    class={`choice ${planned === null ? 'choice--on' : ''}`}
                    aria-pressed={planned === null}
                    onClick={() => setPlanned(null)}
                  >
                    Без времени
                  </button>
                )}
                {TASK_MINUTES.map((m) => (
                  <button
                    type="button"
                    key={m}
                    class={`choice ${minutes === m ? 'choice--on' : ''}`}
                    aria-pressed={minutes === m}
                    onClick={() => (mode === 'plan' ? setPlanned(m) : setSpent(m))}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {minutes === null && <span class="muted small">Таймер просто идёт, пока ты его не остановишь.</span>}
            </fieldset>
          </>
        )}

        <div class="form__buttons">
          <button type="submit" class="button" disabled={!ready}>
            {task ? 'Сохранить' : mode === 'plan' ? 'Записать на потом' : 'Засчитать'}
          </button>
          {mode === 'plan' && !task && (
            <button type="button" class="button button--secondary" disabled={!ready} onClick={() => onStart(plan())}>
              Начать сейчас
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
