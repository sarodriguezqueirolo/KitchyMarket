import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { pagosService } from '../services/api'

function HistorialPagos() {
    const { user } = useAuth()
    const [pagos, setPagos] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)

    useEffect(() => {
        pagosService.historial()
            .then(r => setPagos(r.data || []))
            .catch(e => setError(e.response?.data?.detail || 'Error al cargar el historial'))
            .finally(() => setLoading(false))
    }, [])

    if (loading) return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <div className="animate-spin h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full" />
        </div>
    )

    if (error) return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <p className="text-red-600 dark:text-red-400 font-bold">{error}</p>
        </div>
    )

    return (
        <div className="max-w-6xl mx-auto px-4 py-8">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
            >
                <h1 className="text-3xl font-black text-gray-900 dark:text-gray-100 tracking-tight mb-8">
                    Historial de Pagos
                </h1>

                {pagos.length === 0 ? (
                    <div className="text-center py-16">
                        <p className="text-gray-500 dark:text-gray-400 text-lg font-medium">
                            No hay pagos registrados
                        </p>
                    </div>
                ) : (
                    <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl dark:shadow-gray-900/50 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-gray-200 dark:border-gray-700">
                                        <th className="text-left px-6 py-4 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Fecha</th>
                                        {user?.rol === 'admin' && (
                                            <th className="text-left px-6 py-4 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Usuario</th>
                                        )}
                                        <th className="text-left px-6 py-4 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Plan</th>
                                        <th className="text-left px-6 py-4 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Monto</th>
                                        <th className="text-left px-6 py-4 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Método</th>
                                        <th className="text-left px-6 py-4 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Estado</th>
                                        <th className="text-left px-6 py-4 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Factura</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pagos.map((pago) => (
                                        <tr key={pago.id} className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                            <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                                                {new Date(pago.creado_en).toLocaleDateString('es-ES', {
                                                    year: 'numeric',
                                                    month: 'short',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </td>
                                            {user?.rol === 'admin' && (
                                                <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                                                    {pago.usuario?.email || `#${pago.usuario_id}`}
                                                </td>
                                            )}
                                            <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-gray-100">
                                                {pago.plan_nombre}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                                                {new Intl.NumberFormat('es-ES', {
                                                    style: 'currency',
                                                    currency: pago.moneda
                                                }).format(pago.monto)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                                                    pago.metodo === 'stripe'
                                                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                                        : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                                                }`}>
                                                    {pago.metodo === 'stripe' ? 'Stripe' : 'Transferencia'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                                                    pago.estado === 'completed'
                                                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                                        : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
                                                }`}>
                                                    {pago.estado === 'completed' ? 'Completado' : pago.estado}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm">
                                                {pago.metodo === 'stripe' && pago.hosted_invoice_url ? (
                                                    <a
                                                        href={pago.hosted_invoice_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                                                    >
                                                        Ver factura
                                                    </a>
                                                ) : (
                                                    <span className="text-gray-400 dark:text-gray-500 text-xs font-medium">
                                                        Recibo manual
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </motion.div>
        </div>
    )
}

export default HistorialPagos