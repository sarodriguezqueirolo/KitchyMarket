import { motion } from 'framer-motion'
import { XCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

function SuscripcionCancelar() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white dark:bg-gray-800 p-10 rounded-4xl shadow-2xl w-full max-w-md text-center border border-gray-100 dark:border-gray-700"
      >
        <div className="flex justify-center mb-6">
          <div className="p-4 bg-red-100 dark:bg-red-900/30 rounded-full">
            <XCircle size={48} className="text-red-500" />
          </div>
        </div>
        <h2 className="text-3xl font-black text-gray-900 dark:text-gray-100 mb-3">
          Pago cancelado
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mb-8">
          No se realizó ningún cargo. Puedes intentarlo de nuevo cuando quieras.
        </p>
        <Link
          to="/suscripciones"
          className="inline-block px-8 py-4 bg-blue-600 text-white rounded-2xl font-black hover:bg-blue-700 transition-all shadow-lg"
        >
          Volver a planes
        </Link>
      </motion.div>
    </div>
  )
}

export default SuscripcionCancelar
