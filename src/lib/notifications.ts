import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import type { AppState } from './types';
import { creditPendingForCard } from './selectors';

const STORAGE_KEY = 'sisifo.local-notification-ids';
const CHANNEL_ID = 'sisifo-reminders';
const DAY_MS = 24 * 60 * 60 * 1000;

function isNative(): boolean {
  return Capacitor.isNativePlatform();
}

function notificationId(seed: string, index: number): number {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return 10000 + ((Math.abs(hash) + index) % 100000000);
}

function localDate(iso: string, hour: number): Date {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(year, month - 1, day, hour, 0, 0, 0);
  return date;
}

function addDays(iso: string, amount: number): string {
  const date = localDate(iso, 12);
  date.setDate(date.getDate() + amount);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function todayISO(): string {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

function readIds(): number[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is number => typeof id === 'number') : [];
  } catch {
    return [];
  }
}

export async function checkLocalNotificationPermission(): Promise<string> {
  if (!isNative()) return 'unsupported';
  const result = await LocalNotifications.checkPermissions();
  return result.display;
}

export async function requestLocalNotificationPermission(): Promise<string> {
  if (!isNative()) return 'unsupported';
  const permission = await LocalNotifications.requestPermissions();
  if (permission.display === 'granted') {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Avisos de Sísifo',
      description: 'Recordatorios de tarjetas, hábitos y rutinas.',
      importance: 4,
      vibration: true,
    });
  }
  return permission.display;
}

export async function syncLocalNotifications(state: AppState): Promise<void> {
  if (!isNative()) return;

  const previousIds = readIds();
  if (!state.settings.notificationsEnabled) {
    if (previousIds.length > 0) {
      await LocalNotifications.cancel({ notifications: previousIds.map((id) => ({ id })) });
    }
    window.localStorage.removeItem(STORAGE_KEY);
    return;
  }

  const permission = await checkLocalNotificationPermission();
  if (permission !== 'granted') return;

  if (previousIds.length > 0) {
    await LocalNotifications.cancel({ notifications: previousIds.map((id) => ({ id })) });
  }

  const now = Date.now();
  const today = todayISO();
  const notifications: LocalNotificationSchema[] = [];

  state.cards
    .filter((card) => card.type === 'credito' && card.reminderEnabled && card.creditDueDate)
    .forEach((card, index) => {
      const debt = creditPendingForCard(state.transactions, state.creditPayments, card.id);
      if (debt <= 0 || !card.creditDueDate) return;
      const reminderDate = addDays(card.creditDueDate, -(card.reminderDaysBefore ?? 3));
      const at = localDate(reminderDate, 9);
      if (at.getTime() <= now) return;
      notifications.push({
        id: notificationId(`credit-${card.id}-${card.creditDueDate}`, index),
        title: `Pago pendiente: ${card.name}`,
        body: `Tienes un pago pendiente antes del ${card.creditDueDate}.`,
        channelId: CHANNEL_ID,
        isExactNotification: false,
        schedule: { at, allowWhileIdle: true },
        extra: { route: '/tarjetas', kind: 'credit' },
      });
    });

  const pendingHabits = state.habits.filter((habit) => !habit.log[today]);
  if (pendingHabits.length > 0) {
    const at = localDate(today, 20);
    if (at.getTime() <= now) at.setTime(at.getTime() + DAY_MS);
    notifications.push({
      id: notificationId(`habits-${today}`, 1),
      title: 'Sísifo · Hábitos',
      body: `Aún tienes ${pendingHabits.length} hábito${pendingHabits.length === 1 ? '' : 's'} por revisar hoy.`,
      channelId: CHANNEL_ID,
      isExactNotification: false,
      schedule: { at, allowWhileIdle: true },
      extra: { route: '/habitos', kind: 'habit' },
    });
  }

  const pendingTasks = state.routines.flatMap((routine) => routine.tasks).filter((task) => !state.routineLog[today]?.[task.id]);
  if (pendingTasks.length > 0) {
    const at = localDate(today, 8);
    if (at.getTime() <= now) at.setTime(at.getTime() + DAY_MS);
    notifications.push({
      id: notificationId(`routines-${today}`, 2),
      title: 'Sísifo · Rutinas',
      body: `Tienes ${pendingTasks.length} tarea${pendingTasks.length === 1 ? '' : 's'} de rutina pendientes.`,
      channelId: CHANNEL_ID,
      isExactNotification: false,
      schedule: { at, allowWhileIdle: true },
      extra: { route: '/habitos', kind: 'routine' },
    });
  }

  if (notifications.length > 0) await LocalNotifications.schedule({ notifications });
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications.map((notification) => notification.id)));
}
