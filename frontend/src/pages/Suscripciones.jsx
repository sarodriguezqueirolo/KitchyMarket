import { motion } from 'framer-motion'
import { Building2, CheckCircle, CreditCard } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { pagosService } from '../services/api'

const features = {
  'básico': ['2 cajeros activos', '1 grupo de stock', 'Gestión de inventario', 'Órdenes y ventas', 'Soporte email'],
  'profesional': ['4 cajeros activos', '2 grupos de stock', 'Todo lo del plan Básico', 'Alertas por WhatsApp', 'Dashboard avanzado'],
  'enterprise': ['10 cajeros activos', '5 grupos de stock', 'Todo lo del plan Profesional', 'Gestión de merma', 'Prioridad en soporte'],
}

function Suscripciones() {
  const { user } = useAuth()
  const [planes, setPlanes] = useState([])
  const [loading, setLoading] = useState(true)
  const [comprando, setComprando] = useState(null)

  useEffect(() => {
    pagosService.listarPlanes()
      .then(r => setPlanes(r.data || []))
      .catch(err => { console.error('Error al cargar planes:', err) })
      .finally(() => setLoading(false))
  }, [])

  const handleSeleccionar = async (plan) => {
    setComprando(plan.id)
    try {
      const res = await pagosService.checkout(plan.id)
      if (res.data?.url) {
        window.location.href = res.data.url
      }
    } catch (err) {
      alert(err.response?.data?.detail || 'Error al procesar la solicitud. Intenta de nuevo.')
    } finally {
      setComprando(null)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full" />
    </div>
  )

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tight">
          Elige tu plan
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-3 text-lg">
          Todos los planes incluyen acceso completo al sistema. Escala según crezcas.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {planes.map((plan, i) => {
          const esPlanActual = user?.plan?.id === plan.id
          let buttonClass;
          if (esPlanActual) {
            buttonClass = 'bg-gray-300 dark:bg-gray-600 cursor-not-allowed opacity-60';
          } else if (comprando === plan.id) {
            buttonClass = 'bg-gray-400 cursor-not-allowed';
          } else if (i === 1) {
            buttonClass = 'bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700';
          } else {
            buttonClass = 'bg-gray-900 dark:bg-gray-700 hover:bg-gray-800 dark:hover:bg-gray-600';
          }
          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1, duration: 0.4 }}
              className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden flex flex-col"
            >
              <div className="p-8 flex-1">
                <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100 capitalize">
                  {plan.nombre}
                </h2>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-5xl font-black text-gray-900 dark:text-gray-100">
                    {plan.precio}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400 font-medium">
                    €/{plan.intervalo === 'monthly' ? 'mes' : 'año'}
                  </span>
                </div>

                <ul className="mt-8 space-y-3">
                  {(features[plan.nombre] || []).map((f, j) => (
                    <li key={f} className="flex items-center gap-3 text-gray-600 dark:text-gray-300">
                      <CheckCircle size={18} className="text-green-500 shrink-0" />
                      <span className="text-sm">{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="px-8 pb-8">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSeleccionar(plan)}
                  disabled={esPlanActual || comprando === plan.id}
                  className={`w-full py-4 rounded-2xl font-black text-white shadow-lg transition-all ${buttonClass}`}
                >
                  {esPlanActual ? (
                    <span className="flex items-center justify-center gap-2">
                      <CheckCircle size={18} />
                      Plan actual
                    </span>
                  ) : comprando === plan.id ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Procesando...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <CreditCard size={18} />
                      Elegir plan
                    </span>
                  )}
                </motion.button>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-12 text-center">
        <div className="inline-flex items-center gap-3 px-6 py-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl">
          <Building2 size={20} className="text-gray-400" />
          <span className="text-sm text-gray-500 dark:text-gray-400">
            ¿Prefieres pagar por transferencia bancaria?{' '}
            <Link to="/suscripcion/transferencia" className="text-blue-600 font-bold hover:underline">
              Ver datos bancarios
            </Link>
          </span>
        </div>
      </div>
    </div>
  )
}

export default Suscripciones
