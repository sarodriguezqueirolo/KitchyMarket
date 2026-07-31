import { motion } from 'framer-motion'
import { ArrowLeft, Building2, Copy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function TransferenciaBancaria() {
  const { user } = useAuth()

  const referencia = user?.email || '—'

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
      .then(() => alert('Copiado al portapapeles'))
      .catch(() => { alert('No se pudo copiar automáticamente. Copia el texto manualmente.') })
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-gray-800 p-10 rounded-4xl shadow-2xl w-full max-w-lg border border-gray-100 dark:border-gray-700"
      >
        <div className="flex items-center gap-4 mb-8">
          <div className="p-4 bg-blue-100 dark:bg-blue-900/30 rounded-full">
            <Building2 size={32} className="text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100">
              Transferencia Bancaria
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Realiza el pago desde tu banco y confirma tu suscripción
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div className="bg-gray-50 dark:bg-gray-700/50 p-5 rounded-2xl">
            <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Beneficiario</p>
            <p className="text-gray-900 dark:text-gray-100 font-bold">Kitchy Solutions S.L.</p>
          </div>

          <div className="bg-gray-50 dark:bg-gray-700/50 p-5 rounded-2xl">
            <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">IBAN</p>
            <div className="flex items-center justify-between">
              <p className="text-gray-900 dark:text-gray-100 font-bold text-lg tracking-wider">ES00 0000 0000 0000 0000 0000</p>
              <button
                onClick={() => copyToClipboard('ES00 0000 0000 0000 0000 0000')}
                className="p-2 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-xl transition-colors"
                title="Copiar IBAN"
              >
                <Copy size={18} className="text-gray-400" />
              </button>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-700/50 p-5 rounded-2xl">
            <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">BIC / SWIFT</p>
            <p className="text-gray-900 dark:text-gray-100 font-bold">BICXXXYY</p>
          </div>

          <div className="bg-gray-50 dark:bg-gray-700/50 p-5 rounded-2xl">
            <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Banco</p>
            <p className="text-gray-900 dark:text-gray-100 font-bold">Banco de Ejemplo S.A.</p>
          </div>

          <div className="bg-yellow-50 dark:bg-yellow-900/20 p-5 rounded-2xl border border-yellow-200 dark:border-yellow-700/50">
            <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Concepto / Referencia</p>
            <div className="flex items-center justify-between">
              <p className="text-yellow-700 dark:text-yellow-400 font-black text-sm break-all">{referencia}</p>
              <button
                onClick={() => copyToClipboard(referencia)}
                className="p-2 hover:bg-yellow-100 dark:hover:bg-yellow-800/30 rounded-xl transition-colors shrink-0 ml-2"
                title="Copiar referencia"
              >
                <Copy size={18} className="text-yellow-500" />
              </button>
            </div>
            <p className="text-xs text-yellow-600 dark:text-yellow-500 mt-2 font-medium">
              Usa tu email como referencia para que podamos identificar tu pago.
            </p>
          </div>
        </div>

        <div className="mt-8 space-y-3">
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
            <p className="text-xs text-blue-700 dark:text-blue-400 font-medium">
              Una vez realizado el pago, puedes tardar hasta 24-48 horas hábiles en recibir la confirmación.
              Si tienes dudas, escríbenos a{' '}
              <a href="mailto:soporte@kitchy.com" className="font-black underline">soporte@kitchy.com</a>.
            </p>
          </div>

          <Link
            to="/suscripciones"
            className="flex items-center justify-center gap-2 w-full py-4 rounded-2xl font-black text-gray-900 dark:text-gray-100 border-2 border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all"
          >
            <ArrowLeft size={18} />
            Volver a planes
          </Link>
        </div>
      </motion.div>
    </div>
  )
}

export default TransferenciaBancaria
