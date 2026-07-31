# Manual de usuario — Kitchy

Sistema de inventario gastronómico: productos, recetas y ventas con descuento automático de stock.

---

## 1. Introducción

Kitchy es un sistema de inventario gastronómico que te permite gestionar tus productos de almacén, armar recetas con ingredientes y registrar ventas con descuento automático de stock. Pensado para restaurantes, bares y negocios de comida que necesitan saber en todo momento cuánto tienen, cuánto gastan y cuánto ganan.

Con Kitchy puedes controlar mermas (rendimientos), alertas de stock bajo por email y WhatsApp, y mantener un menú con platos costeados hasta el último gramo.

## 2. Roles y permisos

Existen tres roles con accesos distintos:

- **Admin** — acceso total: gestión de managers, cajeros, suscripciones y planes, forzar alertas y consultar el dashboard de todos.
- **Manager** — gestiona sus productos, rendimientos, platos, órdenes, cajeros, alertas y su propia suscripción. Cada manager solo ve lo suyo.
- **Cajero** — registra ventas y consulta el menú. Ve solo los platos y órdenes de su manager (y grupo de stock si corresponde).

## 3. Productos e Inventario

Desde *Productos* puedes crear materias primas con su unidad de stock (kg, l, unidad...), cantidad disponible, costo unitario y nivel de reposición.

- **Crear y editar** — define nombre, unidad, cantidad, costo y punto de reposición.
- **Desactivar** — el producto se oculta del inventario activo pero su historial se conserva. **Eliminar definitivo** borra el registro físico y solo es posible si no está en uso.
- **Grupos de stock** — organiza productos por grupo para filtrarlos y restringir visibilidad a cajeros de un grupo.
- **Badge de reposición** — cuando la cantidad es igual o menor que el nivel de reposición, el producto se marca visualmente y participa en las alertas automáticas.

## 4. Rendimientos

Un rendimiento convierte un producto **bruto** (almacén) en un producto **trabajado** listo para usar en recetas.

- **Merma / rendimiento** — el porcentaje expresa cuánto trabajado se obtiene de cada unidad bruta (por ejemplo 0.75: de 1 kg bruto salen 0.75 kg trabajados). El default sugerido es 75%.
- **Procesar stock** — indicas cuánto bruto procesas: se descuenta del producto bruto y se suma el trabajado al rendimiento (cantidad bruta × porcentaje).
- **Costeo** — las recetas que usan trabajados costean usando el costo del producto bruto, con el mismo porcentaje de rendimiento.
- **Eliminar un rendimiento usado** — el sistema te avisa qué platos se verían afectados (impacto) y bloquea la eliminación si está en una receta: primero debes editar las recetas.

## 5. Menú y Platos

En *Menú* armas tus platos con su receta completa de ingredientes.

- **Receta con ingredientes** — cada plato lista sus productos (o trabajados) con cantidades exactas.
- **Conversión de unidades** — la receta puede expresar cantidades en otra unidad compatible (por ejemplo gramos si el stock es kg, o ml si es litro) y el sistema convierte al descontar stock.
- **Precio de venta y márgenes** — fija el precio de venta y Kitchy calcula el costo de la receta y el margen (y su porcentaje) por plato.

## 6. Órdenes y Ventas

Registra cada venta como una orden con sus platos.

- **Estados** — una orden nace *pending* (reserva y descuenta stock), pasa a *paid* al cobrarla, o a *cancelled* si se anula.
- **Anular devuelve stock** — al cancelar una orden, todo el stock descontado (bruto y trabajado) vuelve al inventario automáticamente.
- **Filtros** — ordena y filtra por estado, rango de fechas, manager y grupo.
- **Reportes** — el *Dashboard* resume ingresos, unidades vendidas y el plato estrella del período, con tendencia diaria.

## 7. Alertas

Kitchy vigila tu stock cada 24 horas y te avisa cuando un producto o un trabajado llega a su nivel de reposición.

- **Email (Brevo)** — se envía al email configurado en tus alertas.
- **WhatsApp (CallMeBot)** — activa el canal, carga tu número con formato +34 (ej. +34612345678) y tu API key de CallMeBot.
- **Filtro por grupo** — puedes limitar las alertas a un solo grupo de stock.
- **Scheduler 24 h** — la verificación corre automáticamente cada 24 horas. El admin puede dispararla al instante con *forzar alertas*.
- **Recordatorio de suscripción** — si pagas por transferencia, recibes un recordatorio por email 5 días antes del vencimiento.

## 8. Suscripción y Pagos

Kitchy funciona por suscripción mensual con tres planes en euros: básico 9,99 €/mes (2 cajeros), profesional 19,99 €/mes (4 cajeros) y enterprise 49,99 €/mes (10 cajeros).

- **Checkout Stripe** — paga con tarjeta y la suscripción se renueva automáticamente cada mes.
- **Transferencia** — usa tu email como referencia del pago para que el equipo lo identifique. El admin confirma la transferencia y se activa por 30 días.
- **Historial y facturas** — consulta tus pagos y reenvía la factura de cualquiera de ellos desde el historial.
- **Vencimientos** — si el pago falla la suscripción queda en *estado pendiente* con 12 horas de gracia; si no se regulariza, el acceso se suspende. En transferencia vencida también se suspende hasta confirmar el pago.
- **Cambiar plan y cancelar** — desde Mi Plan puedes subir o bajar de plan (se sincroniza con Stripe) o cancelar la suscripción.

## 9. Preguntas frecuentes

- **¿Anular una venta devuelve el stock?** Sí. Al cancelar una orden, todos los ingredientes (brutos y trabajados) vuelven automáticamente al inventario.
- **¿Qué pasa si no pago?** La suscripción queda en *estado pendiente*: tienes 12 horas de gracia para regularizar antes de perder el acceso. Con transferencia, el pago se confirma manualmente.
- **¿Cómo activo las alertas de WhatsApp?** En *Alertas*, activa el canal WhatsApp e introduce tu número en formato +34... y la API key de CallMeBot.
- **¿No recibo alertas de stock?** Revisa que el canal esté activo, que el producto tenga un nivel de reposición definido, y que el filtro por grupo no lo esté excluyendo. La verificación corre cada 24 h.
