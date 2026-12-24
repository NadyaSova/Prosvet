// Галерея: «Мои задания» — доска со стопкой, список, записка, форма, таймер без времени, вопрос после выполнения.

import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { nextMyTasks, onBoard, removeMyTask, toBoardTask } from '../logic/my-tasks';
import { startTimer } from '../logic/timer';
import type { Branch, MyTask, TaskMinutes } from '../model/types';
import { TaskCard } from '../ui/common';
import { BoardTools } from '../ui/BoardTools';
import { CustomTaskScreen } from '../ui/CustomTaskScreen';
import { MyTasksScreen } from '../ui/MyTasksScreen';
import { RewardScreen, type KeepChoice } from '../ui/RewardScreen';
import { TimerScreen } from '../ui/TimerScreen';

const NOW = new Date(2026, 11, 24, 12, 0).getTime();
const noop = () => {};
const TASKS: MyTask[] = (
  [
    ['prep', 'Повторить индексы и планы запросов в PostgreSQL', null],
    ['craft', 'Почитать про паттерн Outbox', 25],
    ['chronicle', 'Вспомнить историю про сложный релиз', 15],
    ['prep', 'Разобрать задачу на проектирование: сервис уведомлений', 45],
    ['scouting', 'Посмотреть, какие компании ищут тимлидов', null],
    ['threads', 'Найти, кому написать о старом проекте', 10],
    ['craft', 'Попробовать OpenTelemetry на маленьком примере', null],
    ['prep', 'Порешать задачи на графы', 30],
  ] as [Branch, string, TaskMinutes | null][]
).map(([branch, title, minutes], i) => ({ id: `my-${i}`, branch, title, minutes, createdAt: NOW }));

function Phone({ caption, children }: { caption: string; children: ComponentChildren }) {
  return (
    <figure class="gallery__phone">
      {children}
      <figcaption class="muted small">{caption}</figcaption>
    </figure>
  );
}

function Board({ count }: { count: number }) {
  const [tasks, setTasks] = useState<readonly MyTask[]>(TASKS.slice(0, count));
  return (
    <section class="board">
      <div class="board__plank">
        {onBoard(tasks).map((t) => (
          <TaskCard key={t.id} task={toBoardTask(t)} onOpen={noop} />
        ))}
        <BoardTools myCount={tasks.length} reroll="ready" onReroll={() => setTasks(nextMyTasks)} />
      </div>
    </section>
  );
}

export function MyTasksSection() {
  const [tasks, setTasks] = useState(TASKS);
  const [keep, setKeep] = useState<KeepChoice>('drop');
  return (
    <section class="card">
      <h2>Мои задания</h2>
      <div class="gallery__phones">
        <Phone caption="Доска: восемь своих, «другие задания» листает по кругу"><Board count={8} /></Phone>
        <Phone caption="Своих два: стандартные не добавляются"><Board count={2} /></Phone>
        <Phone caption="Список; корзина удаляет (в приложении — с вопросом)">
          <MyTasksScreen tasks={tasks} openId={null} rewardOf={() => undefined} onStart={noop} onDelete={(id) => setTasks((l) => removeMyTask(l, id))} />
        </Phone>
        <Phone caption="Новое задание"><CustomTaskScreen onSave={noop} onStart={noop} onDone={noop} /></Phone>
        <Phone caption="Правка"><CustomTaskScreen task={TASKS[1]} onSave={noop} onStart={noop} onDone={noop} /></Phone>
        <Phone caption="Таймер без времени">
          <TimerScreen
            timer={{ ...startTimer('my-0', 0, NOW - 23.3 * 60_000), title: TASKS[0]!.title, branch: 'prep' }}
            now={NOW}
            phrase="Туман заметил, что ты взялась за дело, и слегка занервничал."
            onPause={noop}
            onResume={noop}
            onFinish={noop}
            onCancel={noop}
          />
        </Phone>
        <Phone caption="После выполнения">
          <RewardScreen
            reward={{
              title: TASKS[0]!.title,
              branch: 'prep',
              minutes: 23,
              full: true,
              whileAway: false,
              planted: null,
              districtOpened: false,
              phrase: 'Ещё одно зерно в землю.',
              report: {
                branch: 'prep', xp: 23, gold: 12, stars: 0, taskStars: 0, bonus: null, loot: null, lootGold: 0, logConverted: false,
                newLevel: null, newBranchLevel: null, streakMilestones: [], logsBurned: 0, comeback: false,
              } as never}}
            onClose={noop}
            onCorrect={noop}
            keep={{ value: keep, onPick: setKeep }}
          />
        </Phone>
      </div>
    </section>
  );
}
