import { motion } from 'framer-motion'
import { AlertTriangle, ArrowLeftRight, CreditCard, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { pagosService } from '../services/api'

const estadoBadge = {
  'active': 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  'past_due': 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  'cancelled': 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  'pending': 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
}

const estadoLabel = {
  'active': 'Activa',
  'past_due': 'Morosa',
  'cancelled': 'Cancelada',
  'pending': 'Pendiente',
}

function MiPlan() {
  const [suscripcion, setSuscripcion] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelando, setCancelando] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const navigate = useNavigate()

  const cargar = () => {
    setLoading(true)
    pagosService.miSuscripcion()
      .then(r => setSuscripcion(r.data))
      .catch(err => {
        if (err.response?.status === 402) {
          setError('Tu período de gracia ha expirado. Renueva tu suscripción para seguir usando el sistema.')
        } else if (err.response?.status === 404) {
          setError('No tienes una suscripción activa.')
        } else {
          setError('Error al cargar tu suscripción.')
        }
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { cargar() }, [])

  const handleCancelar = async () => {
    if (!confirm('¿Estás seguro? Tu suscripción se cancelará y perderás acceso al sistema.')) return
    setCancelando(true)
    try {
      await pagosService.cancelar()
      navigate('/suscripciones')
    } catch (err) {
      alert(err.response?.data?.detail || 'Error al cancelar')
    } finally {
      setCancelando(false)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full" />
    </div>
  )

  if (error) return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-gray-800 p-10 rounded-4xl shadow-2xl w-full max-w-md text-center border border-gray-100 dark:border-gray-700"
      >
        <AlertTriangle size={48} className="text-yellow-500 mx-auto mb-4" />
        <p className="text-gray-700 dark:text-gray-200 font-bold mb-6">{error}</p>
        <button
          onClick={() => navigate('/suscripciones')}
          className="px-8 py-4 bg-blue-600 text-white rounded-2xl font-black hover:bg-blue-700 transition-all shadow-lg"
        >
          Ver planes
        </button>
      </motion.div>
    </div>
  )

  if (!suscripcion) return null

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden"
      >
        <div className="p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100">Mi suscripción</h2>
            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${estadoBadge[suscripcion.estado] || 'bg-gray-100 text-gray-600'}`}>
              {estadoLabel[suscripcion.estado] || suscripcion.estado}
            </span>
          </div>

          {suscripcion.estado === 'past_due' && (
            <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-2xl border border-yellow-200 dark:border-yellow-700/50">
              <p className="text-sm text-yellow-700 dark:text-yellow-400 font-medium flex items-center gap-2">
                <AlertTriangle size={16} />
                Tu pago está pendiente. Tienes 12 horas de gracia antes de perder el acceso.
              </p>
            </div>
          )}

          <div className="space-y-4">
            <div className="flex justify-between py-3 border-b border-gray-100 dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">Plan</span>
              <span className="font-bold text-gray-900 dark:text-gray-100 capitalize">{suscripcion.plan?.nombre}</span>
            </div>
            <div className="flex justify-between py-3 border-b border-gray-100 dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">Precio</span>
              <span className="font-bold text-gray-900 dark:text-gray-100">
                {suscripcion.plan?.precio}€/{suscripcion.plan?.intervalo === 'monthly' ? 'mes' : 'año'}
              </span>
            </div>
            <div className="flex justify-between py-3 border-b border-gray-100 dark:border-gray-700">
              <span className="text-gray-500 dark:text-gray-400">Método de pago</span>
              <span className="font-bold text-gray-900 dark:text-gray-100 capitalize flex items-center gap-2">
                <CreditCard size={16} />
                {suscripcion.metodo === 'stripe' ? 'Tarjeta (Stripe)' : 'Transferencia bancaria'}
              </span>
            </div>
            {suscripcion.proximo_pago && (
              <div className="flex justify-between py-3 border-b border-gray-100 dark:border-gray-700">
                <span className="text-gray-500 dark:text-gray-400">Próximo pago</span>
                <span className="font-bold text-gray-900 dark:text-gray-100">
                  {new Date(suscripcion.proximo_pago).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
            )}
            <div className="flex justify-between py-3">
              <span className="text-gray-500 dark:text-gray-400">Desde</span>
              <span className="font-bold text-gray-900 dark:text-gray-100">
                {new Date(suscripcion.fecha_inicio).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
            </div>
          </div>

          {showModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
              <div className="absolute inset-0 bg-black/50" />
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={(e) => e.stopPropagation()}
                className="relative bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-2xl w-full max-w-sm border border-gray-100 dark:border-gray-700 text-center"
              >
                <button
                  onClick={() => setShowModal(false)}
                  className="absolute top-4 right-4 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-colors"
                >
                  <X size={20} className="text-gray-400" />
                </button>
                <div className="mb-6">
                  <div className="inline-flex p-4 bg-blue-100 dark:bg-blue-900/30 rounded-full mb-4">
                    <ArrowLeftRight size={28} className="text-blue-600 dark:text-blue-400" />
                  </div>
                  <h3 className="text-xl font-black text-gray-900 dark:text-gray-100 mb-2">
                    ¿Cambiar de plan?
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Al cambiar de plan, tu suscripción actual se actualizará de inmediato. El cobro se prorrateará según el tiempo restante.
                  </p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowModal(false)}
                    className="flex-1 py-3 rounded-2xl font-black text-gray-900 dark:text-gray-100 border-2 border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => {
                      setShowModal(false)
                      navigate('/suscripciones?cambio=true')
                    }}
                    className="flex-1 py-3 rounded-2xl font-black text-white bg-blue-600 hover:bg-blue-700 transition-all"
                  >
                    Continuar
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => setShowModal(true)}
              className="flex-1 py-4 rounded-2xl font-black text-gray-900 dark:text-gray-100 border-2 border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all flex items-center justify-center gap-2"
            >
              <ArrowLeftRight size={18} />
              Cambiar plan
            </button>
            <button
              onClick={handleCancelar}
              disabled={cancelando}
              className="flex-1 py-4 rounded-2xl font-black text-red-600 border-2 border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all disabled:opacity-50"
            >
              {cancelando ? 'Cancelando...' : 'Cancelar suscripción'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default MiPlan
