// Мелкие общие элементы экранов.

import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { openRate, type RewardPreview } from '../logic/preview';
import type { BoardTask, TaskTemplate } from '../model/types';
import { minutesText, plural } from './format';
import { BRANCH_NAMES, goodAccusative } from './labels';
import { goHome } from './router';

/**
 * Шапка экрана: «Назад», заголовок и, если есть, кнопки справа.
 * info — пояснение к экрану: справа кнопка «i», по нажатию под шапкой — записка с этим текстом.
 */
export function BackBar({ title, children, info }: { title: string; children?: ComponentChildren; info?: ComponentChildren }) {
  const [infoOpen, setInfoOpen] = useState(false);
  return (
    <>
      <header class="backbar">
        <button type="button" class="icon-button" aria-label="Назад" onClick={goHome}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <h1>{title}</h1>
        {(children || info) && (
          <div class="backbar__end">
            {children}
            {info && <InfoButton open={infoOpen} onToggle={() => setInfoOpen(!infoOpen)} />}
          </div>
        )}
      </header>
      {info && infoOpen && <InfoNote>{info}</InfoNote>}
    </>
  );
}

/**
 * Кнопка пояснения: буква «i» в тонком круге чернилами; открыта — круг залит, буква цвета бумаги.
 * Сама ничего не показывает: текст — в InfoNote рядом, состояние держит тот, кто её ставит.
 */
export function InfoButton({ open, onToggle, label = 'Пояснение' }: { open: boolean; onToggle: () => void; label?: string }) {
  return (
    <button type="button" class={`info-button${open ? ' info-button--open' : ''}`} aria-label={label} aria-expanded={open} onClick={onToggle}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle class="info-button__ring" cx="12" cy="12" r="10.25" />
        <circle class="info-button__glyph" cx="12" cy="7.4" r="1.55" />
        <path class="info-button__glyph" d="M10.1 10.6 H12.9 V16.3 H14.2 V17.8 H9.8 V16.3 H11.1 V12.1 H10.1 Z" />
      </svg>
    </button>
  );
}

/** Записка с пояснением под кнопкой «i»: лист бумаги с уголком, указывающим на кнопку справа сверху. */
export function InfoNote({ children }: { children: ComponentChildren }) {
  return (
    <div class="info-note" role="note">
      {children}
    </div>
  );
}

export function Progress({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div class="progress" role="progressbar" aria-valuenow={value} aria-valuemax={max}>
      <div class="progress__bar" style={{ width: `${pct}%` }} />
    </div>
  );
}

/**
 * Значок опыта — росток, цветом ветки, к которой идёт опыт (без ветки — зелёный).
 * Стоит рядом с числом вместо слова: «+30 [росток]». Для чтения с экрана — скрытое «опыта».
 */
export function XpIcon({ branch }: { branch?: TaskTemplate['branch'] }) {
  return (
    <>
      <svg class={`xp-icon ${branch ? `task--${branch}` : ''}`} viewBox="0 0 16 16" aria-hidden="true">
        {/* Рисунок заполняет квадрат 16×16 без полей: стебель и два залитых листа. */}
        <path d="M7.1 16 C7 13.2 7.2 10.8 7.9 8.6 L9.5 9 C8.9 11.1 8.7 13.4 8.9 16 Z" />
        <path d="M7.9 10.8 C3.6 11.8 0.2 9.6 0 4.6 C4.8 4.2 8 6.4 7.9 10.8 Z" />
        <path d="M8.6 9 C7.8 4.2 10.6 0.4 16 0 C16.2 5.6 13.6 9.4 8.6 9 Z" />
      </svg>
      <span class="visually-hidden">опыта</span>
    </>
  );
}

/** Значок золота — монета, как в кошельке. Для чтения с экрана — скрытое «золота». */
export function GoldIcon() {
  return (
    <>
      <span class="wallet__gold" aria-hidden="true" />
      <span class="visually-hidden">золота</span>
    </>
  );
}

export function BranchChip({ branch }: { branch: TaskTemplate['branch'] }) {
  return <span class={`chip chip--${branch}`}>{BRANCH_NAMES[branch]}</span>;
}

/** Время задания: «15 минут», «без времени», у мгновенных — «сразу». */
function timeText(task: BoardTask): string {
  if (task.kind === 'timed') return minutesText(task.minutes);
  return task.kind === 'open' ? 'без времени' : 'сразу';
}

/** Ветка и время задания: «Подготовка · 15 минут». */
export function TaskMeta({ task }: { task: BoardTask }) {
  return (
    <div class="task__meta small">
      <span class="task__branch">{BRANCH_NAMES[task.branch]}</span>
      <span class="muted"> · {timeText(task)}</span>
    </div>
  );
}

/**
 * Награда на записке доски, под пунктиром: «+20 [росток] +10 [монета]», у мероприятия ещё «+1 ★».
 * Справа — золотой ярлычок «★ Хватит на рябину», если после задания станет по карману товар Лавки.
 */
export function TaskReward({ reward, branch }: { reward: RewardPreview; branch: TaskTemplate['branch'] }) {
  const { goal } = reward;
  return (
    <div class="task__reward">
      <span class="bonus-tag__part task__reward-xp">
        +{reward.xp} <XpIcon branch={branch} />
      </span>
      <span class="bonus-tag__part task__reward-gold">
        +{reward.gold} <GoldIcon />
      </span>
      {reward.stars > 0 && (
        <span class="bonus-tag__part task__reward-gold">
          +{reward.stars} <span class="wallet__star" aria-hidden="true">★</span>
          <span class="visually-hidden">{plural(reward.stars, ['звезда', 'звезды', 'звёзд'])}</span>
        </span>
      )}
      {goal?.affordable && (
        <span class="goal-tag">
          <span class="wallet__star" aria-hidden="true">
            ★
          </span>
          Хватит на {goodAccusative(goal.good)}
        </span>
      )}
    </div>
  );
}

/** Награда задания без времени: «+2 [росток] +1 [монета] за каждые 2 минуты». */
export function OpenReward({ branch }: { branch: TaskTemplate['branch'] }) {
  const { minutes, xp, gold } = openRate();
  return (
    <>
      <span class="bonus-tag__part task__reward-xp">
        +{xp} <XpIcon branch={branch} />
      </span>
      <span class="bonus-tag__part task__reward-gold">
        +{gold} <GoldIcon />
      </span>
      <span class="muted small task__reward-rate">за каждые {minutesText(minutes)}</span>
    </>
  );
}

/**
 * Задание-записка на доске: название, ветка и время, под ними — награда (reward). Нажатие на записку снимает её
 * с доски (onOpen). Кнопка — название, растянутое на всю записку; children (например, «Другое») лежат поверх
 * и нажимаются отдельно.
 */
export function TaskCard({
  task,
  reward,
  onOpen,
  children,
}: {
  task: BoardTask;
  reward?: RewardPreview;
  onOpen: () => void;
  children?: ComponentChildren;
}) {
  return (
    <article class={`task task--${task.branch}`}>
      <button type="button" class="task__open" onClick={onOpen}>
        <span class="task__title">{task.title}</span>
      </button>
      <TaskMeta task={task} />
      {reward && <TaskReward reward={reward} branch={task.branch} />}
      {task.kind === 'open' && (
        <div class="task__reward">
          <OpenReward branch={task.branch} />
        </div>
      )}
      {children}
    </article>
  );
}
