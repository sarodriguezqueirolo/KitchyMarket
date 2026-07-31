import { motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { authService } from '../services/api'
import { recuperarPasswordSchema } from '../schemas/authSchema'
import FieldError from './FieldError'

const inputClasses = (hasError) =>
  `w-full px-5 py-4 rounded-2xl border-2 outline-none transition-all bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 ${
    hasError
      ? 'border-red-200 focus:border-red-500'
      : 'border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-gray-700'
  }`

export default function RecoverForm({ onBack }) {
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(recuperarPasswordSchema),
    defaultValues: { email: '' },
  })

  const onSubmit = async (data) => {
    setServerError('')
    setLoading(true)
    try {
      await authService.recuperarPassword(data.email)
      setSuccess(true)
    } catch (err) {
      setServerError(err.response?.data?.detail || 'Error al procesar la solicitud')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      key="recuperar"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.4 }}
      className="bg-white dark:bg-gray-800 p-8 rounded-4xl shadow-2xl w-full max-w-md border border-gray-100 dark:border-gray-700 overflow-hidden relative"
    >
      <div className="text-center mb-8">
        <h2 className="text-3xl font-black text-gray-900 dark:text-gray-100 tracking-tight">
          Recuperar cuenta
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mt-2 font-medium text-sm">
          Ingresa tu email para recibir un enlace de recuperación.
        </p>
      </div>

      {success ? (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center py-4">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-full">
              <CheckCircle2 size={32} />
            </div>
          </div>
          <p className="text-gray-700 dark:text-gray-200 font-bold mb-6">
            Si el email está registrado, recibirás un enlace en breve. Revisa tu bandeja de entrada.
          </p>
          <button onClick={onBack} className="text-blue-600 font-black hover:underline">
            Volver al Login
          </button>
        </motion.div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {serverError && (
            <p role="alert" className="text-red-500 text-sm font-bold flex items-center gap-2">
              <AlertTriangle size={16} />
              {serverError}
            </p>
          )}

          <div>
            <label htmlFor="rec-email" className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">
              Email Registrado
            </label>
            <input
              type="email"
              id="rec-email"
              {...register('email')}
              className={inputClasses(!!errors.email)}
              placeholder="tu-email@ejemplo.com"
            />
            <FieldError message={errors.email?.message} />
          </div>

          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-4 rounded-2xl font-black text-white shadow-lg transition-all ${
                loading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {loading ? 'Enviando...' : 'ENVIAR ENLACE'}
            </button>
          </motion.div>

          <div className="text-center">
            <button type="button" onClick={onBack} className="text-sm text-gray-500 font-bold hover:text-gray-700 dark:hover:text-gray-300">
              Volver al Login
            </button>
          </div>
        </form>
      )}
    </motion.div>
  )
}
