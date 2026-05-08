import { AnimatePresence, motion } from 'framer-motion'
import { Layers, Plus, Trash2, X } from 'lucide-react'
import PropTypes from 'prop-types'
import { useEffect, useState } from 'react'
import { stockGruposService } from '../services/api'

const GruposModal = ({ isOpen, onClose, onGruposChange, planInfo }) => {
    const [grupos, setGrupos] = useState([])
    const [nombre, setNombre] = useState('')
    const [descripcion, setDescripcion] = useState('')
    const [error, setError] = useState(null)
    const [saving, setSaving] = useState(false)

    const maxGrupos = planInfo?.max_grupos ?? 1
    const limiteAlcanzado = grupos.length >= maxGrupos

    useEffect(() => {
        if (isOpen) cargarGrupos()
    }, [isOpen])

    const cargarGrupos = async () => {
        try {
            const res = await stockGruposService.listar()
            setGrupos(res.data || [])
        } catch {
            setError('Error al cargar grupos')
        }
    }

    const handleCrear = async () => {
        if (!nombre.trim()) return setError('El nombre es obligatorio')
        setSaving(true)
        setError(null)
        try {
            await stockGruposService.crear({ nombre: nombre.trim(), descripcion: descripcion.trim() || null })
            setNombre('')
            setDescripcion('')
            await cargarGrupos()
            onGruposChange()
            window.dispatchEvent(new CustomEvent('tutorial-action', { detail: { action: 'group-created' } }));
        } catch (e) {
            setError(e.response?.data?.detail || 'Error al crear el grupo')
        } finally {
            setSaving(false)
        }
    }

    const handleEliminar = async (id) => {
        if (!confirm('¿Eliminar este grupo? Los productos quedarán sin grupo asignado.')) return
        try {
            await stockGruposService.eliminar(id)
            await cargarGrupos()
            onGruposChange()
        } catch {
            setError('Error al eliminar el grupo')
        }
    }

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[11000] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-blue-900/40 backdrop-blur-md"
                        onClick={onClose}
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                        id="grupos-modal-content"
                        className="relative bg-white dark:bg-gray-800 p-8 rounded-[2rem] shadow-2xl border border-gray-100 dark:border-gray-700 w-full max-w-lg"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-xl">
                                    <Layers className="text-blue-600" size={22} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-gray-900 dark:text-gray-100">Grupos de Stock</h2>
                                    <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">
                                        {grupos.length} / {maxGrupos} grupos usados
                                    </p>
                                    <div className="w-40 h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full rounded-full transition-all duration-500 ${grupos.length >= maxGrupos
                                                ? 'bg-red-500'
                                                : grupos.length / maxGrupos >= 0.75
                                                    ? 'bg-orange-500'
                                                    : 'bg-green-500'
                                                }`}
                                            style={{ width: `${Math.min((grupos.length / maxGrupos) * 100, 100)}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Lista de grupos */}
                        <div className="space-y-2 mb-6 max-h-48 overflow-y-auto">
                            {grupos.length === 0 ? (
                                <p className="text-center text-gray-400 text-sm py-6 italic">No tienes grupos creados aún</p>
                            ) : (
                                grupos.map(g => (
                                    <div
                                        key={g.id}
                                        className="flex items-center justify-between px-4 py-3 bg-gray-50 dark:bg-gray-700/50 rounded-2xl"
                                    >
                                        <div>
                                            <p className="font-bold text-gray-900 dark:text-gray-100 text-sm">{g.nombre}</p>
                                            {g.descripcion && (
                                                <p className="text-xs text-gray-400">{g.descripcion}</p>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => handleEliminar(g.id)}
                                            className="p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 rounded-xl transition-colors"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Formulario nuevo grupo */}
                        <div className={`space-y-3 ${limiteAlcanzado ? 'opacity-50 pointer-events-none' : ''}`}>
                            <p className="text-xs font-black text-gray-400 uppercase tracking-widest">
                                {limiteAlcanzado
                                    ? `Límite de tu plan (${maxGrupos} grupo${maxGrupos > 1 ? 's' : ''})`
                                    : 'Nuevo grupo'}
                            </p>
                            <input
                                type="text"
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value)}
                                placeholder="Nombre del grupo (ej: Inventario Principal)"
                                className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 outline-none transition-all text-sm"
                            />
                            <input
                                type="text"
                                value={descripcion}
                                onChange={(e) => setDescripcion(e.target.value)}
                                placeholder="Descripción (opcional)"
                                className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 outline-none transition-all text-sm"
                            />

                            {error && (
                                <p className="text-red-500 text-xs font-bold px-1">{error}</p>
                            )}

                            <button
                                onClick={handleCrear}
                                disabled={saving || !nombre.trim()}
                                className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-2xl font-black hover:bg-blue-700 transition-all active:scale-[0.98] disabled:opacity-50 text-sm"
                            >
                                <Plus size={16} />
                                {saving ? 'CREANDO...' : 'CREAR GRUPO'}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    )
}

GruposModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    onGruposChange: PropTypes.func.isRequired,
    planInfo: PropTypes.shape({
        max_grupos: PropTypes.number
    })
}

export default GruposModal