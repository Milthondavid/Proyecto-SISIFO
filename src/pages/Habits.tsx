import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Leaf,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/layout/AppShell';
import {
  Button,
  Card,
  CardHead,
  ColorChoice,
  EmojiChoice,
  EmptyState,
  IconButton,
  Pill,
  StatCard,
  Segmented,
} from '../components/ui/primitives';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { HABIT_COLORS, HABIT_EMOJIS } from '../lib/categories';
import type { Habit, RoutineBlock } from '../lib/types';
import { Routines } from './Routines';

const DAY_BLOCKS: Array<{ value: RoutineBlock; label: string }> = [
  { value: 'manana', label: '🌅 Día' },
  { value: 'tarde', label: '☀️ Tarde' },
  { value: 'noche', label: '🌙 Noche' },
];
import {
  WEEKDAY_LETTERS,
  WEEKDAY_NAMES,
  addDays,
  capitalize,
  clamp,
  daysBetween,
  formatDateFull,
  formatDateShort,
  habitBestStreak,
  habitStreak,
  inkOn,
  monthGrid,
  monthKey,
  monthLabel,
  shiftMonth,
  todayISO,
  weekDays,
} from '../lib/utils';

function HabitForm({
  initial,
  onSubmit,
}: {
  initial: Habit | null;
  onSubmit: (input: { name: string; emoji: string; color: string; block: RoutineBlock; targetPerWeek: number }) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [emoji, setEmoji] = useState(initial?.emoji ?? HABIT_EMOJIS[0]);
  const [color, setColor] = useState(initial?.color ?? HABIT_COLORS[0]);
  const [block, setBlock] = useState<RoutineBlock>(initial?.block ?? 'manana');
  const [target, setTarget] = useState(initial?.targetPerWeek ?? 7);
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Ponle un nombre a tu hábito.');
      return;
    }
    setError('');
    onSubmit({ name: name.trim(), emoji, color, block, targetPerWeek: target });
  };

  return (
    <form id="habit-form" className="form" onSubmit={handleSubmit}>
      <label className="field">
        <span className="field__label">Nombre del hábito</span>
        <input
          className="input"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ej. Caminar 8,000 pasos"
          maxLength={60}
          autoFocus
        />
      </label>
      <div className="field">
        <span className="field__label">Emoji</span>
        <EmojiChoice options={HABIT_EMOJIS} value={emoji} onChange={setEmoji} />
      </div>
      <div className="field">
        <span className="field__label">Color</span>
        <ColorChoice options={HABIT_COLORS} value={color} onChange={setColor} />
      </div>
      <div className="field">
        <span className="field__label">Momento del día</span>
        <Segmented ariaLabel="Momento del día" value={block} onChange={setBlock} options={DAY_BLOCKS} />
      </div>
      <label className="field">
        <span className="field__label">Meta por semana: {target} de 7 días</span>
        <input
          type="range"
          min={1}
          max={7}
          value={target}
          onChange={(event) => setTarget(Number(event.target.value))}
          className="range"
        />
        <span className="field__hint">
          Un hábito realista se cumple la mayoría de los días, no todos.
        </span>
      </label>
      {error ? <p className="form-error">{error}</p> : null}
    </form>
  );
}

function completionRate30(habits: Habit[], today: string): number {
  let total = 0;
  let done = 0;
  for (const habit of habits) {
    const span = clamp(daysBetween(habit.createdAt, today) + 1, 1, 30);
    total += span;
    for (let index = 0; index < span; index += 1) {
      if (habit.log[addDays(today, -index)]) done += 1;
    }
  }
  return total > 0 ? Math.round((done / total) * 100) : 0;
}

export function Habits() {
  const { state, addHabit, updateHabit, deleteHabit, toggleHabit } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = todayISO();
  const currentMonth = monthKey(today);
  const [calMonth, setCalMonth] = useState(currentMonth);
  const [selectedDay, setSelectedDay] = useState(today);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [toDelete, setToDelete] = useState<Habit | null>(null);

  useEffect(() => {
    if (searchParams.get('nuevo') !== '1') return;
    setEditing(null);
    setFormOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('nuevo');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const week = useMemo(() => weekDays(today), [today]);
  const grid = useMemo(() => monthGrid(calMonth), [calMonth]);
  const doneToday = state.habits.filter((habit) => habit.log[today]).length;
  const bestStreak = state.habits.reduce(
    (best, habit) => Math.max(best, habitBestStreak(habit.log)),
    0,
  );
  const totalMarks = state.habits.reduce(
    (sum, habit) => sum + Object.values(habit.log).filter(Boolean).length,
    0,
  );
  const rate = completionRate30(state.habits, today);

  const dayHabits = (iso: string) =>
    state.habits.filter((habit) => habit.createdAt <= iso);

  const dayRatio = (iso: string) => {
    const habits = dayHabits(iso);
    if (habits.length === 0) return 0;
    return habits.filter((habit) => habit.log[iso]).length / habits.length;
  };

  const selectedRatio = dayRatio(selectedDay);
  const detailHabits = state.habits.filter((habit) => habit.createdAt <= selectedDay);
  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
  };
  const openNewHabit = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const changeCalMonth = (delta: number) => {
    const next = shiftMonth(calMonth, delta);
    setCalMonth(next);
    setSelectedDay(next === currentMonth ? today : `${next}-01`);
  };

  return (
    <>
      <PageHeader
        eyebrow="Hábitos"
        title="Constancia, no perfección"
        subtitle="Marca lo que ya hiciste y deja que la racha hable por ti."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus size={16} /> Nuevo hábito
          </Button>
        }
      />

      <div className="grid grid--4">
        <StatCard
          label="Hoy"
          value={`${doneToday}/${state.habits.length}`}
          hint="hábitos completados"
          icon={<Leaf size={18} />}
          tone="sage"
        />
        <StatCard
          label="Mejor racha"
          value={`${bestStreak} días`}
          hint="tu récord personal"
          icon={<Flame size={18} />}
          tone="terra"
          delay={60}
        />
        <StatCard
          label="Últimos 30 días"
          value={`${rate}%`}
          hint="cumplimiento promedio"
          icon={<Award size={18} />}
          tone="ocher"
          delay={120}
        />
        <StatCard
          label="Marcas totales"
          value={totalMarks}
          hint="días de hábito acumulados"
          icon={<Check size={18} />}
          tone="neutral"
          delay={180}
        />
      </div>

      <section className="habits-section habits-section--today">
        <div className="habits-section__intro">
          <div>
            <p className="eyebrow">Paso a paso</p>
            <h2>Lo que toca hoy</h2>
          </div>
          <span>Marca tus hábitos primero; después revisa el progreso y las rutinas.</span>
        </div>
      <Card className="rise">
          <CardHead
            title="Día, tarde y noche"
            subtitle={`${capitalize(formatDateFull(today))} · ${doneToday} de ${state.habits.length} completados`}
          action={<Pill tone="sage">{state.habits.length ? `${Math.round((doneToday / state.habits.length) * 100)}%` : '0%'}</Pill>}
        />
        {state.habits.length === 0 ? (
          <EmptyState
            icon={<Leaf size={22} />}
            title="Tu primer hábito te espera"
            text="Elige algo pequeño y concreto: dos litros de agua, diez minutos de lectura, una caminata."
            action={
              <Button size="sm" onClick={openNewHabit}>
                Crear hábito
              </Button>
            }
          />
          ) : (
          <div className="habit-blocks">
            {DAY_BLOCKS.map((dayBlock) => {
              const blockHabits = state.habits.filter((habit) => (habit.block ?? 'manana') === dayBlock.value);
              return (
                <section className="habit-block" key={dayBlock.value}>
                  <header className="habit-block__head">
                    <h3>{dayBlock.label}</h3>
                    <span>{blockHabits.length} {blockHabits.length === 1 ? 'hábito' : 'hábitos'}</span>
                  </header>
                  {blockHabits.length === 0 ? (
                    <p className="muted-text">No hay hábitos asignados a este momento.</p>
                  ) : (
                  <ul className="habit-list">
            {blockHabits.map((habit) => {
              const done = Boolean(habit.log[today]);
              const streak = habitStreak(habit.log, today);
              const weekCount = week.filter((day) => habit.log[day]).length;
              const reached = weekCount >= habit.targetPerWeek;
              return (
                <li key={habit.id} className={`habit-row${done ? ' is-done' : ''}`}>
                  <button
                    type="button"
                    className={`check check--lg${done ? ' is-on' : ''}`}
                    style={
                      {
                        '--accent': habit.color,
                        '--accent-ink': inkOn(habit.color),
                      } as CSSProperties
                    }
                    onClick={() => toggleHabit(habit.id, today)}
                    aria-label={`${done ? 'Desmarcar' : 'Marcar'} ${habit.name}`}
                    aria-pressed={done}
                  >
                    {done ? <Check size={18} strokeWidth={3} /> : null}
                  </button>
                  <span className="habit-row__emoji" style={{ background: `${habit.color}1f` }}>
                    {habit.emoji}
                  </span>
                  <div className="habit-row__text">
                    <strong>{habit.name}</strong>
                    <small>
                      <Flame size={12} /> {streak} {streak === 1 ? 'día' : 'días'} · {weekCount}/
                      {habit.targetPerWeek} esta semana
                    </small>
                  </div>
                  <div className="habit-row__week" aria-hidden="true">
                    {week.map((day) => (
                      <span
                        key={day}
                        className={`week-dot${habit.log[day] ? ' is-on' : ''}${
                          day > today ? ' is-future' : ''
                        }`}
                        style={habit.log[day] ? { background: habit.color } : undefined}
                        title={formatDateShort(day)}
                      />
                    ))}
                  </div>
                  <div className="habit-row__meta">
                    <Pill tone={reached ? 'sage' : 'neutral'}>
                      {reached ? 'Meta lograda' : `${habit.targetPerWeek}×/sem`}
                    </Pill>
                  </div>
                  <div className="habit-row__actions">
                    <IconButton
                      label={`Editar ${habit.name}`}
                      onClick={() => {
                        setEditing(habit);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil size={15} />
                    </IconButton>
                    <IconButton
                      label={`Eliminar ${habit.name}`}
                      tone="danger"
                      onClick={() => setToDelete(habit)}
                    >
                      <Trash2 size={15} />
                    </IconButton>
                  </div>
                </li>
              );
            })}
                  </ul>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </Card>
      <Routines embedded />
      </section>

      <section className="habits-section habits-section--history">
        <div className="habits-section__intro">
          <div>
            <p className="eyebrow">Historial</p>
            <h2>Observa tu constancia</h2>
          </div>
          <span>La semana y el calendario muestran el mismo avance desde dos perspectivas.</span>
        </div>
      <div className="habits-grid">
        <Card className="rise">
          <CardHead title="Esta semana" subtitle="Lunes a domingo · toca para marcar" />
          {state.habits.length === 0 ? (
            <p className="muted-text">Agrega hábitos para ver tu semana.</p>
          ) : (
            <div className="week-table">
              <div className="week-table__head">
                <span />
                {week.map((day, index) => (
                  <span key={day} className={day === today ? 'is-today' : ''}>
                    <small>{WEEKDAY_LETTERS[index]}</small>
                    <strong>{Number(day.slice(8))}</strong>
                  </span>
                ))}
              </div>
              {state.habits.map((habit) => (
                <div className="week-table__row" key={habit.id}>
                  <span className="week-table__name" title={habit.name}>
                    {habit.emoji} <span>{habit.name}</span>
                  </span>
                  {week.map((day) => {
                    const done = Boolean(habit.log[day]);
                    const future = day > today;
                    const beforeCreation = day < habit.createdAt;
                    return (
                      <button
                        key={day}
                        type="button"
                        disabled={future || beforeCreation}
                        className={`week-cell${done ? ' is-on' : ''}${
                          future || beforeCreation ? ' is-future' : ''
                        }`}
                        style={done ? { background: habit.color } : undefined}
                        onClick={() => toggleHabit(habit.id, day)}
                        aria-label={`${done ? 'Desmarcar' : 'Marcar'} ${habit.name} el ${formatDateFull(day)}`}
                        aria-pressed={done}
                      />
                    );
                  })}
                </div>
              ))}
              <div className="week-table__head week-table__head--names">
                <span />
                {WEEKDAY_NAMES.map((name) => (
                  <small key={name}>{name}</small>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="rise" style={{ animationDelay: '70ms' }}>
          <CardHead
            title="Calendario"
            subtitle="Intensidad de cumplimiento por día"
            action={
              <div className="month-nav month-nav--sm">
                <IconButton label="Mes anterior" onClick={() => changeCalMonth(-1)}>
                  <ChevronLeft size={16} />
                </IconButton>
                <strong>{monthLabel(calMonth)}</strong>
                <IconButton
                  label="Mes siguiente"
                  onClick={() => changeCalMonth(1)}
                  disabled={calMonth >= currentMonth}
                >
                  <ChevronRight size={16} />
                </IconButton>
              </div>
            }
          />
          <div className="heatmap">
            <div className="heatmap__head">
              {WEEKDAY_LETTERS.map((letter, index) => (
                <span key={`${letter}-${index}`}>{letter}</span>
              ))}
            </div>
            {grid.map((weekRow, rowIndex) => (
              <div className="heatmap__row" key={rowIndex}>
                {weekRow.map((cell) => {
                  const ratio = dayRatio(cell.iso);
                  const future = cell.iso > today;
                  const classes = [
                    'heatmap__cell',
                    cell.inMonth ? '' : 'is-outside',
                    cell.iso === today ? 'is-today' : '',
                    cell.iso === selectedDay ? 'is-selected' : '',
                    future ? 'is-future' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      className={classes}
                      style={
                        ratio > 0
                          ? { background: `rgba(28, 28, 26, ${0.12 + ratio * 0.78})` }
                          : undefined
                      }
                      onClick={() => setSelectedDay(cell.iso)}
                      disabled={!cell.inMonth || future}
                      title={`${formatDateShort(cell.iso)} · ${Math.round(ratio * 100)}%`}
                    >
                      <span>{Number(cell.iso.slice(8))}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="heatmap__legend">
            <span>Menos</span>
            {[0.12, 0.35, 0.6, 0.9].map((alpha) => (
              <i key={alpha} style={{ background: `rgba(28, 28, 26, ${alpha})` }} />
            ))}
            <span>Más</span>
          </div>

          <div className="day-detail">
            <div className="day-detail__head">
              <div>
                <strong>{capitalize(formatDateFull(selectedDay))}</strong>
                <small>
                  {Math.round(selectedRatio * 100)}% completado
                </small>
              </div>
              {selectedDay !== today ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setCalMonth(currentMonth);
                    setSelectedDay(today);
                  }}
                >
                  Ir a hoy
                </Button>
              ) : null}
            </div>
            {detailHabits.length === 0 ? (
              <p className="muted-text">
                {state.habits.length === 0
                  ? 'Sin hábitos todavía.'
                  : 'Aún no existían hábitos en esta fecha.'}
              </p>
            ) : (
              <ul className="day-detail__list">
                {detailHabits.map((habit) => {
                  const done = Boolean(habit.log[selectedDay]);
                  return (
                    <li key={habit.id}>
                      <button
                        type="button"
                        className={`day-habit${done ? ' is-done' : ''}`}
                        onClick={() => toggleHabit(habit.id, selectedDay)}
                        aria-pressed={done}
                      >
                        <span>{habit.emoji}</span>
                        <span>{habit.name}</span>
                        <i
                          className={`day-habit__dot${done ? ' is-on' : ''}`}
                          style={
                            done
                              ? { background: habit.color, color: inkOn(habit.color) }
                              : undefined
                          }
                        >
                          {done ? <Check size={11} strokeWidth={3} /> : null}
                        </i>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>
      </div>
      </section>

      <Modal
        open={formOpen}
        onClose={closeForm}
        eyebrow={editing ? 'Editar' : 'Nuevo'}
        title={editing ? 'Editar hábito' : 'Crear un hábito'}
        footer={
          <>
            <Button variant="ghost" onClick={closeForm}>
              Cancelar
            </Button>
            <Button type="submit" form="habit-form">
              {editing ? 'Guardar cambios' : 'Crear hábito'}
            </Button>
          </>
        }
      >
        <HabitForm
          key={editing?.id ?? 'nuevo'}
          initial={editing}
          onSubmit={(input) => {
            if (editing) updateHabit(editing.id, input);
            else addHabit(input);
            closeForm();
          }}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title="Eliminar hábito"
        text={
          toDelete
            ? `Se eliminará “${toDelete.name}” y todo su historial de marcas. Esta acción no se puede deshacer.`
            : ''
        }
        onConfirm={() => {
          if (toDelete) deleteHabit(toDelete.id);
        }}
      />
    </>
  );
}
