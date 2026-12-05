# TODO — Mi Plan

- [x] **Base del proyecto lista**: Vite + React + TypeScript compilando (`tsc --noEmit` limpio y `vite build` correcto), dev server en el puerto 3000, manifiesto `/manus-routes.json` (HTTP 200), favicon y `logoUrl`.
- [x] **Modelo y persistencia local**: transacciones, presupuestos, hábitos, rutinas, metas y ajustes guardados en `localStorage` (`miplan.v1`) y recuperados al recargar; datos de ejemplo en español en el primer arranque con aviso de "datos de ejemplo"; restablecer ejemplo o vaciar todo desde ajustes.
- [x] **Navegación y shell**: barra lateral en escritorio y barra inferior en móvil con Panel, Finanzas, Hábitos, Rutinas y Metas; acción rápida central; interfaz responsive en español y títulos de documento por sección.
- [x] **Panel principal**: saludo y fecha; balance del mes con ingresos y gastos; indicadores de hábitos de hoy, rutina de hoy y metas activas; bloque "Hoy" con hábitos pendientes y rutina de la franja actual; progreso de metas y últimos movimientos.
- [x] **Finanzas — movimientos**: registrar, editar y eliminar ingresos y gastos con monto, categoría, fecha y concepto; selector de mes; historial agrupado por día con filtros por tipo, categoría y texto.
- [x] **Finanzas — resúmenes**: tarjetas de ingresos, gastos, balance y tasa de ahorro; barras de ingresos vs. gastos de 6 meses; dona de gasto por categoría con porcentajes.
- [x] **Finanzas — presupuestos**: presupuesto mensual por categoría con gastado, disponible y alerta al superarse; edición del monto de todas las categorías y retiro del límite al dejar el campo vacío.
- [x] **Hábitos**: crear, editar y eliminar hábitos con emoji, color y meta semanal; marcar el día actual y días anteriores; racha actual, mejor racha y cumplimiento semanal; vista de últimos 7 días.
- [x] **Hábitos — calendario y estadísticas**: mapa de calor mensual navegable con detalle del día; cumplimiento a 30 días, total de marcas y hábitos activos.
- [x] **Rutinas**: rutinas y tareas por franja (mañana, tarde, noche) con hora y duración; crear, editar y eliminar; marcar tareas del día, progreso por rutina y por franja, resaltado de la franja actual y reinicio del día.
- [x] **Metas**: crear, editar y eliminar metas con descripción, categoría, unidad, objetivo, valor actual, fecha límite y color; progreso porcentual, días restantes, registro rápido de avance e hitos.
- [x] **Metas — estados**: archivar completadas, reabrir y filtrar activas/completadas, con resumen de progreso general.
- [x] **Validación y entrega**: `tsc --noEmit` y `npm run build` sin errores; `/`, `/finanzas`, `/habitos`, `/rutinas`, `/metas` y `/manus-routes.json` responden 200; render de las cinco páginas verificado; revisión independiente de código atendida (montos con separadores, fechas de hábito, formularios obsoletos, reapertura de metas, franja de rutinas, foco de modales); checkpoint guardado en `main`.
