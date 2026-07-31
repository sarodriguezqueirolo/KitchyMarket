import { z } from 'zod'

/**
 * Schema Zod para Órdenes (ventas).
 * Refleja la validación de backend en src/schemas/schemas.py
 */

export const ordenItemSchema = z.object({
  plato_id: z.coerce
    .number({ required_error: 'Seleccioná un plato' })
    .int('ID de plato inválido')
    .positive('Seleccioná un plato'),
  cantidad: z.coerce
    .number({ required_error: 'La cantidad es obligatoria' })
    .int('La cantidad debe ser un número entero')
    .positive('La cantidad debe ser mayor a 0')
    .min(1, 'La cantidad mínima es 1'),
})

export const ordenSchema = z.object({
  items: z
    .array(ordenItemSchema)
    .min(1, 'Agregá al menos un plato a la orden'),
})
