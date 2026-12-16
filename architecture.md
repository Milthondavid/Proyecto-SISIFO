# Arquitectura de Sísifo

Sísifo es una SPA construida con React 18, TypeScript, Vite 5 y React Router 6. Capacitor empaqueta la aplicación para Android. Supabase proporciona autenticación y sincronización de los datos del usuario entre dispositivos.

## Organización

- `src/App.tsx`: autenticación, proveedor de estado y rutas.
- `src/components/layout/AppShell.tsx`: navegación principal, Ajustes, acciones rápidas y gestos móviles.
- `src/context/AppContext.tsx`: estado global, persistencia, sincronización y operaciones de finanzas, tarjetas, hábitos y rutinas.
- `src/pages/Finance.tsx` y `src/pages/Cards.tsx`: movimientos, presupuestos, saldos y deuda de tarjetas.
- `src/pages/Habits.tsx`: calendario, hábitos diarios/semanales y composición de la sección integrada de rutinas.
- `src/pages/Routines.tsx`: editor y seguimiento de rutinas agrupadas por bloques Día, Tarde y Noche; acepta el modo `embedded`.
- `src/lib/selectors.ts`: cálculos derivados de saldos, deuda, ingresos aplicados y presupuestos.
- `src/styles.css`: sistema visual gris, tarjetas, responsive y navegación móvil.

## Flujo de hábitos y rutinas

La ruta `/habitos` renderiza primero el seguimiento de hábitos y su calendario, y después el módulo de rutinas integrado. `Routines` filtra las rutinas por `RoutineBlock` (`manana`, `tarde`, `noche`) y presenta sus tareas dentro de las columnas visibles Día, Tarde y Noche. `/rutinas` redirige a `/habitos`.

## Rutas activas

`/`, `/finanzas`, `/tarjetas`, `/tareas`, `/habitos` y la redirección de compatibilidad `/rutinas`. Metas/Proyectos queda temporalmente fuera de la navegación y de las rutas activas.

## Decisiones visuales

La aplicación usa una estética editorial minimalista: fondos gris cálido, superficies claras, tipografía display para encabezados, tarjetas con bordes suaves y acentos apagados. La navegación móvil conserva cinco secciones y usa deslizamiento horizontal sin interferir con controles interactivos ni carruseles internos.
