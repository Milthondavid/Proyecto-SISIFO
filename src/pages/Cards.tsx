import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Bell, CreditCard, Pencil, Plus, ShieldCheck, Trash2, WalletCards } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/layout/AppShell';
import { Button, Card, CardHead, EmptyState, IconButton, Pill, Segmented } from '../components/ui/primitives';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { creditUsedForCard } from '../lib/selectors';
import type { CardType, PaymentCard } from '../lib/types';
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

export function Cards() {
  const { state, addCard, updateCard, deleteCard } = useApp();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PaymentCard | null>(null);
  const [toDelete, setToDelete] = useState<PaymentCard | null>(null);
  const currency = state.settings.currency;
  const today = todayISO();
  const debitCards = state.cards.filter((card) => card.type === 'debito');
  const creditCards = state.cards.filter((card) => card.type === 'credito');
  const debitTotal = debitCards.reduce((sum, card) => sum + card.amount, 0);
  const creditTotal = creditCards.reduce((sum, card) => sum + card.amount, 0);
  const pendingCreditTotal = creditCards.reduce(
    (sum, card) => sum + creditUsedForCard(state.transactions, card.id),
    0,
  );
  const creditAvailableTotal = Math.max(creditTotal - pendingCreditTotal, 0);
  const reminders = useMemo(
    () => creditCards
      .map((card) => ({
        card,
        debt: creditUsedForCard(state.transactions, card.id),
      }))
      .filter(({ card, debt }) =>
        Boolean(card.reminderEnabled && card.creditDueDate && debt > 0 && card.creditDueDate <= addDays(today, card.reminderDaysBefore ?? 3)),
      )
      .sort((a, b) => (a.card.creditDueDate ?? '').localeCompare(b.card.creditDueDate ?? '')),
    [creditCards, state.transactions, today],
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

  return (
    <>
      <PageHeader
        eyebrow="Finanzas · Tarjetas"
        title="Tus tarjetas, en un solo lugar"
        subtitle="Ten a la mano tus saldos disponibles, deudas y fechas límite."
        actions={<Button onClick={openNew}><Plus size={16} /> Agregar tarjeta</Button>}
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
          <div className="cards-grid">
            {state.cards.map((card) => {
              const debt = card.type === 'credito' ? creditUsedForCard(state.transactions, card.id) : 0;
              const available = card.type === 'credito' ? Math.max(card.amount - debt, 0) : card.amount;
              const dueSoon = Boolean(card.type === 'credito' && card.creditDueDate && card.reminderEnabled && debt > 0 && card.creditDueDate <= addDays(today, card.reminderDaysBefore ?? 3));
              const overdue = Boolean(card.creditDueDate && card.creditDueDate < today && debt > 0);
              return (
                <article className={`payment-card payment-card--${card.type}`} key={card.id}>
                  <div className="payment-card__top"><span className="payment-card__chip" aria-hidden="true" /><CreditCard size={22} /></div>
                  <div className="payment-card__bank">{card.bank}</div>
                  <strong className="payment-card__name">{card.name}</strong>
                  <div className="payment-card__bottom"><div><small>{card.type === 'debito' ? 'Disponible' : 'Crédito disponible'}</small><strong>{formatMoney(available, currency)}</strong></div><Pill tone="neutral">{card.type === 'debito' ? 'Débito' : 'Crédito'}</Pill></div>
                  {card.type === 'credito' ? (
                    <div className="payment-card__details">
                      <span>Por pagar <strong>{formatMoney(debt, currency)}</strong></span>
                      <span>{card.creditDueDate ? `Límite: ${formatDateFull(card.creditDueDate)}` : 'Sin fecha límite'}</span>
                      {dueSoon ? <Pill tone={overdue ? 'wine' : 'ocher'}>{overdue ? 'Pago vencido' : 'Recordatorio próximo'}</Pill> : null}
                    </div>
                  ) : null}
                  <div className="payment-card__actions"><IconButton label={`Editar ${card.name}`} onClick={() => { setEditing(card); setFormOpen(true); }}><Pencil size={15} /></IconButton><IconButton label={`Eliminar ${card.name}`} tone="danger" onClick={() => setToDelete(card)}><Trash2 size={15} /></IconButton></div>
                </article>
              );
            })}
          </div>
        )}
      </Card>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} eyebrow={editing ? 'Editar' : 'Nueva'} title={editing ? 'Editar tarjeta' : 'Agregar tarjeta'} footer={<><Button variant="ghost" onClick={() => setFormOpen(false)}>Cancelar</Button><Button type="submit" form="card-form">{editing ? 'Guardar cambios' : 'Agregar tarjeta'}</Button></>}>
        <CardForm key={editing?.id ?? 'nueva'} initial={editing} onSubmit={(input) => { if (editing) updateCard(editing.id, input); else addCard(input); setFormOpen(false); }} />
      </Modal>
      <ConfirmDialog open={Boolean(toDelete)} onClose={() => setToDelete(null)} title="Eliminar tarjeta" text={toDelete ? `Se eliminará “${toDelete.name}” de ${toDelete.bank}. Esta acción no se puede deshacer.` : ''} onConfirm={() => { if (toDelete) deleteCard(toDelete.id); }} />
    </>
  );
}
