// Низ доски: слева стопка своих заданий («ещё 5» → «Мои задания»), справа круглые кнопки —
// «+» (записать задание) и смена заданий.

import { BALANCE } from '../config/balance';
import { go } from './router';

interface Props {
  /** Сколько всего своих заданий; 0 — стопки нет. */
  myCount: number;
  /** none — кнопки смены нет: менять не на что; spent — сегодня уже меняла. */
  reroll: 'ready' | 'spent' | 'none';
  onReroll: () => void;
}

export function BoardTools({ myCount, reroll, onReroll }: Props) {
  const rest = myCount - BALANCE.board.size;
  return (
    <div class="board__tools">
      {myCount > 0 && (
        <button type="button" class="board__stack" aria-label={`Мои задания, всего ${myCount}`} onClick={() => go('my')}>
          <span class="board__stack-top">{rest > 0 ? `ещё ${rest}` : 'список'}</span>
        </button>
      )}
      <button type="button" class="board__knob" aria-label="Своё задание" onClick={() => go('custom')}>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
          <path d="M12 5.5v13M5.5 12h13" />
        </svg>
      </button>
      {reroll !== 'none' && (
        <button
          type="button"
          class={`board__knob${reroll === 'ready' ? '' : ' board__knob--spent'}`}
          aria-label={reroll === 'ready' ? 'Сменить задания' : 'Сменить задания можно завтра'}
          onClick={onReroll}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19.5 12a7.5 7.5 0 0 1-13 5.1M4.5 12a7.5 7.5 0 0 1 13-5.1" />
            <path d="M17.8 3.6v3.6h-3.6M6.2 20.4v-3.6h3.6" />
          </svg>
        </button>
      )}
    </div>
  );
}
