import type { AppState } from './types';
import { createSeedState } from './seed';
import { debitNetForCard, roundMoney } from './ledger';

const STORAGE_KEY = 'miplan.v1';

function isState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Partial<AppState>;
  return (
    state.version === 1 &&
    Array.isArray(state.transactions) &&
    Array.isArray(state.habits) &&
    Array.isArray(state.routines) &&
    Array.isArray(state.goals) &&
    typeof state.settings === 'object'
  );
}

/** Completa y limpia los campos introducidos después de la primera versión. */
export function normalizeState(state: AppState): AppState {
  return {
    ...state,
    settings: {
      ...state.settings,
      notificationsEnabled: state.settings.notificationsEnabled === true,
    },
    habits: state.habits.map((habit) => ({
      ...habit,
      block:
        habit.block === 'tarde' || habit.block === 'noche' || habit.block === 'manana'
          ? habit.block
          : 'manana',
    })),
    transactions: state.transactions.map((transaction) => ({
      ...transaction,
      paymentMethod:
        transaction.paymentMethod === 'efectivo' ||
        transaction.paymentMethod === 'debito' ||
        transaction.paymentMethod === 'credito'
          ? transaction.paymentMethod
          : undefined,
      cardId: typeof transaction.cardId === 'string' ? transaction.cardId : undefined,
    })),
    creditPayments: Array.isArray(state.creditPayments)
      ? state.creditPayments.map((payment) => ({
          ...payment,
          sourceMethod: payment.sourceMethod === 'debito' ? 'debito' : 'efectivo',
          sourceCardId: typeof payment.sourceCardId === 'string' ? payment.sourceCardId : undefined,
        }))
      : [],
    cards: state.cards.map((card) => {
      const openingAmount = card.type === 'debito'
        ? typeof card.openingAmount === 'number'
          ? roundMoney(card.openingAmount)
          : roundMoney(card.amount - debitNetForCard(state.transactions, state.creditPayments ?? [], card.id))
        : undefined;
      const amount = card.type === 'debito' && openingAmount !== undefined
        ? roundMoney(openingAmount + debitNetForCard(state.transactions, state.creditPayments ?? [], card.id))
        : card.amount;
      return {
        ...card,
        amount,
        openingAmount,
        creditDueDate: typeof card.creditDueDate === 'string' ? card.creditDueDate : undefined,
        reminderEnabled: card.reminderEnabled === true,
        reminderDaysBefore:
          typeof card.reminderDaysBefore === 'number' && card.reminderDaysBefore >= 0
            ? Math.round(card.reminderDaysBefore)
            : 3,
      };
    }),
  };
}

export function loadState(): AppState {
  if (typeof window === 'undefined') return createSeedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed: unknown = JSON.parse(raw);
    if (!isState(parsed)) return createSeedState();
    return normalizeState({
      ...parsed,
      demo: parsed.demo === true,
      budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
      creditPayments: Array.isArray(parsed.creditPayments) ? parsed.creditPayments : [],
      cards: Array.isArray(parsed.cards) ? parsed.cards : [],
      schoolTasks: Array.isArray(parsed.schoolTasks) ? parsed.schoolTasks : [],
      routineLog: parsed.routineLog && typeof parsed.routineLog === 'object' ? parsed.routineLog : {},
    });
  } catch {
    return createSeedState();
  }
}

export function saveState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error('No se pudo guardar la información local', error);
  }
}

export { STORAGE_KEY };
