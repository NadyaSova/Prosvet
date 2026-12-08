// Настройки: включено ли напоминание о костре (src/ui/reminder.ts).

import { useEffect, useState } from 'preact/hooks';
import { enableReminder, startReminder, type ReminderStatus } from './reminder';

const TEXT: Record<ReminderStatus, string> = {
  on: 'Включено. В дни без дел придёт одно уведомление о костре. Когда именно, решает Chrome.',
  ask: 'Чтобы костёр напоминал о себе, разреши уведомления.',
  denied: 'Уведомления запрещены. Включить их можно в настройках Android: Приложения → Просвет → Уведомления.',
  unsupported: 'Недоступно: фоновую проверку Chrome даёт только приложению, установленному на главный экран.',
};

export function ReminderSection() {
  const [status, setStatus] = useState<ReminderStatus | null>(null);

  useEffect(() => {
    startReminder().then(setStatus, () => setStatus('unsupported'));
  }, []);

  if (status === null) return null;
  return (
    <section class="card">
      <h2>Напоминание о костре</h2>
      <p class="muted small">{TEXT[status]}</p>
      {status === 'ask' && (
        <button type="button" class="button" onClick={() => enableReminder().then(setStatus, () => setStatus('unsupported'))}>
          Разрешить уведомления
        </button>
      )}
    </section>
  );
}
