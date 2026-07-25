# Plan: Corrección de deuda técnica — Frontend

> **Creado:** 2026-07-25
> **Orquestador:** Agente Orquestador
> **Motivo:** Auditoría 2026-07-25 detectó deuda técnica en frontend
> **Riesgo:** BAJO
> **Estado:** 🟢 COMPLETADO

---

## Objetivo

Corregir los 3 items de frontend reportados por el Agente Auditor:

1. **Login.jsx**: refactor para extraer RegisterForm y RecoverForm, corregir error hardcodeado, agregar `role="alert"`
2. **AuthContext.jsx**: envolver `console.error` en gate de entorno
3. **App.jsx** (opcional): eliminar `key` redundante en `<Routes>`

---

## Archivos afectados

| Archivo | Cambio |
|---------|--------|
| `frontend/src/pages/Login.jsx` | Extraer RegisterForm + RecoverForm a archivos separados. Reemplazar error hardcodeado por `{error}`. Agregar `role="alert"`. |
| `frontend/src/context/AuthContext.jsx` | Envolver `console.error` en `if (process.env.NODE_ENV !== 'production')` |
| `frontend/src/components/ProtectedRoute.jsx` | Sin cambios (ya está limpio) |
| `frontend/src/App.jsx` | Opcional: eliminar `key={location.pathname}` redundante en `<Routes>` |

---

## Pasos

| # | Paso | Dificultad |
|---|------|------------|
| 1 | Crear `frontend/src/pages/RegisterForm.jsx` con el contenido del modo `registro` | 🟡 |
| 2 | Crear `frontend/src/pages/RecoverForm.jsx` con el contenido del modo `recuperar` | 🟡 |
| 3 | Simplificar `Login.jsx`: importar los 2 forms, eliminar código extraído | 🟡 |
| 4 | Reemplazar error hardcodeado "Ingrese su contraseña..." por `{error || "..."}` en los 3 forms | 🟢 |
| 5 | Agregar `role="alert"` a los 3 `<motion.p>` de error | 🟢 |
| 6 | `AuthContext.jsx`: gate de `console.error` | 🟢 |
| 7 | `App.jsx`: eliminar `key` redundante en `<Routes>` | 🟢 |
| 8 | Verificar build de frontend (`npm run build`) | 🟢 |

---

## Validación

- [ ] `npm run build` sin errores
- [ ] Login.jsx < 200 líneas después del refactor
- [ ] Error messages muestran el mensaje real del servidor
- [ ] `console.error` no se ejecuta en producción
