// Галерея: экран таймера задания — идёт, на паузе, переработка (золотое кольцо), переработка на паузе.

import type { RunningTask } from '../logic/game';
import { pauseTimer, startTimer } from '../logic/timer';
import { TimerScreen } from '../ui/TimerScreen';

const NOW = new Date(2026, 11, 11, 12, 0).getTime();
const MIN = 60_000;
const noop = () => {};

/** Задание «Отклик» на 30 минут, запущенное столько минут назад; paused — поставлено на паузу минуту назад. */
function task(after: number, paused = false): RunningTask {
  const t: RunningTask = { ...startTimer('once', 30, NOW - after * MIN), title: 'Подготовить и отправить один отклик', branch: 'hunt' };
  return paused ? pauseTimer(t, NOW - MIN) : t;
}

const CASES: { caption: string; timer: RunningTask }[] = [
  { caption: 'Идёт: 18 минут из 30', timer: task(18) },
  { caption: 'На паузе до конца времени', timer: task(18, true) },
  { caption: 'Переработка: +12 минут, кольцо золотое', timer: task(42) },
  { caption: 'Переработка на паузе', timer: task(42, true) },
];

export function TimerSection() {
  return (
    <section class="card">
      <h2>Экран таймера: переработка</h2>
      <p class="muted small">
        Когда время задания вышло, таймер считает дальше, а кольцо становится золотым. На паузе кольцо серое — и до конца, и в переработке.
      </p>
      <div class="gallery__phones">
        {CASES.map((c) => (
          <figure key={c.caption} class="gallery__phone">
            <TimerScreen
              timer={c.timer}
              now={NOW}
              phrase="Туман отступил на шаг и сделал вид, что так и задумывал."
              onPause={noop}
              onResume={noop}
              onFinish={noop}
              onCancel={noop}
            />
            <figcaption class="muted small">{c.caption}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
