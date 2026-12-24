import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Check,
  Clock,
  Pencil,
  Plus,
  RotateCcw,
  Sunrise,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/layout/AppShell';
import {
  Button,
  Card,
  EmojiChoice,
  EmptyState,
  IconButton,
  Pill,
  ProgressBar,
  Ring,
  Segmented,
} from '../components/ui/primitives';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { ROUTINE_EMOJIS } from '../lib/categories';
import type { Routine, RoutineBlock, RoutineTask } from '../lib/types';
import {
  capitalize,
  currentBlock,
  formatDateFull,
  formatDuration,
  todayISO,
} from '../lib/utils';

const BLOCKS: Array<{ id: RoutineBlock; label: string; emoji: string; hint: string }> = [
  { id: 'manana', label: 'Día', emoji: '🌅', hint: 'Cómo empieza tu día' },
  { id: 'tarde', label: 'Tarde', emoji: '☀️', hint: 'Tu energía del medio día' },
  { id: 'noche', label: 'Noche', emoji: '🌙', hint: 'Cómo cierras' },
];

function RoutineForm({
  initial,
  defaultBlock,
  onSubmit,
}: {
  initial: Routine | null;
  defaultBlock: RoutineBlock;
  onSubmit: (input: { name: string; emoji: string; block: RoutineBlock }) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [emoji, setEmoji] = useState(initial?.emoji ?? '🌅');
  const [block, setBlock] = useState<RoutineBlock>(initial?.block ?? defaultBlock);
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Ponle un nombre a tu rutina.');
      return;
    }
    setError('');
    onSubmit({ name: name.trim(), emoji, block });
  };

  return (
    <form id="routine-form" className="form" onSubmit={handleSubmit}>
      <label className="field">
        <span className="field__label">Nombre de la rutina</span>
        <input
          className="input"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ej. Arranque suave"
          maxLength={50}
          autoFocus
        />
      </label>
      <div className="field">
        <span className="field__label">Emoji</span>
        <EmojiChoice options={ROUTINE_EMOJIS} value={emoji} onChange={setEmoji} />
      </div>
      <div className="field">
        <span className="field__label">Franja del día</span>
        <Segmented
          ariaLabel="Franja del día"
          value={block}
          onChange={setBlock}
          options={BLOCKS.map((item) => ({ value: item.id, label: `${item.emoji} ${item.label}` }))}
        />
      </div>
      {error ? <p className="form-error">{error}</p> : null}
    </form>
  );
}

function TaskForm({
  initial,
  onSubmit,
}: {
  initial: RoutineTask | null;
  onSubmit: (input: { title: string; time: string; duration: number }) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [time, setTime] = useState(initial?.time ?? '08:00');
  const [duration, setDuration] = useState(initial ? String(initial.duration) : '10');
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError('Escribe qué vas a hacer.');
      return;
    }
    const minutes = Number(duration);
    if (!Number.isFinite(minutes) || minutes <= 0) {
      setError('La duración debe ser mayor a cero minutos.');
      return;
    }
    setError('');
    onSubmit({ title: title.trim(), time, duration: Math.round(minutes) });
  };

  return (
    <form id="task-form" className="form" onSubmit={handleSubmit}>
      <label className="field">
        <span className="field__label">Tarea</span>
        <input
          className="input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Ej. Revisar pendientes"
          maxLength={70}
          autoFocus
        />
      </label>
      <div className="form-grid">
        <label className="field">
          <span className="field__label">Hora</span>
          <input
            className="input"
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
          />
        </label>
        <label className="field">
          <span className="field__label">Duración (min)</span>
          <input
            className="input"
            type="number"
            min={1}
            max={480}
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
          />
        </label>
      </div>
      {error ? <p className="form-error">{error}</p> : null}
    </form>
  );
}

export function Routines({ embedded = false }: { embedded?: boolean }) {
  const {
    state,
    addRoutine,
    updateRoutine,
    deleteRoutine,
    addRoutineTask,
    updateRoutineTask,
    deleteRoutineTask,
    toggleRoutineTask,
    resetRoutineDay,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = todayISO();
  const block = currentBlock();
  const checks = state.routineLog[today] ?? {};

  const [routineOpen, setRoutineOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  const [formBlock, setFormBlock] = useState<RoutineBlock>(block);
  const [taskTarget, setTaskTarget] = useState<{ routine: Routine; task: RoutineTask | null } | null>(
    null,
  );
  const [toDeleteRoutine, setToDeleteRoutine] = useState<Routine | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    if (embedded) return;
    if (searchParams.get('nuevo') !== '1') return;
    setEditingRoutine(null);
    setRoutineOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete('nuevo');
    setSearchParams(next, { replace: true });
  }, [embedded, searchParams, setSearchParams]);

  const totalTasks = state.routines.flatMap((routine) => routine.tasks).length;
  const doneTasks = state.routines
    .flatMap((routine) => routine.tasks)
    .filter((task) => checks[task.id]).length;

  const closeRoutineForm = () => {
    setRoutineOpen(false);
    setEditingRoutine(null);
  };
  const openNewRoutine = (targetBlock: RoutineBlock) => {
    setEditingRoutine(null);
    setFormBlock(targetBlock);
    setRoutineOpen(true);
  };

  return (
    <>
      {embedded ? (
        <div className="embedded-section-heading">
          <div>
            <p className="eyebrow">Actividades del día</p>
            <h2>Tareas por momento</h2>
            <p>{capitalize(formatDateFull(today))}</p>
          </div>
          <div className="page-head__actions">
            <Button variant="ghost" onClick={() => setResetOpen(true)} disabled={doneTasks === 0}>
              <RotateCcw size={15} /> Reiniciar día
            </Button>
            <Button onClick={() => openNewRoutine(block)}>
              <Plus size={16} /> Nueva rutina
            </Button>
          </div>
        </div>
      ) : (
        <PageHeader
          eyebrow="Rutinas"
          title="Tu día, en bloques amables"
          subtitle={capitalize(formatDateFull(today))}
          actions={
            <>
              <Button variant="ghost" onClick={() => setResetOpen(true)} disabled={doneTasks === 0}>
                <RotateCcw size={15} /> Reiniciar día
              </Button>
              <Button onClick={() => openNewRoutine(block)}>
                <Plus size={16} /> Nueva actividad
              </Button>
            </>
          }
        />
      )}

      <Card className="routine-summary rise">
        <div>
          <p className="eyebrow">Avance de hoy</p>
          <strong className="routine-summary__value">
            {doneTasks}
            <span> / {totalTasks} tareas</span>
          </strong>
        </div>
        <div className="routine-summary__bar">
          <ProgressBar
            value={totalTasks ? (doneTasks / totalTasks) * 100 : 0}
            color="var(--sage)"
            height={10}
          />
          <small>
            {totalTasks === 0
              ? 'Crea tu primera rutina para empezar.'
              : doneTasks === totalTasks
                ? 'Todo listo por hoy. Disfruta el resto del día.'
                : 'Ve tachando lo que completes; el orden importa menos que el avance.'}
          </small>
        </div>
        <Pill tone="sage">
          {totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0}%
        </Pill>
      </Card>

      <div className="routine-grid">
        {BLOCKS.map((definition, blockIndex) => {
          const routines = state.routines.filter((routine) => routine.block === definition.id);
          const blockTasks = routines.flatMap((routine) => routine.tasks);
          const blockDone = blockTasks.filter((task) => checks[task.id]).length;
          const isNow = definition.id === block;
          return (
            <section
              key={definition.id}
              className={`routine-col rise${isNow ? ' routine-col--now' : ''}`}
              style={{ animationDelay: `${blockIndex * 70}ms` }}
            >
              <header className="routine-col__head">
                <span className="routine-col__emoji">{definition.emoji}</span>
                <div>
                  <h2>{definition.label}</h2>
                  <small>{definition.hint}</small>
                </div>
                {isNow ? <Pill tone="terra">Ahora</Pill> : null}
              </header>
              <div className="routine-col__progress">
                <ProgressBar
                  value={blockTasks.length ? (blockDone / blockTasks.length) * 100 : 0}
                  color="var(--ocher)"
                  height={5}
                />
                <small>
                  {blockDone}/{blockTasks.length} completadas
                </small>
              </div>

              {routines.length === 0 ? (
                <button
                  type="button"
                  className="routine-empty"
                  onClick={() => openNewRoutine(definition.id)}
                >
                  <Plus size={16} /> Agregar una rutina
                </button>
              ) : (
                routines.map((routine) => {
                  const done = routine.tasks.filter((task) => checks[task.id]).length;
                  const pct = routine.tasks.length
                    ? Math.round((done / routine.tasks.length) * 100)
                    : 0;
                  const sortedTasks = [...routine.tasks].sort((a, b) =>
                    a.time.localeCompare(b.time),
                  );
                  return (
                    <article className="routine-card" key={routine.id}>
                      <header className="routine-card__head">
                        <span className="routine-card__emoji">{routine.emoji}</span>
                        <div className="routine-card__title">
                          <strong>{routine.name}</strong>
                          <small>
                            {routine.tasks.reduce((sum, task) => sum + task.duration, 0)} min ·{' '}
                            {routine.tasks.length}{' '}
                            {routine.tasks.length === 1 ? 'tarea' : 'tareas'}
                          </small>
                        </div>
                        <Ring
                          value={pct}
                          size={40}
                          stroke={4}
                          color="var(--sage)"
                          track="var(--paper-deep)"
                        >
                          <span className="ring__tiny">{pct}%</span>
                        </Ring>
                        <div className="routine-card__actions">
                          <IconButton
                            label={`Editar ${routine.name}`}
                            onClick={() => {
                              setEditingRoutine(routine);
                              setRoutineOpen(true);
                            }}
                          >
                            <Pencil size={14} />
                          </IconButton>
                          <IconButton
                            label={`Eliminar ${routine.name}`}
                            tone="danger"
                            onClick={() => setToDeleteRoutine(routine)}
                          >
                            <Trash2 size={14} />
                          </IconButton>
                        </div>
                      </header>

                      {sortedTasks.length === 0 ? (
                        <p className="routine-card__empty">Aún sin tareas. Agrega la primera.</p>
                      ) : (
                        <ul className="task-list">
                          {sortedTasks.map((task) => {
                            const taskDone = Boolean(checks[task.id]);
                            return (
                              <li
                                key={task.id}
                                className={`task-row task-row--routine${taskDone ? ' is-done' : ''}`}
                              >
                                <button
                                  type="button"
                                  className={`check check--sm${taskDone ? ' is-on' : ''}`}
                                  style={{ '--accent': 'var(--sage)' } as CSSProperties}
                                  onClick={() => toggleRoutineTask(task.id, today)}
                                  aria-label={`${taskDone ? 'Desmarcar' : 'Marcar'} ${task.title}`}
                                  aria-pressed={taskDone}
                                >
                                  {taskDone ? <Check size={12} strokeWidth={3} /> : null}
                                </button>
                                <button
                                  type="button"
                                  className="task-row__text task-row__text--button"
                                  onClick={() => setTaskTarget({ routine, task })}
                                >
                                  <strong>{task.title}</strong>
                                  <small>
                                    <Clock size={11} /> {task.time} · {formatDuration(task.duration)}
                                  </small>
                                </button>
                                <IconButton
                                  label={`Eliminar ${task.title}`}
                                  tone="danger"
                                  className="task-row__delete"
                                  onClick={() => deleteRoutineTask(routine.id, task.id)}
                                >
                                  <Trash2 size={13} />
                                </IconButton>
                              </li>
                            );
                          })}
                        </ul>
                      )}

                      <button
                        type="button"
                        className="add-task"
                        onClick={() => setTaskTarget({ routine, task: null })}
                      >
                        <Plus size={14} /> Agregar tarea
                      </button>
                    </article>
                  );
                })
              )}
            </section>
          );
        })}
      </div>

      {state.routines.length === 0 ? (
        <Card className="rise">
          <EmptyState
            icon={<Sunrise size={22} />}
            title="Dale forma a tu día"
            text="Crea una rutina para el día, la tarde o la noche y agrúpale tareas con hora."
            action={
              <Button size="sm" onClick={() => openNewRoutine(block)}>
                Crear mi primera rutina
              </Button>
            }
          />
        </Card>
      ) : null}

      <Modal
        open={routineOpen}
        onClose={closeRoutineForm}
        eyebrow={editingRoutine ? 'Editar' : 'Nueva'}
        title={editingRoutine ? 'Editar rutina' : 'Crear rutina'}
        footer={
          <>
            <Button variant="ghost" onClick={closeRoutineForm}>
              Cancelar
            </Button>
            <Button type="submit" form="routine-form">
              {editingRoutine ? 'Guardar cambios' : 'Crear rutina'}
            </Button>
          </>
        }
      >
        <RoutineForm
          key={editingRoutine?.id ?? 'nueva'}
          initial={editingRoutine}
          defaultBlock={formBlock}
          onSubmit={(input) => {
            if (editingRoutine) updateRoutine(editingRoutine.id, input);
            else addRoutine(input);
            closeRoutineForm();
          }}
        />
      </Modal>

      <Modal
        open={Boolean(taskTarget)}
        onClose={() => setTaskTarget(null)}
        eyebrow={taskTarget?.routine.name ?? ''}
        title={taskTarget?.task ? 'Editar tarea' : 'Nueva tarea'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setTaskTarget(null)}>
              Cancelar
            </Button>
            <Button type="submit" form="task-form">
              {taskTarget?.task ? 'Guardar cambios' : 'Agregar tarea'}
            </Button>
          </>
        }
      >
        {taskTarget ? (
          <TaskForm
            key={taskTarget.task?.id ?? 'nueva'}
            initial={taskTarget.task}
            onSubmit={(input) => {
              if (taskTarget.task) {
                updateRoutineTask(taskTarget.routine.id, taskTarget.task.id, input);
              } else {
                addRoutineTask(taskTarget.routine.id, input);
              }
              setTaskTarget(null);
            }}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(toDeleteRoutine)}
        onClose={() => setToDeleteRoutine(null)}
        title="Eliminar rutina"
        text={
          toDeleteRoutine
            ? `Se eliminará “${toDeleteRoutine.name}” con sus ${toDeleteRoutine.tasks.length} tareas. Esta acción no se puede deshacer.`
            : ''
        }
        onConfirm={() => {
          if (toDeleteRoutine) deleteRoutine(toDeleteRoutine.id);
        }}
      />

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reiniciar el día"
        text="Se desmarcarán todas las tareas de rutina de hoy. Tus rutinas y tareas seguirán existiendo."
        confirmLabel="Reiniciar"
        onConfirm={() => resetRoutineDay(today)}
      />
    </>
  );
}
