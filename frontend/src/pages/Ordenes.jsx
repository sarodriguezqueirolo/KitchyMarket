import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { adminService } from '../services/api'
import NumpadModal from '../components/NumpadModal'
import NumericNumpad from '../components/NumericNumpad'
import { Filter, X, RefreshCw, FileSpreadsheet } from 'lucide-react'
import DateRangeFilter from '../components/DateRangeFilter'
import { AnimatedTableBody, AnimatedHoverRow } from '../components/AnimatedWrapper'
import useOrdenesFilters from '../hooks/useOrdenesFilters'
import useOrdenes from '../hooks/useOrdenes'
import useOrdenesForm from '../hooks/useOrdenesForm'
import { exportarOrdenesExcel } from '../utils/exportacion'

function Ordenes() {
    const {
        today,
        filterStatus,
        setFilterStatus,
        filterDates,
        handleDateChange,
        resetFiltros
    } = useOrdenesFilters()
    const { user } = useAuth()
    const [managers, setManagers] = useState([])
    const [selectedManager, setSelectedManager] = useState('')

    useEffect(() => {
        if (user?.rol === 'admin') {
            adminService.listarArbol().then(res => {
                setManagers(res.data.filter(m => m.id !== null))
            })
        }
    }, [user])

    const {
        ordenes,
        platos,
        loading,
        cargarDatos,
        handlePagarOrden,
        handleCancelarOrden
    } = useOrdenes(filterStatus, filterDates, selectedManager)

    const {
        showForm,
        setShowForm,
        form,
        error,
        agregarFila,
        eliminarFila,
        actualizarItem,
        handleSubmit,
        resetForm,
        calcularTotalForm
    } = useOrdenesForm(platos, cargarDatos)

    const [numpad, setNumpad] = useState({
        isOpen: false,
        index: null,
        label: '',
        value: 0
    })

    // Funciones del NumPad
    const abrirNumpad = (index, label, value) => {
        setNumpad({ isOpen: true, index, label, value })
    }

    const confirmarNumpad = (nuevoValor) => {
        // En órdenes, la cantidad mínima es 1 y suelen ser enteros
        const valorLimpio = Math.max(1, Math.round(nuevoValor))
        actualizarItem(numpad.index, 'cantidad', valorLimpio)
        setNumpad({ ...numpad, isOpen: false })
    }

    const handleExportarExcel = () => {
        exportarOrdenesExcel(ordenes, filterDates)
    }

    if (loading) return <p className="text-center text-gray-500 mt-8 font-medium">Cargando historial de órdenes...</p>

    return (
        <div className="max-w-6xl mx-auto">
            {/* Cabecera */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-3xl font-bold text-gray-800">Historial de Ventas</h2>
                    <p className="text-gray-500 text-sm">Registra ventas múltiples y monitorea el inventario.</p>
                </div>
                <button
                    onClick={() => {
                        if (showForm) resetForm()
                        else setShowForm(true)
                    }}
                    className={`${showForm ? 'bg-gray-500' : 'bg-indigo-600'} text-white px-5 py-2.5 rounded-xl font-semibold shadow-sm hover:opacity-90 transition-all`}
                >
                    {showForm ? 'Cancelar' : '+ Registrar Nueva Venta'}
                </button>
            </div>

            {/* Formulario de Venta Múltiple */}
            {showForm && (
                <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-lg mb-8 border border-gray-100 dark:border-gray-700 animate-in fade-in slide-in-from-top-4 duration-300">
                    <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-6 flex items-center gap-2">
                        🛒 Nueva Venta Múltiple
                    </h3>

                    {error && (
                        <div className="bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500 text-red-700 dark:text-red-400 p-4 rounded-lg mb-6 flex items-start gap-3">
                            <span className="text-xl">⚠️</span>
                            <div>
                                <p className="font-bold">Error en la Orden</p>
                                <p className="text-sm">{error}</p>
                            </div>
                        </div>
                    )}

                    <div className="space-y-4 mb-8">
                        {form.items.map((item, index) => (
                            <div key={index} className="flex flex-col md:flex-row gap-4 items-end bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl border border-gray-100 dark:border-gray-600 relative group">
                                <div className="flex-1 w-full">
                                    <label htmlFor={`plato-${index}`} className="block text-xs font-bold text-gray-400 uppercase mb-2">Plato</label>
                                    <select
                                        id={`plato-${index}`}
                                        value={item.plato_id}
                                        onChange={(e) => actualizarItem(index, 'plato_id', e.target.value)}
                                        className="w-full border-2 border-gray-100 dark:border-gray-600 rounded-xl px-4 py-2.5 focus:border-indigo-500 focus:ring-4 dark:focus:ring-indigo-900 focus:ring-indigo-100 outline-none transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                                        required
                                    >
                                        <option value="">Seleccionar plato...</option>
                                        {platos.filter(p => p.esta_activo).map((p) => (
                                            <option key={p.id} value={p.id}>{p.nombre}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="w-full md:w-32">
                                    <label htmlFor={`cantidad-${index}`} className="block text-xs font-bold text-gray-400 uppercase mb-2">Cantidad</label>
                                    <button
                                        id={`cantidad-${index}`}
                                        type="button"
                                        onClick={() => {
                                            const p = platos.find(x => x.id === Number.parseInt(item.plato_id))
                                            abrirNumpad(index, p ? p.nombre : 'Plato', item.cantidad)
                                        }}
                                        className="w-full border-2 border-gray-100 dark:border-gray-600 rounded-xl px-4 py-2 bg-white dark:bg-gray-700 cursor-pointer hover:border-indigo-500 font-mono font-bold text-gray-700 dark:text-gray-300 text-center"
                                    >
                                        {item.cantidad}
                                    </button>
                                </div>
                                {form.items.length > 1 && (
                                    <button
                                        id={`eliminar-${index}`}
                                        type="button"
                                        onClick={() => eliminarFila(index)}
                                        className="bg-red-50 dark:bg-red-900/30 text-red-500 dark:text-red-400 p-2.5 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
                                        title="Eliminar plato de la orden"
                                    >
                                        🗑️
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-between items-center bg-indigo-50 dark:bg-indigo-900/30 p-6 rounded-xl border border-indigo-100 dark:border-indigo-800 mb-8">
                        <div>
                            <p className="text-xs font-bold text-indigo-400 uppercase">Total Estimado</p>
                            <p className="text-3xl font-black text-indigo-700 dark:text-indigo-400">
                                {calcularTotalForm().toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs font-bold text-indigo-400 uppercase">Items seleccionados</p>
                            <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400">{form.items.length}</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-4">
                        <button
                            type="button"
                            onClick={agregarFila}
                            className="bg-white dark:bg-gray-700 border-2 border-indigo-600 text-indigo-600 dark:text-indigo-400 px-6 py-3 rounded-xl font-bold hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-all flex items-center gap-2"
                        >
                            <span>+</span> Agregar otro plato
                        </button>
                        <button
                            type="submit"
                            className="flex-1 bg-green-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-green-700 shadow-md transition-all"
                        >
                            Confirmar y Registrar Venta
                        </button>
                        <button
                            type="button"
                            onClick={resetForm}
                            className="px-6 py-3 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-xl font-bold hover:bg-gray-50 dark:hover:bg-gray-600 transition-all"
                        >
                            Cancelar
                        </button>
                    </div>
                </form>
            )}

            {/* Barra de Filtros */}
            <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 mb-6 flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2">
                    <Filter size={18} className="text-gray-400" />
                    <span className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider">Filtros:</span>
                </div>

                {/* Filtro de Manager (Solo para Admin) */}
                {user?.rol === 'admin' && (
                    <div className="flex items-center gap-2 bg-indigo-50 dark:bg-indigo-900/30 p-1.5 px-3 rounded-xl border border-indigo-100 dark:border-indigo-800">
                        <select
                            value={selectedManager}
                            onChange={(e) => setSelectedManager(e.target.value)}
                            className="bg-transparent border-none text-sm font-bold text-indigo-600 dark:text-indigo-400 outline-none cursor-pointer min-w-[150px]"
                        >
                            <option value="">Todos los managers</option>
                            {managers.map(m => (
                                <option key={m.id} value={m.id}>{m.email}</option>
                            ))}
                        </select>
                    </div>
                )}

                {/* Filtro de Estado */}
                <div className="flex items-center gap-2">
                    <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="bg-gray-50 dark:bg-gray-700 border-none rounded-xl px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-indigo-100 outline-none cursor-pointer"
                    >
                        <option value="">Todos los estados</option>
                        <option value="paid">✅ Pagadas</option>
                        <option value="pending">🟡 Pendientes</option>
                        <option value="cancelled">❌ Canceladas</option>
                    </select>
                </div>

                <div className="h-8 w-px bg-gray-100 dark:bg-gray-700 hidden md:block" />

                {/* Filtro de Fechas */}
                <DateRangeFilter
                    inicio={filterDates.inicio}
                    fin={filterDates.fin}
                    onChange={handleDateChange}
                />

                {(filterStatus || filterDates.inicio !== today || filterDates.fin !== today) && (
                    <button
                        onClick={resetFiltros}
                        className="ml-auto flex items-center gap-2 text-xs font-bold text-red-500 hover:text-red-700 transition-colors bg-red-50 dark:bg-red-900/30 px-3 py-2 rounded-lg"
                    >
                        <X size={14} />
                        Limpiar Filtros
                    </button>
                )}

                <button
                    onClick={handleExportarExcel}
                    disabled={ordenes.length === 0}
                    className="flex items-center gap-2 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-4 py-2 rounded-xl text-sm font-bold hover:bg-green-100 dark:hover:bg-green-900/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <FileSpreadsheet size={18} />
                    Exportar Excel
                </button>

                <button
                    onClick={cargarDatos}
                    className="p-2 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors ml-auto md:ml-0"
                    title="Refrescar datos"
                >
                    <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                </button>
            </div>

            {/* Tabla de Órdenes */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Orden ID</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Detalles de la Venta</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Total</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Fecha y Hora</th>
                            <th className="px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase tracking-wider">Acciones</th>
                        </tr>
                    </thead>
                    <AnimatedTableBody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {ordenes.map((orden) => (
                            <AnimatedHoverRow key={orden.id} className={`transition-colors group ${orden.status === 'cancelled' ? 'opacity-60 bg-gray-50 dark:bg-gray-700/50' : 'hover:bg-yellow-100 dark:hover:bg-yellow-800/50'}`}>
                                <td className="px-6 py-4">
                                    <div className="text-sm text-gray-400 font-mono mb-1">#{orden.id}</div>
                                    <div className="flex">
                                        {orden.status === 'pending' && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400">🟡 Pendiente</span>}
                                        {orden.status === 'paid' && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400">✅ Pagada</span>}
                                        {orden.status === 'cancelled' && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400">❌ Cancelada</span>}
                                    </div>
                                </td>
                                <td className="px-6 py-4">                                    <div className="flex flex-wrap gap-2">
                                    {orden.items?.map((item, i) => (
                                        <span key={item.id} className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-medium border ${item.plato?.esta_activo ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 border-indigo-100 dark:border-indigo-800' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-600'}`}>
                                            <span className="font-bold">{item.cantidad}x</span>
                                            {item.plato?.nombre || 'Plato no encontrado'}
                                            <span className="text-xs opacity-60 ml-1">({item.precio_unitario?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })})</span>
                                            {item.plato?.esta_activo === false ? <span className="text-[10px] uppercase font-black opacity-60">(Desc.)</span> : null}
                                        </span>
                                    ))}
                                </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-sm font-black text-gray-800 dark:text-gray-100">
                                        {orden.total?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                                    {new Date(orden.creado_en).toLocaleString('es-ES', {
                                        day: '2-digit',
                                        month: 'short',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    })}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex gap-2 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                                        {orden.status === 'pending' && (
                                            <button
                                                onClick={() => handlePagarOrden(orden.id)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-lg text-sm font-bold hover:bg-green-100 dark:hover:bg-green-900/50 transition-colors cursor-pointer"
                                            >
                                                Pagar
                                            </button>
                                        )}
                                        {orden.status !== 'cancelled' && (
                                            <button
                                                onClick={() => handleCancelarOrden(orden.id)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg text-sm font-bold hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors cursor-pointer"
                                            >
                                                Cancelar Orden
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </AnimatedHoverRow>
                        ))}
                    </AnimatedTableBody>
                </table>
                {ordenes.length === 0 && (
                    <div className="text-center py-16">
                        <div className="text-4xl mb-4 text-gray-200 dark:text-gray-600">📊</div>
                        <p className="text-gray-400 dark:text-gray-500 font-medium">No hay registros de ventas todavía.</p>
                    </div>
                )}
            </div>

            {/* Modal de Teclado Numérico */}
            <NumpadModal
                isOpen={numpad.isOpen}
                onClose={() => setNumpad({ ...numpad, isOpen: false })}
            >
                <NumericNumpad
                    initialValue={numpad.value}
                    label={numpad.label}
                    onConfirm={confirmarNumpad}
                    onCancel={() => setNumpad({ ...numpad, isOpen: false })}
                />
            </NumpadModal>
        </div>
    )
}

export default Ordenes