import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  AppState,
  Budget,
  CreditPayment,
  PaymentCard,
  SchoolTask,
  Goal,
  Habit,
  Milestone,
  Routine,
  RoutineTask,
  Settings,
  Transaction,
} from '../lib/types';
import { createEmptyState, createSeedState } from '../lib/seed';
import { loadState, normalizeState, saveState } from '../lib/storage';
import { reconcileDebitBalances, roundMoney } from '../lib/ledger';
import { syncLocalNotifications } from '../lib/notifications';
import { todayISO, uid } from '../lib/utils';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';

interface AppContextValue {
  state: AppState;
  updateSettings: (patch: Partial<Settings>) => void;
  resetData: (mode: 'demo' | 'empty') => void;

  addTransaction: (input: Omit<Transaction, 'id'>) => void;
  updateTransaction: (id: string, patch: Partial<Omit<Transaction, 'id'>>) => void;
  deleteTransaction: (id: string) => void;
  setBudget: (category: string, amount: number) => void;
  removeBudget: (category: string) => void;

  addCard: (input: Omit<PaymentCard, 'id'>) => void;
  updateCard: (id: string, patch: Partial<Omit<PaymentCard, 'id'>>) => void;
  deleteCard: (id: string) => void;
  addCreditPayment: (input: Omit<CreditPayment, 'id'>) => void;
  deleteCreditPayment: (id: string) => void;

  addSchoolTask: (input: Omit<SchoolTask, 'id' | 'done'>) => void;
  updateSchoolTask: (id: string, patch: Partial<Omit<SchoolTask, 'id'>>) => void;
  deleteSchoolTask: (id: string) => void;
  toggleSchoolTask: (id: string) => void;

  addHabit: (input: Omit<Habit, 'id' | 'createdAt' | 'log'>) => void;
  updateHabit: (id: string, patch: Partial<Omit<Habit, 'id' | 'log'>>) => void;
  deleteHabit: (id: string) => void;
  toggleHabit: (id: string, date: string) => void;

  addRoutine: (input: Omit<Routine, 'id' | 'tasks'>) => void;
  updateRoutine: (id: string, patch: Partial<Omit<Routine, 'id' | 'tasks'>>) => void;
  deleteRoutine: (id: string) => void;
  addRoutineTask: (routineId: string, input: Omit<RoutineTask, 'id'>) => void;
  updateRoutineTask: (routineId: string, taskId: string, patch: Partial<Omit<RoutineTask, 'id'>>) => void;
  deleteRoutineTask: (routineId: string, taskId: string) => void;
  toggleRoutineTask: (taskId: string, date: string) => void;
  resetRoutineDay: (date: string) => void;

  addGoal: (input: Omit<Goal, 'id' | 'createdAt' | 'completedAt' | 'milestones'>) => void;
  updateGoal: (id: string, patch: Partial<Omit<Goal, 'id' | 'createdAt' | 'milestones'>>) => void;
  deleteGoal: (id: string) => void;
  addGoalProgress: (id: string, delta: number) => void;
  setGoalStatus: (id: string, completed: boolean) => void;
  addMilestone: (goalId: string, title: string) => void;
  toggleMilestone: (goalId: string, milestoneId: string) => void;
  deleteMilestone: (goalId: string, milestoneId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState());
  const { user } = useAuth();
  const remoteReady = useRef(false);
  const syncing = useRef(false);
  const remoteUpdatedAt = useRef<string | null>(null);

  useEffect(() => {
    saveState(state);
    if (!user || !supabase || !remoteReady.current || syncing.current) return;
    syncing.current = true;
    void (async () => {
      try {
        const updatedAt = new Date().toISOString();
        if (remoteUpdatedAt.current) {
          const { data, error } = await supabase
            .from('user_app_state')
            .update({ state, updated_at: updatedAt })
            .eq('user_id', user.id)
            .eq('updated_at', remoteUpdatedAt.current)
            .select('updated_at')
            .maybeSingle();
          if (error) throw error;
          if (!data) {
            const latest = await supabase
              .from('user_app_state')
              .select('state, updated_at')
              .eq('user_id', user.id)
              .maybeSingle();
            if (latest.error) throw latest.error;
            if (latest.data?.state && typeof latest.data.state === 'object') {
              remoteUpdatedAt.current = latest.data.updated_at ?? null;
              setState(normalizeState(latest.data.state as AppState));
            }
            return;
          }
          remoteUpdatedAt.current = data.updated_at ?? updatedAt;
        } else {
          const { data, error } = await supabase
            .from('user_app_state')
            .upsert({ user_id: user.id, state, updated_at: updatedAt })
            .select('updated_at')
            .maybeSingle();
          if (error) throw error;
          remoteUpdatedAt.current = data?.updated_at ?? updatedAt;
        }
      } catch (error) {
        console.error('No se pudo sincronizar Sísifo', error instanceof Error ? error.message : error);
      } finally {
        syncing.current = false;
      }
    })();
  }, [state, user]);

  useEffect(() => {
    void syncLocalNotifications(state).catch((error) => {
      console.error('No se pudieron actualizar los avisos de Sísifo', error);
    });
  }, [state]);

  useEffect(() => {
    remoteReady.current = false;
    remoteUpdatedAt.current = null;
    if (!user || !supabase) return;
    let active = true;
    void supabase
      .from('user_app_state')
      .select('state, updated_at')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error('No se pudo cargar la copia remota', error.message);
        } else if (data?.state && typeof data.state === 'object') {
          setState(normalizeState(data.state as AppState));
          remoteUpdatedAt.current = data.updated_at ?? null;
        }
        remoteReady.current = true;
      });
    return () => {
      active = false;
    };
  }, [user]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const resetData = useCallback((mode: 'demo' | 'empty') => {
    setState((prev) =>
      mode === 'demo' ? createSeedState() : createEmptyState(prev.settings),
    );
  }, []);

  const addTransaction = useCallback((input: Omit<Transaction, 'id'>) => {
    setState((prev) => {
      const transaction = { ...input, id: uid() };
      return {
        ...prev,
        demo: false,
        transactions: [transaction, ...prev.transactions],
        cards: reconcileDebitBalances(prev.cards, [transaction, ...prev.transactions], prev.creditPayments),
      };
    });
  }, []);

  const updateTransaction = useCallback(
    (id: string, patch: Partial<Omit<Transaction, 'id'>>) => {
      setState((prev) => {
        const previous = prev.transactions.find((item) => item.id === id);
        if (!previous) return prev;
        const updated = { ...previous, ...patch };
        const transactions = prev.transactions.map((item) => (item.id === id ? updated : item));
        return {
          ...prev,
          transactions,
          cards: reconcileDebitBalances(prev.cards, transactions, prev.creditPayments),
        };
      });
    },
    [],
  );

  const deleteTransaction = useCallback((id: string) => {
    setState((prev) => {
      const transaction = prev.transactions.find((item) => item.id === id);
      if (!transaction) return prev;
      const transactions = prev.transactions.filter((item) => item.id !== id);
      return {
        ...prev,
        transactions,
        cards: reconcileDebitBalances(prev.cards, transactions, prev.creditPayments),
      };
    });
  }, []);

  const addCreditPayment = useCallback((input: Omit<CreditPayment, 'id'>) => {
    setState((prev) => {
      const payment = { ...input, id: uid() };
      return {
        ...prev,
        demo: false,
        creditPayments: [payment, ...prev.creditPayments],
        cards: reconcileDebitBalances(prev.cards, prev.transactions, [payment, ...prev.creditPayments]),
      };
    });
  }, []);

  const deleteCreditPayment = useCallback((id: string) => {
    setState((prev) => {
      const payment = prev.creditPayments.find((item) => item.id === id);
      if (!payment) return prev;
      const creditPayments = prev.creditPayments.filter((item) => item.id !== id);
      return {
        ...prev,
        creditPayments,
        cards: reconcileDebitBalances(prev.cards, prev.transactions, creditPayments),
      };
    });
  }, []);

  const setBudget = useCallback((category: string, amount: number) => {
    setState((prev) => {
      const exists = prev.budgets.some((budget) => budget.category === category);
      const budgets: Budget[] = exists
        ? prev.budgets.map((budget) =>
            budget.category === category ? { ...budget, amount } : budget,
          )
        : [...prev.budgets, { category, amount }];
      return { ...prev, demo: false, budgets };
    });
  }, []);

  const removeBudget = useCallback((category: string) => {
    setState((prev) => ({
      ...prev,
      budgets: prev.budgets.filter((budget) => budget.category !== category),
    }));
  }, []);

  const addCard = useCallback((input: Omit<PaymentCard, 'id'>) => {
    setState((prev) => ({
      ...prev,
      demo: false,
      cards: [...prev.cards, {
        ...input,
        id: uid(),
        openingAmount: input.type === 'debito' ? roundMoney(input.amount) : undefined,
      }],
    }));
  }, []);

  const updateCard = useCallback(
    (id: string, patch: Partial<Omit<PaymentCard, 'id'>>) => {
      setState((prev) => {
        const cards = prev.cards.map((card) => {
          if (card.id !== id) return card;
          const next = { ...card, ...patch };
          if (next.type === 'credito') next.openingAmount = undefined;
          if (next.type === 'debito' && patch.amount !== undefined) {
            next.openingAmount = roundMoney(
              patch.amount -
                (prev.transactions
                  .filter((transaction) => transaction.paymentMethod === 'debito' && transaction.cardId === id)
                  .reduce((sum, transaction) => sum + (transaction.type === 'ingreso' ? transaction.amount : -transaction.amount), 0) +
                  prev.creditPayments
                    .filter((payment) => payment.sourceMethod === 'debito' && payment.sourceCardId === id)
                    .reduce((sum, payment) => sum - payment.amount, 0)),
            );
          }
          return next;
        });
        return {
          ...prev,
          cards: reconcileDebitBalances(cards, prev.transactions, prev.creditPayments),
        };
      });
    },
    [],
  );

  const deleteCard = useCallback((id: string) => {
    setState((prev) => ({ ...prev, cards: prev.cards.filter((card) => card.id !== id) }));
  }, []);

  const addSchoolTask = useCallback((input: Omit<SchoolTask, 'id' | 'done'>) => {
    setState((prev) => ({
      ...prev,
      demo: false,
      schoolTasks: [...prev.schoolTasks, { ...input, id: uid(), done: false }],
    }));
  }, []);

  const updateSchoolTask = useCallback(
    (id: string, patch: Partial<Omit<SchoolTask, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        schoolTasks: prev.schoolTasks.map((task) =>
          task.id === id ? { ...task, ...patch } : task,
        ),
      }));
    },
    [],
  );

  const deleteSchoolTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      schoolTasks: prev.schoolTasks.filter((task) => task.id !== id),
    }));
  }, []);

  const toggleSchoolTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      schoolTasks: prev.schoolTasks.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task,
      ),
    }));
  }, []);

  const addHabit = useCallback((input: Omit<Habit, 'id' | 'createdAt' | 'log'>) => {
    setState((prev) => ({
      ...prev,
      demo: false,
      habits: [
        ...prev.habits,
        { ...input, block: input.block ?? 'manana', id: uid(), createdAt: todayISO(), log: {} },
      ],
    }));
  }, []);

  const updateHabit = useCallback(
    (id: string, patch: Partial<Omit<Habit, 'id' | 'log'>>) => {
      setState((prev) => ({
        ...prev,
        habits: prev.habits.map((habit) =>
          habit.id === id ? { ...habit, ...patch } : habit,
        ),
      }));
    },
    [],
  );

  const deleteHabit = useCallback((id: string) => {
    setState((prev) => ({ ...prev, habits: prev.habits.filter((habit) => habit.id !== id) }));
  }, []);

  const toggleHabit = useCallback((id: string, date: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((habit) => {
        if (habit.id !== id) return habit;
        const log = { ...habit.log };
        if (log[date]) delete log[date];
        else log[date] = true;
        return { ...habit, log };
      }),
    }));
  }, []);

  const addRoutine = useCallback((input: Omit<Routine, 'id' | 'tasks'>) => {
    setState((prev) => ({
      ...prev,
      demo: false,
      routines: [...prev.routines, { ...input, id: uid(), tasks: [] }],
    }));
  }, []);

  const updateRoutine = useCallback(
    (id: string, patch: Partial<Omit<Routine, 'id' | 'tasks'>>) => {
      setState((prev) => ({
        ...prev,
        routines: prev.routines.map((routine) =>
          routine.id === id ? { ...routine, ...patch } : routine,
        ),
      }));
    },
    [],
  );

  const deleteRoutine = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      routines: prev.routines.filter((routine) => routine.id !== id),
    }));
  }, []);

  const addRoutineTask = useCallback(
    (routineId: string, input: Omit<RoutineTask, 'id'>) => {
      setState((prev) => ({
        ...prev,
        routines: prev.routines.map((routine) =>
          routine.id === routineId
            ? { ...routine, tasks: [...routine.tasks, { ...input, id: uid() }] }
            : routine,
        ),
      }));
    },
    [],
  );

  const updateRoutineTask = useCallback(
    (routineId: string, taskId: string, patch: Partial<Omit<RoutineTask, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        routines: prev.routines.map((routine) =>
          routine.id === routineId
            ? {
                ...routine,
                tasks: routine.tasks.map((task) =>
                  task.id === taskId ? { ...task, ...patch } : task,
                ),
              }
            : routine,
        ),
      }));
    },
    [],
  );

  const deleteRoutineTask = useCallback((routineId: string, taskId: string) => {
    setState((prev) => ({
      ...prev,
      routines: prev.routines.map((routine) =>
        routine.id === routineId
          ? { ...routine, tasks: routine.tasks.filter((task) => task.id !== taskId) }
          : routine,
      ),
    }));
  }, []);

  const toggleRoutineTask = useCallback((taskId: string, date: string) => {
    setState((prev) => {
      const day = { ...(prev.routineLog[date] ?? {}) };
      if (day[taskId]) delete day[taskId];
      else day[taskId] = true;
      return { ...prev, routineLog: { ...prev.routineLog, [date]: day } };
    });
  }, []);

  const resetRoutineDay = useCallback((date: string) => {
    setState((prev) => ({ ...prev, routineLog: { ...prev.routineLog, [date]: {} } }));
  }, []);

  const addGoal = useCallback(
    (input: Omit<Goal, 'id' | 'createdAt' | 'completedAt' | 'milestones'>) => {
      setState((prev) => ({
        ...prev,
        demo: false,
        goals: [
          ...prev.goals,
          {
            ...input,
            id: uid(),
            createdAt: todayISO(),
            completedAt: input.current >= input.target ? todayISO() : null,
            milestones: [],
          },
        ],
      }));
    },
    [],
  );

  const updateGoal = useCallback(
    (id: string, patch: Partial<Omit<Goal, 'id' | 'createdAt' | 'milestones'>>) => {
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((goal) => {
          if (goal.id !== id) return goal;
          const next = { ...goal, ...patch };
          if (patch.current !== undefined || patch.target !== undefined) {
            if (next.current >= next.target) next.completedAt = goal.completedAt ?? todayISO();
            else next.completedAt = null;
          }
          return next;
        }),
      }));
    },
    [],
  );

  const deleteGoal = useCallback((id: string) => {
    setState((prev) => ({ ...prev, goals: prev.goals.filter((goal) => goal.id !== id) }));
  }, []);

  const addGoalProgress = useCallback((id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) => {
        if (goal.id !== id) return goal;
        const current = Math.max(0, Math.round((goal.current + delta) * 100) / 100);
        return {
          ...goal,
          current,
          completedAt: current >= goal.target ? goal.completedAt ?? todayISO() : null,
        };
      }),
    }));
  }, []);

  const setGoalStatus = useCallback((id: string, completed: boolean) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) =>
        goal.id === id
          ? {
              ...goal,
              completedAt: completed ? todayISO() : null,
              current: completed ? goal.target : 0,
            }
          : goal,
      ),
    }));
  }, []);

  const addMilestone = useCallback((goalId: string, title: string) => {
    const milestone: Milestone = { id: uid(), title, done: false };
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) =>
        goal.id === goalId ? { ...goal, milestones: [...goal.milestones, milestone] } : goal,
      ),
    }));
  }, []);

  const toggleMilestone = useCallback((goalId: string, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) =>
        goal.id === goalId
          ? {
              ...goal,
              milestones: goal.milestones.map((milestone) =>
                milestone.id === milestoneId
                  ? { ...milestone, done: !milestone.done }
                  : milestone,
              ),
            }
          : goal,
      ),
    }));
  }, []);

  const deleteMilestone = useCallback((goalId: string, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) =>
        goal.id === goalId
          ? {
              ...goal,
              milestones: goal.milestones.filter((milestone) => milestone.id !== milestoneId),
            }
          : goal,
      ),
    }));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      updateSettings,
      resetData,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      setBudget,
      removeBudget,
      addCard,
      updateCard,
      deleteCard,
      addCreditPayment,
      deleteCreditPayment,
      addSchoolTask,
      updateSchoolTask,
      deleteSchoolTask,
      toggleSchoolTask,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleHabit,
      addRoutine,
      updateRoutine,
      deleteRoutine,
      addRoutineTask,
      updateRoutineTask,
      deleteRoutineTask,
      toggleRoutineTask,
      resetRoutineDay,
      addGoal,
      updateGoal,
      deleteGoal,
      addGoalProgress,
      setGoalStatus,
      addMilestone,
      toggleMilestone,
      deleteMilestone,
    }),
    [
      state,
      updateSettings,
      resetData,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      setBudget,
      removeBudget,
      addCard,
      updateCard,
      deleteCard,
      addCreditPayment,
      deleteCreditPayment,
      addSchoolTask,
      updateSchoolTask,
      deleteSchoolTask,
      toggleSchoolTask,
      addHabit,
      updateHabit,
      deleteHabit,
      toggleHabit,
      addRoutine,
      updateRoutine,
      deleteRoutine,
      addRoutineTask,
      updateRoutineTask,
      deleteRoutineTask,
      toggleRoutineTask,
      resetRoutineDay,
      addGoal,
      updateGoal,
      deleteGoal,
      addGoalProgress,
      setGoalStatus,
      addMilestone,
      toggleMilestone,
      deleteMilestone,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp debe usarse dentro de AppProvider');
  return context;
}
