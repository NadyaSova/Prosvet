// Экран идущего таймера. SPEC.md §7.3: пауз сколько угодно, «Закончила раньше», отмена без штрафа.
// После конца запланированного времени таймер считает переработку: часы показывают «+мм:сс», кнопка — «Закончила».

import type { RunningTask } from '../logic/game';
import { canPause, elapsedMs, isFinished, overtimeMs, remainingMs } from '../logic/timer';
import { BranchChip } from './common';
import { clockText } from './format';

interface Props {
  timer: RunningTask;
  now: number;
  phrase: string;
  onPause: () => void;
  onResume: () => void;
  /** «Закончила раньше» или, после конца запланированного времени, «Закончила». */
  onFinish: () => void;
  onCancel: () => void;
  /** Задание про журнал: открыть Летопись, не останавливая таймер. */
  onJournal?: () => void;
}

const R = 88;
const CIRCLE = 2 * Math.PI * R;

export function TimerScreen({ timer, now, phrase, onPause, onResume, onFinish, onCancel, onJournal }: Props) {
  const paused = timer.pausedAt !== null;
  const over = isFinished(timer, now);
  const done = Math.min(1, elapsedMs(timer, now) / timer.durationMs);

  return (
    <main class="screen timer">
      <BranchChip branch={timer.branch} />
      <h1 class="timer__title">{timer.title}</h1>

      <div class={`timer__ring ${over ? 'timer__ring--over' : ''} ${paused ? 'timer__ring--paused' : ''}`}>
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r={R} class="timer__track" />
          <circle
            cx="100"
            cy="100"
            r={R}
            class="timer__arc"
            stroke-dasharray={CIRCLE}
            stroke-dashoffset={CIRCLE * (1 - done)}
            transform="rotate(-90 100 100)"
          />
        </svg>
        <div class="timer__center">
          <div class="timer__clock">{over ? `+${clockText(overtimeMs(timer, now))}` : clockText(remainingMs(timer, now))}</div>
          {over && <div class="muted small">сверх плана</div>}
          {paused && <div class="muted small">на паузе</div>}
        </div>
      </div>

      <p class="phrase">{phrase}</p>

      <div class="timer__buttons">
        {onJournal && (
          <button type="button" class="button button--secondary" onClick={onJournal}>
            Открыть Летопись
          </button>
        )}
        {over && (
          <button type="button" class="button" onClick={onFinish}>
            Закончила
          </button>
        )}
        {paused ? (
          <button type="button" class={over ? 'button button--secondary' : 'button'} onClick={onResume}>
            Продолжить
          </button>
        ) : (
          <button type="button" class={over ? 'button button--secondary' : 'button'} disabled={!canPause(timer, now)} onClick={onPause}>
            Пауза
          </button>
        )}
        {!over && (
          <button type="button" class="button button--secondary" onClick={onFinish}>
            Закончила раньше
          </button>
        )}
        <button type="button" class="link-button" onClick={onCancel}>
          Отменить задание
        </button>
      </div>

      <p class="muted small timer__hint">
        {over
          ? 'Время задания вышло, таймер считает дальше — всё сверх плана тоже засчитается.'
          : 'Можно свернуть приложение или выключить экран — время считается. И после конца тоже: переработка засчитается.'}
      </p>
    </main>
  );
}
