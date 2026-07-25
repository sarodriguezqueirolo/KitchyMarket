import { z } from 'zod'

/**
 * Schemas Zod para Productos.
 * Refleja las validaciones de Pydantic en src/schemas/schemas.py
 */

// Unidades permitidas (coincide con backend)
export const UNIDADES = ['kg', 'g', 'l', 'ml', 'oz', 'und'] // prettier-ignore

export const productoSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre es obligatorio' })
    .min(1, 'El nombre no puede estar vacío')
    .max(200, 'El nombre no puede exceder 200 caracteres'),
  unidad: z.enum(UNIDADES, {
    required_error: 'Seleccioná una unidad',
    invalid_type_error: 'Unidad inválida',
  }),
  unidad_preferida: z.string().nullable().optional(),
  cantidad: z.coerce
    .number({ required_error: 'La cantidad es obligatoria' })
    .positive('La cantidad debe ser mayor a 0'),
  reposicion: z.coerce.number().min(0, 'No puede ser negativa').default(0),
  costo_unitario: z.coerce
    .number({ required_error: 'El costo unitario es obligatorio' })
    .positive('El costo debe ser mayor a 0'),
  grupo_id: z.coerce.number().int().nullable().optional(),
})

export const productoUpdateSchema = productoSchema.partial()
