import { motion } from 'framer-motion'
import { AlertTriangle, Box, CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { authService } from '../services/api'
import { registerSchema } from '../schemas/authSchema'
import FieldError from './FieldError'

const inputClasses = (hasError) =>
  `w-full px-5 py-4 rounded-2xl border-2 outline-none transition-all bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 ${
    hasError
      ? 'border-red-200 focus:border-red-500'
      : 'border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-gray-700'
  }`

export default function RegisterForm({ onBack }) {
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', password_confirm: '' },
  })

  const onSubmit = async (data) => {
    setServerError('')
    setLoading(true)
    try {
      await authService.registro(data.email, data.password, data.password_confirm)
      setSuccess(true)
    } catch (err) {
      setServerError(err.response?.data?.detail || 'Error al crear la cuenta')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <motion.div
        key="reg-success"
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 40 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="bg-white dark:bg-gray-800 p-8 rounded-4xl shadow-2xl w-full max-w-md border border-gray-100 dark:border-gray-700 overflow-hidden relative"
      >
        <div className="flex flex-col items-center gap-4 py-6">
          <CheckCircle2 size={52} className="text-green-500" />
          <p className="text-gray-700 dark:text-gray-200 font-bold text-center text-lg">
            ¡Registro exitoso!
          </p>
          <p className="text-gray-500 dark:text-gray-400 text-sm text-center">
            Revisa tu email para verificar tu cuenta. El enlace expira en 30 minutos.
          </p>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={onBack}
            className="mt-2 px-8 py-3 bg-blue-600 text-white rounded-2xl font-black hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 dark:shadow-none"
          >
            Ir al Login
          </motion.button>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      key="registro"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="bg-white dark:bg-gray-800 p-8 rounded-4xl shadow-2xl w-full max-w-md border border-gray-100 dark:border-gray-700 overflow-hidden relative"
    >
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl" />

      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-3">
          <motion.h2
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="text-3xl font-black text-gray-900 dark:text-gray-100 tracking-tight"
          >
            Crear cuenta
          </motion.h2>
          <motion.div
            initial={{ y: -200, opacity: 0, rotate: -20 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.3 }}
            className="p-2 bg-indigo-600 rounded-xl text-white shadow-lg shadow-indigo-200 dark:shadow-none"
          >
            <Box size={24} />
          </motion.div>
        </div>
        <p className="text-gray-500 dark:text-gray-400 mt-2 font-medium text-sm">
          Regístrate como manager. Recibirás un email de verificación.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {serverError && (
          <motion.p role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="text-red-500 font-bold text-sm flex items-center gap-2">
            <AlertTriangle size={16} className="animate-pulse" />
            {serverError}
          </motion.p>
        )}

        <div>
          <label htmlFor="reg-email" className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">
            Email
          </label>
          <input
            type="email"
            id="reg-email"
            {...register('email')}
            className={inputClasses(!!errors.email)}
            placeholder="manager@ejemplo.com"
          />
          <FieldError message={errors.email?.message} />
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">
            Contraseña
          </label>
          <input
            type="password"
            id="reg-password"
            {...register('password')}
            className={inputClasses(!!errors.password)}
            placeholder="Mínimo 4 caracteres"
          />
          <FieldError message={errors.password?.message} />
        </div>

        <div>
          <label htmlFor="reg-confirm" className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">
            Confirmar contraseña
          </label>
          <input
            type="password"
            id="reg-confirm"
            {...register('password_confirm')}
            className={inputClasses(!!errors.password_confirm)}
            placeholder="••••••••"
          />
          <FieldError message={errors.password_confirm?.message} />
        </div>

        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-4 rounded-2xl font-black text-white shadow-lg transition-all ${
              loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-linear-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700'
            }`}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                </svg>
                Creando cuenta...
              </span>
            ) : 'CREAR CUENTA'}
          </button>
        </motion.div>

        <p className="text-sm text-gray-500 dark:text-gray-400 text-center pt-1">
          ¿Ya tienes cuenta?{' '}
          <button type="button" onClick={onBack} className="text-blue-600 font-black hover:underline">
            Iniciar sesión
          </button>
        </p>
      </form>
    </motion.div>
  )
}
