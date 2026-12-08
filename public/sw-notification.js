// Подключается в service worker (vite.config.ts → workbox.importScripts).
// 1. Нажатие на уведомление открывает приложение.
// 2. Напоминание о костре: Chrome будит service worker (Periodic Background Sync), тот находит в плане
//    сегодняшний день и показывает уведомление — не больше одного в день. План пишет страница
//    (src/ui/reminder.ts, src/logic/reminders.ts); имена базы, хранилища и тега повторены там.

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (windows.length > 0) return windows[0].focus();
      return self.clients.openWindow(self.registration.scope);
    })(),
  );
});

const REMINDER_DB = 'prosvet-reminders';
const REMINDER_STORE = 'kv';
const REMINDER_TAG = 'prosvet-streak';

self.addEventListener('periodicsync', (event) => {
  if (event.tag === REMINDER_TAG) event.waitUntil(remindAboutFire());
});

/** Номер дня по местному времени — как dayOf в src/logic/time.ts. */
function localDay(timestamp) {
  const d = new Date(timestamp);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

function openReminderDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(REMINDER_DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(REMINDER_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestOf(db, mode, run) {
  return new Promise((resolve, reject) => {
    const request = run(db.transaction(REMINDER_STORE, mode).objectStore(REMINDER_STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function remindAboutFire() {
  if (self.Notification?.permission !== 'granted') return;
  const now = Date.now();
  const hour = new Date(now).getHours();
  const today = localDay(now);

  // Приложение открыто перед глазами — напоминать незачем.
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (windows.some((w) => w.visibilityState === 'visible')) return;

  const db = await openReminderDb();
  try {
    const plan = await requestOf(db, 'readonly', (s) => s.get('plan'));
    if (!plan || hour < plan.fromHour || hour >= plan.toHour) return;
    const shownDay = await requestOf(db, 'readonly', (s) => s.get('shownDay'));
    if (shownDay === today) return;
    const entry = plan.days.find((d) => d.day === today);
    if (!entry) return;
    await self.registration.showNotification(entry.title, {
      body: entry.body,
      tag: REMINDER_TAG,
      icon: new URL('pwa-192x192.png', self.registration.scope).href,
    });
    await requestOf(db, 'readwrite', (s) => s.put(today, 'shownDay'));
  } finally {
    db.close();
  }
}
