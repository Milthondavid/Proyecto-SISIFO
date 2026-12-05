import { useState, type FormEvent } from 'react';
import { CreditCard, Pencil, Plus, ShieldCheck, Trash2, WalletCards } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/layout/AppShell';
import { Button, Card, CardHead, EmptyState, IconButton, Pill, Segmented } from '../components/ui/primitives';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import type { CardType, PaymentCard } from '../lib/types';
import { formatMoney, parseAmount } from '../lib/utils';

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
    setError('');
    onSubmit({ name: name.trim(), bank: bank.trim(), type, amount: Math.round(value * 100) / 100 });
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
  const debitTotal = state.cards.filter((card) => card.type === 'debito').reduce((sum, card) => sum + card.amount, 0);
  const creditTotal = state.cards.filter((card) => card.type === 'credito').reduce((sum, card) => sum + card.amount, 0);

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  return (
    <>
      <PageHeader
        eyebrow="Finanzas · Tarjetas"
        title="Tus tarjetas, en un solo lugar"
        subtitle="Ten a la mano tus saldos disponibles y límites de crédito."
        actions={<Button onClick={openNew}><Plus size={16} /> Agregar tarjeta</Button>}
      />

      <div className="grid grid--3 cards-summary">
        <div className="stat stat--sage rise"><div className="stat__top"><span className="stat__label">Dinero en débito</span><span className="stat__icon"><WalletCards size={18} /></span></div><div className="stat__value">{formatMoney(debitTotal, currency)}</div><div className="stat__hint">{state.cards.filter((card) => card.type === 'debito').length} tarjetas</div></div>
        <div className="stat stat--terra rise"><div className="stat__top"><span className="stat__label">Límite de crédito</span><span className="stat__icon"><CreditCard size={18} /></span></div><div className="stat__value">{formatMoney(creditTotal, currency)}</div><div className="stat__hint">{state.cards.filter((card) => card.type === 'credito').length} tarjetas</div></div>
        <div className="stat rise"><div className="stat__top"><span className="stat__label">Tarjetas registradas</span><span className="stat__icon"><ShieldCheck size={18} /></span></div><div className="stat__value">{state.cards.length}</div><div className="stat__hint">Información guardada localmente</div></div>
      </div>

      <Card className="rise">
        <CardHead title="Mis tarjetas" subtitle="Edita o elimina cualquier tarjeta cuando quieras." action={<Button variant="secondary" size="sm" onClick={openNew}><Plus size={15} /> Nueva</Button>} />
        {state.cards.length === 0 ? (
          <EmptyState icon={<CreditCard size={22} />} title="Aún no tienes tarjetas" text="Agrega tus tarjetas de débito y crédito para consultar sus montos desde Mi Plan." action={<Button size="sm" onClick={openNew}>Agregar la primera</Button>} />
        ) : (
          <div className="cards-grid">
            {state.cards.map((card) => (
              <article className={`payment-card payment-card--${card.type}`} key={card.id}>
                <div className="payment-card__top"><span className="payment-card__chip" aria-hidden="true" /><CreditCard size={22} /></div>
                <div className="payment-card__bank">{card.bank}</div>
                <strong className="payment-card__name">{card.name}</strong>
                <div className="payment-card__bottom"><div><small>{card.type === 'debito' ? 'Disponible' : 'Límite de crédito'}</small><strong>{formatMoney(card.amount, currency)}</strong></div><Pill tone="neutral">{card.type === 'debito' ? 'Débito' : 'Crédito'}</Pill></div>
                <div className="payment-card__actions"><IconButton label={`Editar ${card.name}`} onClick={() => { setEditing(card); setFormOpen(true); }}><Pencil size={15} /></IconButton><IconButton label={`Eliminar ${card.name}`} tone="danger" onClick={() => setToDelete(card)}><Trash2 size={15} /></IconButton></div>
              </article>
            ))}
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
