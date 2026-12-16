import type { AppState, CreditPayment, Goal, Transaction } from './types';
import { categoryMeta } from './categories';
import { clamp, monthKey, monthLabel, parseISO, shiftMonth } from './utils';

export function transactionsInMonth(
  transactions: Transaction[],
  key: string,
): Transaction[] {
  return transactions.filter((transaction) => transaction.date.startsWith(key));
}

/** Total de gastos de crédito todavía asociados a una tarjeta. */
export function creditUsedForCard(
  transactions: Transaction[],
  cardId: string,
  excludeTransactionId?: string,
): number {
  return transactions
    .filter(
      (transaction) =>
        transaction.id !== excludeTransactionId &&
        transaction.type === 'gasto' &&
        transaction.paymentMethod === 'credito' &&
        transaction.cardId === cardId,
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);
}

export function creditPaymentsForCard(payments: CreditPayment[], cardId: string): number {
  return payments
    .filter((payment) => payment.cardId === cardId)
    .reduce((sum, payment) => sum + payment.amount, 0);
}

export function creditIncomeForCard(
  transactions: Transaction[],
  cardId: string,
  excludeTransactionId?: string,
): number {
  return transactions
    .filter(
      (transaction) =>
        transaction.id !== excludeTransactionId &&
        transaction.type === 'ingreso' &&
        transaction.paymentMethod === 'credito' &&
        transaction.cardId === cardId,
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);
}

export function creditPendingForCard(
  transactions: Transaction[],
  payments: CreditPayment[],
  cardId: string,
  excludeTransactionId?: string,
): number {
  return Math.max(
    creditUsedForCard(transactions, cardId, excludeTransactionId) -
      creditPaymentsForCard(payments, cardId) -
      creditIncomeForCard(transactions, cardId, excludeTransactionId),
    0,
  );
}

export interface MonthTotals {
  income: number;
  expense: number;
  balance: number;
  savingsRate: number;
}

export function monthTotals(transactions: Transaction[], key: string): MonthTotals {
  let income = 0;
  let expense = 0;
  for (const transaction of transactionsInMonth(transactions, key)) {
    if (transaction.type === 'ingreso') income += transaction.amount;
    else expense += transaction.amount;
  }
  return {
    income,
    expense,
    balance: income - expense,
    savingsRate: income > 0 ? Math.round(((income - expense) / income) * 100) : 0,
  };
}

export interface CategoryTotal {
  name: string;
  value: number;
  color: string;
}

const CHART_COLORS = ['#59636b', '#897465', '#6c7d72', '#756b83', '#7b7a68', '#4f5967'];

export function expensesByCategory(
  transactions: Transaction[],
  key: string,
): CategoryTotal[] {
  const totals = new Map<string, number>();
  for (const transaction of transactionsInMonth(transactions, key)) {
    if (transaction.type !== 'gasto') continue;
    totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount);
  }
  const list: CategoryTotal[] = Array.from(totals.entries())
    .map(([name, value], index) => ({ name, value, color: CHART_COLORS[index % CHART_COLORS.length] }))
    .sort((a, b) => b.value - a.value);

  if (list.length > 6) {
    const rest = list.slice(5).reduce((sum, item) => sum + item.value, 0);
    return [...list.slice(0, 5), { name: 'Otras', value: rest, color: '#a8a8a2' }];
  }
  return list;
}

export function lastMonths(todayKey: string, count = 6): string[] {
  return Array.from({ length: count }, (_, index) => shiftMonth(todayKey, index - count + 1));
}

export function monthShortLabel(key: string): string {
  const label = new Intl.DateTimeFormat('es-MX', { month: 'short' }).format(
    parseISO(`${key}-01`),
  );
  return label.replace('.', '');
}

export interface MonthSeriesItem {
  label: string;
  income: number;
  expense: number;
}

export function monthlySeries(
  transactions: Transaction[],
  todayKey: string,
  count = 6,
): MonthSeriesItem[] {
  return lastMonths(todayKey, count).map((key) => {
    const totals = monthTotals(transactions, key);
    return { label: monthShortLabel(key), income: totals.income, expense: totals.expense };
  });
}

export interface BudgetRow {
  category: string;
  budget: number;
  spent: number;
  remaining: number;
  pct: number;
  over: boolean;
  color: string;
  emoji: string;
}

export function budgetRows(state: AppState, key: string): BudgetRow[] {
  const monthTransactions = transactionsInMonth(state.transactions, key);
  return state.budgets
    .map((budget) => {
      const spent = monthTransactions
        .filter(
          (transaction) =>
            transaction.type === 'gasto' && transaction.category === budget.category,
        )
        .reduce((sum, transaction) => sum + transaction.amount, 0);
      const meta = categoryMeta(budget.category, 'gasto');
      return {
        category: budget.category,
        budget: budget.amount,
        spent,
        remaining: budget.amount - spent,
        pct: budget.amount > 0 ? Math.round((spent / budget.amount) * 100) : 0,
        over: spent > budget.amount,
        color: meta.color,
        emoji: meta.emoji,
      };
    })
    .sort((a, b) => b.pct - a.pct);
}

export function goalPercent(goal: Goal): number {
  if (goal.target <= 0) return 0;
  return clamp(Math.round((goal.current / goal.target) * 100), 0, 100);
}

export function averageGoalProgress(goals: Goal[]): number {
  const active = goals.filter((goal) => !goal.completedAt);
  if (active.length === 0) return 0;
  return Math.round(active.reduce((sum, goal) => sum + goalPercent(goal), 0) / active.length);
}

export function routineStats(state: AppState, date: string) {
  const tasks = state.routines.flatMap((routine) => routine.tasks);
  const checks = state.routineLog[date] ?? {};
  const done = tasks.filter((task) => checks[task.id]).length;
  return {
    total: tasks.length,
    done,
    pct: tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0,
  };
}

export function currentMonthLabel(key: string): string {
  return monthLabel(key);
}

export function monthOptionsFor(transactions: Transaction[]): string[] {
  const keys = new Set(transactions.map((transaction) => monthKey(transaction.date)));
  keys.add(monthKey(new Date().toISOString().slice(0, 10)));
  return Array.from(keys).sort().reverse();
}
