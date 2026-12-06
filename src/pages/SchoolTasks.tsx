import { useMemo, useState, type FormEvent } from 'react';
import { BookOpenCheck, Check, Circle, Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/layout/AppShell';
import { Button, Card, CardHead, EmptyState, IconButton, Pill, Segmented } from '../components/ui/primitives';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import type { SchoolTask, SchoolTaskPriority } from '../lib/types';
import { capitalize, formatDateFull, todayISO } from '../lib/utils';

type TaskFilter = 'todas' | 'pendientes' | 'completadas';

const PRIORITIES: Array<{ value: SchoolTaskPriority; label: string }> = [
  { value: 'alta', label: 'Alta' },
  { value: 'media', label: 'Media' },
  { value: 'baja', label: 'Baja' },
];

function SchoolTaskForm({
  initial,
  onSubmit,
}: {
  initial: SchoolTask | null;
  onSubmit: (input: Omit<SchoolTask, 'id' | 'done'>) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [subject, setSubject] = useState(initial?.subject ?? '');
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? todayISO());
  const [priority, setPriority] = useState<SchoolTaskPriority>(initial?.priority ?? 'media');
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !subject.trim()) {
      setError('Completa la tarea y la materia.');
      return;
    }
    if (!dueDate) {
      setError('Elige una fecha de entrega.');
      return;
    }
    setError('');
    onSubmit({ title: title.trim(), subject: subject.trim(), dueDate, priority });
  };

  return (
    <form id="school-task-form" className="form" onSubmit={handleSubmit}>
      <label className="field">
        <span className="field__label">Tarea o actividad</span>
        <input className="input" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ej. Ensayo sobre la Revolución" maxLength={90} autoFocus />
      </label>
      <div className="form-grid">
        <label className="field">
          <span className="field__label">Materia</span>
          <input className="input" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Ej. Historia" maxLength={40} />
        </label>
        <label className="field">
          <span className="field__label">Fecha de entrega</span>
          <input className="input" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        </label>
      </div>
      <div className="field">
        <span className="field__label">Prioridad</span>
        <Segmented ariaLabel="Prioridad de la tarea" value={priority} onChange={setPriority} options={PRIORITIES} />
      </div>
      {error ? <p className="form-error">{error}</p> : null}
    </form>
  );
}

export function SchoolTasks() {
  const { state, addSchoolTask, updateSchoolTask, deleteSchoolTask, toggleSchoolTask } = useApp();
  const [filter, setFilter] = useState<TaskFilter>('pendientes');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolTask | null>(null);
  const [toDelete, setToDelete] = useState<SchoolTask | null>(null);
  const today = todayISO();
  const pending = state.schoolTasks.filter((task) => !task.done).length;
  const completed = state.schoolTasks.length - pending;
  const visibleTasks = useMemo(
    () => state.schoolTasks
      .filter((task) => filter === 'todas' || (filter === 'pendientes' ? !task.done : task.done))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [state.schoolTasks, filter],
  );

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  return (
    <>
      <PageHeader eyebrow="Organización · Escuela" title="Tareas escolares" subtitle="Ten claras tus entregas y avanza una actividad a la vez." actions={<Button onClick={openNew}><Plus size={16} /> Agregar tarea</Button>} />

      <div className="school-hero rise">
        <div><p className="eyebrow">Tu avance</p><strong>{pending === 0 ? 'Todo al día' : `${pending} ${pending === 1 ? 'tarea pendiente' : 'tareas pendientes'}`}</strong><span>{completed} completadas · {state.schoolTasks.length} en total</span></div>
        <BookOpenCheck size={44} strokeWidth={1.3} />
      </div>

      <Card className="rise school-tasks-card">
        <CardHead title="Mi lista escolar" subtitle="Ordenada por fecha de entrega." action={<Button variant="secondary" size="sm" onClick={openNew}><Plus size={15} /> Nueva</Button>} />
        <div className="filters school-task-filters">
          <Segmented ariaLabel="Filtrar tareas" value={filter} onChange={setFilter} options={[{ value: 'pendientes', label: 'Pendientes', count: pending }, { value: 'completadas', label: 'Completadas', count: completed }, { value: 'todas', label: 'Todas', count: state.schoolTasks.length }]} />
        </div>
        {visibleTasks.length === 0 ? (
          <EmptyState icon={<BookOpenCheck size={22} />} title={filter === 'completadas' ? 'Aún no completas tareas' : 'No tienes tareas pendientes'} text={filter === 'completadas' ? 'Cuando termines una actividad aparecerá aquí.' : 'Agrega tu primera tarea escolar para organizar tus entregas.'} action={filter !== 'completadas' ? <Button size="sm" onClick={openNew}>Agregar tarea</Button> : undefined} />
        ) : (
          <div className="school-task-list">
            {visibleTasks.map((task) => {
              const overdue = !task.done && task.dueDate < today;
              return (
                <div className={`school-task-row${task.done ? ' is-done' : ''}${overdue ? ' is-overdue' : ''}`} key={task.id}>
                  <button type="button" className="school-task-check" onClick={() => toggleSchoolTask(task.id)} aria-label={task.done ? `Marcar ${task.title} como pendiente` : `Completar ${task.title}`} aria-pressed={task.done}>{task.done ? <Check size={15} /> : <Circle size={18} />}</button>
                  <div className="school-task-main"><strong>{task.title}</strong><span>{task.subject} · {overdue ? 'Vencida' : capitalize(formatDateFull(task.dueDate))}</span></div>
                  <Pill tone={task.priority === 'alta' ? 'wine' : task.priority === 'media' ? 'ocher' : 'neutral'}>{task.priority}</Pill>
                  <div className="school-task-actions"><IconButton label={`Editar ${task.title}`} onClick={() => { setEditing(task); setFormOpen(true); }}><Pencil size={15} /></IconButton><IconButton label={`Eliminar ${task.title}`} tone="danger" onClick={() => setToDelete(task)}><Trash2 size={15} /></IconButton></div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} eyebrow={editing ? 'Editar' : 'Nueva'} title={editing ? 'Editar tarea escolar' : 'Agregar tarea escolar'} footer={<><Button variant="ghost" onClick={() => setFormOpen(false)}>Cancelar</Button><Button type="submit" form="school-task-form">{editing ? 'Guardar cambios' : 'Agregar tarea'}</Button></>}>
        <SchoolTaskForm key={editing?.id ?? 'nueva'} initial={editing} onSubmit={(input) => { if (editing) updateSchoolTask(editing.id, input); else addSchoolTask(input); setFormOpen(false); }} />
      </Modal>
      <ConfirmDialog open={Boolean(toDelete)} onClose={() => setToDelete(null)} title="Eliminar tarea" text={toDelete ? `Se eliminará “${toDelete.title}” de ${toDelete.subject}. Esta acción no se puede deshacer.` : ''} onConfirm={() => { if (toDelete) deleteSchoolTask(toDelete.id); }} />
    </>
  );
}
