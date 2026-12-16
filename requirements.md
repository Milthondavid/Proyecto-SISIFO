# Requisitos de Sísifo

## Producto

Sísifo es una aplicación de productividad personal en español para finanzas, tarjetas, tareas escolares, hábitos y rutinas. La interfaz usa una paleta de tonalidades grises y debe mantenerse disponible como sitio web público y APK Android.

## Finanzas y tarjetas

- Los ingresos pueden recibirse en efectivo, tarjeta de débito o tarjeta de crédito.
- Un ingreso recibido en una tarjeta de débito aumenta el saldo de esa tarjeta.
- Un ingreso recibido en una tarjeta de crédito se registra como ingreso y reduce la deuda pendiente de esa tarjeta.
- Los egresos descuentan dinámicamente el presupuesto configurado para su categoría durante el mes.
- Los pagos de tarjetas no se duplican como gastos normales.
- Un pago con débito reduce el saldo de la tarjeta utilizada; al eliminarlo, el saldo se restaura.
- No implementar todavía pago mínimo, pago para no generar intereses, fecha de corte ni ciclos de facturación.

## Hábitos y rutinas

- El menú principal conserva un único apartado llamado **Hábitos**.
- Hábitos mantiene el calendario, el registro diario y el seguimiento semanal.
- Las rutinas se muestran dentro de la pantalla Hábitos, no como apartado independiente.
- Las rutinas se organizan en tres bloques visibles: **Día**, **Tarde** y **Noche**.
- Cada bloque permite agregar, editar, eliminar y completar las tareas de sus rutinas.
- La ruta técnica `/rutinas` redirige a `/habitos` para conservar compatibilidad con enlaces anteriores.

## Navegación y configuración

- En móvil se puede cambiar entre Panel, Finanzas, Tarjetas, Tareas y Hábitos deslizando horizontalmente.
- Ajustes conserva nombre, moneda, datos de ejemplo y vaciado de datos.
- Por el momento no se muestra el apartado Proyectos ni la pantalla Metas en Ajustes, Panel, menú o rutas activas.
- La sincronización de la cuenta continúa cubriendo finanzas, hábitos, tareas y rutinas.
