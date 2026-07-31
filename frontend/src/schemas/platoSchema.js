import { z } from 'zod'

/**
 * Schemas Zod para Platos e Ingredientes.
 * Refleja las validaciones de Pydantic en src/schemas/schemas.py
 */

export const ingredienteSchema = z.object({
  producto_id: z.coerce
    .number({ required_error: 'Seleccioná un producto' })
    .int('ID de producto inválido')
    .positive('Seleccioná un producto'),
  cantidad: z.coerce
    .number({ required_error: 'La cantidad es obligatoria' })
    .positive('La cantidad debe ser mayor a 0'),
  unidad_receta: z.string().nullable().optional(),
  rendimiento_id: z.coerce.number().int().nullable().optional(),
})

export const platoSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre es obligatorio' })
    .min(1, 'El nombre no puede estar vacío')
    .max(200, 'El nombre no puede exceder 200 caracteres'),
  precio_venta: z.coerce
    .number({ required_error: 'El precio es obligatorio' })
    .positive('El precio debe ser mayor a 0'),
  grupo_id: z.coerce
    .number({ required_error: 'El grupo/negocio es obligatorio' })
    .int('ID de grupo inválido')
    .positive('Seleccioná un grupo/negocio'),
  ingredientes: z
    .array(ingredienteSchema)
    .min(1, 'Agregá al menos un ingrediente'),
})

export const platoUpdateSchema = platoSchema.partial()
