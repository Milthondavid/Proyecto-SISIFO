import type { RoutineBlock } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toISO(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISO(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function todayISO(): string {
  return toISO(new Date());
}

export function addDays(iso: string, days: number): string {
  const date = parseISO(iso);
  date.setDate(date.getDate() + days);
  return toISO(date);
}

export function daysBetween(from: string, to: string): number {
  const a = parseISO(from).getTime();
  const b = parseISO(to).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function monthLabel(key: string): string {
  return capitalize(
    new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' }).format(
      parseISO(`${key}-01`),
    ),
  );
}

export function shiftMonth(key: string, delta: number): string {
  const date = parseISO(`${key}-01`);
  date.setMonth(date.getMonth() + delta);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function daysInMonth(key: string): number {
  const date = parseISO(`${key}-01`);
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

export function monthOfIso(iso: string): string {
  return iso.slice(0, 7);
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatDateLong(iso: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(parseISO(iso));
}

export function formatDateFull(iso: string): string {
  return new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseISO(iso));
}

export function formatDateShort(iso: string): string {
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' }).format(
    parseISO(iso),
  );
}

export function formatMoney(value: number, currency = 'MXN'): string {
  const decimals = Number.isInteger(value) ? 0 : 2;
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Convierte texto escrito por una persona en un número.
 * Acepta "1,500", "1.500", "1500.50", "1.500,50" o "1,234.56".
 */
export function parseAmount(raw: string): number {
  const cleaned = raw.trim().replace(/[^\d.,-]/g, '');
  if (!cleaned) return NaN;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized = cleaned;

  if (lastComma >= 0 && lastDot >= 0) {
    const decimal = lastComma > lastDot ? ',' : '.';
    const thousands = decimal === ',' ? '.' : ',';
    normalized = cleaned.split(thousands).join('').replace(decimal, '.');
  } else if (lastComma >= 0 || lastDot >= 0) {
    const separator = lastComma >= 0 ? ',' : '.';
    const decimals = cleaned.length - cleaned.lastIndexOf(separator) - 1;
    const digits = cleaned.replace(/\D/g, '').length;
    const isThousands = decimals === 3 && digits > 3;
    normalized = isThousands
      ? cleaned.split(separator).join('')
      : cleaned.replace(separator, '.');
  }

  const value = Number(normalized);
  return Number.isFinite(value) ? value : NaN;
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat('es-MX', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('es-MX', {
    maximumFractionDigits: Number.isInteger(value) ? 0 : 1,
  }).format(value);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export function startOfWeek(iso: string): string {
  const date = parseISO(iso);
  const offset = (date.getDay() + 6) % 7; // lunes = 0
  date.setDate(date.getDate() - offset);
  return toISO(date);
}

export function weekDays(iso: string): string[] {
  const start = startOfWeek(iso);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

export interface GridCell {
  iso: string;
  inMonth: boolean;
}

/** Matriz de 6 semanas (lunes a domingo) que cubre el mes indicado. */
export function monthGrid(key: string): GridCell[][] {
  const first = parseISO(`${key}-01`);
  const offset = (first.getDay() + 6) % 7;
  const start = addDays(toISO(first), -offset);
  const weeks: GridCell[][] = [];
  for (let week = 0; week < 6; week += 1) {
    const days: GridCell[] = [];
    for (let day = 0; day < 7; day += 1) {
      const iso = addDays(start, week * 7 + day);
      days.push({ iso, inMonth: iso.startsWith(key) });
    }
    weeks.push(days);
  }
  return weeks;
}

export function greeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

export function currentBlock(date = new Date()): RoutineBlock {
  const hour = date.getHours();
  if (hour < 12) return 'manana';
  if (hour < 19) return 'tarde';
  return 'noche';
}

export function habitStreak(log: Record<string, boolean>, today = todayISO()): number {
  let cursor = today;
  if (!log[cursor]) cursor = addDays(today, -1);
  let streak = 0;
  while (log[cursor]) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function habitBestStreak(log: Record<string, boolean>): number {
  const days = Object.keys(log)
    .filter((day) => log[day])
    .sort();
  let best = 0;
  let run = 0;
  let previous: string | null = null;
  for (const day of days) {
    run = previous && daysBetween(previous, day) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return best;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function percent(value: number, total: number): number {
  if (total <= 0) return 0;
  return clamp(Math.round((value / total) * 100), 0, 100);
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Devuelve tinta clara u oscura según el brillo del color de fondo. */
export function inkOn(hex: string): string {
  const value = hex.replace('#', '');
  const normalized =
    value.length === 3
      ? value
          .split('')
          .map((char) => char + char)
          .join('')
      : value;
  const red = parseInt(normalized.slice(0, 2), 16);
  const green = parseInt(normalized.slice(2, 4), 16);
  const blue = parseInt(normalized.slice(4, 6), 16);
  const brightness = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;
  return brightness > 0.6 ? '#1c1c1a' : '#fbfbf9';
}

export const WEEKDAY_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
export const WEEKDAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export function sortByDateDesc<T extends { date: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function groupByDate<T extends { date: string }>(items: T[]): Array<[string, T[]]> {
  const groups = new Map<string, T[]>();
  for (const item of sortByDateDesc(items)) {
    const list = groups.get(item.date) ?? [];
    list.push(item);
    groups.set(item.date, list);
  }
  return Array.from(groups.entries());
}
