import { useEffect, useMemo, useRef, useState, type Dispatch, type FormEvent, type SetStateAction, type TouchEvent } from 'react';
import { Bell, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CreditCard, Pencil, Plus, ShieldCheck, Trash2, WalletCards } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/layout/AppShell';
import { Button, Card, CardHead, EmptyState, IconButton, Pill, Segmented } from '../components/ui/primitives';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { creditIncomeForCard, creditPaymentsForCard, creditPendingForCard, creditUsedForCard } from '../lib/selectors';
import type { CardType, CreditPaymentSource, PaymentCard } from '../lib/types';
import { addDays, formatDateFull, formatMoney, parseAmount, todayISO } from '../lib/utils';

function CardForm({
  initial,
  onSubmit,
}: {
  initial: PaymentCard | null;
  onSubmit: (input: Omit<PaymentCard, 'id'>) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [bank, setBank] = useState(initial?.bank ?? '');
  const [type, setType] = useState<CardType>(initial?.type ?? 'debito');
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [creditDueDate, setCreditDueDate] = useState(initial?.creditDueDate ?? '');
  const [reminderEnabled, setReminderEnabled] = useState(initial?.reminderEnabled ?? true);
  const [reminderDaysBefore, setReminderDaysBefore] = useState(
    String(initial?.reminderDaysBefore ?? 3),
  );
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const value = parseAmount(amount);
    if (!name.trim() || !bank.trim()) {
      setError('Completa el nombre de la tarjeta y el banco.');
      return;
    }
    if (!Number.isFinite(value) || value < 0) {
      setError('Escribe un monto válido igual o mayor a cero.');
      return;
    }
    if (type === 'credito' && !creditDueDate) {
      setError('Agrega la fecha límite de pago de esta tarjeta.');
      return;
    }
    const days = Number(reminderDaysBefore);
    if (type === 'credito' && reminderEnabled && (!Number.isInteger(days) || days < 0 || days > 30)) {
      setError('El recordatorio debe configurarse entre 0 y 30 días antes.');
      return;
    }
    setError('');
    onSubmit({
      name: name.trim(),
      bank: bank.trim(),
      type,
      amount: Math.round(value * 100) / 100,
      creditDueDate: type === 'credito' ? creditDueDate : undefined,
      reminderEnabled: type === 'credito' ? reminderEnabled : undefined,
      reminderDaysBefore: type === 'credito' ? Math.round(days) : undefined,
    });
  };

  return (
    <form id="card-form" className="form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <label className="field">
          <span className="field__label">Nombre de la tarjeta</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Tarjeta principal" maxLength={50} autoFocus />
        </label>
        <label className="field">
          <span className="field__label">Banco</span>
          <input className="input" value={bank} onChange={(e) => setBank(e.target.value)} placeholder="Ej. BBVA" maxLength={40} />
        </label>
      </div>
      <label className="field">
        <span className="field__label">Tipo de tarjeta</span>
        <Segmented
          ariaLabel="Tipo de tarjeta"
          value={type}
          onChange={setType}
          options={[{ value: 'debito', label: 'Débito' }, { value: 'credito', label: 'Crédito' }]}
        />
      </label>
      <label className="field">
        <span className="field__label">{type === 'debito' ? 'Monto disponible' : 'Límite de crédito'}</span>
        <div className="money-input">
          <span>$</span>
          <input className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
        </div>
        <small className="field__hint">
          {type === 'debito' ? '¿Cuánto dinero tienes actualmente en esta tarjeta?' : 'El límite total que te otorgó el banco.'}
        </small>
      </label>
      {type === 'credito' ? (
        <>
          <label className="field">
            <span className="field__label">Fecha límite de pago</span>
            <input className="input" type="date" value={creditDueDate} onChange={(event) => setCreditDueDate(event.target.value)} />
            <small className="field__hint">Se mostrará junto con la deuda pendiente de esta tarjeta.</small>
          </label>
          <div className="form-grid">
            <label className="checkbox-field">
              <input type="checkbox" checked={reminderEnabled} onChange={(event) => setReminderEnabled(event.target.checked)} />
              <span>Mostrar recordatorio en Sísifo</span>
            </label>
            <label className="field">
              <span className="field__label">Avisar con anticipación</span>
              <select className="input" value={reminderDaysBefore} onChange={(event) => setReminderDaysBefore(event.target.value)} disabled={!reminderEnabled}>
                <option value="0">El día del vencimiento</option>
                <option value="1">1 día antes</option>
                <option value="3">3 días antes</option>
                <option value="7">7 días antes</option>
                <option value="14">14 días antes</option>
              </select>
            </label>
          </div>
        </>
      ) : null}
      {error ? <p className="form-error">{error}</p> : null}
    </form>
  );
}

function CreditPaymentForm({
  creditCards,
  debitCards,
  transactions,
  payments,
  currency,
  onSubmit,
}: {
  creditCards: PaymentCard[];
  debitCards: PaymentCard[];
  transactions: Parameters<typeof creditPendingForCard>[0];
  payments: Parameters<typeof creditPendingForCard>[1];
  currency: string;
  onSubmit: (input: {
    cardId: string;
    amount: number;
    date: string;
    sourceMethod: CreditPaymentSource;
    sourceCardId?: string;
    note: string;
  }) => void;
}) {
  const [cardId, setCardId] = useState(creditCards[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [sourceMethod, setSourceMethod] = useState<CreditPaymentSource>('efectivo');
  const [sourceCardId, setSourceCardId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const selectedCard = creditCards.find((card) => card.id === cardId);
  const pending = selectedCard
    ? creditPendingForCard(transactions, payments, selectedCard.id)
    : 0;
  const sourceCard = debitCards.find((card) => card.id === sourceCardId);
  const previewAmount = parseAmount(amount);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const value = parseAmount(amount);
    if (!selectedCard) {
      setError('Elige la tarjeta de crédito que quieres pagar.');
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      setError('Escribe un monto mayor que cero.');
      return;
    }
    if (!date) {
      setError('Elige la fecha en que realizaste el pago.');
      return;
    }
    if (value > pending + 0.005) {
      setError(`El pago no puede superar la deuda pendiente de ${formatMoney(pending, currency)}.`);
      return;
    }
    if (sourceMethod === 'debito') {
      if (!sourceCard) {
        setError('Elige la tarjeta de débito de origen.');
        return;
      }
      if (value > sourceCard.amount + 0.005) {
        setError(`El pago supera el saldo disponible de ${sourceCard.name}.`);
        return;
      }
    }
    setError('');
    onSubmit({
      cardId: selectedCard.id,
      amount: Math.round(value * 100) / 100,
      date,
      sourceMethod,
      sourceCardId: sourceMethod === 'debito' ? sourceCardId : undefined,
      note: note.trim(),
    });
  };

  return (
    <form id="credit-payment-form" className="form" onSubmit={handleSubmit}>
      <label className="field">
        <span className="field__label">Tarjeta de crédito</span>
        <select className="input" value={cardId} onChange={(event) => setCardId(event.target.value)}>
          <option value="">Selecciona una tarjeta</option>
          {creditCards.map((card) => (
            <option key={card.id} value={card.id}>{card.name} · {card.bank}</option>
          ))}
        </select>
        <small className="field__hint">
          {selectedCard
            ? `Pendiente actual: ${formatMoney(pending, currency)}`
            : 'Primero agrega una tarjeta de crédito en esta sección.'}
        </small>
      </label>
      <div className="form-grid">
        <label className="field">
          <span className="field__label">Monto del pago</span>
          <div className="money-input">
            <span>$</span>
            <input className="input" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" autoFocus />
          </div>
          {selectedCard ? <small className="field__hint">Después del pago: {formatMoney(Math.max(pending - (Number.isFinite(previewAmount) ? previewAmount : 0), 0), currency)}</small> : null}
        </label>
        <label className="field">
          <span className="field__label">Fecha del pago</span>
          <input className="input" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
      </div>
      <label className="field">
        <span className="field__label">Forma de pago</span>
        <Segmented
          ariaLabel="Forma de pago de la tarjeta"
          value={sourceMethod}
          onChange={(next) => {
            setSourceMethod(next);
            if (next === 'efectivo') setSourceCardId('');
          }}
          options={[{ value: 'efectivo', label: 'Efectivo' }, { value: 'debito', label: 'Débito' }]}
        />
      </label>
      {sourceMethod === 'debito' ? (
        <label className="field">
          <span className="field__label">Tarjeta de débito de origen</span>
          <select className="input" value={sourceCardId} onChange={(event) => setSourceCardId(event.target.value)}>
            <option value="">Selecciona una tarjeta</option>
            {debitCards.map((card) => (
              <option key={card.id} value={card.id}>{card.name} · Disponible {formatMoney(card.amount, currency)}</option>
            ))}
          </select>
          <small className="field__hint">El saldo de esta tarjeta se descontará al registrar el pago.</small>
        </label>
      ) : null}
      <label className="field">
        <span className="field__label">Nota opcional</span>
        <input className="input" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ej. Pago total del mes" maxLength={80} />
      </label>
      {error ? <p className="form-error">{error}</p> : null}
    </form>
  );
}

export function Cards() {
  const { state, addCard, updateCard, deleteCard, addCreditPayment, deleteCreditPayment } = useApp();
  const [formOpen, setFormOpen] = useState(false);
  const [paymentFormOpen, setPaymentFormOpen] = useState(false);
  const [editing, setEditing] = useState<PaymentCard | null>(null);
  const [toDelete, setToDelete] = useState<PaymentCard | null>(null);
  const [paymentToDelete, setPaymentToDelete] = useState<string | null>(null);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [debitSlide, setDebitSlide] = useState(0);
  const [creditSlide, setCreditSlide] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const currency = state.settings.currency;
  const today = todayISO();
  const debitCards = state.cards.filter((card) => card.type === 'debito');
  const creditCards = state.cards.filter((card) => card.type === 'credito');
  const debitTotal = debitCards.reduce((sum, card) => sum + card.amount, 0);
  const creditTotal = creditCards.reduce((sum, card) => sum + card.amount, 0);
  const pendingCreditTotal = creditCards.reduce(
    (sum, card) => sum + creditPendingForCard(state.transactions, state.creditPayments, card.id),
    0,
  );
  const creditAvailableTotal = Math.max(creditTotal - pendingCreditTotal, 0);
  const reminders = useMemo(
    () => creditCards
      .map((card) => ({
        card,
        debt: creditPendingForCard(state.transactions, state.creditPayments, card.id),
      }))
      .filter(({ card, debt }) =>
        Boolean(card.reminderEnabled && card.creditDueDate && debt > 0 && card.creditDueDate <= addDays(today, card.reminderDaysBefore ?? 3)),
      )
      .sort((a, b) => (a.card.creditDueDate ?? '').localeCompare(b.card.creditDueDate ?? '')),
    [creditCards, state.transactions, state.creditPayments, today],
  );
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotificationPermission(window.Notification.permission);
    }
  }, []);

  useEffect(() => {
    if (notificationPermission !== 'granted' || typeof window === 'undefined') return;
    reminders.forEach(({ card, debt }) => {
      const key = `sisifo.reminder.${card.id}.${card.creditDueDate}.${today}`;
      if (window.localStorage.getItem(key)) return;
      new window.Notification(`Pago pendiente: ${card.name}`, {
        body: `${formatMoney(debt, currency)} · fecha límite ${card.creditDueDate}`,
      });
      window.localStorage.setItem(key, '1');
    });
  }, [notificationPermission, reminders, currency, today]);

  const enableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const permission = await window.Notification.requestPermission();
    setNotificationPermission(permission);
  };

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openPaymentForm = () => setPaymentFormOpen(true);

  const moveSlide = (setter: Dispatch<SetStateAction<number>>, count: number, direction: number) => {
    setter((current) => (current + direction + count) % count);
  };

  const finishSwipe = (setter: Dispatch<SetStateAction<number>>, count: number, event: TouchEvent) => {
    if (touchStartX.current === null || count < 2) return;
    const distance = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(distance) > 42) moveSlide(setter, count, distance < 0 ? 1 : -1);
  };

  return (
    <>
      <PageHeader
        eyebrow="Finanzas · Tarjetas"
        title="Tus tarjetas, en un solo lugar"
        subtitle="Ten a la mano tus saldos disponibles, deudas y fechas límite."
        actions={<div className="page-head__actions"><Button variant="secondary" onClick={openPaymentForm} disabled={creditCards.length === 0}><WalletCards size={16} /> Registrar pago</Button><Button onClick={openNew}><Plus size={16} /> Agregar tarjeta</Button></div>}
      />

      <div className="grid grid--4 cards-summary">
        <div className="stat stat--sage rise"><div className="stat__top"><span className="stat__label">Dinero en débito</span><span className="stat__icon"><WalletCards size={18} /></span></div><div className="stat__value">{formatMoney(debitTotal, currency)}</div><div className="stat__hint">{debitCards.length} tarjetas</div></div>
        <div className="stat stat--terra rise"><div className="stat__top"><span className="stat__label">Límite de crédito</span><span className="stat__icon"><CreditCard size={18} /></span></div><div className="stat__value">{formatMoney(creditTotal, currency)}</div><div className="stat__hint">{creditCards.length} tarjetas</div></div>
        <div className="stat stat--ocher rise"><div className="stat__top"><span className="stat__label">Por pagar en crédito</span><span className="stat__icon"><CreditCard size={18} /></span></div><div className="stat__value">{formatMoney(pendingCreditTotal, currency)}</div><div className="stat__hint">Disponible {formatMoney(creditAvailableTotal, currency)}</div></div>
        <div className="stat rise"><div className="stat__top"><span className="stat__label">Tarjetas registradas</span><span className="stat__icon"><ShieldCheck size={18} /></span></div><div className="stat__value">{state.cards.length}</div><div className="stat__hint">Información sincronizada</div></div>
      </div>

      <Card className="rise payment-reminders">
        <CardHead
          title="Recordatorios de pago"
          subtitle="Avisos visibles en Sísifo según la fecha límite que configuraste."
          action={typeof window !== 'undefined' && 'Notification' in window ? (
            <Button variant="secondary" size="sm" onClick={enableNotifications} disabled={notificationPermission === 'granted'}>
              <Bell size={15} /> {notificationPermission === 'granted' ? 'Notificaciones activas' : 'Activar avisos'}
            </Button>
          ) : null}
        />
        {reminders.length === 0 ? (
          <p className="payment-reminders__empty">No hay pagos de crédito pendientes dentro del periodo de recordatorio.</p>
        ) : (
          <div className="payment-reminders__list">
            {reminders.map(({ card, debt }) => {
              const overdue = Boolean(card.creditDueDate && card.creditDueDate < today);
              return (
                <div className="payment-reminder" key={card.id}>
                  <div>
                    <strong>{card.name}</strong>
                    <span>{overdue ? 'Pago vencido' : `Fecha límite: ${formatDateFull(card.creditDueDate ?? '')}`}</span>
                  </div>
                  <Pill tone={overdue ? 'wine' : 'ocher'}>{formatMoney(debt, currency)}</Pill>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card className="rise">
        <CardHead title="Mis tarjetas" subtitle="Edita o elimina cualquier tarjeta cuando quieras." action={<Button variant="secondary" size="sm" onClick={openNew}><Plus size={15} /> Nueva</Button>} />
        {state.cards.length === 0 ? (
          <EmptyState icon={<CreditCard size={22} />} title="Aún no tienes tarjetas" text="Agrega tus tarjetas de débito y crédito para consultar sus montos desde Sísifo." action={<Button size="sm" onClick={openNew}>Agregar la primera</Button>} />
        ) : (
          <div className="cards-groups">
            {[{ title: 'Tarjetas de débito', subtitle: 'Desliza para consultar tus tarjetas de débito.', cards: debitCards, index: debitSlide, setter: setDebitSlide, tone: 'debito' as const }, { title: 'Tarjetas de crédito', subtitle: 'Desliza para consultar tus tarjetas de crédito.', cards: creditCards, index: creditSlide, setter: setCreditSlide, tone: 'credito' as const }].map((group) => group.cards.length > 0 ? (
              <section className={`card-carousel card-carousel--${group.tone}`} key={group.tone} aria-label={group.title}>
                <div className="card-carousel__head">
                  <div>
                    <h3>{group.title}</h3>
                    <p>{group.subtitle}</p>
                  </div>
                  <div className="card-carousel__controls">
                    <button type="button" className="icon-btn" aria-label={`Tarjeta anterior de ${group.title.toLowerCase()}`} onClick={() => moveSlide(group.setter, group.cards.length, -1)} disabled={group.cards.length < 2}><ChevronLeft size={17} /></button>
                    <span aria-live="polite">{group.index + 1}/{group.cards.length}</span>
                    <button type="button" className="icon-btn" aria-label={`Tarjeta siguiente de ${group.title.toLowerCase()}`} onClick={() => moveSlide(group.setter, group.cards.length, 1)} disabled={group.cards.length < 2}><ChevronRight size={17} /></button>
                  </div>
                </div>
                <div className="card-carousel__viewport" data-swipe-ignore>
                  <div
                    className="card-carousel__track"
                    style={{ transform: `translateX(-${group.index * 100}%)` }}
                    onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }}
                    onTouchEnd={(event) => finishSwipe(group.setter, group.cards.length, event)}
                  >
                    {group.cards.map((card) => {
              const debt = card.type === 'credito' ? creditPendingForCard(state.transactions, state.creditPayments, card.id) : 0;
              const creditPurchases = card.type === 'credito' ? creditUsedForCard(state.transactions, card.id) : 0;
              const paymentsTotal = card.type === 'credito'
                ? creditPaymentsForCard(state.creditPayments, card.id) + creditIncomeForCard(state.transactions, card.id)
                : 0;
              const creditIncome = card.type === 'credito' ? creditIncomeForCard(state.transactions, card.id) : 0;
              const available = card.type === 'credito' ? Math.max(card.amount - debt, 0) : card.amount;
              const dueSoon = Boolean(card.type === 'credito' && card.creditDueDate && card.reminderEnabled && debt > 0 && card.creditDueDate <= addDays(today, card.reminderDaysBefore ?? 3));
              const overdue = Boolean(card.creditDueDate && card.creditDueDate < today && debt > 0);
              return (
                <article className={`payment-card payment-card--${card.type}`} key={card.id}>
                  <div className="payment-card__top"><span className="payment-card__chip" aria-hidden="true" /><CreditCard size={22} /></div>
                  <div className="payment-card__bank">{card.bank}</div>
                  <strong className="payment-card__name">{card.name}</strong>
                  <div className="payment-card__bottom">
                    <div>
                      <small>{card.type === 'debito' ? 'Disponible' : 'Crédito disponible'}</small>
                      <strong>{formatMoney(available, currency)}</strong>
                    </div>
                    {card.type === 'credito' ? (
                      <div className="payment-card__pending">
                        <small>Por pagar</small>
                        <strong>{formatMoney(debt, currency)}</strong>
                      </div>
                    ) : null}
                    <Pill tone="neutral">{card.type === 'debito' ? 'Débito' : 'Crédito'}</Pill>
                  </div>
                  {card.type === 'credito' ? (
                    <>
                      <button
                        type="button"
                        className="payment-card__expand"
                        aria-expanded={expandedCardId === card.id}
                        aria-controls={`card-details-${card.id}`}
                        onClick={() => setExpandedCardId((current) => current === card.id ? null : card.id)}
                      >
                        <span>{expandedCardId === card.id ? 'Ocultar detalles' : 'Ver más detalles'}</span>
                        {expandedCardId === card.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                      <div className="payment-card__details" id={`card-details-${card.id}`} hidden={expandedCardId !== card.id}>
                          <span>Límite <strong>{formatMoney(card.amount, currency)}</strong></span>
                          <span>Compras con crédito <strong>{formatMoney(creditPurchases, currency)}</strong></span>
                          <span>Pagos registrados <strong>{formatMoney(paymentsTotal, currency)}</strong></span>
                          {creditIncome > 0 ? <span>Ingresos aplicados <strong>{formatMoney(creditIncome, currency)}</strong></span> : null}
                          <span>{card.creditDueDate ? `Fecha límite: ${formatDateFull(card.creditDueDate)}` : 'Sin fecha límite'}</span>
                          {state.creditPayments.filter((payment) => payment.cardId === card.id).length > 0 ? (
                            <div className="payment-card__history">
                              <small>Historial de pagos</small>
                              {state.creditPayments.filter((payment) => payment.cardId === card.id).map((payment) => {
                                const sourceCard = payment.sourceCardId ? state.cards.find((item) => item.id === payment.sourceCardId) : undefined;
                                return (
                                  <div className="payment-card__history-row" key={payment.id}>
                                    <span>{formatDateFull(payment.date)} · {payment.sourceMethod === 'debito' ? `Débito${sourceCard ? ` · ${sourceCard.name}` : ''}` : 'Efectivo'}{payment.note ? ` · ${payment.note}` : ''}</span>
                                    <strong>{formatMoney(payment.amount, currency)}</strong>
                                    <IconButton label="Eliminar pago" tone="danger" onClick={() => setPaymentToDelete(payment.id)}><Trash2 size={13} /></IconButton>
                                  </div>
                                );
                              })}
                            </div>
                          ) : null}
                          {dueSoon ? <Pill tone={overdue ? 'wine' : 'ocher'}>{overdue ? 'Pago vencido' : 'Recordatorio próximo'}</Pill> : null}
                      </div>
                    </>
                  ) : null}
                  <div className="payment-card__actions"><IconButton label={`Editar ${card.name}`} onClick={() => { setEditing(card); setFormOpen(true); }}><Pencil size={15} /></IconButton><IconButton label={`Eliminar ${card.name}`} tone="danger" onClick={() => setToDelete(card)}><Trash2 size={15} /></IconButton></div>
                </article>
              );
                    })}
                  </div>
                </div>
              </section>
            ) : null)}
          </div>
        )}
      </Card>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} eyebrow={editing ? 'Editar' : 'Nueva'} title={editing ? 'Editar tarjeta' : 'Agregar tarjeta'} footer={<><Button variant="ghost" onClick={() => setFormOpen(false)}>Cancelar</Button><Button type="submit" form="card-form">{editing ? 'Guardar cambios' : 'Agregar tarjeta'}</Button></>}>
        <CardForm key={editing?.id ?? 'nueva'} initial={editing} onSubmit={(input) => { if (editing) updateCard(editing.id, input); else addCard(input); setFormOpen(false); }} />
      </Modal>
      <Modal open={paymentFormOpen} onClose={() => setPaymentFormOpen(false)} eyebrow="Tarjetas" title="Registrar pago de tarjeta" footer={<><Button variant="ghost" onClick={() => setPaymentFormOpen(false)}>Cancelar</Button><Button type="submit" form="credit-payment-form">Registrar pago</Button></>}>
        <CreditPaymentForm key={paymentFormOpen ? 'abierto' : 'cerrado'} creditCards={creditCards} debitCards={debitCards} transactions={state.transactions} payments={state.creditPayments} currency={currency} onSubmit={(input) => { addCreditPayment(input); setPaymentFormOpen(false); }} />
      </Modal>
      <ConfirmDialog open={Boolean(toDelete)} onClose={() => setToDelete(null)} title="Eliminar tarjeta" text={toDelete ? `Se eliminará “${toDelete.name}” de ${toDelete.bank}. Esta acción no se puede deshacer.` : ''} onConfirm={() => { if (toDelete) deleteCard(toDelete.id); }} />
      <ConfirmDialog open={Boolean(paymentToDelete)} onClose={() => setPaymentToDelete(null)} title="Eliminar pago" text="Se eliminará este pago y, si salió de una tarjeta de débito, se restaurará su saldo. Esta acción no se puede deshacer." onConfirm={() => { if (paymentToDelete) deleteCreditPayment(paymentToDelete); }} />
    </>
  );
}
