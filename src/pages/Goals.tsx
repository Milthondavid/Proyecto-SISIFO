import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  Check,
  Pencil,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/layout/AppShell';
import {
  Button,
  Card,
  ColorChoice,
  EmptyState,
  IconButton,
  Pill,
  ProgressBar,
  Segmented,
  StatCard,
} from '../components/ui/primitives';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { GOAL_CATEGORIES, GOAL_COLORS, GOAL_UNITS } from '../lib/categories';
import type { Goal } from '../lib/types';
import { averageGoalProgress, goalPercent } from '../lib/selectors';
import {
  daysBetween,
  formatDateShort,
  formatMoney,
  formatNumber,
  parseAmount,
  todayISO,
} from '../lib/utils';

type GoalFilter = 'activas' | 'completadas';

function goalValue(value: number, unit: string, currency: string): string {
  if (unit === 'pesos') return formatMoney(value, currency);
  return `${formatNumber(value)} ${unit}`;
}

function GoalForm({
  initial,
  onSubmit,
}: {
  initial: Goal | null;
  onSubmit: (input: {
    title: string;
    description: string;
    category: string;
    unit: string;
    target: number;
    current: number;
    deadline: string;
    color: string;
  }) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [category, setCategory] = useState(initial?.category ?? GOAL_CATEGORIES[0]);
  const [unit, setUnit] = useState(initial?.unit ?? 'pesos');
  const [target, setTarget] = useState(initial ? String(initial.target) : '');
  const [current, setCurrent] = useState(initial ? String(initial.current) : '0');
  const [deadline, setDeadline] = useState(initial?.deadline ?? '');
  const [color, setColor] = useState(initial?.color ?? GOAL_COLORS[0]);
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const targetValue = parseAmount(target);
    const currentValue = parseAmount(current);
    if (!title.trim()) {
      setError('Ponle un título a tu meta.');
      return;
    }
    if (!Number.isFinite(targetValue) || targetValue <= 0) {
      setError('El objetivo debe ser mayor a cero.');
      return;
    }
    if (!Number.isFinite(currentValue) || currentValue < 0) {
      setError('El avance actual no puede ser negativo.');
      return;
    }
    if (!deadline) {
      setError('Elige una fecha límite.');
      return;
    }
    setError('');
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      category,
      unit,
      target: targetValue,
      current: currentValue,
      deadline,
      color,
    });
  };

  return (
    <form id="goal-form" className="form" onSubmit={handleSubmit}>
      <label className="field">
        <span className="field__label">¿Qué quieres lograr?</span>
        <input
          className="input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Ej. Fondo de emergencia"
          maxLength={70}
          autoFocus
        />
      </label>
      <label className="field">
        <span className="field__label">Descripción (opcional)</span>
        <textarea
          className="input textarea"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="¿Cómo se ve el éxito?"
          rows={2}
          maxLength={180}
        />
      </label>
      <div className="form-grid">
        <label className="field">
          <span className="field__label">Categoría</span>
          <select
            className="input"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {GOAL_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field__label">Unidad</span>
          <select
            className="input"
            value={unit}
            onChange={(event) => setUnit(event.target.value)}
          >
            {GOAL_UNITS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="form-grid">
        <label className="field">
          <span className="field__label">Objetivo</span>
          <input
            className="input"
            inputMode="decimal"
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            placeholder={unit === 'pesos' ? '90000' : '12'}
          />
        </label>
        <label className="field">
          <span className="field__label">Avance actual</span>
          <input
            className="input"
            inputMode="decimal"
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
            placeholder="0"
          />
        </label>
      </div>
      <div className="form-grid">
        <label className="field">
          <span className="field__label">Fecha límite</span>
          <input
            className="input"
            type="date"
            value={deadline}
            onChange={(event) => setDeadline(event.target.value)}
          />
        </label>
        <div className="field">
          <span className="field__label">Color</span>
          <ColorChoice options={GOAL_COLORS} value={color} onChange={setColor} />
        </div>
      </div>
      {error ? <p className="form-error">{error}</p> : null}
    </form>
  );
}

function GoalCard({
  goal,
  onEdit,
  onDelete,
}: {
  goal: Goal;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { state, addGoalProgress, addMilestone, toggleMilestone, deleteMilestone, setGoalStatus } =
    useApp();
  const currency = state.settings.currency;
  const today = todayISO();
  const [progress, setProgress] = useState('');
  const [milestone, setMilestone] = useState('');
  const [error, setError] = useState('');
  const [reopenOpen, setReopenOpen] = useState(false);
  const pct = goalPercent(goal);
  const days = daysBetween(today, goal.deadline);
  const completed = Boolean(goal.completedAt);

  const handleProgress = (event: FormEvent) => {
    event.preventDefault();
    const value = parseAmount(progress);
    if (!Number.isFinite(value) || value <= 0) {
      setError('Escribe cuánto avanzaste.');
      return;
    }
    setError('');
    addGoalProgress(goal.id, value);
    setProgress('');
  };

  const handleMilestone = (event: FormEvent) => {
    event.preventDefault();
    if (!milestone.trim()) return;
    addMilestone(goal.id, milestone.trim());
    setMilestone('');
  };

  return (
    <Card className={`goal-card${completed ? ' goal-card--done' : ''}`} as="article">
      <div className="goal-card__stripe" style={{ background: goal.color }} />
      <header className="goal-card__head">
        <span
          className="goal-card__icon"
          style={{ background: `${goal.color}1f`, color: '#3e3e3b' }}
        >
          {completed ? <Trophy size={20} /> : <Target size={20} />}
        </span>
        <div className="goal-card__title">
          <strong>{goal.title}</strong>
          <div className="goal-card__tags">
            <Pill color={goal.color}>{goal.category}</Pill>
            {completed ? (
              <Pill tone="sage">Completada</Pill>
            ) : days < 0 ? (
              <Pill tone="wine">Vencida</Pill>
            ) : days <= 14 ? (
              <Pill tone="ocher">Quedan {days} días</Pill>
            ) : (
              <Pill tone="neutral">{days} días</Pill>
            )}
          </div>
        </div>
        <div className="goal-card__actions">
          <IconButton label={`Editar ${goal.title}`} onClick={onEdit}>
            <Pencil size={15} />
          </IconButton>
          <IconButton label={`Eliminar ${goal.title}`} tone="danger" onClick={onDelete}>
            <Trash2 size={15} />
          </IconButton>
        </div>
      </header>

      {goal.description ? <p className="goal-card__desc">{goal.description}</p> : null}

      <div className="goal-progress">
        <div className="goal-progress__top">
          <strong>{pct}%</strong>
          <span>
            {goalValue(goal.current, goal.unit, currency)} de{' '}
            {goalValue(goal.target, goal.unit, currency)}
          </span>
        </div>
        <ProgressBar value={pct} color={goal.color} height={10} />
        <div className="goal-progress__foot">
          <span>
            <CalendarDays size={13} /> {formatDateShort(goal.deadline)}
          </span>
          <span>
            Faltan {goalValue(Math.max(goal.target - goal.current, 0), goal.unit, currency)}
          </span>
        </div>
      </div>

      <div className="milestones">
        <p className="milestones__title">Hitos</p>
        {goal.milestones.length === 0 ? (
          <p className="muted-text">Divide tu meta en pasos pequeños.</p>
        ) : (
          <ul>
            {goal.milestones.map((item) => (
              <li key={item.id} className={item.done ? 'is-done' : ''}>
                <button
                  type="button"
                  className={`check check--xs${item.done ? ' is-on' : ''}`}
                  onClick={() => toggleMilestone(goal.id, item.id)}
                  aria-label={`${item.done ? 'Desmarcar' : 'Marcar'} ${item.title}`}
                  aria-pressed={item.done}
                >
                  {item.done ? <Check size={10} strokeWidth={3} /> : null}
                </button>
                <span>{item.title}</span>
                <button
                  type="button"
                  className="milestone__remove"
                  onClick={() => deleteMilestone(goal.id, item.id)}
                  aria-label={`Quitar ${item.title}`}
                >
                  <X size={12} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <form className="milestone-form" onSubmit={handleMilestone}>
          <input
            className="input input--sm"
            value={milestone}
            onChange={(event) => setMilestone(event.target.value)}
            placeholder="Nuevo hito…"
            aria-label={`Agregar hito a ${goal.title}`}
            maxLength={70}
          />
          <IconButton label="Agregar hito" type="submit">
            <Plus size={15} />
          </IconButton>
        </form>
      </div>

      {completed ? (
        <div className="goal-card__foot goal-card__foot--done">
          <span>Completada el {formatDateShort(goal.completedAt ?? today)}</span>
          <Button variant="secondary" size="sm" onClick={() => setReopenOpen(true)}>
            <RotateCcw size={14} /> Reabrir
          </Button>
        </div>
      ) : (
        <form className="progress-form" onSubmit={handleProgress}>
          <input
            className="input input--sm"
            inputMode="decimal"
            value={progress}
            onChange={(event) => setProgress(event.target.value)}
            placeholder="Sumar avance…"
            aria-label={`Registrar avance de ${goal.title}`}
          />
          <Button type="submit" size="sm">
            <Plus size={14} /> Sumar
          </Button>
          {error ? <span className="form-error form-error--inline">{error}</span> : null}
        </form>
      )}

      <ConfirmDialog
        open={reopenOpen}
        onClose={() => setReopenOpen(false)}
        title="Reabrir meta"
        text="El avance volverá a cero para que puedas empezar de nuevo. Tus hitos y la fecha límite se conservan."
        confirmLabel="Reabrir meta"
        onConfirm={() => setGoalStatus(goal.id, false)}
      />
    </Card>
  );
}

export function Goals() {
  const { state, addGoal, updateGoal, deleteGoal } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<GoalFilter>('activas');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [toDelete, setToDelete] = useState<Goal | null>(null);

  useEffect(() => {
    if (searchParams.get('nuevo') !== '1') return;
    setEditing(null);
    setFormOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('nuevo');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const active = state.goals.filter((goal) => !goal.completedAt);
  const completed = state.goals.filter((goal) => goal.completedAt);
  const visible = filter === 'activas' ? active : completed;
  const average = averageGoalProgress(state.goals);
  const currency = state.settings.currency;
  const totalValue = active
    .filter((goal) => goal.unit === 'pesos')
    .reduce((sum, goal) => sum + goal.current, 0);
  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };
  const openNewGoal = () => {
    setEditing(null);
    setFormOpen(true);
  };

  return (
    <>
      <PageHeader
        eyebrow="Metas"
        title="Hacia dónde vas"
        subtitle="Una meta con fecha y con pasos pequeños se vuelve un plan."
        actions={
          <Button onClick={openNewGoal}>
            <Plus size={16} /> Nueva meta
          </Button>
        }
      />

      <div className="grid grid--4">
        <StatCard
          label="Metas activas"
          value={active.length}
          hint="en movimiento"
          icon={<Target size={18} />}
          tone="terra"
        />
        <StatCard
          label="Completadas"
          value={completed.length}
          hint={completed.length ? '¡bien hecho!' : 'tu primer logro está cerca'}
          icon={<Trophy size={18} />}
          tone="sage"
          delay={60}
        />
        <StatCard
          label="Progreso promedio"
          value={`${average}%`}
          hint={<ProgressBar value={average} color="var(--terra)" height={6} />}
          icon={<Check size={18} />}
          tone="ocher"
          delay={120}
        />
        <StatCard
          label="Ahorro en metas"
          value={formatMoney(totalValue, currency)}
          hint="sumando tus metas en dinero"
          icon={<Target size={18} />}
          tone="neutral"
          delay={180}
        />
      </div>

      <div className="goals-toolbar">
        <Segmented
          ariaLabel="Filtrar metas"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'activas', label: 'Activas', count: active.length },
            { value: 'completadas', label: 'Completadas', count: completed.length },
          ]}
        />
        <span className="muted-text">
          {visible.length} {visible.length === 1 ? 'meta' : 'metas'} en esta vista
        </span>
      </div>

      {visible.length === 0 ? (
        <Card className="rise">
          <EmptyState
            icon={<Target size={22} />}
            title={filter === 'activas' ? 'Aún no hay metas activas' : 'Todavía no completas metas'}
            text={
              filter === 'activas'
                ? 'Empieza con algo que puedas medir: un monto ahorrado, libros leídos o kilómetros corridos.'
                : 'Cuando cierres una meta, aparecerá aquí como parte de tu historial.'
            }
            action={
              filter === 'activas' ? (
                <Button size="sm" onClick={openNewGoal}>
                  Crear una meta
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="goal-grid">
          {visible.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onEdit={() => {
                setEditing(goal);
                setFormOpen(true);
              }}
              onDelete={() => setToDelete(goal)}
            />
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={closeForm}
        eyebrow={editing ? 'Editar' : 'Nueva'}
        title={editing ? 'Editar meta' : 'Crear una meta'}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={closeForm}>
              Cancelar
            </Button>
            <Button type="submit" form="goal-form">
              {editing ? 'Guardar cambios' : 'Crear meta'}
            </Button>
          </>
        }
      >
        <GoalForm
          key={editing?.id ?? 'nueva'}
          initial={editing}
          onSubmit={(input) => {
            if (editing) updateGoal(editing.id, input);
            else addGoal(input);
            closeForm();
          }}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title="Eliminar meta"
        text={
          toDelete
            ? `Se eliminará “${toDelete.title}” con sus hitos y avance registrado. Esta acción no se puede deshacer.`
            : ''
        }
        onConfirm={() => {
          if (toDelete) deleteGoal(toDelete.id);
        }}
      />

    </>
  );
}
