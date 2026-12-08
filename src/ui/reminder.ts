// Напоминание о костре (src/logic/reminders.ts): план в отдельной базе и фоновая проверка Chrome.
//
// Periodic Background Sync есть только в Chrome и только у приложения, установленного на главный экран.
// Как часто будить приложение, решает Chrome — по тому, насколько часто его открывают.
// Имена базы, хранилища и тега повторены в public/sw-notification.js.

import { openDB } from 'idb';
import { BALANCE } from '../config/balance';
import type { ReminderDay } from '../logic/reminders';

const DB = 'prosvet-reminders';
const STORE = 'kv';
const TAG = 'prosvet-streak';

export interface ReminderPlanRecord {
  days: ReminderDay[];
  fromHour: number;
  toHour: number;
}

export type ReminderStatus =
  /** Фоновая проверка включена. */
  | 'on'
  /** Нужно разрешить уведомления. */
  | 'ask'
  /** Уведомления запрещены в настройках Android. */
  | 'denied'
  /** Chrome не даёт фоновую проверку: другой браузер или приложение не установлено на главный экран. */
  | 'unsupported';

interface PeriodicSync {
  register(tag: string, options: { minInterval: number }): Promise<void>;
  getTags(): Promise<string[]>;
}

function openReminderDb() {
  return openDB(DB, 1, {
    upgrade(db) {
      db.createObjectStore(STORE);
    },
  });
}

export async function saveReminderPlan(days: ReminderDay[]): Promise<void> {
  const record: ReminderPlanRecord = { days, fromHour: BALANCE.reminder.fromHour, toHour: BALANCE.reminder.toHour };
  const db = await openReminderDb();
  await db.put(STORE, record, 'plan');
  db.close();
}

async function periodicSync(): Promise<PeriodicSync | null> {
  if (!('serviceWorker' in navigator) || !('Notification' in window)) return null;
  const registration = await navigator.serviceWorker.ready;
  const sync = (registration as unknown as { periodicSync?: PeriodicSync }).periodicSync;
  if (!sync) return null;
  try {
    const state = await navigator.permissions.query({ name: 'periodic-background-sync' as PermissionName });
    return state.state === 'granted' ? sync : null;
  } catch {
    return null;
  }
}

/** Включает фоновую проверку, если уведомления уже разрешены. Ничего не спрашивает. */
export async function startReminder(): Promise<ReminderStatus> {
  const sync = await periodicSync();
  if (!sync) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission !== 'granted') return 'ask';
  await sync.register(TAG, { minInterval: BALANCE.reminder.checkHours * 3_600_000 });
  return 'on';
}

/** Спрашивает разрешение на уведомления и включает фоновую проверку. Вызывать по нажатию кнопки. */
export async function enableReminder(): Promise<ReminderStatus> {
  if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
  return startReminder();
}
