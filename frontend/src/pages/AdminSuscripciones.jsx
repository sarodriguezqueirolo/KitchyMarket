import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { pagosService } from '../services/api'

function estadoBadge(estado) {
    const styles = {
        active: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
        past_due: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
        cancelled: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400',
        pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
        expired: 'bg-gray-200 text-gray-500 dark:bg-gray-800 dark:text-gray-500',
    }
    const labels = {
        active: 'Activa',
        past_due: 'Vencida',
        cancelled: 'Cancelada',
        pending: 'Pendiente',
        expired: 'Expirada',
    }
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${styles[estado] || 'bg-gray-100 text-gray-600'}`}>
            {labels[estado] || estado}
        </span>
    )
}

function AdminSuscripciones() {
    const [suscripciones, setSuscripciones] = useState([])
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState(null)

    const cargar = () => {
        setRefreshing(true)
        pagosService.listarSuscripciones()
            .then(r => setSuscripciones(r.data || []))
            .catch(e => setError(e.response?.data?.detail || 'Error al cargar'))
            .finally(() => {
                setLoading(false)
                setRefreshing(false)
            })
    }

    useEffect(() => { cargar() }, [])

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
                <div className="flex items-center justify-between mb-8">
                    <h1 className="text-3xl font-black text-gray-900 dark:text-gray-100 tracking-tight">
                        Suscripciones
                    </h1>
                    <button
                        onClick={cargar}
                        disabled={refreshing}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-200 dark:shadow-none"
                    >
                        <svg className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        {refreshing ? 'Actualizando...' : 'Refrescar'}
                    </button>
                </div>

                {suscripciones.length === 0 ? (
                    <div className="text-center py-16">
                        <p className="text-gray-500 dark:text-gray-400 text-lg font-medium">No hay suscripciones registradas</p>
                    </div>
                ) : (
                    <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl dark:shadow-gray-900/50 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-gray-200 dark:border-gray-700">
                                        <th className="text-left px-6 py-4 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Usuario</th>
                                        <th className="text-left px-6 py-4 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Plan</th>
                                        <th className="text-left px-6 py-4 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Estado</th>
                                        <th className="text-left px-6 py-4 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Método</th>
                                        <th className="text-left px-6 py-4 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Inicio</th>
                                        <th className="text-left px-6 py-4 text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Próximo pago</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {suscripciones.map((s) => (
                                        <tr key={s.id} className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                            <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                                                {s.usuario_email}
                                            </td>
                                            <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-gray-100">
                                                {s.plan?.nombre || '—'}
                                            </td>
                                            <td className="px-6 py-4">
                                                {estadoBadge(s.estado)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                                                    s.metodo === 'stripe'
                                                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                                                        : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                                                }`}>
                                                    {s.metodo === 'stripe' ? 'Stripe' : s.metodo === 'transferencia' ? 'Transferencia' : 'Manual'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                                                {new Date(s.fecha_inicio).toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: 'numeric' })}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                                                {s.proximo_pago
                                                    ? new Date(s.proximo_pago).toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: 'numeric' })
                                                    : '—'}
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

export default AdminSuscripciones
