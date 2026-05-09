import { AnimatePresence, motion } from 'framer-motion'
import {
    AlertTriangle,
    ArrowUpDown,
    CheckCircle2,
    Edit3,
    Filter,
    Layers,
    Package,
    Plus,
    RotateCcw,
    Trash2,
    Users,
    XCircle
} from 'lucide-react'
import { useState } from 'react'
import AlertModal from '../components/AlertModal'
import {
    AnimatedCard,
    AnimatedHoverRow,
    AnimatedTableBody
} from '../components/AnimatedWrapper'
import GruposModal from '../components/GruposModal'
import NumericNumpad from '../components/NumericNumpad'
import NumpadModal from '../components/NumpadModal'
import PremiumSelect from '../components/PremiumSelect'
import { useAuth } from '../context/AuthContext'
import useNumpad from '../hooks/useNumpad'
import useProductoForm from '../hooks/useProductoForm'
import useProductos from '../hooks/useProductos'
import { formatear } from '../utils/conversiones'

const getStockBadgeClass = (statusText) => {
    if (statusText.includes('OK')) return 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800';
    if (statusText.includes('REPOSICIÓN')) return 'bg-orange-50 text-orange-600 border-orange-100 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800';
    return 'bg-gray-100 text-gray-500 border-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:border-gray-600';
};

const getStockIcon = (statusText) => {
    if (statusText.includes('OK')) return <CheckCircle2 size={12} />;
    if (statusText.includes('REPOSICIÓN')) return <AlertTriangle size={12} />;
    return <XCircle size={12} />;
};

function Productos() {
    const { productos, loading, cargarProductos, handleEliminar, handleBorradoCompleto, handleReactivar, stockGroups, selectedStockGroup, setSelectedStockGroup, selectedManager, setSelectedManager, managers, loadingManagers, error: errorGeneral, setError: setErrorGeneral, cargarStockGroups } = useProductos()
    const { user } = useAuth();
    const [showGruposModal, setShowGruposModal] = useState(false)

    const {
        form,
        setForm,
        showForm,
        setShowForm,
        editingId,
        error,
        handleSubmit,
        handleEditar,
        resetForm,
        showZeroStockModal,
        setShowZeroStockModal,
        showZeroCostModal,
        setShowZeroCostModal,
        ejecutarGuardado
    } = useProductoForm(cargarProductos)

    const { numpad, abrirNumpad, cerrarNumpad } = useNumpad();

    const confirmarNumpad = (nuevoValor) => {
        setForm(prev => ({ ...prev, [numpad.field]: nuevoValor }))
        cerrarNumpad()
    }

    const getProductoStatus = (producto) => {
        if (!producto.esta_activo) {
            return { className: 'bg-gray-200 dark:bg-gray-600 text-gray-500 dark:text-gray-300 px-2 py-1 rounded-full text-xs font-bold border border-gray-300 dark:border-gray-500', text: '🚫 INACTIVO' }
        }
        if (producto.cantidad <= producto.reposicion) {
            return { className: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-2 py-1 rounded-full text-xs font-bold border border-red-200 dark:border-red-800', text: '⚠️ REPOSICIÓN' }
        }
        return { className: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-1 rounded-full text-xs font-bold border border-green-200 dark:border-green-800', text: '✅ OK' }
    }

    if (loading || loadingManagers) {
        return (
            <div className="max-w-7xl mx-auto space-y-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 animate-pulse">
                    <div className="h-12 w-48 bg-gray-200 dark:bg-gray-700 rounded-2xl"></div>
                    <div className="h-12 w-32 bg-gray-200 dark:bg-gray-700 rounded-2xl"></div>
                </div>
                <div className="h-64 w-full bg-gray-100 dark:bg-gray-800 rounded-[2rem] animate-pulse"></div>
            </div>
        )
    }

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-3">
                        <Package className="text-blue-600" size={36} />
                        Inventario
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">Gestiona tu stock de materia prima y suministros</p>
                </div>
                {user?.rol !== 'cajero' && (
                    <button
                        id="btn-nuevo-producto"
                        onClick={() => {
                            if (showForm) resetForm()
                            else setShowForm(true)
                        }}
                        className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold shadow-lg transition-all active:scale-95 ${showForm
                            ? 'bg-gray-500 text-white hover:bg-gray-600'
                            : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200 dark:shadow-none'
                            }`}
                    >
                        {showForm ? <XCircle size={20} /> : <Plus size={20} />}
                        {showForm ? 'Cancelar' : 'Nuevo Producto'}
                    </button>
                )}
            </div>

            {/* Filters Bar */}

            <AnimatedCard className="bg-white dark:bg-gray-800 p-4 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-wrap items-center gap-6 relative z-[60]">
                <div className="flex items-center gap-2">
                    <Filter size={18} className="text-gray-400" />
                    <span className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Filtrar por:</span>
                </div>
                <div className="flex flex-1 gap-4 items-center">
                    {managers && managers.length > 0 && (
                        <div className="min-w-[220px]">
                            <PremiumSelect
                                value={selectedManager}
                                onChange={setSelectedManager}
                                options={[
                                    { value: '', label: 'Todos los managers' },
                                    ...managers.map(m => ({ value: m.id, label: m.email }))
                                ]}
                                icon={Users}
                                placeholder="Manager"
                            />
                        </div>
                    )}

                    <AnimatePresence>
                        {((user?.rol === 'admin' && selectedManager) || user?.rol === 'manager') && (
                            <motion.div
                                initial={{ opacity: 0, x: -20, scale: 0.95 }}
                                animate={{ opacity: 1, x: 0, scale: 1 }}
                                exit={{ opacity: 0, x: -20, scale: 0.95 }}
                                transition={{ duration: 0.3, ease: 'easeOut' }}
                                className="flex-1 min-w-[200px]"
                            >
                                <PremiumSelect
                                    value={selectedStockGroup}
                                    onChange={setSelectedStockGroup}
                                    options={[
                                        { value: '', label: 'Todos los grupos' },
                                        ...stockGroups.map(g => ({ value: g.id, label: g.nombre }))
                                    ]}
                                    icon={ArrowUpDown}
                                    placeholder="Grupo de Stock"
                                />
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
                {(user?.rol === 'manager' || user?.rol === 'admin') && (
                    <button
                        id="btn-gestionar-grupos"
                        onClick={() => setShowGruposModal(true)}
                        className="flex items-center gap-2 px-4 py-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-2xl font-bold hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all text-sm"
                    >
                        <Layers size={16} />
                        Gestionar
                    </button>
                )}
            </AnimatedCard>

            {/* Product Form */}
            {showForm && (
                <AnimatedCard 
                    id="producto-form"
                    className="bg-white dark:bg-gray-800 p-8 rounded-[2rem] shadow-xl border border-blue-100 dark:border-blue-900/30 relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 p-8 opacity-5">
                        <Package size={120} />
                    </div>

                    <h3 className="text-2xl font-black text-gray-900 dark:text-gray-100 mb-8 flex items-center gap-3">
                        {editingId ? <Edit3 className="text-blue-600" /> : <Plus className="text-blue-600" />}
                        {editingId ? 'Editar Producto' : 'Crear Nuevo Producto'}
                    </h3>

                    <form onSubmit={handleSubmit} className="space-y-8 relative z-10">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            <div className="space-y-2">
                                <label htmlFor="nombreMaterial" className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Nombre del Material</label>
                                <input
                                    id="nombreMaterial"
                                    type="text"
                                    value={form.nombre}
                                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                                    className="w-full px-5 py-4 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:bg-white dark:focus:bg-gray-700 focus:border-blue-500 outline-none transition-all"
                                    placeholder="Ej. Harina de Trigo"
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <PremiumSelect
                                    label="Unidad de Almacén"
                                    value={form.unidad}
                                    onChange={(val) => setForm({ ...form, unidad: val })}
                                    options={[
                                        { value: 'kg', label: 'kg — Kilogramos' },
                                        { value: 'g', label: 'g — Gramos' },
                                        { value: 'l', label: 'l — Litros' },
                                        { value: 'ml', label: 'ml — Mililitros' },
                                        { value: 'oz', label: 'oz — Onzas' },
                                        { value: 'und', label: 'und — Unidades' },
                                    ]}
                                    placeholder="Seleccionar..."
                                />
                            </div>

                            <div className="space-y-2">
                                <PremiumSelect
                                    label="Unidad en Recetas"
                                    value={form.unidad_preferida}
                                    onChange={(val) => setForm({ ...form, unidad_preferida: val })}
                                    options={[
                                        { value: '', label: 'Igual que almacén' },
                                        { value: 'kg', label: 'kg — Kilogramos' },
                                        { value: 'g', label: 'g — Gramos' },
                                        { value: 'l', label: 'l — Litros' },
                                        { value: 'ml', label: 'ml — Mililitros' },
                                        { value: 'oz', label: 'oz — Onzas' },
                                        { value: 'und', label: 'und — Unidades' },
                                    ]}
                                    placeholder="Seleccionar..."
                                />
                            </div>

                            <div className="space-y-2">
                                <PremiumSelect
                                    label="Grupo de Stock"
                                    value={form.grupo_id ?? ''}
                                    onChange={(val) => setForm({ ...form, grupo_id: val === '' ? null : Number(val) })}
                                    options={[
                                        { value: '', label: 'Sin grupo' },
                                        ...stockGroups.map(g => ({ value: g.id, label: g.nombre }))
                                    ]}
                                    placeholder="Seleccionar grupo..."
                                />
                            </div>

                            <div className="space-y-2">
                                <span className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Stock Actual</span>
                                <button
                                    type="button"
                                    onClick={() => abrirNumpad('cantidad', 'Stock Disponible', form.cantidad)}
                                    className="w-full px-5 py-4 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-600 text-left hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all group"
                                >
                                    <span className="text-2xl font-black text-gray-900 dark:text-gray-100 group-hover:text-blue-600">{form.cantidad}</span>
                                    <span className="ml-2 text-xs font-bold text-gray-400 uppercase">{form.unidad || 'und'}</span>
                                </button>
                            </div>

                            <div className="space-y-2">
                                <span className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Stock Mínimo</span>
                                <button
                                    type="button"
                                    onClick={() => abrirNumpad('reposicion', 'Punto de Reposición', form.reposicion)}
                                    className="w-full px-5 py-4 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-600 text-left hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-all group"
                                >
                                    <span className="text-2xl font-black text-gray-900 dark:text-gray-100 group-hover:text-orange-600">{form.reposicion}</span>
                                    <span className="ml-2 text-xs font-bold text-gray-400 uppercase">{form.unidad || 'und'}</span>
                                </button>
                            </div>

                            <div className="space-y-2">
                                <span className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Costo Unitario</span>
                                <button
                                    type="button"
                                    onClick={() => abrirNumpad('costo_unitario', 'Costo Unitario Base', form.costo_unitario)}
                                    className="w-full px-5 py-4 rounded-2xl border-2 border-dashed border-indigo-100 dark:border-indigo-900 bg-indigo-50/30 dark:bg-indigo-900/10 text-left hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all group"
                                >
                                    <span className="text-2xl font-black text-indigo-700 dark:text-indigo-400">
                                        {form.costo_unitario?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                    </span>
                                </button>
                            </div>
                        </div>

                        <div className="flex gap-4">
                            <button
                                type="submit"
                                className="flex-1 bg-blue-600 text-white py-4 rounded-2xl font-black shadow-xl shadow-blue-200 dark:shadow-none hover:bg-blue-700 transition-all active:scale-[0.98]"
                            >
                                {editingId ? 'ACTUALIZAR PRODUCTO' : 'GUARDAR EN INVENTARIO'}
                            </button>
                            <button
                                type="button"
                                onClick={resetForm}
                                className="px-8 py-4 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-2xl font-bold hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
                            >
                                DESCARTAR
                            </button>
                        </div>
                    </form>
                </AnimatedCard>
            )}

            {/* Products Table */}
            <AnimatedCard className="bg-white dark:bg-gray-800 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
                                <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">Producto</th>
                                <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">Stock Disponible</th>
                                <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">Costo Unitario</th>
                                <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest">Estado</th>
                                {user?.rol !== 'cajero' && (
                                    <th className="px-8 py-5 text-xs font-black text-gray-400 uppercase tracking-widest text-right">Acciones</th>
                                )}
                            </tr>
                        </thead>
                        <AnimatedTableBody className="divide-y divide-gray-50 dark:divide-gray-700">
                            {productos.map((producto, index) => {
                                const status = getProductoStatus(producto)
                                const firstActiveIndex = productos.findIndex(p => p.esta_activo)
                                const firstInactiveIndex = productos.findIndex(p => !p.esta_activo)
                                
                                return (
                                    <AnimatedHoverRow
                                        key={producto.id}
                                        className={`group transition-colors ${producto.esta_activo ? 'hover:bg-blue-50/50 dark:hover:bg-blue-900/10' : 'bg-gray-50/50 dark:bg-gray-800/50 opacity-60'}`}
                                    >
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2 rounded-xl ${producto.esta_activo ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600' : 'bg-gray-100 text-gray-400'}`}>
                                                    <Package size={20} />
                                                </div>
                                                <div>
                                                    <p className="font-bold text-gray-900 dark:text-gray-100">{producto.nombre}</p>
                                                    {!producto.esta_activo && <p className="text-[10px] font-black text-red-500 uppercase tracking-tighter">Eliminado del sistema</p>}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex items-baseline gap-1">
                                                <span className={`text-lg font-black ${producto.cantidad <= producto.reposicion ? 'text-red-600' : 'text-gray-900 dark:text-gray-100'}`}>
                                                    {formatear(producto.cantidad, producto.unidad)}
                                                </span>
                                                <span className="text-xs font-bold text-gray-400 uppercase">{producto.unidad}</span>
                                            </div>
                                            <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">Mín: {producto.reposicion} {producto.unidad}</p>
                                        </td>
                                        <td className="px-8 py-6">
                                            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                                {producto.costo_unitario?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6">
                                            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border ${getStockBadgeClass(status.text)}`}>
                                                {getStockIcon(status.text)}
                                                {status.text.replace('✅ ', '').replace('⚠️ ', '').replace('🚫 ', '')}
                                            </span>
                                        </td>
                                        {user?.rol !== 'cajero' && (
                                            <td className="px-8 py-6">
                                                <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                                                    <button
                                                        id={index === firstActiveIndex ? "btn-edit-producto" : undefined}
                                                        onClick={() => handleEditar(producto)}
                                                        className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                                                        title="Editar"
                                                    >
                                                        <Edit3 size={18} />
                                                    </button>

                                                    {producto.esta_activo ? (
                                                        <button
                                                            id={index === firstActiveIndex ? "btn-delete-producto" : undefined}
                                                            onClick={() => handleEliminar(producto.id)}
                                                            className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-600 hover:text-white transition-all shadow-sm"
                                                            title="Desactivar"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    ) : (
                                                        <>
                                                            <button
                                                                onClick={() => handleReactivar(producto)}
                                                                className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                                                                title="Reactivar"
                                                            >
                                                                <RotateCcw size={18} />
                                                            </button>
                                                            <button
                                                                id={index === firstInactiveIndex ? "btn-delete-permanent-producto" : undefined}
                                                                onClick={() => handleBorradoCompleto(producto.id)}
                                                                className="p-2.5 bg-gray-900 text-white rounded-xl hover:bg-black transition-all shadow-sm"
                                                                title="Borrar Permanentemente"
                                                            >
                                                                <Trash2 size={18} />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        )}
                                    </AnimatedHoverRow>
                                )
                            })}
                        </AnimatedTableBody>
                    </table>
                </div>
                {productos.length === 0 && (
                    <div className="text-center py-24">
                        <div className="w-24 h-24 bg-gray-50 dark:bg-gray-700/50 rounded-full flex items-center justify-center mx-auto mb-6 text-gray-200 dark:text-gray-600">
                            <Package size={48} />
                        </div>
                        <p className="text-gray-400 dark:text-gray-500 font-bold text-xl">Tu inventario está vacío</p>
                        <p className="text-gray-400 dark:text-gray-500 mt-2">Comienza agregando tu primer producto</p>
                    </div>
                )}
            </AnimatedCard>

            {/* Modals */}
            <NumpadModal isOpen={numpad.isOpen} onClose={cerrarNumpad}>
                <NumericNumpad
                    initialValue={numpad.value}
                    label={numpad.label}
                    onConfirm={confirmarNumpad}
                    onCancel={cerrarNumpad}
                />
            </NumpadModal>

            <AlertModal
                isOpen={!!error}
                onClose={resetForm}
                title="Error en Producto"
                message={error}
                type="error"
            />

            <AlertModal
                isOpen={showZeroStockModal}
                onClose={() => setShowZeroStockModal(false)}
                title="¿Stock en Cero?"
                message={<>Parece que has establecido el stock inicial en <span className="font-black text-blue-600 underline">0 {form.unidad}</span>. Esto hará que el producto aparezca sin existencias. ¿Deseas continuar?</>}
                confirmText="SÍ, PROCEDER"
                onConfirm={ejecutarGuardado}
            />

            <AlertModal
                isOpen={showZeroCostModal}
                onClose={() => setShowZeroCostModal(false)}
                title="¿Costo en Cero?"
                message={<>Parece que has establecido el costo unitario en <span className="font-black text-indigo-600 underline">0,00 €</span>. Esto podría afectar el cálculo de márgenes. ¿Deseas continuar?</>}
                confirmText="SÍ, PROCEDER"
                onConfirm={ejecutarGuardado}
            />
            <AlertModal
                isOpen={!!errorGeneral}
                onClose={() => setErrorGeneral(null)}
                title="Atención"
                message={errorGeneral}
                type="error"
            />
            <GruposModal
                isOpen={showGruposModal}
                onClose={() => setShowGruposModal(false)}
                onGruposChange={cargarStockGroups}
                planInfo={user?.plan}
            />
        </div>

    )
}

export default Productos
