// Записка, снятая с доски (#/note/<id>): крупно посреди экрана, поверх главного.
// На ней ветка и время, название, награда («Когда отправишь»: опыт ветки и золото до ближайшей цели, растение
// в тумане) и «Начать» (или «Записать») и «Вернуть на доску».
// У своих заданий ещё «Изменить» и «Удалить»; у заданий без времени вместо полос — сколько дают минуты.
// Системная кнопка «Назад» и нажатие мимо записки тоже возвращают её на доску.

import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import type { RewardPreview } from '../logic/preview';
import type { BoardTask, PlantSize } from '../model/types';
import { GoldIcon, OpenReward, TaskMeta, XpIcon } from './common';
import { BRANCH_GENITIVE, goodLabel, ordinal, plantName } from './labels';
import { goHome, goHomeThen, replaceRoute } from './router';
import { PlantArt } from './valley/plant-art';

/** Постоянный сид: у одного задания всегда одна и та же картинка. */
function seedOf(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return h;
}

/** Рамка рисунка: растение стоит в точке (0, 0) и растёт вверх. Цветы и кусты ниже деревьев. */
function plantView(low: boolean, size: PlantSize): string {
  const h = { small: 16, medium: 29, large: 42 }[size];
  return low ? `${-h * 0.7} ${-h * 0.8} ${h * 1.4} ${h * 0.9}` : `${-h * 0.6} ${-h * 1.12} ${h * 1.2} ${h * 1.2}`;
}

/** Заголовок блока награды — по тому, чем задание заканчивается. */
function gainsTitle(task: BoardTask): string {
  if (task.kind === 'instant' && task.instant === 'application') return 'Когда отправишь';
  if (task.kind === 'instant' && task.instant === 'journal') return 'Когда запишешь';
  return 'Когда закончишь';
}

/**
 * Строка награды с полосой: сверху что и сколько, справа цель; полоса до цели, кусок от задания заштрихован;
 * под полосой слева «было → станет», справа итог. Полосы нет, если нет цели (max).
 */
function GainBar({
  kind,
  head,
  goal,
  before,
  after,
  max,
  done,
  result,
}: {
  kind: 'xp' | 'gold';
  head: ComponentChildren;
  goal: ComponentChildren;
  before: number;
  after: number;
  max: number | null;
  done: boolean;
  result: ComponentChildren;
}) {
  const pct = (n: number) => (max ? Math.min(100, (n / max) * 100) : 0);
  return (
    <div class={`gain gain--${kind}`}>
      <div class="gain__row">
        <span class="gain__head">{head}</span>
        {goal}
      </div>
      {max !== null && (
        <div class="gain__bar" role="progressbar" aria-valuenow={Math.min(after, max)} aria-valuemax={max}>
          <span class="gain__was" style={{ width: `${pct(before)}%` }} />
          <span class="gain__add" style={{ width: `${pct(after) - pct(before)}%` }} />
        </div>
      )}
      <div class="gain__row gain__foot">
        <span class="muted">
          {before} → {after}
        </span>
        <span class={done ? 'gain__done' : 'muted'}>{result}</span>
      </div>
    </div>
  );
}

/** Полосы опыта и золота и растение, которое вырастет. */
function Gains({ task, reward }: { task: BoardTask; reward: RewardPreview }) {
  const { xpBar, goal, plant } = reward;
  return (
    <>
      <GainBar
        kind="xp"
        head={
          <>
            <XpIcon branch={task.branch} />
            Опыт {BRANCH_GENITIVE[task.branch]} <span class="gain__plus">+{reward.xp}</span>
          </>
        }
        goal={<span class="gain__goal">{xpBar.level + 1}-й уровень</span>}
        before={xpBar.before}
        after={xpBar.after}
        max={xpBar.max}
        done={xpBar.levelUp}
        result={xpBar.levelUp ? 'новый уровень' : `ещё ${xpBar.max - xpBar.after}`}
      />

      <GainBar
        kind="gold"
        head={
          <>
            <GoldIcon />
            Золото <span class="gain__plus">+{reward.gold}</span>
            {reward.stars > 0 && (
              <span class="gain__plus">
                {' '}
                +{reward.stars} <span class="wallet__star">★</span>
              </span>
            )}
          </>
        }
        goal={
          goal &&
          (goal.affordable ? (
            <span class="gain__goal">
              <span class="wallet__star" aria-hidden="true">
                ★
              </span>
              {goodLabel(goal.good).name}
            </span>
          ) : (
            <span class="gain__goal gain__goal--far">{goodLabel(goal.good).name}</span>
          ))
        }
        before={goal?.before ?? reward.gold}
        after={goal?.after ?? reward.gold}
        max={goal ? goal.good.price : null}
        done={goal?.affordable ?? false}
        result={goal ? (goal.affordable ? 'по карману' : `ещё ${goal.left}`) : null}
      />

      {plant && (
        <div class="note__grow">
          <span class="note__window note__window--mist">
            <svg
              class="note__plant note__plant--ghost"
              viewBox={plantView(plant.kind === 'flowers' || plant.kind === 'bush', plant.size)}
              aria-hidden="true"
            >
              <PlantArt kind={plant.kind} size={plant.size} seed={seedOf(task.id)} />
            </svg>
          </span>
          <span class="note__grow-text">
            <span class="note__grow-name">Здесь вырастет {plantName(plant)}</span>
            <span class="muted">
              {plant.newKind
                ? `${capitalize(ordinal(plant.kinds))} вид из ${plant.total === 12 ? 'двенадцати' : plant.total}.`
                : 'Этот вид в долине уже есть.'}
            </span>
          </span>
        </div>
      )}
    </>
  );
}

interface Props {
  task: BoardTask;
  /** Нет — задание без времени. */
  reward?: RewardPreview;
  onStart: (t: BoardTask) => void;
  /** Своё задание: можно изменить и удалить. */
  own?: boolean;
  /** Спрашивает подтверждение сам. */
  onDelete?: () => void;
  back?: string;
}

export function TaskNote({ task, reward, onStart, own = false, onDelete, back = 'Вернуть на доску' }: Props) {
  // Пока записка открыта, страница под ней не листается.
  useEffect(() => {
    document.body.classList.add('no-scroll');
    return () => document.body.classList.remove('no-scroll');
  }, []);

  return (
    <div class="note-layer" onClick={goHome}>
      <div
        class={`note task--${task.branch}`}
        role="dialog"
        aria-modal="true"
        aria-label={task.title}
        onClick={(e) => e.stopPropagation()}
      >
        <TaskMeta task={task} />
        <h2 class="note__title">{task.title}</h2>

        <section class="note__gains">
          <h3 class="note__gains-title">{gainsTitle(task)}</h3>

          {reward && <Gains task={task} reward={reward} />}
          {task.kind === 'open' && (
            <div class="note__rate">
              <OpenReward branch={task.branch} />
            </div>
          )}
        </section>

        <button type="button" class="button note__start" onClick={() => goHomeThen(() => onStart(task))}>
          {task.kind === 'instant' ? 'Записать' : 'Начать'}
        </button>
        <button type="button" class="link-button" onClick={goHome}>
          {back}
        </button>
        {own && (
          <div class="note__own">
            {/* Форма заменяет записку в истории: после правки — туда, откуда записку открыли. */}
            <button type="button" class="ink-link" onClick={() => replaceRoute(`my/edit/${encodeURIComponent(task.id)}`)}>
              Изменить
            </button>
            <button type="button" class="ink-link ink-link--danger" onClick={onDelete}>
              Удалить
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
