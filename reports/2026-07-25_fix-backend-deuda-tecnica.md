# Plan: Corrección de deuda técnica — Backend

> **Creado:** 2026-07-25
> **Orquestador:** Agente Orquestador
> **Motivo:** Auditoría 2026-07-25 detectó deuda técnica en backend
> **Riesgo:** BAJO
> **Estado:** 🟢 COMPLETADO

---

## Objetivo

Corregir los 3 items de backend reportados por el Agente Auditor:

1. **`except Exception` genérico** en `payments.py:264` → atrapar solo excepciones esperadas
2. **Type hints incompletos** en `payments.py` → agregar return types a todas las funciones
3. **Código muerto** en `alerts.py` y `models.py` → eliminar funciones/imports no usados

---

## Archivos afectados

| Archivo | Cambio |
|---------|--------|
| `src/routers/payments.py` | `except Exception` → `except (stripe.StripeError, SQLAlchemyError, HTTPException)`. Agregar return types a 10+ funciones. Eliminar import duplicado de `datetime`. |
| `src/services/alerts.py` | Eliminar `_get_email_config()` y `_get_whatsapp_config()` (nunca llamadas). |
| `src/db/models.py` | Eliminar import `Any` no usado. |

---

## Pasos

| # | Paso | Dificultad |
|---|------|------------|
| 1 | `payments.py:264` — cambiar `except Exception` a específicas | 🟢 |
| 2 | `payments.py` — agregar `-> None` / `-> dict` / `-> Suscripcion \| None` a todas las funciones sin return type | 🟢 |
| 3 | `payments.py` — eliminar import duplicado `from datetime import datetime, timezone` dentro de `_handle_invoice_payment_succeeded` | 🟢 |
| 4 | `alerts.py` — eliminar métodos muertos `_get_email_config()` y `_get_whatsapp_config()` | 🟢 |
| 5 | `models.py` — eliminar `from typing import Any` (no usado) | 🟢 |
| 6 | Verificar sintaxis Python | 🟢 |
| 7 | Rebuild contenedor app | 🟢 |

---

## Validación

- [ ] `python3 -c "import ast; ast.parse(open('src/routers/payments.py').read())"` → sin error
- [ ] `python3 -c "import ast; ast.parse(open('src/services/alerts.py').read())"` → sin error
- [ ] `python3 -c "import ast; ast.parse(open('src/db/models.py').read())"` → sin error
- [ ] Contenedor app reconstruido y corriendo
