import { z } from 'zod'

/**
 * Schemas Zod para autenticación.
 * Refleja las validaciones de Pydantic en src/schemas/schemas.py
 */

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'El email es obligatorio' })
    //  eslint-disable-next-line sonarjs/deprecation
    .email('Ingresá un email válido'),
  password: z
    .string({ required_error: 'La contraseña es obligatoria' })
    .min(1, 'La contraseña no puede estar vacía'),
})

export const registerSchema = z
  .object({
    email: z
      .string({ required_error: 'El email es obligatorio' })
      //  eslint-disable-next-line sonarjs/deprecation
      .email('Ingresá un email válido'),
    password: z
      .string({ required_error: 'La contraseña es obligatoria' })
      .min(4, 'La contraseña debe tener al menos 4 caracteres'),
    password_confirm: z.string({
      required_error: 'Confirmá la contraseña',
    }),
  })
  .refine((data) => data.password === data.password_confirm, {
    message: 'Las contraseñas no coinciden',
    path: ['password_confirm'],
  })

export const recuperarPasswordSchema = z.object({
  email: z
    .string({ required_error: 'El email es obligatorio' })
    //  eslint-disable-next-line sonarjs/deprecation
    .email('Ingresá un email válido'),
})

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Token inválido'),
    password: z
      .string({ required_error: 'La contraseña es obligatoria' })
      .min(4, 'La contraseña debe tener al menos 4 caracteres'),
    password_confirm: z.string({
      required_error: 'Confirmá la contraseña',
    }),
  })
  .refine((data) => data.password === data.password_confirm, {
    message: 'Las contraseñas no coinciden',
    path: ['password_confirm'],
  })

