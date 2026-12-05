import type { TransactionType } from './types';

export interface CategoryDef {
  name: string;
  color: string;
  emoji: string;
}

export const EXPENSE_CATEGORIES: CategoryDef[] = [
  { name: 'Vivienda', color: '#3a3a37', emoji: '🏠' },
  { name: 'Comida', color: '#8c8c86', emoji: '🥑' },
  { name: 'Transporte', color: '#9e9e98', emoji: '🚌' },
  { name: 'Servicios', color: '#55554f', emoji: '💡' },
  { name: 'Salud', color: '#73736d', emoji: '💊' },
  { name: 'Ocio', color: '#262624', emoji: '🎬' },
  { name: 'Educación', color: '#a6a6a1', emoji: '📚' },
  { name: 'Compras', color: '#4a4a46', emoji: '🛍️' },
  { name: 'Ahorro', color: '#62625c', emoji: '🏦' },
  { name: 'Otros', color: '#85857f', emoji: '📦' },
];

export const INCOME_CATEGORIES: CategoryDef[] = [
  { name: 'Sueldo', color: '#73736d', emoji: '💼' },
  { name: 'Freelance', color: '#9e9e98', emoji: '💻' },
  { name: 'Ventas', color: '#8c8c86', emoji: '🏷️' },
  { name: 'Inversiones', color: '#55554f', emoji: '📈' },
  { name: 'Otros', color: '#85857f', emoji: '✨' },
];

export function categoriesFor(type: TransactionType): CategoryDef[] {
  return type === 'ingreso' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export function categoryMeta(name: string, type: TransactionType): CategoryDef {
  const list = categoriesFor(type);
  return (
    list.find((category) => category.name === name) ?? {
      name,
      color: '#85857f',
      emoji: type === 'ingreso' ? '✨' : '📦',
    }
  );
}

export const CURRENCIES = [
  { code: 'MXN', label: 'Peso mexicano (MXN)' },
  { code: 'USD', label: 'Dólar (USD)' },
  { code: 'EUR', label: 'Euro (EUR)' },
  { code: 'COP', label: 'Peso colombiano (COP)' },
  { code: 'ARS', label: 'Peso argentino (ARS)' },
  { code: 'CLP', label: 'Peso chileno (CLP)' },
  { code: 'PEN', label: 'Sol peruano (PEN)' },
];

export const GOAL_CATEGORIES = [
  'Dinero',
  'Salud',
  'Aprendizaje',
  'Carrera',
  'Viajes',
  'Personal',
];

export const GOAL_UNITS = [
  { value: 'pesos', label: 'Pesos / dinero' },
  { value: 'libros', label: 'Libros' },
  { value: 'km', label: 'Kilómetros' },
  { value: 'unidades', label: 'Unidades' },
  { value: 'dias', label: 'Días' },
];

export const HABIT_COLORS = [
  '#2b2b29',
  '#454542',
  '#5e5e5a',
  '#767672',
  '#8e8e89',
  '#a6a6a1',
  '#bebeb9',
  '#d4d4cf',
];

export const HABIT_EMOJIS = [
  '💧',
  '📖',
  '🧘',
  '🚶',
  '🏃',
  '💪',
  '🥗',
  '😴',
  '✍️',
  '☕',
  '🎧',
  '🧹',
  '💊',
  '🌱',
  '🙏',
  '📵',
];

export const GOAL_COLORS = ['#262624', '#4a4a46', '#6d6d68', '#8c8c86', '#a6a6a1', '#c2c2bd'];

export const ROUTINE_EMOJIS = ['🌅', '☀️', '🌙', '🧘', '💻', '🏋️', '📚', '🧹', '🍳', '🎯'];
