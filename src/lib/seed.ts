import type { AppState, Goal, Habit, Routine, Transaction } from './types';
import { addDays, daysInMonth, monthKey, parseISO, shiftMonth, toISO, todayISO, uid } from './utils';

/** Generador pseudoaleatorio determinista para que el ejemplo sea estable. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dateIn(month: string, day: number): string {
  const safe = Math.min(day, daysInMonth(month));
  return `${month}-${String(safe).padStart(2, '0')}`;
}

function monthTransactions(month: string, offset: number, random: () => number): Transaction[] {
  const list: Transaction[] = [];
  const add = (
    type: Transaction['type'],
    amount: number,
    category: string,
    day: number,
    note: string,
  ) => {
    list.push({
      id: uid(),
      type,
      amount: Math.round(amount),
      category,
      date: dateIn(month, day),
      note,
    });
  };

  add('ingreso', 24000, 'Sueldo', 1, 'Sueldo mensual');
  if (offset % 2 === 0) {
    add('ingreso', 3800 + Math.round(random() * 1400), 'Freelance', 12, 'Proyecto de diseño web');
  }
  if (offset === 3) {
    add('ingreso', 1500, 'Ventas', 21, 'Venta de libros usados');
  }

  add('gasto', 8500, 'Vivienda', 3, 'Renta del departamento');
  add('gasto', 700, 'Salud', 2, 'Mensualidad del gimnasio');

  [4, 11, 18, 25].forEach((day, index) => {
    add('gasto', 880 + random() * 420, 'Comida', day, `Súper de la semana ${index + 1}`);
  });

  [6, 9, 15, 23].forEach((day, index) => {
    add('gasto', 120 + random() * 260, 'Comida', day, index === 1 ? 'Comida con el equipo' : 'Café y tentempiés');
  });

  add('gasto', 760 + random() * 120, 'Transporte', 5, 'Gasolina');
  add('gasto', 700 + random() * 140, 'Transporte', 22, 'Gasolina');
  add('gasto', 210, 'Transporte', 14, 'Viajes en app');
  add('gasto', 165, 'Transporte', 27, 'Metro y camión');

  add('gasto', 420 + random() * 90, 'Servicios', 8, 'Luz');
  add('gasto', 599, 'Servicios', 10, 'Internet');
  add('gasto', 180, 'Servicios', 15, 'Agua');
  add('gasto', 350, 'Servicios', 20, 'Plan celular');

  add('gasto', 219, 'Ocio', 18, 'Streaming');
  add('gasto', 240 + random() * 120, 'Ocio', 21, 'Cine con amigos');
  if (offset % 2 === 1) {
    add('gasto', 620, 'Ocio', 24, 'Cena de cumpleaños');
  }

  if (offset !== 2) {
    add('gasto', 430 + random() * 380, 'Compras', 17, 'Ropa y artículos para casa');
  }
  if (offset === 1) {
    add('gasto', 499, 'Educación', 9, 'Curso de fotografía');
  }

  add('gasto', 2000, 'Ahorro', 28, 'Ahorro automático');

  return list;
}

function seedTransactions(today: string): Transaction[] {
  const random = mulberry32(2026);
  const current = monthKey(today);
  const list: Transaction[] = [];
  for (let offset = 0; offset < 6; offset += 1) {
    const month = shiftMonth(current, -offset);
    list.push(...monthTransactions(month, offset, random));
  }
  return list.filter((transaction) => transaction.date <= today);
}

function seedHabits(today: string): Habit[] {
  const random = mulberry32(77);
  const definitions = [
    { name: 'Tomar 2 litros de agua', emoji: '💧', color: '#5e5e5a', targetPerWeek: 7, probability: 0.78 },
    { name: 'Leer 20 minutos', emoji: '📖', color: '#767672', targetPerWeek: 6, probability: 0.7 },
    { name: 'Meditar 10 minutos', emoji: '🧘', color: '#55554f', targetPerWeek: 5, probability: 0.55 },
    { name: 'Caminar 8,000 pasos', emoji: '🚶', color: '#8c8c86', targetPerWeek: 6, probability: 0.65 },
    { name: 'Café en casa, no en la calle', emoji: '☕', color: '#2b2b29', targetPerWeek: 5, probability: 0.6 },
  ];

  return definitions.map((definition) => {
    const log: Record<string, boolean> = {};
    for (let back = 75; back >= 1; back -= 1) {
      if (random() < definition.probability) log[addDays(today, -back)] = true;
    }
    return {
      id: uid(),
      name: definition.name,
      emoji: definition.emoji,
      color: definition.color,
      targetPerWeek: definition.targetPerWeek,
      createdAt: addDays(today, -75),
      log,
    };
  }).map((habit) => {
    if (habit.name.startsWith('Tomar')) {
      for (let back = 0; back < 14; back += 1) habit.log[addDays(today, -back)] = true;
    }
    if (habit.name.startsWith('Leer')) {
      for (let back = 0; back < 3; back += 1) delete habit.log[addDays(today, -back)];
      for (let back = 4; back < 12; back += 1) habit.log[addDays(today, -back)] = true;
    }
    if (habit.name.startsWith('Meditar')) {
      delete habit.log[today];
      for (let back = 1; back < 5; back += 1) habit.log[addDays(today, -back)] = true;
    }
    if (habit.name.startsWith('Caminar')) {
      habit.log[today] = true;
      for (let back = 1; back < 7; back += 1) habit.log[addDays(today, -back)] = back % 3 !== 0;
    }
    if (habit.name.startsWith('Café')) {
      delete habit.log[today];
    }
    return habit;
  });
}

function seedRoutines(): Routine[] {
  return [
    {
      id: uid(),
      name: 'Arranque suave',
      emoji: '🌅',
      block: 'manana',
      tasks: [
        { id: uid(), title: 'Vaso de agua y estiramientos', time: '06:30', duration: 10 },
        { id: uid(), title: 'Journaling: 3 ideas del día', time: '06:45', duration: 10 },
        { id: uid(), title: 'Revisar prioridades', time: '07:00', duration: 10 },
        { id: uid(), title: 'Desayuno sin pantallas', time: '07:20', duration: 25 },
      ],
    },
    {
      id: uid(),
      name: 'Enfoque profundo',
      emoji: '💻',
      block: 'manana',
      tasks: [
        { id: uid(), title: 'Revisar pendientes y correo', time: '09:00', duration: 20 },
        { id: uid(), title: 'Bloque de trabajo importante', time: '09:30', duration: 90 },
      ],
    },
    {
      id: uid(),
      name: 'Pausa activa',
      emoji: '☀️',
      block: 'tarde',
      tasks: [
        { id: uid(), title: 'Comida lejos del escritorio', time: '13:30', duration: 45 },
        { id: uid(), title: 'Caminata corta', time: '15:00', duration: 20 },
        { id: uid(), title: 'Revisar gastos del día', time: '17:30', duration: 10 },
      ],
    },
    {
      id: uid(),
      name: 'Cierre del día',
      emoji: '🌙',
      block: 'noche',
      tasks: [
        { id: uid(), title: 'Preparar ropa y mochila', time: '20:30', duration: 10 },
        { id: uid(), title: 'Lectura sin pantallas', time: '21:30', duration: 30 },
        { id: uid(), title: 'Gratitud: 3 cosas buenas', time: '22:15', duration: 5 },
      ],
    },
  ];
}

function seedGoals(today: string): Goal[] {
  const year = parseISO(today).getFullYear();
  const goals: Goal[] = [
    {
      id: uid(),
      title: 'Fondo de emergencia',
      description: 'Tres meses de gastos fijos guardados para dormir tranquilo.',
      category: 'Dinero',
      target: 90000,
      current: 31500,
      unit: 'pesos',
      deadline: addDays(today, 240),
      color: '#5e5e5a',
      createdAt: addDays(today, -120),
      completedAt: null,
      milestones: [
        { id: uid(), title: 'Primer mes (30,000)', done: true },
        { id: uid(), title: 'Llegar a 45,000', done: false },
        { id: uid(), title: 'Completar 3 meses', done: false },
      ],
    },
    {
      id: uid(),
      title: 'Viaje a Oaxaca',
      description: 'Cinco días entre la ciudad, Monte Albán y la costa.',
      category: 'Viajes',
      target: 25000,
      current: 9200,
      unit: 'pesos',
      deadline: addDays(today, 150),
      color: '#2b2b29',
      createdAt: addDays(today, -60),
      completedAt: null,
      milestones: [
        { id: uid(), title: 'Definir fechas', done: true },
        { id: uid(), title: 'Reservar hospedaje', done: false },
        { id: uid(), title: 'Comprar vuelos', done: false },
      ],
    },
    {
      id: uid(),
      title: 'Leer 12 libros este año',
      description: 'Uno por mes, mezclando ensayo, novela y negocio.',
      category: 'Aprendizaje',
      target: 12,
      current: 5,
      unit: 'libros',
      deadline: `${year}-12-31`,
      color: '#767672',
      createdAt: `${year}-01-05`,
      completedAt: null,
      milestones: [
        { id: uid(), title: 'Terminar el libro 6', done: false },
        { id: uid(), title: 'Escribir reseñas de los leídos', done: true },
      ],
    },
    {
      id: uid(),
      title: 'Correr 10 km sin parar',
      description: 'Plan de 8 semanas, tres salidas por semana.',
      category: 'Salud',
      target: 10,
      current: 6.5,
      unit: 'km',
      deadline: addDays(today, 70),
      color: '#8c8c86',
      createdAt: addDays(today, -35),
      completedAt: null,
      milestones: [
        { id: uid(), title: 'Correr 5 km', done: true },
        { id: uid(), title: 'Correr 7.5 km', done: false },
        { id: uid(), title: 'Inscribirme a una carrera', done: false },
      ],
    },
    {
      id: uid(),
      title: 'Curso de fotografía',
      description: 'Completar las 20 lecciones y armar un portafolio pequeño.',
      category: 'Aprendizaje',
      target: 20,
      current: 20,
      unit: 'unidades',
      deadline: addDays(today, -10),
      color: '#55554f',
      createdAt: addDays(today, -90),
      completedAt: addDays(today, -12),
      milestones: [
        { id: uid(), title: 'Editar las 10 mejores fotos', done: true },
        { id: uid(), title: 'Publicar el portafolio', done: true },
      ],
    },
  ];
  return goals;
}

export function createSeedState(): AppState {
  const today = todayISO();
  const routines = seedRoutines();
  const routineLog: Record<string, Record<string, boolean>> = {};
  const todayChecks: Record<string, boolean> = {};
  routines
    .filter((routine) => routine.block !== 'noche')
    .forEach((routine) => {
      routine.tasks.slice(0, routine.block === 'manana' ? 2 : 1).forEach((task) => {
        todayChecks[task.id] = true;
      });
    });
  routineLog[today] = todayChecks;
  routineLog[addDays(today, -1)] = {};
  routines.forEach((routine) => {
    routine.tasks.slice(0, 2).forEach((task) => {
      routineLog[addDays(today, -1)][task.id] = true;
    });
  });

  return {
    version: 1,
    demo: true,
    settings: { name: 'Milthon', currency: 'MXN' },
    transactions: seedTransactions(today),
    creditPayments: [],
    budgets: [
      { category: 'Vivienda', amount: 9000 },
      { category: 'Comida', amount: 5500 },
      { category: 'Transporte', amount: 1800 },
      { category: 'Servicios', amount: 1600 },
      { category: 'Salud', amount: 1000 },
      { category: 'Ocio', amount: 1500 },
      { category: 'Educación', amount: 600 },
      { category: 'Compras', amount: 1200 },
      { category: 'Ahorro', amount: 2000 },
    ],
    cards: [],
    schoolTasks: [],
    habits: seedHabits(today),
    routines,
    routineLog,
    goals: seedGoals(today),
  };
}

export function createEmptyState(settings: AppState['settings']): AppState {
  return {
    version: 1,
    demo: false,
    settings,
    transactions: [],
    creditPayments: [],
    budgets: [],
    cards: [],
    schoolTasks: [],
    habits: [],
    routines: [],
    routineLog: {},
    goals: [],
  };
}

export function dateStamp(date = new Date()): string {
  return toISO(date);
}
