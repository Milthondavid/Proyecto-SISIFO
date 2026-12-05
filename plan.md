# Mi Plan — Plan de implementación

Aplicación web de productividad personal en español que reúne finanzas, hábitos, rutinas y metas.
El plano del proyecto ya está confirmado por la persona usuaria; este documento fija las decisiones
técnicas y de diseño que guían la construcción.

## 1. Enfoque técnico

- **Stack:** React 18 + TypeScript + Vite. Sin backend: todos los datos viven en el navegador.
- **Persistencia:** un único documento `AppState` serializado en `localStorage` (`miplan.v1`), con
  hidratación inicial y datos de ejemplo la primera vez que se abre la app. Un contexto
  (`AppProvider`) expone estado y acciones; cada acción actualiza el estado y persiste de forma
  atómica. Los datos sobreviven a recargas y no requieren cuenta.
- **Navegación:** `react-router-dom` con cinco rutas (`/`, `/finanzas`, `/habitos`, `/rutinas`,
  `/metas`) servidas por el dev server de Vite (SPA fallback). En desktop la navegación es una barra
  lateral fija; en móvil una barra inferior con botón central de acción rápida.
- **Gráficas:** componentes SVG propios (barras comparativas, dona por categoría, anillo de progreso)
  para control total del estilo y cero dependencias pesadas.
- **Fechas y moneda:** utilidades propias sobre `Date` e `Intl` (locale `es-MX`, moneda configurable
  con MXN por defecto). Semana que inicia en lunes.
- **Dependencias:** react, react-dom, react-router-dom, lucide-react; dev: vite, @vitejs/plugin-react,
  typescript. Gestor fijado con `packageManager: npm@10.9.9`.
- **Servido:** Vite en `0.0.0.0:3000` (puerto runtime del proyecto), declarado como dev command del
  Addon. Build estático (`vite build` → `dist`) para publicación.

## 2. Alcance funcional

### Panel principal (`/`)
- Saludo según la hora, nombre y fecha larga en español.
- Tarjeta "Balance del mes": ingresos, gastos y balance, con mini barras de los últimos seis meses.
- Indicadores: hábitos completados hoy (x/y), tareas de rutina completadas, metas activas y progreso
  promedio.
- Bloque "Hoy": checklist de hábitos pendientes y la rutina de la franja horaria actual.
- Progreso de metas activas y últimos movimientos.

### Finanzas (`/finanzas`)
- Alta, edición y baja de ingresos y gastos con monto, categoría, fecha y concepto.
- Selector de mes; tarjetas de ingresos, gastos, balance y tasa de ahorro.
- Barras de ingresos vs. gastos de los últimos 6 meses y dona de gasto por categoría con leyenda y
  porcentajes.
- Presupuestos mensuales por categoría: monto asignado, gastado, disponible y alerta visual cuando se
  supera. Edición del presupuesto por categoría.
- Historial agrupado por día con filtros por tipo, categoría y texto; editar y eliminar cada movimiento.

### Hábitos (`/hábitos`)
- CRUD de hábitos con nombre, emoji y color; frecuencia semanal (meta de días por semana).
- Marcado del día actual (y de días anteriores desde el calendario), racha actual, mejor racha y
  cumplimiento semanal.
- Vista semanal de los últimos 7 días por hábito.
- Mapa de calor mensual de cumplimiento con navegación entre meses y detalle del día seleccionado.
- Estadísticas: porcentaje de cumplimiento a 30 días, total de marcas y hábitos activos.

### Rutinas (`/rutinas`)
- Rutinas agrupadas por franja: mañana, tarde y noche, con emoji y nombre; CRUD de rutinas y tareas.
- Tareas con título, hora y duración; marcado diario y reinicio del día.
- Progreso por rutina (anillo) y por franja; resaltado de la franja correspondiente a la hora actual.

### Metas (`/metas`)
- CRUD de metas con descripción, categoría, unidad, valor objetivo, valor actual, fecha límite y color.
- Progreso porcentual, días restantes y alerta de vencimiento; registro rápido de avance.
- Hitos (checklist) por meta; las metas completadas se archivan y se pueden reabrir o eliminar.
- Filtro activas/completadas y resumen de progreso general.

### Transversal
- Interfaz 100% en español, responsive (sidebar en escritorio, barra inferior en móvil), accesible con
  foco visible, etiquetas y navegación por teclado en modales (Esc para cerrar).
- Ajustes: nombre, moneda y restablecer datos de ejemplo o vaciar todo.
- Datos de ejemplo coherentes en español la primera vez; todos editables.

## 3. Estructura del proyecto

```
miplan/
├── index.html
├── package.json / tsconfig / vite.config.ts
├── app.config.ts            # logoUrl del proyecto
├── plan.md / TODO.md
├── public/manus-routes.json # manifiesto de rutas
└── src/
    ├── main.tsx / App.tsx   # router y layout
    ├── styles.css           # tokens, base, componentes y responsive
    ├── lib/
    │   ├── types.ts         # modelo de datos
    │   ├── utils.ts         # fechas, moneda, ids, rachas
    │   ├── seed.ts          # datos de ejemplo
    │   └── storage.ts       # carga/guardado en localStorage
    ├── context/AppContext.tsx  # estado global + acciones
    ├── components/
    │   ├── layout/ (Sidebar, MobileNav, AppShell, PageHeader)
    │   ├── ui/ (Card, Button, Modal, ProgressBar, Ring, EmptyState, Field...)
    │   └── charts/ (BarChart, Donut, MiniBars)
    └── pages/ (Dashboard, Finance, Habits, Routines, Goals)
```

## 4. Diseño

**Movimiento:** editorial cálido contemporáneo — la calidez de una libreta de papel con la claridad
de un panel de datos moderno.

**Principios**
1. Papel y tinta: fondos crema, superficies marfil y texto casi negro con un toque cálido.
2. Un solo acento protagonista (carbón) que señala acción y gasto; los grises medios celebran el
   ingreso y el cumplimiento.
3. Densidad serena: mucho aire, tarjetas generosas, información jerarquizada por tamaño, no por ruido.
4. Cada número cuenta una historia: siempre acompañado de contexto (comparación, racha, porcentaje).

**Filosofía de color**
- Escala monocroma neutra: fondo papel `#F1F1EF`; superficie `#FBFBF9`; tinta `#1C1C1A`; texto
  secundario `#6D6D68`; bordes `#DFDFDB`.
- Carbón `#3A3A37` (marca, CTA, gastos); gris medio `#62625C` (ingresos, éxito); gris cálido
  `#8C8C86` (alertas suaves); casi negro `#262622` (exceso de presupuesto).
- La jerarquía se logra con luminosidad y espacio, no con matices de color. Los emojis funcionan
  como marcadores de contenido y son el único acento cromático.
- El objetivo emocional es calma y confianza: nada grita, pero lo importante se ve de inmediato.

**Paradigma de layout**
- Barra lateral angosta y fija con el logotipo y la navegación, separada por una línea de papel.
- Contenido en columnas asimétricas: el panel abre con una tarjeta oscura de balance a la izquierda y
  una pila de indicadores a la derecha; las páginas internas combinan una columna ancha de detalle y
  una columna lateral de resúmenes.
- En móvil, todo se apila y la navegación pasa a una barra inferior con un botón central elevado.

**Elementos de firma**
- Tarjeta "tinta" oscura con números grandes en tipografía serif y textura de puntos sutil.
- Anillos de progreso circulares con trazo redondeado para hábitos y metas.
- Etiquetas tipo sello (píldoras) con mayúsculas pequeñas y espaciado amplio para categorías y estados.

**Filosofía de interacción**
- Directa y satisfactoria: un clic marca, desmarca o completa, con respuesta inmediata y sin
  confirmaciones innecesarias; eliminar sí pide confirmación.
- Los formularios aparecen en modales centrados en escritorio y en hojas inferiores en móvil.

**Animación**
- Entradas suaves de 240–420 ms con desplazamiento de 8–12 px y escalonado por tarjeta.
- Barras y anillos crecen al montarse; el check escala con un pequeño rebote; hover eleva 1–2 px.
- Se respeta `prefers-reduced-motion`.

**Tipografía**
- Display: *Fraunces* (serif variable) para títulos, cifras grandes y el logotipo.
- UI: *Inter* para texto, etiquetas y tablas. Escala 12/14/16/18/24/32/44 con interlineado holgado.
- Etiquetas de sección en mayúsculas de 11 px con `letter-spacing: 0.12em`.

**Esencia de marca**
"Tu vida en orden, sin ruido": para personas que quieren ver finanzas, hábitos, rutinas y metas en un
solo lugar cálido. Personalidad: cercana, serena, confiable.

**Voz**
- Frases breves, en segunda persona, sin culpa: "¿Qué movemos hoy?", "Vas bien: 3 de 5 hábitos".
- CTAs: "Registrar movimiento", "Marcar hecho", "Sumar avance".

**Logotipo**
- Wordmark "Mi Plan" en Fraunces con una marca de hoja/check dibujada en SVG dentro de un cuadrado
  terracota redondeado, usada también como favicon.

**Color de marca**
- Carbón `#3A3A37`.
