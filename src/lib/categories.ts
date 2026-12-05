import type { TransactionType } from './types';

export interface CategoryDef {
  name: string;
  color: string;
  emoji: string;
}

export const EXPENSE_CATEGORIES: CategoryDef[] = [
  { name: 'Vivienda', color: '#B5623C', emoji: '🏠' },
  { name: 'Comida', color: '#C9932E', emoji: '🥑' },
  { name: 'Transporte', color: '#2F7E8C', emoji: '🚌' },
  { name: 'Servicios', color: '#7A6BA8', emoji: '💡' },
  { name: 'Salud', color: '#4E7A5E', emoji: '💊' },
  { name: 'Ocio', color: '#D9562C', emoji: '🎬' },
  { name: 'Educación', color: '#5B7FB0', emoji: '📚' },
  { name: 'Compras', color: '#A64A6B', emoji: '🛍️' },
  { name: 'Ahorro', color: '#3F6B4F', emoji: '🏦' },
  { name: 'Otros', color: '#857A6C', emoji: '📦' },
];

export const INCOME_CATEGORIES: CategoryDef[] = [
  { name: 'Sueldo', color: '#4E7A5E', emoji: '💼' },
  { name: 'Freelance', color: '#2F7E8C', emoji: '💻' },
  { name: 'Ventas', color: '#C9932E', emoji: '🏷️' },
  { name: 'Inversiones', color: '#7A6BA8', emoji: '📈' },
  { name: 'Otros', color: '#857A6C', emoji: '✨' },
];

export function categoriesFor(type: TransactionType): CategoryDef[] {
  return type === 'ingreso' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export function categoryMeta(name: string, type: TransactionType): CategoryDef {
  const list = categoriesFor(type);
  return (
    list.find((category) => category.name === name) ?? {
      name,
      color: '#857A6C',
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
  '#4E7A5E',
  '#2F7E8C',
  '#C9932E',
  '#D9562C',
  '#7A6BA8',
  '#A64A6B',
  '#5B7FB0',
  '#857A6C',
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

export const GOAL_COLORS = ['#D9562C', '#4E7A5E', '#C9932E', '#2F7E8C', '#7A6BA8', '#A64A6B'];

export const ROUTINE_EMOJIS = ['🌅', '☀️', '🌙', '🧘', '💻', '🏋️', '📚', '🧹', '🍳', '🎯'];
