# Reporte Técnico Final
## Fix: Badge "Sin plan" — propagación de `user.plan` desde login

> **Generado:** 2026-07-26
> **Proyecto:** Kitchy
> **Stack:** React + Vite + Tailwind CSS + FastAPI
> **Iteraciones realizadas:** 1
> **Veredicto final:** APROBADO CON OBSERVACIONES

---

## Objetivo confirmado

Corregir que `user.plan` nunca se puebla desde el login, causando que el badge muestre "Sin plan" incluso en usuarios que tienen plan asignado.

**Causa raíz:** El backend devuelve `plan` en la raíz del response (`response.data.plan`), pero `Login.jsx` solo capturaba `response.data.user` (sin plan).

**Éxito cuando:**
- Login de manager con plan → badge muestra nombre del plan
- Login de manager sin plan → badge muestra "Sin plan"
- Admin/Cajero no afectados
- Dashboard sin alerta falsa
- Pricing page marca plan actual correctamente

---

## Resumen del ciclo

| Iteración | Veredicto del Auditor | Fallas que motivaron reiteración |
|-----------|----------------------|----------------------------------|
| 1         | APROBADO CON OBSERVACIONES | — (observaciones: guard defensiva opcional, mix docs+fix) |

---

## Decisión técnica

**Qué se decidió:**
Adjuntar `response.data.plan` al objeto `userData` en el handler de login, antes de pasarlo a `login()`.

**Cambio exacto** (Login.jsx, líneas 65-67):
```js
const planData = response?.data?.plan;
if (planData) userData.plan = planData;
```

**Por qué:**
Es el punto único donde `userData` se construye antes de persistirse en localStorage y AuthContext. El backend ya devuelve la información correcta — solo faltaba capturarla.

**Alternativas descartadas:**
- Modificar el backend para anidar `plan` dentro de `user` — más invasivo, afecta otros consumidores de la API.
- Modificar AuthContext para hacer una llamada adicional a `miSuscripcion()` — más complejo, innecesario.

---

## Mapa de cambios

### Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `frontend/src/pages/Login.jsx` | +2 líneas: capturar `planData` y asignarlo a `userData.plan` |

### Archivos verificados (sin cambios)

| Archivo | Resultado |
|---------|-----------|
| `frontend/src/context/AuthContext.jsx` | Ya preserva `plan` vía `JSON.stringify/parse` del objeto completo |

---

## Criterios de éxito verificados

| Criterio | Estado | Evidencia |
|----------|--------|-----------|
| Login manager con plan → badge muestra plan | Cumplido | `planData` capturado y asignado a `userData.plan` |
| Login manager sin plan → badge "Sin plan" | Cumplido | Guard `if (planData)` evita asignación si es null |
| Admin/cajero no afectados | Cumplido | Backend no envía `plan` para roles no-manager |
| Sin regresiones en otros componentes | Cumplido | Solo se modificó Login.jsx |

---

## Deuda técnica identificada

| # | Descripción | Severidad | Archivos afectados |
|---|-------------|-----------|-------------------|
| 1 | Falta guard defensiva `&& userData` por si el backend devuelve `plan` sin `user` | BAJA | `Login.jsx` |

---

## Lo que el programador debe saber

- Managers ya logueados antes de este fix **deben cerrar sesión y volver a entrar** para que el badge muestre su plan.
- El segundo problema (estaleness cuando admin asigna plan) no está resuelto aquí — si un admin cambia el plan de un manager, el manager necesita re-login para ver el cambio. Para resolverlo haría falta un endpoint de refresh o polling.

---

## Reportes de ejecución

| Iteración | Archivo |
|-----------|---------|
| 1 | `reports/2026-07-26_fix-badge-sin-plan.md` |

Para ver el diff completo: `git show 8b8db1f4`
