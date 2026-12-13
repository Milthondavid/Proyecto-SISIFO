# Sísifo — Documento de continuidad para otra IA

**Fecha de actualización:** 2026-12-13 UTC  
**Proyecto local:** `/home/ubuntu/miplan`  
**Repositorio GitHub:** https://github.com/Milthondavid/Proyecto-SISIFO  
**Rama principal:** `main`

## 1. Objetivo del proyecto

Sísifo es una aplicación web y Android de productividad personal en español. Permite registrar y consultar finanzas, tarjetas bancarias, tareas escolares, hábitos, rutinas y metas personales. La interfaz usa tonalidades grises, diseño responsive y persistencia de datos.

El usuario quiere utilizar la misma información desde su celular Android y su laptop Windows. Para lograrlo se integró Supabase con autenticación por correo y contraseña y una tabla remota de estado por usuario.

## 2. Estado actual

La aplicación web está publicada como sitio público en:

https://miplan-2enmwdhw.manus.space

La publicación debe mostrar directamente la pantalla de acceso de Sísifo. La visibilidad del sitio fue cambiada de privada a pública. Si un navegador muestra una versión vieja, usar Ctrl+F5 o abrir una ventana privada.

La aplicación ya contiene:

- Panel principal.
- Finanzas: ingresos, gastos, presupuestos, filtros y resúmenes.
- Finanzas permite clasificar gastos como Efectivo, Débito o Crédito, asociarlos con una tarjeta concreta y mostrar el desglose mensual de débito, crédito, total y deuda pendiente después de pagos.
- Tarjetas: nombre, banco, tipo Débito/Crédito, monto disponible o límite de crédito, fecha límite, compras con crédito, pagos registrados, deuda neta pendiente, crédito disponible, edición y eliminación.
- Tarjetas de crédito permiten registrar pagos con efectivo o con una tarjeta de débito de origen. Un pago reduce la deuda sin crear un gasto ordinario duplicado; si sale de débito, descuenta su saldo y al eliminarlo lo restaura. El historial de pagos se puede eliminar.
- Las tarjetas de crédito pueden mostrar recordatorios dentro de Sísifo y solicitar notificaciones del navegador; las notificaciones requieren permiso del navegador y que la aplicación esté abierta.
- Tareas escolares: título, materia, fecha de entrega, prioridad, filtros, completado, edición y eliminación.
- Hábitos: creación, edición, eliminación, registro diario, rachas y estadísticas.
- Rutinas: bloques de mañana, tarde y noche, tareas, horarios, duración y progreso diario.
- Metas: progreso, fechas, categorías, colores, hitos, archivado y reapertura.
- Persistencia local mediante `localStorage`.
- Sincronización remota mediante Supabase después de iniciar sesión.
- APK Android mediante Capacitor y GitHub Actions.
- Marca visible corregida a **Sísifo** en la web y Android.

## 3. Stack técnico

- React 18.
- TypeScript.
- Vite 5.
- React Router 6.
- `lucide-react`.
- Capacitor Android.
- Supabase JS (`@supabase/supabase-js`).
- GitHub Actions para compilar la APK.

Comandos principales:

```bash
npm ci
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug --no-daemon
```

`npm run build` debe terminar con `tsc --noEmit` y `vite build` exitosos. Puede aparecer únicamente una advertencia de Vite por un bundle mayor de 500 kB.

## 4. Estructura importante

- `src/App.tsx`: composición de autenticación, rutas y aplicación.
- `src/context/AppContext.tsx`: estado global y acciones CRUD; guarda localmente y sincroniza con Supabase.
- `src/context/AuthContext.tsx`: sesión, registro, inicio y cierre de sesión.
- `src/components/AuthScreen.tsx`: pantalla de acceso y registro.
- `src/components/layout/AppShell.tsx`: marca Sísifo, navegación, ajustes y vaciado de datos.
- `src/lib/types.ts`: tipos de finanzas, tarjetas, tareas, hábitos, rutinas y metas.
- `src/lib/storage.ts`: persistencia local y migración de estados antiguos.
- `src/lib/selectors.ts`: cálculos de compras, pagos y deuda neta de crédito por tarjeta.
- `src/lib/supabase.ts`: creación del cliente Supabase desde variables Vite.
- `src/lib/seed.ts`: datos de ejemplo y estado vacío.
- `src/styles.css`: diseño visual gris y estilos responsive.
- `index.html`: título y descripción de Sísifo.
- `capacitor.config.ts`: `appId: com.miplan.app`, `appName: Sísifo`.
- `android/app/src/main/res/values/strings.xml`: nombre nativo mostrado como Sísifo.
- `supabase/schema.sql`: tabla y políticas de sincronización.
- `.github/workflows/android-apk.yml`: workflow de compilación Android.
- `.env.example`: nombres de variables esperadas.
- `.env.local`: configuración local; está ignorado por Git.
- `.env.production`: contiene la URL y la clave publishable para que el build público y la APK funcionen; la clave es de tipo publicable, no `service_role`.

## 5. Supabase

Proyecto Supabase:

- Project ref: `dkerbulmiwptbzwnrzkj`
- URL: `https://dkerbulmiwptbzwnrzkj.supabase.co`
- Variable de URL: `VITE_SUPABASE_URL`
- Variable de clave: `VITE_SUPABASE_PUBLISHABLE_KEY`

No guardar ni solicitar la contraseña de PostgreSQL. No usar claves `service_role`, `secret` o `sb_secret` en el frontend.

La tabla usada por Sísifo es:

```text
public.user_app_state
  user_id     uuid primary key, referencia a auth.users(id)
  state       jsonb not null
  updated_at  timestamptz not null
```

La tabla tiene RLS habilitado. Cada usuario solo puede leer, insertar y actualizar su propio registro mediante `auth.uid() = user_id`. También se concedieron los permisos:

```sql
grant select, insert, update
on table public.user_app_state
to authenticated;
```

El usuario ya ejecutó el esquema SQL en Supabase y confirmó que funciona la creación de cuenta y el inicio de sesión.

### Funcionamiento de sincronización

1. El usuario crea una cuenta o inicia sesión con correo y contraseña.
2. `AuthContext` conserva la sesión en el dispositivo.
3. `AppContext` carga el estado remoto del usuario.
4. Si no existe un estado remoto, conserva y sube el estado local actual.
5. Cada modificación se guarda en `localStorage` y se envía a `user_app_state`.
6. Al entrar desde otro dispositivo con la misma cuenta se recupera el estado remoto.

La pantalla de confirmación de correo llegó a mostrar `localhost`. El usuario confirmó que la cuenta se guardó y después pudo iniciar sesión. Si vuelve a pasar, revisar en Supabase Authentication si está habilitado `Confirm email` y configurar la URL de redirección pública o desactivarlo para uso personal.

## 6. APK Android

Paquete Android actual:

```text
com.miplan.app
```

El nombre que se muestra al usuario debe ser **Sísifo**. El identificador interno puede conservarse para no romper instalaciones existentes.

El workflow:

```text
.github/workflows/android-apk.yml
```

Compila con Ubuntu, Node.js 22, Java 21 y Android SDK. Instala platform-tools, Android 36 y build-tools 35.0.0. Usa `npm ci`, `npm run build`, `npx cap sync android` y `./gradlew assembleDebug --no-daemon`. Publica el artefacto:

```text
mi-plan-android-debug
```

El workflow anterior con sincronización Supabase terminó correctamente en el run:

https://github.com/Milthondavid/Proyecto-SISIFO/actions/runs/47592221985

Artefacto anterior confirmado:

https://github.com/Milthondavid/Proyecto-SISIFO/actions/runs/47592221985/artifacts/15963342037

Después se corrigió el nombre nativo de Android a Sísifo y se envió el commit `5781b62`. El workflow correspondiente terminó correctamente:

https://github.com/Milthondavid/Proyecto-SISIFO/actions/runs/47595914282

APK final verificada con `conclusion: success` y artefacto no expirado:

https://github.com/Milthondavid/Proyecto-SISIFO/actions/runs/47595914282/artifacts/15964897719

## 7. Historial de commits recientes

- `c1b6812`: detectar `sdkmanager` en GitHub Actions.
- `749d857`: preparar sincronización de datos con Supabase.
- `c575753`: conceder permisos al estado sincronizado.
- `7fd5ef6`: configurar Supabase en la compilación Android.
- `8781769`: actualizar la marca web a Sísifo.
- `5781b62`: actualizar el nombre nativo de Android a Sísifo.

Todos estos commits fueron enviados tanto al remoto Manus como a:

```text
https://github.com/Milthondavid/Proyecto-SISIFO.git
```

## 8. BeWidgets en Windows

BeWidgets permite agregar un widget `App Shortcut`. La dirección correcta para el acceso directo web es:

```text
https://miplan-2enmwdhw.manus.space
```

Pasos recomendados:

1. Abrir la dirección en Edge o Chrome.
2. Crear un acceso directo o instalar el sitio como aplicación.
3. Nombrar el acceso directo `Sísifo`.
4. En BeWidgets, añadir `App Shortcut`.
5. Seleccionar el acceso directo creado.

La página es pública, pero los datos permanecen protegidos por el inicio de sesión y las políticas RLS de Supabase.

## 9. Datos y reinicio

En Ajustes, la opción de vaciar datos crea un estado vacío y, cuando el usuario está autenticado, ese estado se sincroniza a Supabase. Esto permite empezar desde cero en todos los dispositivos.

No recomendar cargar datos demo si el usuario quiere conservar sus datos actuales.

## 10. Pendientes o verificaciones futuras

1. Confirmar el resultado final del run `47595914282` y entregar su artefacto si fue exitoso.
2. Instalar la nueva APK con nombre Sísifo; la APK anterior puede seguir mostrando Mi Plan porque fue construida antes de actualizar `strings.xml`.
3. Probar en Android y web que una modificación de finanzas, una tarea y un hábito se reflejen en el otro dispositivo.
4. Si la confirmación de correo vuelve a redirigir a `localhost`, configurar Supabase Authentication → URL Configuration con `https://miplan-2enmwdhw.manus.space`.
5. No subir contraseñas de PostgreSQL, claves `service_role` ni secretos privados al repositorio.
6. Mantener la clave `sb_publishable_...` únicamente como clave pública de frontend; si Supabase permite cambiarla, actualizar `.env.production` y el entorno local.
7. La deuda de crédito se calcula como compras con crédito asociadas menos pagos registrados para esa tarjeta, sin bajar de cero. Los pagos no se agregan a `transactions`, para no duplicar el gasto original.
8. El flujo actual no implementa todavía pago mínimo, pago para no generar intereses, fecha de corte ni ciclos de facturación. Esos conceptos quedan pendientes para una ampliación posterior.
9. Las notificaciones actuales son del navegador y dependen de que Sísifo esté abierto; para avisos push o por correo aun hay que definir el canal y configurar una automatización/servicio con ese destino.

## 11. Nota para la siguiente IA

Antes de modificar código:

```bash
cd /home/ubuntu/miplan
git status --short --branch
git log -5 --oneline
npm run build
```

Leer primero los archivos de este documento, `src/context/AppContext.tsx`, `src/context/AuthContext.tsx`, `src/lib/supabase.ts`, `supabase/schema.sql` y `.github/workflows/android-apk.yml`. No asumir que `localStorage` por sí solo sincroniza dispositivos: la sincronización depende de autenticación Supabase y de la tabla `user_app_state`.
