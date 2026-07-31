import { motion } from 'framer-motion'
import { AlertTriangle, Box } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authService } from '../services/api'
import { loginSchema } from '../schemas/authSchema'
import FieldError from './FieldError'

const GOOGLE_LOGIN_URL = `${import.meta.env.VITE_API_URL || ''}/auth/google/login`

const inputClasses = (hasError) =>
  `w-full px-5 py-4 rounded-2xl border-2 outline-none transition-all bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 ${
    hasError
      ? 'border-red-200 focus:border-red-500'
      : 'border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-gray-700'
  }`

export default function LoginForm({ onSwitchToRegister, onSwitchToRecover }) {
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const [searchParams] = useSearchParams()
  const redirectTo = searchParams.get('redirect') || undefined
  const { login } = useAuth()

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = async (data) => {
    setServerError('')
    setLoading(true)
    try {
      const response = await authService.login(data.email, data.password)
      const accessToken = response?.data?.access_token
      const refreshTokenStr = response?.data?.refresh_token
      const userData = response?.data?.user
      const planData = response?.data?.plan
      if (planData) userData.plan = planData

      if (!accessToken || typeof accessToken !== 'string') {
        setServerError('Token de acceso inválido')
        setLoading(false)
        return
      }
      if (!userData || typeof userData !== 'object' || !userData.email) {
        setServerError('Datos de usuario inválidos')
        setLoading(false)
        return
      }

      login(accessToken, userData, redirectTo, refreshTokenStr)
    } catch (err) {
      setServerError(err.response?.data?.detail || 'Error al iniciar sesión')
      setLoading(false)
    }
  }

  const hasError = !!serverError || Object.keys(errors).length > 0

  return (
    <motion.div
      key="login"
      initial={{ opacity: 0, y: 20 }}
      animate={serverError
        ? { x: [0, -10, 10, -10, 10, 0], opacity: 1, y: 0, scale: 1, transition: { duration: 0.4 } }
        : loading
          ? { y: -100, scale: 1.02, opacity: 1, transition: { type: 'spring', stiffness: 300, damping: 15 } }
          : { opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -40 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="bg-white dark:bg-gray-800 p-8 rounded-4xl shadow-2xl w-full max-w-md border border-gray-100 dark:border-gray-700 overflow-hidden relative"
    >
      {/* Background Decor */}
      <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl" />

      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-3">
          <motion.h2
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tight"
          >
            Bienvenido!
          </motion.h2>
          <motion.div
            initial={{ y: -300, opacity: 0, rotate: -20 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.5, duration: 0.8 }}
            className="p-2 bg-blue-600 rounded-xl text-white shadow-lg shadow-blue-200 dark:shadow-none"
          >
            <Box size={24} />
          </motion.div>
        </div>

        {serverError ? (
          <motion.p
            key="error"
            role="alert"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-red-500 mt-2 font-bold flex items-center justify-center gap-2"
          >
            <AlertTriangle size={18} className="text-red-500 animate-pulse" />
            {serverError}
          </motion.p>
        ) : (
          <motion.p
            key="default"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-gray-500 dark:text-gray-400 mt-2 font-medium"
          >
            Ingresa email y contraseña para continuar
          </motion.p>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
          <label htmlFor="email" className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">
            Email
          </label>
          <input
            type="email"
            id="email"
            {...register('email')}
            className={inputClasses(!!errors.email)}
            placeholder="admin@ejemplo.com"
          />
          <FieldError message={errors.email?.message} />
        </motion.div>

        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
          <label htmlFor="password" className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">
            Contraseña
          </label>
          <input
            type="password"
            id="password"
            {...register('password')}
            className={inputClasses(!!errors.password)}
            placeholder="••••••••"
          />
          <FieldError message={errors.password?.message} />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
          <a
            href={GOOGLE_LOGIN_URL}
            className="w-full py-4 rounded-2xl font-bold text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 transition-all flex items-center justify-center gap-3 shadow-sm"
          >
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC04" d="M5.84 13.1a6.89 6.89 0 0 1 0-4.2V6.06H2.18A11.4 11.4 0 0 0 2.18 18l3.66-2.84z"/>
              <path fill="#EA4335" d="M12 4.75c1.62 0 3.07.56 4.21 1.64l3.15-3.15C17.45 1.1 14.97 0 12 0 7.7 0 3.99 2.47 2.18 6.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Iniciar sesion con Google
          </a>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.47 }} className="flex items-center gap-4">
          <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
          <span className="text-xs text-gray-400 font-medium">o</span>
          <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-4 rounded-2xl font-black text-white shadow-lg transition-all ${
              loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700'
            }`}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                </svg>
                Validando...
              </span>
            ) : 'ENTRAR AL SISTEMA'}
          </button>
        </motion.div>
      </form>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.65 }} className="mt-5 text-center space-y-3">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          ¿No tienes cuenta?{' '}
          <button type="button" onClick={onSwitchToRegister} className="text-blue-600 font-black hover:underline">
            Crear cuenta
          </button>
        </p>
        <button type="button" onClick={onSwitchToRecover} className="text-xs text-blue-600 font-black hover:underline opacity-80">
          ¿Olvidaste tu contraseña?
        </button>
      </motion.div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="mt-4 text-center">
        <p className="text-xs text-gray-400 font-medium">© 2026 Restaurante AdminSystem by Tatin</p>
      </motion.div>
    </motion.div>
  )
}
