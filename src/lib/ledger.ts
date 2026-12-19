import type { CreditPayment, PaymentCard, Transaction } from './types';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function debitNetForCard(
  transactions: Transaction[],
  payments: CreditPayment[],
  cardId: string,
): number {
  const transactionNet = transactions.reduce((sum, transaction) => {
    if (transaction.paymentMethod !== 'debito' || transaction.cardId !== cardId) return sum;
    return sum + (transaction.type === 'ingreso' ? transaction.amount : -transaction.amount);
  }, 0);
  const paymentNet = payments.reduce((sum, payment) => {
    if (payment.sourceMethod !== 'debito' || payment.sourceCardId !== cardId) return sum;
    return sum - payment.amount;
  }, 0);
  return roundMoney(transactionNet + paymentNet);
}

export function openingBalanceForCard(
  card: PaymentCard,
  transactions: Transaction[],
  payments: CreditPayment[],
): number {
  if (card.type !== 'debito') return card.amount;
  return card.openingAmount ?? roundMoney(card.amount - debitNetForCard(transactions, payments, card.id));
}

/** Recalcula únicamente saldos de débito; el límite de crédito no se modifica. */
export function reconcileDebitBalances(
  cards: PaymentCard[],
  transactions: Transaction[],
  payments: CreditPayment[],
): PaymentCard[] {
  return cards.map((card) => {
    if (card.type !== 'debito') return card;
    const openingAmount = openingBalanceForCard(card, transactions, payments);
    return {
      ...card,
      openingAmount,
      amount: roundMoney(openingAmount + debitNetForCard(transactions, payments, card.id)),
    };
  });
}

export { roundMoney };
