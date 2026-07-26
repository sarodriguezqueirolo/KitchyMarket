# Fix: user.plan no propagado desde login response

**Fecha**: 2026-07-26  
**Commit**: `8b8db1f42bf7ee896868ea4a41057eb1c8e08265`

## Archivos modificados
- `frontend/src/pages/Login.jsx` — 2 líneas agregadas (captura de `planData` y asignación a `userData`)

## Archivos verificados (no modificados)
- `frontend/src/context/AuthContext.jsx` — Ya preserva `plan` mediante `JSON.stringify/parse` del objeto completo

## Cambio realizado
```js
const planData = response?.data?.plan;
if (planData) userData.plan = planData;
```

## Causa raíz
El backend devuelve `plan` en la raíz del response (`response.data.plan`), pero `Login.jsx` solo capturaba `response.data.user` y nunca adjuntaba `plan`.

## Efecto
- Navbar ahora muestra el plan correcto en lugar de "Sin plan"
- Dashboard ya no muestra alerta falsa de "Sin plan"
- Pricing page marca "Plan actual" correctamente

## Riesgos mitigados
- Si `planData` es `null/undefined` (admin, cajero, manager sin plan), `userData.plan` queda `undefined` → optional chaining protege todos los componentes
