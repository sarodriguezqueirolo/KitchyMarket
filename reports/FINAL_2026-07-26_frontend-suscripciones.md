# Reporte Técnico Final
## Frontend Suscripciones — Ciclo completo de planes, pagos y suscripción

> **Generado:** 2026-07-26
> **Proyecto:** Kitchy
> **Stack:** React + Vite + Tailwind CSS + Stripe
> **Iteraciones realizadas:** 1
> **Veredicto final:** APROBADO CON OBSERVACIONES

---

## Objetivo confirmado

Completar el frontend de suscripciones: pantalla de transferencia bancaria, badge de plan en Navbar/Dashboard, upgrade/downgrade dedicado y aviso de plan inactivo.

**Éxito cuando:**
- Nueva ruta `/suscripcion/transferencia` con datos bancarios
- Navbar muestra badge con nombre del plan actual del usuario
- Dashboard muestra alerta si el usuario no tiene plan activo o está en mora
- MiPlan.jsx tiene modal de confirmación al cambiar plan
- Pricing page marca el plan actual como "Plan actual" deshabilitado
- Pricing page enlaza a transferencia bancaria en vez del mailto

---

## Resumen del ciclo

| Iteración | Veredicto del Auditor | Fallas que motivaron reiteración |
|-----------|----------------------|----------------------------------|
| 1         | APROBADO CON OBSERVACIONES | — (observación menor: datos bancarios hardcodeados como placeholders) |

---

## Decisiones técnicas tomadas

### 1. Ruta independiente para transferencia bancaria

**Qué se decidió:**
Crear `TransferenciaBancaria.jsx` como página independiente en `/suscripcion/transferencia` con ProtectedRoute, en lugar de un modal o sección inline.

**Por qué se tomó esta decisión:**
El usuario lo definió así durante la fase de comprensión. Una página dedicada permite incluir más información (IBAN, BIC, banco, referencia personalizada con email, instrucciones) sin saturar la pricing page.

**Alternativas descartadas:**
- Modal dentro de Suscripciones.jsx — descartado por decisión del usuario
- Mailto (existente) — reemplazado por ser poco usable

**Impacto en el código:**
Nuevo archivo `TransferenciaBancaria.jsx`, nueva ruta en `App.jsx`, enlace actualizado en `Suscripciones.jsx`.

### 2. Modal de confirmación para cambio de plan

**Qué se decidió:**
Implementar un modal React (con backdrop click y botón X para cerrar) en lugar de `window.confirm()` nativo.

**Por qué se tomó esta decisión:**
Consistencia con la UX del proyecto (framer-motion, tailwind). El modal permite explicar las implicaciones del cambio de plan (prorrateo) antes de navegar.

**Alternativas descartadas:**
- `window.confirm()` nativo — descartado por falta de contexto visual y explicación
- Navegación directa — descartado porque el usuario podía cambiar plan sin saber las implicaciones

**Impacto en el código:**
`MiPlan.jsx` modificado con nuevo estado `showModal` y estructura de modal con backdrop.

### 3. Alerta en Dashboard condicional por rol

**Qué se decidió:**
Mostrar banner de alerta solo para rol `manager` en el Dashboard, distinguiendo dos estados: sin plan (null) vs mora (past_due).

**Por qué se tomó esta decisión:**
El admin no tiene suscripción propia (gestiona las de otros), por lo que la alerta solo aplica a managers. El banner usa el mismo estilo visual que otros banners del proyecto (bg-yellow, border-yellow, AlertTriangle).

**Impacto en el código:**
`Dashboard.jsx` modificado con bloque condicional `{user?.rol === 'manager' && (!user.plan || user.plan?.estado === 'past_due')}`.

### 4. Detección de plan actual en pricing page

**Qué se decidió:**
Comparar `user.plan.id` contra `plan.id` de cada tarjeta para deshabilitar el botón del plan activo y mostrar "Plan actual".

**Por qué se tomó esta decisión:**
La comparación por ID es más robusta que por nombre (evita problemas de capitalización o cambios de nombre). Se usa optional chaining para null safety.

**Impacto en el código:**
`Suscripciones.jsx` modificado: importa `useAuth()`, compara `user?.plan?.id === plan.id`, render condicional del botón.

---

## Mapa de cambios

### Archivos nuevos

| Archivo | Propósito | Decisión clave asociada |
|---------|-----------|------------------------|
| `frontend/src/pages/TransferenciaBancaria.jsx` | Pantalla con datos bancarios, referencia con email, botón copiar | Ruta independiente para transferencia |

### Archivos modificados

| Archivo | Qué cambió | Por qué cambió |
|---------|-----------|---------------|
| `frontend/src/App.jsx` | Nueva ruta `/suscripcion/transferencia` con ProtectedRoute | Soportar la nueva página de transferencia |
| `frontend/src/pages/Suscripciones.jsx` | Mailto reemplazado por Link a transferencia; botón "Plan actual" deshabilitado si es el plan del usuario | Mejor UX de selección de planes |
| `frontend/src/components/Navbar.jsx` | Badge con `user.plan.nombre` o "Sin plan" bajo el email del manager | Visibilidad del estado de suscripción desde cualquier página |
| `frontend/src/pages/MiPlan.jsx` | Modal de confirmación al hacer clic en "Cambiar plan" con explicación de prorrateo | Evitar cambios accidentales de plan |
| `frontend/src/pages/Dashboard.jsx` | Banner de alerta para manager sin plan o en mora, con enlace a planes/MiPlan | Recordatorio visible del estado de suscripción |

---

## Cambios en archivos clave

### `frontend/src/pages/TransferenciaBancaria.jsx` (nuevo)

**Antes:** No existía
**Después:** Página con datos bancarios (beneficiario, IBAN, BIC, banco), referencia = email del usuario autenticado, botones de copiar al portapapeles, instrucciones de pago, enlace "Volver a planes"
**Por qué es importante:** Es la única vía para que usuarios que pagan por transferencia conozcan los datos bancarios

### `frontend/src/pages/Suscripciones.jsx`

**Antes:** mailto "Contáctanos" para transferencia; todas las tarjetas de plan tenían botón "Elegir plan" activo
**Después:** Link `<Link to="/suscripcion/transferencia">`; si `user.plan.id === plan.id` el botón se muestra como "Plan actual" deshabilitado (opacity-60, cursor-not-allowed)
**Por qué es importante:** El usuario ve claramente cuál es su plan actual y no puede contratar el mismo plan dos veces

### `frontend/src/components/Navbar.jsx`

**Antes:** Solo mostraba email + rol badge
**Después:** Si el rol es manager, muestra `user.plan?.nombre || 'Sin plan'` como texto secundario bajo el email
**Por qué es importante:** El manager ve su estado de suscripción sin tener que navegar a MiPlan

---

## Criterios de éxito verificados

| Criterio | Estado | Evidencia |
|----------|--------|-----------|
| Ruta `/suscripcion/transferencia` funcional con datos bancarios | Cumplido | Archivo creado, ruta registrada en App.jsx con ProtectedRoute |
| Navbar muestra plan del manager (o "Sin plan") | Cumplido | Línea 110-113 de Navbar.jsx con condicional `user.rol === 'manager'` |
| Dashboard alerta si no hay plan activo o está moroso | Cumplido | Líneas 161-180 de Dashboard.jsx con doble condición |
| Upgrade/downgrade con confirmación previa | Cumplido | Modal en MiPlan.jsx (líneas 145-190) con backdrop click y botón X |
| Pricing page marca plan actual como "Plan actual" | Cumplido | Líneas 60, 110-113 de Suscripciones.jsx |
| No se rompe funcionalidad existente | Cumplido | Solo se agregaron/ modificaron archivos del plan, sin cambios en lógica existente |

---

## Deuda técnica identificada

| # | Descripción | Severidad | Archivos afectados | Urgencia |
|---|-------------|-----------|-------------------|----------|
| 1 | Datos bancarios hardcodeados (IBAN, BIC, banco, email soporte) en `TransferenciaBancaria.jsx`. Son placeholders, deben moverse a variables de entorno `VITE_` o archivo de constantes | BAJA | `TransferenciaBancaria.jsx` | Antes de producción real |

---

## Lo que el programador debe saber

- Los datos bancarios en `TransferenciaBancaria.jsx` son **placeholders** (`ES00 0000...`, `BICXXXYY`, `Banco de Ejemplo S.A.`). Hay que reemplazarlos con los datos reales antes de producción.
- El email de soporte `soporte@kitchy.com` está hardcodeado tanto en `Suscripciones.jsx` (mailto original) como en `TransferenciaBancaria.jsx`. Considera centralizarlo.
- La referencia de transferencia usa el email del usuario autenticado (`user.email`). Si el email cambia, la referencia dejaría de coincidir.
- El modal de cambio de plan en MiPlan.jsx navega a `/suscripciones?cambio=true`. El query param `?cambio=true` está disponible para que en futuro se muestre un mensaje contextual (actualmente no se usa en Suscripciones.jsx).
- `user.plan` debe ser persistido correctamente en el login para que el badge y la detección de plan actual funcionen. Si viene vacío del backend, los componentes muestran "Sin plan" sin errores (optional chaining).

---

## Reportes de ejecución

| Iteración | Archivo de reporte |
|-----------|-------------------|
| 1 | `reports/2026-07-26_frontend-suscripciones_iter1.md` |

Para ver los diffs completos: `git show 05cc198`
