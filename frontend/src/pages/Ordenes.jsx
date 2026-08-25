import {
    ArrowUpDown,
    Ban,
    Clock,
    CreditCard,
    FileSpreadsheet,
    Filter,
    Plus,
    Receipt,
    RefreshCw,
    ShoppingBag,
    ShoppingCart,
    Trash2,
    Users,
    XCircle
} from 'lucide-react';
import { useEffect, useState } from 'react';
import AlertModal from '../components/AlertModal';
import { AnimatedCard, AnimatedHoverRow, AnimatedTableBody } from '../components/AnimatedWrapper';
import DateRangeFilter from '../components/DateRangeFilter';
import FieldError from '../components/FieldError';
import NumericNumpad from '../components/NumericNumpad';
import NumpadModal from '../components/NumpadModal';
import PremiumSelect from '../components/PremiumSelect';
import { useAuth } from '../context/AuthContext';
import useOrdenes from '../hooks/useOrdenes';
import useOrdenesFilters from '../hooks/useOrdenesFilters';
import useOrdenesForm from '../hooks/useOrdenesForm';
import { adminService, stockGruposService } from '../services/api';
import { exportarOrdenesExcel } from '../utils/exportacion';

function Ordenes() {
    const {
        filterStatus,
        setFilterStatus,
        filterDates,
        handleDateChange,
    } = useOrdenesFilters()
    const { user } = useAuth()
    const [managers, setManagers] = useState([])
    const [selectedManager, setSelectedManager] = useState('')
    const [stockGrupos, setStockGrupos] = useState([])
    const [selectedGrupo, setSelectedGrupo] = useState('')

    useEffect(() => {
        if (user?.rol === 'admin') {
            adminService.listarArbol().then(res => {
                setManagers(res.data.filter(m => m.id !== null))
            })
        }
    }, [user])

    useEffect(() => {
        const fetchGroups = async () => {
            try {
                const managerId = user?.rol === 'admin' ? selectedManager : user?.id;
                if (user?.rol === 'manager' || (user?.rol === 'admin' && selectedManager)) {
                    const res = await stockGruposService.listar(managerId);
                    setStockGrupos(res.data);
                } else {
                    setStockGrupos([]);
                }
            } catch (err) {
                console.error("Error fetching groups:", err);
            }
        };
        fetchGroups();
    }, [user, selectedManager]);

    const {
        ordenes,
        platos,
        loading,
        cargarDatos,
        handlePagarOrden,
        handleCancelarOrden,
        error: errorOrdenes,
        setError: setErrorOrdenes
    } = useOrdenes(filterStatus, filterDates, selectedManager, selectedGrupo)

    const {
        fields,
        watch,
        showForm,
        setShowForm,
        error,
        setError,
        errors,
        agregarFila,
        eliminarFila,
        actualizarItem,
        handleSubmit,
        resetForm,
        calcularTotalForm
    } = useOrdenesForm(platos, cargarDatos)

    const watchedItems = watch('items')

    const [numpad, setNumpad] = useState({
        isOpen: false,
        index: null,
        label: '',
        value: 0
    })

    const [ordenAAnular, setOrdenAAnular] = useState(null);
    const [ordenAPagar, setOrdenAPagar] = useState(null);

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

    if (loading) return <p className="text-center text-gray-500 mt-8 font-medium italic">Cargando historial de órdenes...</p>

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-3">
                        <Receipt className="text-indigo-600" size={36} />
                        Ventas
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">Registra y monitorea el historial de órdenes</p>
                </div>

                <button type="button"
                    id="btn-nueva-orden"
                    onClick={() => {
                        if (showForm) resetForm()
                        else setShowForm(true)
                    }}
                    className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold shadow-lg transition-all active:scale-95 ${showForm
                        ? 'bg-gray-500 text-white hover:bg-gray-600'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200 dark:shadow-none'
                        }`}
                >
                    {showForm ? <XCircle size={20} /> : <Plus size={20} />}
                    {showForm ? 'Cancelar' : 'Registrar Venta'}
                </button>
            </div>

            {/* Formulario de Venta Múltiple */}
            {showForm && (
                <AnimatedCard
                    id="orden-form"
                    className="bg-white dark:bg-gray-800 p-8 rounded-4xl shadow-xl border border-indigo-100 dark:border-indigo-900/30 relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 p-8 opacity-5">
                        <ShoppingCart size={120} className="text-indigo-600" />
                    </div>

                    <h3 className="text-2xl font-black text-gray-900 dark:text-gray-100 mb-8 flex items-center gap-3 relative z-10">
                        <ShoppingBag className="text-indigo-600" />
                        Nueva Venta Múltiple
                    </h3>

                    <form onSubmit={handleSubmit} className="space-y-8 relative z-10">
                        <div className="space-y-4">
                            <FieldError message={errors.items?.message || errors.items?.root?.message} />
                            {fields.map((field, index) => {
                                const item = watchedItems?.[index] || field;
                                return (
                                    <div key={field.id} className="flex flex-col md:flex-row gap-6 items-center bg-gray-50 dark:bg-gray-700/30 p-6 rounded-2xl border border-transparent hover:border-indigo-200 dark:hover:border-indigo-800 transition-all group">
                                        <div className="flex-1 w-full space-y-2">
                                            <label htmlFor={`plato-${index}`} className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Plato / Producto</label>
                                            <PremiumSelect
                                                id={`plato-${index}`}
                                                value={item.plato_id}
                                                onChange={(val) => actualizarItem(index, 'plato_id', val)}
                                                options={platos.filter(p => p.esta_activo).map(p => ({ value: p.id, label: p.nombre }))}
                                                placeholder="Seleccionar plato..."
                                            />
                                            <FieldError message={errors.items?.[index]?.plato_id?.message} />
                                        </div>
                                        <div className="w-full md:w-32 space-y-2">
                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 text-center block">Cantidad</span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const p = platos.find(x => x.id === Number.parseInt(item.plato_id))
                                                    abrirNumpad(index, p ? p.nombre : 'Plato', item.cantidad)
                                                }}
                                                className="w-full px-4 py-3 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 font-black text-gray-700 dark:text-gray-300 hover:border-indigo-500 transition-all"
                                            >
                                                {item.cantidad}
                                            </button>
                                            <FieldError message={errors.items?.[index]?.cantidad?.message} />
                                        </div>
                                        {fields.length > 1 && (
                                            <div className="pt-6">
                                                <button
                                                    type="button"
                                                    onClick={() => eliminarFila(index)}
                                                    className="p-3 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl transition-all"
                                                >
                                                    <Trash2 size={20} />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        <div className="flex flex-col md:flex-row items-center justify-between gap-6 p-8 bg-indigo-50/50 dark:bg-indigo-900/10 rounded-4xl border border-indigo-100 dark:border-indigo-800/30">
                            <div className="flex items-center gap-6">
                                <div className="text-center md:text-left">
                                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Items Totales</p>
                                    <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{fields.length}</p>
                                </div>
                                <div className="w-px h-12 bg-indigo-200 dark:bg-indigo-800" />
                                <div className="text-center md:text-left">
                                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Importe Total</p>
                                    <p className="text-4xl font-black text-indigo-700 dark:text-indigo-400">
                                        {calcularTotalForm().toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={agregarFila}
                                className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-gray-800 text-indigo-600 dark:text-indigo-400 rounded-xl font-bold border-2 border-indigo-100 dark:border-indigo-800 hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all shadow-sm"
                            >
                                <Plus size={20} />
                                Añadir Plato
                            </button>
                        </div>

                        <div className="flex gap-4">
                            <button
                                type="submit"
                                className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-black shadow-xl shadow-indigo-200 dark:shadow-none hover:bg-indigo-700 transition-all active:scale-[0.98]"
                            >
                                CONFIRMAR Y PAGAR VENTA
                            </button>
                            <button
                                type="button"
                                onClick={resetForm}
                                className="px-8 py-4 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-2xl font-bold hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
                            >
                                CANCELAR
                            </button>
                        </div>
                    </form>
                </AnimatedCard>
            )}


            {/* Barra de Filtros y Acciones */}
            <AnimatedCard className="p-4 rounded-4xl shadow-sm border border-gray-100 dark:border-gray-700 mb-8 flex flex-wrap items-center gap-6 bg-white dark:bg-gray-800 relative z-60">
                <div className="flex items-center gap-2 ml-2">
                    <Filter size={18} className="text-indigo-600" />
                    <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Filtros</span>
                </div>

                <div className="flex-1 min-w-45">
                    <PremiumSelect
                        value={filterStatus}
                        onChange={setFilterStatus}
                        options={[
                            { value: '', label: 'Todos los estados' },
                            { value: 'PENDIENTE', label: 'Pendientes' },
                            { value: 'PAGADA', label: 'Pagadas' },
                            { value: 'CANCELADA', label: 'Canceladas' }
                        ]}
                        icon={Filter}
                        placeholder="Estado"
                    />
                </div>

                {user?.rol === 'admin' && (
                    <div className="flex-1 min-w-50">
                        <PremiumSelect
                            value={selectedManager}
                            onChange={(val) => {
                                setSelectedManager(val);
                                setSelectedGrupo(''); // Reset group when manager changes
                            }}
                            options={[
                                { value: '', label: 'Todos los managers' },
                                ...managers.map(m => ({ value: m.id, label: m.email }))
                            ]}
                            icon={Users}
                            placeholder="Manager"
                        />
                    </div>
                )}

                {((user?.rol === 'admin' && selectedManager) || user?.rol === 'manager') && (
                    <div className="flex-1 min-w-45">
                        <PremiumSelect
                            value={selectedGrupo}
                            onChange={setSelectedGrupo}
                            options={[
                                { value: '', label: 'Todos los negocios' },
                                ...stockGrupos.map(g => ({ value: g.id, label: g.nombre }))
                            ]}
                            icon={Filter}
                            placeholder="Negocio"
                        />
                    </div>
                )}

                <div className="flex-2 min-w-75">
                    <DateRangeFilter
                        inicio={filterDates.inicio}
                        fin={filterDates.fin}
                        onChange={handleDateChange}
                        variant="white"
                    />
                </div>

                <div className="flex items-center gap-3 md:ml-auto pr-2">
                    <button type="button"
                        onClick={handleExportarExcel}
                        disabled={ordenes.length === 0}
                        className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 px-5 py-2.5 rounded-xl text-sm font-black hover:bg-emerald-600 hover:text-white transition-all disabled:opacity-30 shadow-sm"
                    >
                        <FileSpreadsheet size={18} />
                        Excel
                    </button>

                    <button type="button"
                        onClick={cargarDatos}
                        className="p-2.5 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl hover:bg-indigo-600 hover:text-white transition-all"
                        title="Refrescar datos"
                    >
                        <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                    </button>
                </div>
            </AnimatedCard>

            {/* Tabla de Órdenes */}
            <AnimatedCard className="overflow-hidden border border-gray-100 dark:border-gray-700 shadow-sm bg-white dark:bg-gray-800 rounded-4xl">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
                                <th className="px-8 py-5 text-left">
                                    <div className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                        <Clock size={12} /> Orden
                                    </div>
                                </th>
                                <th className="px-8 py-5 text-left">
                                    <div className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                        <ShoppingBag size={12} /> Detalle
                                    </div>
                                </th>
                                <th className="px-8 py-5 text-left">
                                    <div className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                        <ArrowUpDown size={12} /> Total
                                    </div>
                                </th>
                                <th className="px-8 py-5 text-right">
                                    <div className="flex items-center justify-end gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                        Acciones
                                    </div>
                                </th>
                            </tr>
                        </thead>
                        <AnimatedTableBody>
                            {ordenes.map((orden) => (
                                <AnimatedHoverRow key={orden.id} className={`group border-b border-gray-50 dark:border-gray-700/50 last:border-none ${orden.status === 'cancelled' ? 'opacity-50 grayscale' : ''}`}>
                                    <td className="px-8 py-6">
                                        <div className="text-xs font-black text-gray-300 dark:text-gray-600 mb-1 font-mono">#{orden.id}</div>
                                        <div className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-gray-400">
                                            {new Date(orden.creado_en).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                                            <span className="w-1 h-1 bg-gray-300 rounded-full" />
                                            {new Date(orden.creado_en).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="flex flex-wrap gap-2">
                                            {orden.items?.map((item) => (
                                                <span key={item.id} className="inline-flex items-center px-3 py-1 rounded-xl text-[11px] font-black bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800/30">
                                                    {item.cantidad}x {item.plato?.nombre}
                                                </span>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="text-lg font-black text-gray-900 dark:text-gray-100">
                                            {orden.total?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                        </div>
                                        <div className="mt-1">
                                            {orden.status === 'pending' && <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-orange-500 bg-orange-50 dark:bg-orange-900/20 px-2 py-0.5 rounded-lg">🟡 Pendiente</span>}
                                            {orden.status === 'paid' && <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-lg">✅ Pagada</span>}
                                            {orden.status === 'cancelled' && <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-red-500 bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded-lg">❌ Cancelada</span>}
                                        </div>
                                    </td>
                                    <td className="px-8 py-6 text-right">
                                        <div className="flex gap-2 justify-end opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                                            {orden.status === 'pending' && (
                                                <button type="button"
                                                    onClick={() => setOrdenAPagar(orden)}
                                                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-xs font-black hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                                                >
                                                    <CreditCard size={14} />
                                                    PAGAR
                                                </button>
                                            )}
                                            {orden.status !== 'cancelled' && (
                                                <button type="button"
                                                    onClick={() => setOrdenAAnular(orden)}
                                                    className="flex items-center gap-1.5 px-4 py-2 bg-red-50 text-red-600 rounded-xl text-xs font-black hover:bg-red-600 hover:text-white transition-all shadow-sm"
                                                >
                                                    <Ban size={14} />
                                                    ANULAR
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </AnimatedHoverRow>
                            ))}
                        </AnimatedTableBody>
                    </table>
                </div>
                {ordenes.length === 0 && (
                    <div className="text-center py-24">
                        <div className="w-20 h-20 bg-gray-50 dark:bg-gray-700/50 rounded-full flex items-center justify-center mx-auto mb-6 text-gray-200">
                            <Receipt size={40} />
                        </div>
                        <p className="text-gray-400 dark:text-gray-500 font-black text-xl uppercase tracking-widest">Sin Ventas</p>
                        <p className="text-gray-400 dark:text-gray-500 mt-2">No se han encontrado registros en este periodo</p>
                    </div>
                )}
            </AnimatedCard>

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

            {/* Modal de Error de Orden */}
            <AlertModal
                isOpen={!!error}
                onClose={() => setError(null)}
                title="Error en la Orden"
                message={error}
                type="error"
            />
            <AlertModal
                isOpen={!!errorOrdenes}
                onClose={() => setErrorOrdenes(null)}
                title="Atención"
                message={errorOrdenes}
                type="error"
            />

            <AlertModal
                isOpen={!!ordenAPagar}
                onClose={() => setOrdenAPagar(null)}
                title="Confirmar Pago"
                message={`¿Confirmar que la orden #${ordenAPagar?.id} ha sido pagada?`}
                confirmText="SÍ, CONFIRMAR PAGO"
                onConfirm={async () => {
                    await handlePagarOrden(ordenAPagar.id);
                    setOrdenAPagar(null);
                }}
            />

            <AlertModal
                isOpen={!!ordenAAnular}
                onClose={() => setOrdenAAnular(null)}
                title="Anular Orden"
                message={`¿Estás seguro de anular la orden #${ordenAAnular?.id}? El stock se devolverá al inventario automáticamente.`}
                confirmText="SÍ, ANULAR"
                type="error"
                onConfirm={async () => {
                    await handleCancelarOrden(ordenAAnular.id);
                    setOrdenAAnular(null);
                }}
            />
        </div>
    )
}

export default Ordenes