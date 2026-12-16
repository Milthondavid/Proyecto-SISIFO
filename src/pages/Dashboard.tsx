import { useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  Flame,
  Leaf,
  Plus,
  Sparkles,
  Sunrise,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PageHeader } from '../components/layout/AppShell';
import { MiniBars } from '../components/charts/Charts';
import {
  Button,
  Card,
  CardHead,
  EmptyState,
  IconButton,
  Pill,
} from '../components/ui/primitives';
import { monthTotals, monthlySeries, routineStats } from '../lib/selectors';
import { categoryMeta } from '../lib/categories';
import {
  capitalize,
  currentBlock,
  formatDateLong,
  formatDateShort,
  formatMoney,
  greeting,
  habitStreak,
  inkOn,
  monthKey,
  monthLabel,
  sortByDateDesc,
  todayISO,
  WEEKDAY_LETTERS,
  weekDays,
} from '../lib/utils';
import type { RoutineBlock } from '../lib/types';

const BLOCK_LABEL: Record<RoutineBlock, string> = {
  manana: 'Día',
  tarde: 'Tarde',
  noche: 'Noche',
};

const BLOCK_EMOJI: Record<RoutineBlock, string> = {
  manana: '🌅',
  tarde: '☀️',
  noche: '🌙',
};

export function Dashboard() {
  const { state, toggleHabit, toggleRoutineTask } = useApp();
  const navigate = useNavigate();
  const [demoHidden, setDemoHidden] = useState(false);
  const today = todayISO();
  const key = monthKey(today);
  const currency = state.settings.currency;
  const totals = monthTotals(state.transactions, key);
  const series = monthlySeries(state.transactions, key);
  const stats = routineStats(state, today);
  const doneHabits = state.habits.filter((habit) => habit.log[today]).length;
  const habitPct = state.habits.length
    ? Math.round((doneHabits / state.habits.length) * 100)
    : 0;
  const block = currentBlock();
  const blockRoutines = state.routines.filter((routine) => routine.block === block);
  const blockTasks = blockRoutines.flatMap((routine) => routine.tasks);
  const checks = state.routineLog[today] ?? {};
  const blockDone = blockTasks.filter((task) => checks[task.id]).length;
  const recent = sortByDateDesc(state.transactions).slice(0, 5);
  const weeklyProgress = weekDays(today).map((date, index) => {
    const habits = state.habits.filter((habit) => habit.createdAt <= date);
    const routineTasks = state.routines.flatMap((routine) => routine.tasks);
    const routineChecks = state.routineLog[date] ?? {};
    const doneHabitsForDay = habits.filter((habit) => habit.log[date]).length;
    const doneRoutineTasks = routineTasks.filter((task) => routineChecks[task.id]).length;
    return {
      date,
      label: WEEKDAY_LETTERS[index],
      habitPct: habits.length ? Math.round((doneHabitsForDay / habits.length) * 100) : 0,
      routinePct: routineTasks.length
        ? Math.round((doneRoutineTasks / routineTasks.length) * 100)
        : 0,
      isToday: date === today,
      isFuture: date > today,
    };
  });

  return (
    <>
      <PageHeader
        eyebrow={capitalize(formatDateLong(today))}
        title={`${greeting()}, ${state.settings.name || 'tú'}`}
        subtitle="Este es tu panorama de hoy. Un paso a la vez."
        actions={
          <Button onClick={() => navigate('/finanzas?nuevo=1')}>
            <Plus size={16} /> Nuevo movimiento
          </Button>
        }
      />

      {state.demo && !demoHidden ? (
        <div className="demo-banner">
          <Sparkles size={16} />
          <p>
            <strong>Estás viendo datos de ejemplo.</strong> Edítalos o vacíalos desde Ajustes
            para empezar con los tuyos.
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.dispatchEvent(new Event('miplan:open-settings'))}
          >
            Abrir ajustes
          </Button>
          <IconButton label="Ocultar aviso" onClick={() => setDemoHidden(true)}>
            <X size={15} />
          </IconButton>
        </div>
      ) : null}

      <div className="dash-top">
        <Card className="hero rise">
          <div className="hero__top">
            <div>
              <p className="eyebrow">Balance de {monthLabel(key)}</p>
              <p className="hero__amount">{formatMoney(totals.balance, currency)}</p>
              <div className="hero__split">
                <span className="hero__chip hero__chip--in">
                  <ArrowUpRight size={14} />
                  {formatMoney(totals.income, currency)}
                  <small>ingresos</small>
                </span>
                <span className="hero__chip hero__chip--out">
                  <ArrowDownRight size={14} />
                  {formatMoney(totals.expense, currency)}
                  <small>gastos</small>
                </span>
              </div>
            </div>
            <span className="hero__rate">
              <small>Tasa de ahorro</small>
              <strong>{totals.savingsRate}%</strong>
            </span>
          </div>
          <MiniBars data={series} />
          <div className="hero__foot">
            <span>Ingresos y gastos de los últimos 6 meses</span>
            <Link to="/finanzas" className="text-link text-link--light">
              Ver finanzas <ArrowRight size={14} />
            </Link>
          </div>
        </Card>

        <Card className="dash-focus rise">
          <CardHead
            title="Tu día"
            subtitle="Hábitos y rutinas en un solo lugar"
            action={
              <Link to="/habitos" className="text-link">
                Ver hábitos <ArrowRight size={14} />
              </Link>
            }
          />
          <div className="dash-focus__metrics">
            <div className="dash-focus__metric dash-focus__metric--habits">
              <p className="eyebrow">Hábitos de hoy</p>
              <strong className="dash-focus__percent">{habitPct}%</strong>
              <span className="dash-focus__count">
                {doneHabits}/{state.habits.length} completados
              </span>
              <span className="dash-focus__bar" aria-hidden="true">
                <span style={{ width: `${habitPct}%` }} />
              </span>
            </div>
            <div className="dash-focus__metric dash-focus__metric--routines">
              <p className="eyebrow">Rutinas de hoy</p>
              <strong className="dash-focus__percent">{stats.pct}%</strong>
              <span className="dash-focus__count">
                {stats.done}/{stats.total} tareas completadas
              </span>
              <span className="dash-focus__bar" aria-hidden="true">
                <span style={{ width: `${stats.pct}%` }} />
              </span>
            </div>
          </div>
          <div className="weekly-progress">
        <CardHead
          title="Cumplimiento de esta semana"
          subtitle="Hábitos y tareas de rutina · lunes a domingo"
          action={
            <div className="weekly-progress__legend" aria-label="Leyenda de la gráfica">
              <span><i className="weekly-progress__dot weekly-progress__dot--habits" /> Hábitos</span>
              <span><i className="weekly-progress__dot weekly-progress__dot--routines" /> Rutinas</span>
            </div>
          }
        />
        <div className="weekly-progress__chart">
          {weeklyProgress.map((day) => (
            <div
              key={day.date}
              className={`weekly-progress__day${day.isToday ? ' is-today' : ''}${day.isFuture ? ' is-future' : ''}`}
              title={`${day.date}: hábitos ${day.habitPct}% · rutinas ${day.routinePct}%`}
            >
              <div className="weekly-progress__bars" aria-hidden="true">
                <span
                  className="weekly-progress__bar weekly-progress__bar--habits"
                  style={{ height: `${Math.max(day.habitPct, day.habitPct > 0 ? 5 : 2)}%` }}
                />
                <span
                  className="weekly-progress__bar weekly-progress__bar--routines"
                  style={{ height: `${Math.max(day.routinePct, day.routinePct > 0 ? 5 : 2)}%` }}
                />
              </div>
              <strong>{day.label}</strong>
            </div>
          ))}
        </div>
          </div>
        </Card>
      </div>

      <div className="dash-mid">
        <Card className="rise">
          <CardHead
            title="Hábitos de hoy"
            subtitle={`${doneHabits} de ${state.habits.length} completados`}
            action={
              <Link to="/habitos" className="text-link">
                Ver todos <ArrowRight size={14} />
              </Link>
            }
          />
          {state.habits.length === 0 ? (
            <EmptyState
              icon={<Leaf size={22} />}
              title="Empieza con un hábito pequeño"
              text="Tomar agua, leer diez minutos o caminar. Algo que puedas repetir mañana."
              action={
                <Button size="sm" onClick={() => navigate('/habitos?nuevo=1')}>
                  Crear mi primer hábito
                </Button>
              }
            />
          ) : (
            <ul className="check-list">
              {state.habits.map((habit) => {
                const done = Boolean(habit.log[today]);
                const streak = habitStreak(habit.log, today);
                return (
                  <li key={habit.id} className={`check-row${done ? ' is-done' : ''}`}>
                    <button
                      type="button"
                      className={`check${done ? ' is-on' : ''}`}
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
                      {done ? <Check size={14} strokeWidth={3} /> : null}
                    </button>
                    <span className="check-row__emoji" style={{ background: `${habit.color}1f` }}>
                      {habit.emoji}
                    </span>
                    <div className="check-row__text">
                      <strong>{habit.name}</strong>
                      <small>
                        <Flame size={12} /> {streak} {streak === 1 ? 'día' : 'días'} de racha
                      </small>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="rise" style={{ animationDelay: '80ms' }}>
          <CardHead
            title={`${BLOCK_EMOJI[block]} Ahora: ${BLOCK_LABEL[block].toLowerCase()}`}
            subtitle={`${blockDone} de ${blockTasks.length} tareas de rutina`}
            action={
              <Link to="/rutinas" className="text-link">
                Ver rutinas <ArrowRight size={14} />
              </Link>
            }
          />
          {blockTasks.length === 0 ? (
            <EmptyState
              icon={<Sunrise size={22} />}
              title="Esta franja está libre"
              text="Agrega una rutina para darle forma a tu día, tarde o noche."
              action={
                <Button size="sm" onClick={() => navigate('/rutinas?nuevo=1')}>
                  Crear una rutina
                </Button>
              }
            />
          ) : (
            <ul className="task-list">
              {blockTasks.slice(0, 6).map((task) => {
                const done = Boolean(checks[task.id]);
                return (
                  <li key={task.id} className={`task-row${done ? ' is-done' : ''}`}>
                    <button
                      type="button"
                      className={`check check--sm${done ? ' is-on' : ''}`}
                      onClick={() => toggleRoutineTask(task.id, today)}
                      aria-label={`${done ? 'Desmarcar' : 'Marcar'} ${task.title}`}
                      aria-pressed={done}
                    >
                      {done ? <Check size={12} strokeWidth={3} /> : null}
                    </button>
                    <div className="task-row__text">
                      <strong>{task.title}</strong>
                      <small>
                        {task.time} · {task.duration} min
                      </small>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="dash-low">
        <Card className="rise">
          <CardHead
            title="Últimos movimientos"
            subtitle="Los más recientes"
            action={
              <Link to="/finanzas" className="text-link">
                Ver historial <ArrowRight size={14} />
              </Link>
            }
          />
          {recent.length === 0 ? (
            <EmptyState
              icon={<Wallet size={22} />}
              title="Todavía no hay movimientos"
              text="Registra tu primer ingreso o gasto para empezar a ver el panorama."
              action={
                <Button size="sm" onClick={() => navigate('/finanzas?nuevo=1')}>
                  Registrar movimiento
                </Button>
              }
            />
          ) : (
            <ul className="tx-mini-list">
              {recent.map((transaction) => {
                const meta = categoryMeta(transaction.category, transaction.type);
                return (
                  <li key={transaction.id} className="tx-mini">
                    <span className="tx-mini__icon" style={{ background: `${meta.color}1c` }}>
                      {meta.emoji}
                    </span>
                    <div className="tx-mini__text">
                      <strong>{transaction.note || meta.name}</strong>
                      <small>
                        {meta.name} · {formatDateShort(transaction.date)}
                      </small>
                    </div>
                    <span
                      className={`tx-mini__amount tx-mini__amount--${transaction.type}`}
                    >
                      {transaction.type === 'ingreso' ? '+' : '−'}
                      {formatMoney(transaction.amount, currency)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="dash-low__foot">
            <Pill tone="sage">{formatMoney(totals.income, currency)} ingresos</Pill>
            <Pill tone="terra">{formatMoney(totals.expense, currency)} gastos</Pill>
          </div>
        </Card>
      </div>
    </>
  );
}
