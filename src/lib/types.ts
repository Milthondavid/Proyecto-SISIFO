export type TransactionType = 'ingreso' | 'gasto';

export type PaymentMethod = 'efectivo' | 'debito' | 'credito';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  /** Fecha en formato YYYY-MM-DD */
  date: string;
  note: string;
  /** Forma de pago; es opcional para conservar movimientos guardados antes de esta mejora. */
  paymentMethod?: PaymentMethod;
  /** Tarjeta utilizada cuando paymentMethod es débito o crédito. */
  cardId?: string;
}

export interface Budget {
  category: string;
  amount: number;
}

export type CardType = 'debito' | 'credito';

export interface PaymentCard {
  id: string;
  name: string;
  bank: string;
  type: CardType;
  /** Saldo disponible en débito o límite total en crédito. */
  amount: number;
  /** Saldo al comenzar a registrar movimientos; se usa para reconstruir débito. */
  openingAmount?: number;
  /** Fecha límite del siguiente pago, en formato YYYY-MM-DD. */
  creditDueDate?: string;
  /** Preferencia para mostrar alertas de vencimiento dentro de Sísifo. */
  reminderEnabled?: boolean;
  /** Días de anticipación para la alerta local. */
  reminderDaysBefore?: number;
}

export type CreditPaymentSource = 'efectivo' | 'debito';

export interface CreditPayment {
  id: string;
  cardId: string;
  amount: number;
  /** Fecha en formato YYYY-MM-DD. */
  date: string;
  sourceMethod: CreditPaymentSource;
  sourceCardId?: string;
  note: string;
}

export type SchoolTaskPriority = 'alta' | 'media' | 'baja';

export interface SchoolTask {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  priority: SchoolTaskPriority;
  done: boolean;
}

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: string;
  /** Franja del día donde se muestra junto con las tareas de rutina. */
  block?: RoutineBlock;
  /** Días por semana que se quiere cumplir (1-7). */
  targetPerWeek: number;
  createdAt: string;
  log: Record<string, boolean>;
}

export type RoutineBlock = 'manana' | 'tarde' | 'noche';

export interface RoutineTask {
  id: string;
  title: string;
  /** Hora local HH:mm */
  time: string;
  /** Duración en minutos. */
  duration: number;
}

export interface Routine {
  id: string;
  name: string;
  emoji: string;
  block: RoutineBlock;
  tasks: RoutineTask[];
}

export interface Milestone {
  id: string;
  title: string;
  done: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: string;
  target: number;
  current: number;
  unit: string;
  deadline: string;
  color: string;
  milestones: Milestone[];
  createdAt: string;
  completedAt: string | null;
}

export interface Settings {
  name: string;
  currency: string;
  /** Activa recordatorios locales en la APK Android. */
  notificationsEnabled?: boolean;
}

export interface AppState {
  version: 1;
  /** true mientras se muestran los datos de ejemplo del primer arranque. */
  demo: boolean;
  settings: Settings;
  transactions: Transaction[];
  /** Pagos registrados a tarjetas de crédito; opcional en estados antiguos. */
  creditPayments: CreditPayment[];
  budgets: Budget[];
  cards: PaymentCard[];
  schoolTasks: SchoolTask[];
  habits: Habit[];
  routines: Routine[];
  /** routineLog[fecha][taskId] = true */
  routineLog: Record<string, Record<string, boolean>>;
  goals: Goal[];
}
