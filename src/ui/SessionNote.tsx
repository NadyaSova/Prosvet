// Заметка к подходу к боссу: линованное поле без кнопки «Записать» — всё, что написано, сразу сохраняется.
// Стоит на экране награды за подход и в журнале подходов на экране босса.

import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { BALANCE } from '../config/balance';

/** Пробелы по краям и повторы убраны, переносы остаются, пустых строк подряд не больше одной. */
function cleanLines(text: string): string {
  return text
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

interface Props {
  /** Заметка при открытии поля; дальше текст живёт в поле. */
  initial?: string;
  /** При каждом изменении; пустая строка — заметки нет. */
  onSave: (note: string) => void;
  /** Подпись для чтения с экрана, если рядом нет видимой. */
  label?: string;
  /** Сразу поставить курсор в конец текста. */
  focus?: boolean;
}

export function SessionNoteField({ initial = '', onSave, label, focus = false }: Props) {
  const [text, setText] = useState(initial);
  const ref = useRef<HTMLTextAreaElement>(null);
  // Поле растёт под текст: длинную заметку видно целиком, без прокрутки внутри.
  useLayoutEffect(() => {
    const area = ref.current;
    if (!area) return;
    area.style.height = 'auto';
    area.style.height = `${area.scrollHeight}px`;
  }, [text]);
  useLayoutEffect(() => {
    const area = ref.current;
    if (!focus || !area) return;
    area.focus();
    area.setSelectionRange(area.value.length, area.value.length);
  }, []);
  return (
    <textarea
      class="ink-area"
      ref={ref}
      rows={2}
      maxLength={BALANCE.bosses.sessionNoteMaxLength}
      value={text}
      aria-label={label}
      onInput={(e) => {
        const value = e.currentTarget.value;
        setText(value);
        onSave(cleanLines(value));
      }}
    />
  );
}
