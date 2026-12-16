import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Pencil,
  PiggyBank,
  Plus,
  Receipt,
  Search,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/layout/AppShell';
import { BarChart, Donut } from '../components/charts/Charts';
import {
  Button,
  Card,
  CardHead,
  EmptyState,
  IconButton,
  Pill,
  ProgressBar,
  Segmented,
  StatCard,
} from '../components/ui/primitives';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import {
  budgetRows,
  creditPendingForCard,
  expensesByCategory,
  monthTotals,
  monthlySeries,
} from '../lib/selectors';
import {
  EXPENSE_CATEGORIES,
  categoriesFor,
  categoryMeta,
} from '../lib/categories';
import type { PaymentCard, PaymentMethod, Transaction, TransactionType } from '../lib/types';
import {
  capitalize,
  formatDateFull,
  formatMoney,
  groupByDate,
  monthKey,
  monthLabel,
  parseAmount,
  shiftMonth,
  todayISO,
} from '../lib/utils';

type TypeFilter = 'todos' | 'ingreso' | 'gasto';

function TransactionForm({
  initial,
  defaultType = 'gasto',
  defaultDate = todayISO(),
  cards,
  transactions,
  creditPayments,
  currency,
  onSubmit,
}: {
  initial: Transaction | null;
  defaultType?: TransactionType;
  defaultDate?: string;
  cards: PaymentCard[];
  transactions: Transaction[];
  creditPayments: Parameters<typeof creditPendingForCard>[1];
  currency: string;
  onSubmit: (input: Omit<Transaction, 'id'>) => void;
}) {
  const [type, setType] = useState<TransactionType>(initial?.type ?? defaultType);
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [category, setCategory] = useState(
    initial?.category ?? categoriesFor(initial?.type ?? defaultType)[0].name,
  );
  const [date, setDate] = useState(initial?.date ?? defaultDate);
  const [note, setNote] = useState(initial?.note ?? '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initial?.paymentMethod ?? 'efectivo',
  );
  const [cardId, setCardId] = useState(initial?.cardId ?? '');
  const [error, setError] = useState('');

  const categories = categoriesFor(type);
  const cardOptions = paymentMethod === 'efectivo'
    ? []
    : cards.filter((card) => card.type === paymentMethod);
  const selectedCard = cards.find((card) => card.id === cardId);
  const creditUsed = selectedCard?.type === 'credito'
    ? creditPendingForCard(transactions, creditPayments, selectedCard.id, initial?.id)
    : 0;
  const originalDebitDelta = initial?.paymentMethod === 'debito' && initial.cardId === cardId
    ? initial.type === 'ingreso' ? initial.amount : -initial.amount
    : 0;
  const debitAvailable = selectedCard?.type === 'debito'
    ? selectedCard.amount - originalDebitDelta
    : 0;
  const previewAmount = parseAmount(amount);
  const safePreviewAmount = Number.isFinite(previewAmount) && previewAmount > 0 ? previewAmount : 0;

  const changeType = (next: TransactionType) => {
    setType(next);
    const options = categoriesFor(next);
    if (!options.some((option) => option.name === category)) {
      setCategory(options[0].name);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const value = parseAmount(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError('Escribe un monto mayor a cero.');
      return;
    }
    if (!date) {
      setError('Elige una fecha para el movimiento.');
      return;
    }
    if (paymentMethod !== 'efectivo') {
      if (!selectedCard || selectedCard.type !== paymentMethod) {
        setError(type === 'ingreso' ? 'Elige la tarjeta donde recibiste este ingreso.' : 'Elige la tarjeta con la que hiciste este gasto.');
        return;
      }
      if (type === 'gasto' && paymentMethod === 'debito' && value > debitAvailable) {
        setError(`El gasto supera el saldo disponible de ${selectedCard.name}.`);
        return;
      }
      if (type === 'gasto' && paymentMethod === 'credito' && value > selectedCard.amount - creditUsed) {
        setError(`El gasto supera el crédito disponible de ${selectedCard.name}.`);
        return;
      }
    }
    setError('');
    onSubmit({
      type,
      amount: Math.round(value * 100) / 100,
      category,
      date,
      note: note.trim(),
      paymentMethod,
      cardId: paymentMethod !== 'efectivo' ? cardId : undefined,
    });
  };

  return (
    <form id="transaction-form" className="form" onSubmit={handleSubmit}>
      <Segmented
        ariaLabel="Tipo de movimiento"
        value={type}
        onChange={changeType}
        options={[
          { value: 'gasto', label: 'Gasto' },
          { value: 'ingreso', label: 'Ingreso' },
        ]}
      />
      <label className="field">
        <span className="field__label">Monto</span>
        <div className="money-input">
          <span>$</span>
          <input
            className="input"
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0.00"
            autoFocus
          />
        </div>
      </label>
      <div className="form-grid">
        <label className="field">
          <span className="field__label">Categoría</span>
          <select
            className="input"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {categories.map((option) => (
              <option key={option.name} value={option.name}>
                {option.emoji} {option.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Fecha</span>
          <input
            className="input"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
      </div>
      <>
          <label className="field">
            <span className="field__label">{type === 'ingreso' ? 'Dónde recibiste el ingreso' : 'Forma de pago'}</span>
            <Segmented
              ariaLabel={type === 'ingreso' ? 'Dónde se recibió el ingreso' : 'Forma de pago del gasto'}
              value={paymentMethod}
              onChange={(next) => {
                setPaymentMethod(next);
                if (
                  next === 'efectivo' ||
                  !cards.some((card) => card.id === cardId && card.type === next)
                ) {
                  setCardId('');
                }
              }}
              options={[
                { value: 'efectivo', label: 'Efectivo' },
                { value: 'debito', label: 'Débito' },
                { value: 'credito', label: 'Crédito' },
              ]}
            />
          </label>
          {paymentMethod !== 'efectivo' ? (
            <label className="field">
                <span className="field__label">{type === 'ingreso' ? 'Tarjeta donde recibiste el ingreso' : 'Tarjeta utilizada'}</span>
              <select
                className="input"
                value={cardId}
                onChange={(event) => setCardId(event.target.value)}
              >
                <option value="">Selecciona una tarjeta</option>
                {cardOptions.map((card) => (
                  <option key={card.id} value={card.id}>
                    {card.name} · {card.bank}
                  </option>
                ))}
              </select>
              <small className="field__hint">
                {selectedCard
                  ? type === 'ingreso' && paymentMethod === 'credito'
                    ? 'Este ingreso se aplicará como pago a la deuda de la tarjeta.'
                    : paymentMethod === 'debito'
                      ? `Disponible después: ${formatMoney(Math.max(debitAvailable + (type === 'ingreso' ? safePreviewAmount : -safePreviewAmount), 0), currency)}`
                      : `Deuda registrada: ${formatMoney(creditUsed, currency)} · Disponible: ${formatMoney(Math.max(selectedCard.amount - creditUsed, 0), currency)}`
                  : cardOptions.length === 0
                    ? 'Primero agrega una tarjeta de este tipo en Tarjetas.'
                    : 'Elige la tarjeta que utilizaste para reflejar el movimiento.'}
              </small>
            </label>
          ) : null}
        </>
      <label className="field">
        <span className="field__label">Concepto</span>
        <input
          className="input"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder={type === 'gasto' ? 'Ej. Súper de la semana' : 'Ej. Pago de proyecto'}
          maxLength={80}
        />
      </label>
      {error ? <p className="form-error">{error}</p> : null}
    </form>
  );
}

function BudgetModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, setBudget, removeBudget } = useApp();
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    const next: Record<string, string> = {};
    for (const category of EXPENSE_CATEGORIES) {
      const budget = state.budgets.find((item) => item.category === category.name);
      next[category.name] = budget ? String(budget.amount) : '';
    }
    setValues(next);
  }, [open, state.budgets]);

  const total = EXPENSE_CATEGORIES.reduce((sum, category) => {
    const value = Number(values[category.name] ?? '');
    return sum + (Number.isFinite(value) && value > 0 ? value : 0);
  }, 0);

  const handleSave = () => {
    for (const category of EXPENSE_CATEGORIES) {
      const raw = (values[category.name] ?? '').trim();
      const value = parseAmount(raw);
      if (!raw || !Number.isFinite(value) || value <= 0) removeBudget(category.name);
      else setBudget(category.name, Math.round(value));
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow="Plan mensual"
      title="Presupuestos por categoría"
      size="lg"
      footer={
        <>
          <span className="modal__total">Total asignado {formatMoney(total, state.settings.currency)}</span>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleSave}>Guardar presupuestos</Button>
        </>
      }
    >
      <p className="modal__intro">
        Define cuánto quieres gastar como máximo cada mes en cada categoría. Deja el campo vacío
        para quitar el límite.
      </p>
      <div className="budget-form">
        {EXPENSE_CATEGORIES.map((category) => (
          <label className="budget-form__row" key={category.name}>
            <span className="budget-form__emoji" style={{ background: `${category.color}1c` }}>
              {category.emoji}
            </span>
            <span className="budget-form__name">{category.name}</span>
            <span className="money-input money-input--sm">
              <span>$</span>
              <input
                className="input"
                inputMode="numeric"
                placeholder="Sin límite"
                value={values[category.name] ?? ''}
                onChange={(event) =>
                  setValues((prev) => ({ ...prev, [category.name]: event.target.value }))
                }
              />
            </span>
          </label>
        ))}
      </div>
    </Modal>
  );
}

export function Finance() {
  const { state, addTransaction, updateTransaction, deleteTransaction } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = todayISO();
  const currentMonth = monthKey(today);
  const [month, setMonth] = useState(currentMonth);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('todos');
  const [categoryFilter, setCategoryFilter] = useState('todas');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Transaction | null>(null);

  useEffect(() => {
    if (searchParams.get('nuevo') !== '1') return;
    setEditing(null);
    setFormOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('nuevo');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    setCategoryFilter('todas');
  }, [month]);

  const currency = state.settings.currency;
  const totals = monthTotals(state.transactions, month);
  const series = monthlySeries(state.transactions, currentMonth);
  const donutData = expensesByCategory(state.transactions, month);
  const budgets = budgetRows(state, month);
  const budgetTotal = budgets.reduce((sum, row) => sum + row.budget, 0);
  const budgetSpent = budgets.reduce((sum, row) => sum + row.spent, 0);

  const monthTransactions = useMemo(
    () => state.transactions.filter((transaction) => transaction.date.startsWith(month)),
    [state.transactions, month],
  );

  const debitExpenses = useMemo(
    () => monthTransactions
      .filter((transaction) => transaction.type === 'gasto' && transaction.paymentMethod === 'debito')
      .reduce((sum, transaction) => sum + transaction.amount, 0),
    [monthTransactions],
  );
  const creditExpenses = useMemo(
    () => monthTransactions
      .filter((transaction) => transaction.type === 'gasto' && transaction.paymentMethod === 'credito')
      .reduce((sum, transaction) => sum + transaction.amount, 0),
    [monthTransactions],
  );
  const pendingCredit = useMemo(
    () => state.cards
      .filter((card) => card.type === 'credito')
      .reduce((sum, card) => sum + creditPendingForCard(state.transactions, state.creditPayments, card.id), 0),
    [state.cards, state.transactions, state.creditPayments],
  );

  const categoriesInMonth = useMemo(
    () => Array.from(new Set(monthTransactions.map((transaction) => transaction.category))).sort(),
    [monthTransactions],
  );

  const filtered = useMemo(
    () =>
      monthTransactions.filter((transaction) => {
        if (typeFilter !== 'todos' && transaction.type !== typeFilter) return false;
        if (categoryFilter !== 'todas' && transaction.category !== categoryFilter) return false;
        if (search.trim()) {
          const term = search.trim().toLowerCase();
          const haystack = `${transaction.note} ${transaction.category}`.toLowerCase();
          if (!haystack.includes(term)) return false;
        }
        return true;
      }),
    [monthTransactions, typeFilter, categoryFilter, search],
  );

  const groups = groupByDate(filtered);
  const isCurrent = month === currentMonth;

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  return (
    <>
      <PageHeader
        eyebrow="Finanzas"
        title="Tu dinero, con claridad"
        subtitle="Cada movimiento registrado es una decisión que puedes revisar después."
        actions={
          <Button onClick={openNew}>
            <Plus size={16} /> Registrar movimiento
          </Button>
        }
      />

      <div className="month-bar">
        <div className="month-nav">
          <IconButton label="Mes anterior" onClick={() => setMonth(shiftMonth(month, -1))}>
            <ChevronLeft size={18} />
          </IconButton>
          <strong>{monthLabel(month)}</strong>
          <IconButton
            label="Mes siguiente"
            onClick={() => setMonth(shiftMonth(month, 1))}
            disabled={isCurrent}
          >
            <ChevronRight size={18} />
          </IconButton>
          {!isCurrent ? (
            <Button variant="ghost" size="sm" onClick={() => setMonth(currentMonth)}>
              Hoy
            </Button>
          ) : null}
        </div>
        <Pill tone={totals.balance >= 0 ? 'sage' : 'wine'}>
          {totals.balance >= 0 ? 'Balance positivo' : 'Gastaste más de lo que ingresó'}
        </Pill>
      </div>

      <div className="grid grid--4">
        <StatCard
          label="Ingresos"
          value={formatMoney(totals.income, currency)}
          hint={
            <span className="stat__hint--up">
              <ArrowUpRight size={13} /> {monthTransactions.filter((t) => t.type === 'ingreso').length}{' '}
              movimientos
            </span>
          }
          icon={<ArrowUpRight size={18} />}
          tone="sage"
        />
        <StatCard
          label="Gastos"
          value={formatMoney(totals.expense, currency)}
          hint={
            <span className="stat__hint--down">
              <ArrowDownRight size={13} /> {monthTransactions.filter((t) => t.type === 'gasto').length}{' '}
              movimientos
            </span>
          }
          icon={<ArrowDownRight size={18} />}
          tone="terra"
          delay={60}
        />
        <StatCard
          label="Balance"
          value={formatMoney(totals.balance, currency)}
          hint={isCurrent ? 'Del mes en curso' : monthLabel(month)}
          icon={<Wallet size={18} />}
          tone={totals.balance >= 0 ? 'neutral' : 'terra'}
          delay={120}
        />
        <StatCard
          label="Tasa de ahorro"
          value={`${totals.savingsRate}%`}
          hint={
            <ProgressBar
              value={Math.max(totals.savingsRate, 0)}
              color={totals.savingsRate >= 0 ? 'var(--sage)' : 'var(--wine)'}
              height={6}
            />
          }
          icon={<PiggyBank size={18} />}
          tone="ocher"
          delay={180}
        />
      </div>

      <Card className="rise payment-summary-card">
        <CardHead
          title="Gastos por forma de pago"
          subtitle={`Resumen de ${monthLabel(month)}`}
          action={<CreditCard size={18} className="card__icon" />}
        />
        <div className="payment-summary">
          <div className="payment-summary__item">
            <span>Débito</span>
            <strong>{formatMoney(debitExpenses, currency)}</strong>
          </div>
          <div className="payment-summary__item">
            <span>Crédito</span>
            <strong>{formatMoney(creditExpenses, currency)}</strong>
          </div>
          <div className="payment-summary__item payment-summary__item--total">
            <span>Total de gastos</span>
            <strong>{formatMoney(totals.expense, currency)}</strong>
          </div>
          <div className="payment-summary__item payment-summary__item--pending">
            <span>Pendiente en crédito</span>
            <strong>{formatMoney(pendingCredit, currency)}</strong>
          </div>
        </div>
        <p className="payment-summary__note">
          Los movimientos antiguos sin forma de pago se mantienen en el total, pero aparecen como gastos no clasificados.
        </p>
      </Card>

      <div className="finance-charts">
        <Card className="rise">
          <CardHead
            title="Ingresos vs. gastos"
            subtitle="Últimos 6 meses"
            action={<TrendingUp size={18} className="card__icon" />}
          />
          <BarChart data={series} currency={currency} />
        </Card>
        <Card className="rise" style={{ animationDelay: '70ms' }}>
          <CardHead title="Gasto por categoría" subtitle={monthLabel(month)} />
          {donutData.length === 0 ? (
            <EmptyState
              icon={<Receipt size={22} />}
              title="Sin gastos este mes"
              text="Cuando registres gastos verás aquí cómo se reparte tu dinero."
            />
          ) : (
            <Donut data={donutData} currency={currency} />
          )}
        </Card>
      </div>

      <Card className="rise budget-card">
        <CardHead
          title="Presupuestos del mes"
          subtitle={
            budgetTotal > 0
              ? `${formatMoney(budgetSpent, currency)} gastados de ${formatMoney(budgetTotal, currency)}`
              : 'Aún no defines límites por categoría'
          }
          action={
            <Button variant="secondary" size="sm" onClick={() => setBudgetOpen(true)}>
              <SlidersHorizontal size={15} /> Ajustar
            </Button>
          }
        />
        {budgets.length === 0 ? (
          <EmptyState
            icon={<PiggyBank size={22} />}
            title="Ponle un techo a tus gastos"
            text="Asigna un monto mensual a tus categorías y mira cuánto te queda disponible."
            action={
              <Button size="sm" onClick={() => setBudgetOpen(true)}>
                Crear presupuestos
              </Button>
            }
          />
        ) : (
          <>
            <div className="budget-summary">
              <span>
                Asignado <strong>{formatMoney(budgetTotal, currency)}</strong>
              </span>
              <span>
                Gastado <strong>{formatMoney(budgetSpent, currency)}</strong>
              </span>
              <span>
                Disponible{' '}
                <strong className={budgetTotal - budgetSpent < 0 ? 'is-negative' : ''}>
                  {formatMoney(budgetTotal - budgetSpent, currency)}
                </strong>
              </span>
            </div>
            <div className="budget-grid">
              {budgets.map((row) => (
                <div className="budget-item" key={row.category}>
                  <div className="budget-item__head">
                    <span className="budget-item__emoji" style={{ background: `${row.color}1c` }}>
                      {row.emoji}
                    </span>
                    <strong>{row.category}</strong>
                    <span className={`budget-item__pct${row.over ? ' is-over' : ''}`}>
                      {row.pct}%
                    </span>
                  </div>
                  <ProgressBar
                    value={Math.min(row.pct, 100)}
                    color={row.over ? 'var(--wine)' : row.color}
                    height={7}
                  />
                  <div className="budget-item__foot">
                    <span>
                      {formatMoney(row.spent, currency)} de {formatMoney(row.budget, currency)}
                    </span>
                    <span className={row.over ? 'is-negative' : ''}>
                      {row.over
                        ? `${formatMoney(Math.abs(row.remaining), currency)} de más`
                        : `${formatMoney(row.remaining, currency)} libres`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>

      <Card className="rise">
        <CardHead
          title="Movimientos"
          subtitle={`${filtered.length} ${filtered.length === 1 ? 'movimiento' : 'movimientos'} · ${monthLabel(month)}`}
          action={
            <Button variant="secondary" size="sm" onClick={openNew}>
              <Plus size={15} /> Nuevo
            </Button>
          }
        />
        <div className="filters">
          <Segmented
            ariaLabel="Filtrar por tipo"
            value={typeFilter}
            onChange={setTypeFilter}
            options={[
              { value: 'todos', label: 'Todos' },
              { value: 'ingreso', label: 'Ingresos' },
              { value: 'gasto', label: 'Gastos' },
            ]}
          />
          <select
            className="input input--sm"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filtrar por categoría"
          >
            <option value="todas">Todas las categorías</option>
            {categoriesInMonth.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <label className="search">
            <Search size={15} />
            <input
              className="input input--sm"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar concepto…"
              aria-label="Buscar movimientos"
            />
          </label>
        </div>

        {groups.length === 0 ? (
          <EmptyState
            icon={<Receipt size={22} />}
            title="Nada por aquí"
            text={
              monthTransactions.length === 0
                ? 'Este mes todavía no tiene movimientos. Registra el primero.'
                : 'No hay movimientos que coincidan con tus filtros.'
            }
            action={
              <Button size="sm" onClick={openNew}>
                Registrar movimiento
              </Button>
            }
          />
        ) : (
          <div className="tx-groups">
            {groups.map(([date, items]) => {
              const dayNet = items.reduce(
                (sum, item) => sum + (item.type === 'ingreso' ? item.amount : -item.amount),
                0,
              );
              return (
                <div className="tx-group" key={date}>
                  <div className="tx-group__head">
                    <span>{capitalize(formatDateFull(date))}</span>
                    <span className={dayNet >= 0 ? 'is-positive' : 'is-negative'}>
                      {dayNet >= 0 ? '+' : '−'}
                      {formatMoney(Math.abs(dayNet), currency)}
                    </span>
                  </div>
                  <ul className="tx-list">
                    {items.map((transaction) => {
                      const meta = categoryMeta(transaction.category, transaction.type);
                      const card = transaction.cardId
                        ? state.cards.find((item) => item.id === transaction.cardId)
                        : undefined;
                      const paymentLabel = transaction.paymentMethod === 'debito'
                        ? 'Débito'
                        : transaction.paymentMethod === 'credito'
                          ? 'Crédito'
                          : transaction.paymentMethod === 'efectivo'
                            ? 'Efectivo'
                            : '';
                      return (
                        <li className="tx-row" key={transaction.id}>
                          <span
                            className="tx-row__icon"
                            style={{ background: `${meta.color}1c` }}
                          >
                            {meta.emoji}
                          </span>
                          <div className="tx-row__text">
                            <strong>{transaction.note || meta.name}</strong>
                            <small>
                              {meta.name}
                              {paymentLabel ? ` · ${paymentLabel}` : ''}
                              {card ? ` · ${card.name}` : ''}
                            </small>
                          </div>
                          <span className={`tx-row__amount tx-row__amount--${transaction.type}`}>
                            {transaction.type === 'ingreso' ? '+' : '−'}
                            {formatMoney(transaction.amount, currency)}
                          </span>
                          <div className="tx-row__actions">
                            <IconButton
                              label="Editar movimiento"
                              onClick={() => {
                                setEditing(transaction);
                                setFormOpen(true);
                              }}
                            >
                              <Pencil size={15} />
                            </IconButton>
                            <IconButton
                              label="Eliminar movimiento"
                              tone="danger"
                              onClick={() => setToDelete(transaction)}
                            >
                              <Trash2 size={15} />
                            </IconButton>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        eyebrow={editing ? 'Editar' : 'Nuevo'}
        title={editing ? 'Editar movimiento' : 'Registrar movimiento'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="transaction-form">
              {editing ? 'Guardar cambios' : 'Registrar'}
            </Button>
          </>
        }
      >
        <TransactionForm
          key={editing?.id ?? 'nuevo'}
          initial={editing}
          defaultDate={month === currentMonth ? today : `${month}-01`}
          cards={state.cards}
          transactions={state.transactions}
          creditPayments={state.creditPayments}
          currency={currency}
          onSubmit={(input) => {
            if (editing) updateTransaction(editing.id, input);
            else addTransaction(input);
            setFormOpen(false);
          }}
        />
      </Modal>

      <BudgetModal open={budgetOpen} onClose={() => setBudgetOpen(false)} />

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title="Eliminar movimiento"
        text={
          toDelete
            ? `Se eliminará “${toDelete.note || toDelete.category}” por ${formatMoney(toDelete.amount, currency)}. Esta acción no se puede deshacer.`
            : ''
        }
        onConfirm={() => {
          if (toDelete) deleteTransaction(toDelete.id);
        }}
      />
    </>
  );
}
