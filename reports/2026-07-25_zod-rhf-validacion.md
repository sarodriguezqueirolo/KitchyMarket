# Reporte: Validación frontend con Zod + React Hook Form

> **Fecha:** 2026-07-25
> **Objetivo:** Implementar validación de formularios en tiempo real en el frontend con Zod + React Hook Form, replicando las reglas Pydantic del backend.
> **Iteraciones:** 1

---

## Resumen

Se instalaron las dependencias `zod`, `react-hook-form` y `@hookform/resolvers` en el contenedor frontend. Se crearon schemas Zod para productos, platos y autenticación que reflejan las validaciones Pydantic del backend. Se refactorizó `Productos.jsx` y su hook `useProductoForm.js` para usar `useForm` + `zodResolver`, y se creó el componente reutilizable `FieldError.jsx` para mostrar errores de validación en tiempo real.

## Cambios realizados

### Nuevos archivos
| Archivo | Propósito |
|---------|-----------|
| `frontend/src/schemas/productoSchema.js` | Schema Zod para productos (nombre, cantidad, costo, unidad, grupo_id) |
| `frontend/src/schemas/platoSchema.js` | Schema Zod para platos con sub-schema de ingredientes y validación de array mínimo |
| `frontend/src/schemas/authSchema.js` | Schemas Zod para login, registro y recuperación de contraseña |
| `frontend/src/components/FieldError.jsx` | Componente reutilizable que muestra el mensaje de error de un campo validado |

### Archivos modificados
| Archivo | Cambio |
|---------|--------|
| `frontend/src/hooks/useProductoForm.js` | Refactorizado para usar `useForm({ resolver: zodResolver(productoSchema) })` |
| `frontend/src/pages/Productos.jsx` | Inputs migrados a `register()`, Numpad/PremiumSelect usan `setValue()`, errores con `FieldError` |

### Dependencias nuevas
| Paquete | Versión | Propósito |
|---------|---------|-----------|
| `zod` | ^3.x | Schemas de validación con inferencia de tipos |
| `react-hook-form` | ^7.x | Manejo de estado de formularios con binding declarativo |
| `@hookform/resolvers` | ^3.x | Puente entre Zod y React Hook Form |
| `react-is` | (peer dep) | Dependencia de recharts, instalada para resolver error de Vite |

## Decisiones técnicas

- **Zod como fuente de verdad única para validación frontend**: Se eligió Zod sobre Yup porque tiene mejor inferencia de tipos (`z.infer`) y API más moderna. Los schemas replican exactamente las validaciones Pydantic (`Field` con `min_length`, `gt`, etc.).
- **`react-hook-form` sobre `useState` manual**: Elimina el boilerplate de `setForm({...form, campo: valor})` y la validación manual en submit. El binding con `register()` es más declarativo y menos propenso a errores.
- **`setValue()` para controles no-input**: Componentes como Numpad (cantidad/costo) y PremiumSelect (unidad/grupo) no son inputs nativos de HTML, por lo que se usa `setValue('campo', valor)` seguido de `trigger('campo')` para forzar la validación.
- **`react-is` como fix de recharts**: Se instaló porque Vite no podía resolverlo como peer dep de recharts. Problema conocido de recharts con Vite en modo desarrollo.

## Estado de tests

No se modificaron tests existentes. Los formularios refactorizados mantienen la misma API de submit (la función `onSubmit` recibe los datos ya validados).

## Deuda técnica generada

- **Platos.jsx pendiente de refactor**: El formulario de platos sigue usando useState manual, incluyendo el manejo de ingredientes dinámicos. El schema Zod (`platoSchema.js`) ya existe, pero falta migrar el componente y su hook.
- **Auth (Login.jsx) pendiente**: Los schemas `authSchema.js` ya están creados, pero `Login.jsx` con sus 3 formularios (login, registro, recuperación) aún no se ha refactorizado a RHF.
