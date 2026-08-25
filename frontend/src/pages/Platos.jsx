import { AnimatePresence, motion } from 'framer-motion';
import {
    AlertTriangle,
    ArrowRight,
    UtensilsCrossed as ChefHat,
    ChevronDown,
    ChevronUp,
    Coins,
    Edit3,
    EyeOff,
    Info,
    Plus,
    RotateCcw,
    Trash2,
    TrendingUp,
    Users,
    XCircle
} from 'lucide-react';
import { useEffect, useState } from 'react';
import AlertModal from '../components/AlertModal';
import { AnimatedCard, AnimatedList } from '../components/AnimatedWrapper';
import FieldError from '../components/FieldError';
import NumericNumpad from '../components/NumericNumpad';
import NumpadModal from '../components/NumpadModal';
import PremiumSelect from '../components/PremiumSelect';
import { useAuth } from '../context/AuthContext';
import usePlatoForm from '../hooks/usePlatoForm';
import usePlatos from '../hooks/usePlatos';
import { calcularCostoPlato, calcularMargen } from '../utils/calculos';
import { UNIDADES, getConversionHint as _getConversionHint } from '../utils/conversiones';


// Componente Skeleton para carga premium
const SkeletonCard = () => (
    <div className="bg-white dark:bg-gray-800 rounded-4xl p-8 shadow-sm border border-gray-100 dark:border-gray-700 animate-pulse">
        <div className="flex justify-between items-start mb-6">
            <div className="space-y-3 flex-1">
                <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-lg w-3/4"></div>
                <div className="h-8 bg-gray-100 dark:bg-gray-700 rounded-lg w-1/2"></div>
            </div>
        </div>
        <div className="h-12 bg-gray-50 dark:bg-gray-700 rounded-2xl w-full mt-4"></div>
    </div>
)

const getPlatoCardClass = (estaInactivo, tieneIngredientesInactivos, tieneHuerfanos) => {
    if (estaInactivo) return 'bg-gray-50 dark:bg-gray-800 opacity-60';
    if (tieneHuerfanos) return 'bg-white dark:bg-gray-800 border-orange-200 dark:border-orange-900/30 ring-2 ring-orange-50 dark:ring-0';
    if (tieneIngredientesInactivos) return 'bg-white dark:bg-gray-800 border-red-100 dark:border-red-900/30 ring-2 ring-red-50 dark:ring-0';
    return 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 shadow-sm';
};

const getMargenColor = (porcMargen) => {
    if (porcMargen > 30) return 'text-emerald-600';
    if (porcMargen > 15) return 'text-blue-600';
    return 'text-orange-600';
};

const getMargenBarColor = (porcMargen) => {
    if (porcMargen >= 60) return 'bg-emerald-500';
    if (porcMargen >= 30) return 'bg-orange-500';
    return 'bg-red-500';
};

function Platos() {
    const {
        platos,
        productos,
        rendimientos,
        stockGrupos,
        loading,
        cargarDatos,
        handleEliminar,
        handleReactivar,
        handleRemoverDeVista,
        managers,
        selectedManager,
        setSelectedManager,
        selectedGrupo,
        setSelectedGrupo,
        error: errorGeneral,
        setError: setErrorGeneral
    } = usePlatos()
    const { user } = useAuth()

    const {
        register,
        errors,
        fields,
        watch,
        setValue,
        showForm,
        setShowForm,
        editingId,
        showZeroPriceModal,
        setShowZeroPriceModal,
        agregarIngrediente,
        actualizarIngrediente,
        eliminarIngrediente,
        handleSubmit,
        handleEditar,
        ejecutarGuardado,
        resetForm,
        error,
        setError
    } = usePlatoForm(productos, cargarDatos, selectedManager)

    const watchedValues = watch()
    const watchedIngredients = watch('ingredientes')

    // Estado para el acordeón
    const [expandedId, setExpandedId] = useState(null)

    // Estados para el NumPad
    const [numpad, setNumpad] = useState({
        isOpen: false,
        index: null,
        field: null,
        label: '',
        value: 0
    })

    // Wrapper para mantener el JSX intacto
    const getConversionHint = (ing) => _getConversionHint(ing, productos)

    // Funciones del NumPad
    const abrirNumpad = (index, label, value, field = null) => {
        setNumpad({ isOpen: true, index, label, value, field })
    }

    const confirmarNumpad = (nuevoValor) => {
        if (numpad.field === 'precio_venta') {
            setValue('precio_venta', nuevoValor, { shouldValidate: true })
        } else {
            actualizarIngrediente(numpad.index, 'cantidad', nuevoValor)
        }
        setNumpad({ ...numpad, isOpen: false })
    }

    const manejarExpansion = (id) => {
        setExpandedId(prevId => prevId === id ? null : id)
    }

    useEffect(() => {
        console.log('🔵 Platos MOUNTED');
        return () => console.log('🔴 Platos UNMOUNTED');
    }, []);

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-3">
                        <ChefHat className="text-blue-600" size={36} />
                        Menú
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">Consulta nuestra oferta gastronómica y detalles de platos</p>
                </div>

                <div className="flex flex-wrap items-center gap-4 relative z-60">
                    {user?.rol === 'admin' && (
                        <PremiumSelect
                            value={selectedManager}
                            onChange={setSelectedManager}
                            options={[
                                { value: '', label: 'Todos los managers' },
                                ...managers.map(m => ({ value: m.id, label: m.email }))
                            ]}
                            icon={Users}
                            placeholder="Manager"
                            className="min-w-50"
                        />
                    )}

                    <AnimatePresence>
                        {((user?.rol === 'admin' && selectedManager) || user?.rol === 'manager') && (
                            <motion.div
                                initial={{ opacity: 0, x: -20, scale: 0.95 }}
                                animate={{ opacity: 1, x: 0, scale: 1 }}
                                exit={{ opacity: 0, x: -20, scale: 0.95 }}
                                transition={{ duration: 0.3, ease: "easeOut" }}
                            >
                                <PremiumSelect
                                    value={selectedGrupo}
                                    onChange={setSelectedGrupo}
                                    options={[
                                        { value: '', label: 'Todos los negocios' },
                                        ...stockGrupos.map(g => ({ value: g.id, label: g.nombre }))
                                    ]}
                                    icon={ArrowRight}
                                    placeholder="Negocio"
                                    className="min-w-45"
                                />
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {user?.rol !== 'cajero' && (
                        <button type="button"
                            id="btn-nuevo-plato"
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
                            {showForm ? 'Cancelar' : 'Nuevo Plato'}
                        </button>
                    )}
                </div>
            </div>

            {/* Formulario */}
            {showForm && (
                <AnimatedCard
                    id="plato-form"
                    className="bg-white dark:bg-gray-800 p-8 rounded-4xl shadow-xl border border-blue-100 dark:border-blue-900/30 relative overflow-hidden"
                >
                    <div className="absolute top-0 right-0 p-8 opacity-5">
                        <ChefHat size={120} />
                    </div>

                    <h3 className="text-2xl font-black text-gray-900 dark:text-gray-100 mb-8 flex items-center gap-3">
                        {editingId ? <Edit3 className="text-blue-600" /> : <Plus className="text-blue-600" />}
                        {editingId ? 'Editando Plato' : 'Nuevo Plato'}
                    </h3>

                    <form onSubmit={handleSubmit} className="space-y-8 relative z-10">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            <div className="space-y-2">
                                <label htmlFor="nombrePlato" className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Nombre del Plato</label>
                                <input
                                    id="nombrePlato"
                                    type="text"
                                    {...register('nombre')}
                                    className="w-full px-5 py-4 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:bg-white dark:focus:bg-gray-700 focus:border-blue-500 outline-none transition-all"
                                    placeholder="Ej: Hamburguesa Especial"
                                />
                                <FieldError message={errors.nombre?.message} />
                            </div>
                            <div className="space-y-2">
                                <label htmlFor='precioVenta' className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Precio de Venta</label>
                                <button
                                    type="button"
                                    onClick={() => abrirNumpad(0, 'Precio de Venta', watchedValues.precio_venta, 'precio_venta')}
                                    className="w-full px-5 py-4 rounded-2xl border-2 border-dashed border-emerald-100 dark:border-emerald-900 bg-emerald-50/30 dark:bg-emerald-900/10 text-left hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-all group"
                                >
                                    <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
                                        {watchedValues.precio_venta?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                    </span>
                                </button>
                                <FieldError message={errors.precio_venta?.message} />
                            </div>
                            <div className="space-y-2 flex flex-col justify-end">
                                <label htmlFor="grupo_id" className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                                    Grupo / Negocio
                                </label>
                                <PremiumSelect
                                    value={watchedValues.grupo_id ?? ''}
                                    onChange={(val) => setValue('grupo_id', val === '' ? null : Number(val))}
                                    options={[
                                        { value: '', label: 'Sin grupo específico' },
                                        ...stockGrupos.map(g => ({ value: g.id, label: g.nombre }))
                                    ]}
                                    placeholder="Seleccionar grupo..."
                                />
                                <FieldError message={errors.grupo_id?.message} />
                            </div>
                        </div>

                        <div className="bg-gray-50 dark:bg-gray-700/30 p-8 rounded-4xl border border-gray-100 dark:border-gray-700">
                            <div className="flex justify-between items-center mb-6">
                                <div className="flex items-center gap-2">
                                    <Info size={16} className="text-blue-500" />
                                    <h4 className="text-sm font-black text-gray-700 dark:text-gray-300 uppercase tracking-widest">Ingredientes de la Receta</h4>
                                </div>
                                <button
                                    type="button"
                                    onClick={agregarIngrediente}
                                    className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 rounded-xl text-sm font-bold shadow-sm border border-blue-50 dark:border-blue-900/50 hover:bg-blue-600 hover:text-white transition-all"
                                >
                                    <Plus size={16} />
                                    Añadir
                                </button>
                            </div>

                            <div className="space-y-4">
                                <FieldError message={errors.ingredientes?.message || errors.ingredientes?.root?.message} />
                                {fields.map((field, index) => {
                                    // Usar watch() para valores actuales, no fields (que solo cambia estructuralmente)
                                    const ing = watchedIngredients?.[index] || field;
                                    return (
                                        <div key={field.id} className="space-y-2">
                                            <div className="flex flex-col md:flex-row gap-4 items-center">
                                                <PremiumSelect
                                                    value={ing.producto_id}
                                                    onChange={(val) => actualizarIngrediente(index, 'producto_id', val)}
                                                    options={productos.filter(p => p.esta_activo).map(p => ({ value: p.id, label: p.nombre }))}
                                                    placeholder="Ingrediente..."
                                                    className="flex-1"
                                                />

                                                {ing.producto_id && rendimientos.some(r => r.producto_id === ing.producto_id) && (
                                                    <PremiumSelect
                                                        value={ing.rendimiento_id || ''}
                                                        onChange={(val) => actualizarIngrediente(index, 'rendimiento_id', val === '' ? null : val)}
                                                        options={[
                                                            { value: '', label: 'Bruto (100%)' },
                                                            ...rendimientos
                                                                .filter(r => r.producto_id === ing.producto_id)
                                                                .map(r => ({ value: r.id, label: r.nombre_trabajado }))
                                                        ]}
                                                        placeholder="Estado..."
                                                        className="w-44"
                                                    />
                                                )}

                                                <div className="flex items-center gap-2 w-full md:w-auto">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const p = productos.find(x => x.id === ing.producto_id)
                                                            abrirNumpad(index, p ? p.nombre : 'Cantidad', ing.cantidad)
                                                        }}
                                                        className="w-full md:w-28 px-4 py-3 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-600 text-center font-black text-gray-700 dark:text-gray-300 hover:border-blue-500 transition-all bg-white dark:bg-gray-700"
                                                    >
                                                        {ing.cantidad || 0}
                                                    </button>

                                                    <PremiumSelect
                                                        value={ing.unidad_receta}
                                                        onChange={(val) => actualizarIngrediente(index, 'unidad_receta', val)}
                                                        options={UNIDADES.map(u => ({ value: u, label: u }))}
                                                        placeholder="Unid."
                                                        className="w-24"
                                                    />

                                                    <button
                                                        type="button"
                                                        onClick={() => eliminarIngrediente(index)}
                                                        className="p-3 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-xl transition-all"
                                                    >
                                                        <Trash2 size={20} />
                                                    </button>
                                                </div>
                                            </div>
                                            {getConversionHint(ing) && (
                                                <p className="text-[10px] text-blue-500 dark:text-blue-400 font-bold uppercase tracking-tighter ml-1">
                                                    🔄 {getConversionHint(ing)}
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            {fields.length === 0 && (
                                <div className="text-center py-8 border-2 border-dashed border-gray-200 dark:border-gray-600 rounded-2xl">
                                    <p className="text-gray-400 text-sm font-medium italic">Empieza a construir tu receta añadiendo ingredientes.</p>
                                </div>
                            )}
                        </div>

                        {/* Resumen de Costos en Formulario */}
                        {fields.length > 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6 bg-blue-50/50 dark:bg-blue-900/10 rounded-3xl border border-blue-100 dark:border-blue-800/30">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Costo Total Receta</p>
                                    <p className="text-xl font-black text-gray-900 dark:text-gray-100">
                                        {calcularCostoPlato(watchedValues, rendimientos, productos).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                    </p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Margen Bruto</p>
                                    <p className={`text-xl font-black ${calcularMargen(watchedValues, rendimientos, productos) > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                        {calcularMargen(watchedValues, rendimientos, productos).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                    </p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">% Rendimiento</p>
                                    <p className="text-xl font-black text-blue-600 dark:text-blue-400">
                                        {watchedValues.precio_venta > 0 ? Math.round((calcularMargen(watchedValues, rendimientos, productos) / watchedValues.precio_venta) * 100) : 0}%
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="flex gap-4">
                            <button
                                type="submit"
                                className="flex-1 bg-blue-600 text-white py-4 rounded-2xl font-black shadow-xl shadow-blue-200 dark:shadow-none hover:bg-blue-700 transition-all active:scale-[0.98]"
                            >
                                {editingId ? 'ACTUALIZAR RECETA' : 'GUARDAR PLATO'}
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

            {/* Listado de Platos */}
            <AnimatePresence mode="wait">
                {loading ? (
                    <motion.div
                        key="skeleton"
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
                    >
                        {[1, 2, 3, 4, 5, 6].map(i => <SkeletonCard key={i} />)}
                    </motion.div>
                ) : (
                    <AnimatedList key="content" keyProp="platos-list" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-start">
                        {platos.map((plato) => {
                            const tieneIngredientesInactivos = (plato.ingredientes || []).some(i => {
                                // Ingrediente huérfano: tenía rendimiento pero fue eliminado
                                if (i.rendimiento_id && !i.rendimiento) return true;
                                // Ingrediente con rendimiento activo: evalúa stock trabajado
                                if (i.rendimiento_id && i.rendimiento) {
                                    return i.rendimiento.stock_trabajado <= 0;
                                }
                                // Ingrediente bruto: evalúa si producto está activo
                                return i.producto && !i.producto.esta_activo;
                            });
                            const tieneHuerfanos = (plato.ingredientes || []).some(
                                i => i.rendimiento_id && !i.rendimiento
                            );
                            const estaInactivo = !plato.esta_activo;
                            const costo = calcularCostoPlato(plato, rendimientos);
                            const margen = plato.precio_venta - costo;
                            const porcMargen = plato.precio_venta > 0 ? Math.round((margen / plato.precio_venta) * 100) : 0;

                            const cardBgClass = getPlatoCardClass(estaInactivo, tieneIngredientesInactivos, tieneHuerfanos);

                            return (
                                <AnimatedCard
                                    key={plato.id}
                                    className={`relative overflow-hidden group transition-all duration-300 ${cardBgClass}`}
                                >
                                    <div className="p-8">
                                        <div className="flex justify-between items-start mb-6">
                                            <div className="space-y-1">
                                                <h3 className="text-xl font-black text-gray-900 dark:text-gray-100 leading-tight">
                                                    {plato.nombre}
                                                </h3>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                                                        {plato.precio_venta?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                                    </span>
                                                    {estaInactivo && (
                                                        <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-400 text-[10px] font-black rounded-lg uppercase">Eliminado</span>
                                                    )}
                                                </div>
                                            </div>
                                            {user?.rol !== 'cajero' && (
                                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                                                    <button type="button"
                                                        onClick={() => handleEditar(plato.id)}
                                                        className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                                                    >
                                                        <Edit3 size={18} />
                                                    </button>
                                                    {estaInactivo ? (
                                                        <>
                                                            <button type="button"
                                                                onClick={() => handleReactivar(plato.id)}
                                                                className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                                                                title="Reactivar"
                                                            >
                                                                <RotateCcw size={18} />
                                                            </button>
                                                            <button type="button"
                                                                onClick={() => handleRemoverDeVista(plato.id)}
                                                                className="p-2.5 bg-gray-100 text-gray-400 rounded-xl hover:bg-gray-900 hover:text-white transition-all shadow-sm"
                                                                title="Ocultar"
                                                            >
                                                                <EyeOff size={18} />
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <button type="button"
                                                            onClick={() => handleEliminar(plato.id)}
                                                            className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-600 hover:text-white transition-all shadow-sm"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {tieneHuerfanos && !estaInactivo && (
                                            <div className="mb-6 flex items-center gap-2 p-3 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 rounded-2xl border border-orange-100 dark:border-orange-800/30">
                                                <AlertTriangle size={16} />
                                                <span className="text-[10px] font-black uppercase">Rendimiento eliminado — Actualiza la receta</span>
                                            </div>
                                        )}
                                        {tieneIngredientesInactivos && !tieneHuerfanos && !estaInactivo && (
                                            <div className="mb-6 flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-2xl border border-red-100 dark:border-red-800/30">
                                                <AlertTriangle size={16} />
                                                <span className="text-[10px] font-black uppercase">Ingredientes Faltantes en Stock</span>
                                            </div>
                                        )}

                                        <button type="button"
                                            onClick={() => manejarExpansion(plato.id)}
                                            className={`w-full py-4 rounded-2xl text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 border-2 ${expandedId === plato.id
                                                ? 'bg-gray-900 border-gray-900 text-white shadow-lg'
                                                : 'bg-white dark:bg-gray-700 border-gray-50 dark:border-gray-600 text-gray-500 dark:text-gray-300 hover:border-blue-500 hover:text-blue-600'
                                                }`}
                                        >
                                            {expandedId === plato.id ? 'Ocultar Receta' : 'Ver Detalle Receta'}
                                            {expandedId === plato.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                        </button>

                                        {/* Detalle Expandido */}
                                        <div className={`overflow-hidden transition-all duration-500 ease-in-out ${expandedId === plato.id ? 'max-h-250 opacity-100 mt-8' : 'max-h-0 opacity-0'}`}>
                                            <div className="space-y-6">
                                                <div className="space-y-3">
                                                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                                        <Info size={12} /> Ingredientes
                                                    </h4>
                                                    <div className="space-y-2">
                                                        {(plato.ingredientes || []).map((i) => (
                                                            <div key={i.id} className="flex justify-between items-center text-sm p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                                                <span className={`font-medium ${i.producto?.esta_activo ? 'text-gray-600 dark:text-gray-400' : 'text-red-500'}`}>
                                                                    {i.producto ? i.producto.nombre : 'Material eliminado'}
                                                                    {i.rendimiento && (
                                                                        <span className="ml-2 text-[10px] bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 px-2 py-0.5 rounded-lg font-black uppercase tracking-tighter">
                                                                            {i.rendimiento.nombre_trabajado}
                                                                        </span>
                                                                    )}
                                                                    {/* Huérfano: rendimiento_id existe pero rendimiento fue eliminado */}
                                                                    {i.rendimiento_id && !i.rendimiento && (
                                                                        <span className="ml-2 text-[10px] bg-orange-50 dark:bg-orange-900/40 text-orange-600 dark:text-orange-300 px-2 py-0.5 rounded-lg font-black uppercase tracking-tighter">
                                                                            ⚠ Rendimiento eliminado
                                                                        </span>
                                                                    )}
                                                                </span>
                                                                <div className="flex flex-col items-end gap-1">
                                                                    <span className="font-black text-gray-900 dark:text-gray-100 px-3 py-1 bg-gray-100 dark:bg-gray-600 rounded-lg text-xs">
                                                                        {i.cantidad} <span className="text-gray-400">{i.unidad_receta || (i.producto ? i.producto.unidad : '')}</span>
                                                                    </span>
                                                                    {i.rendimiento_id && i.rendimiento ? (
                                                                        <span className={`text-[9px] font-bold uppercase tracking-tighter ${i.rendimiento.stock_trabajado <= 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                                                                            Stock trabajado: {i.rendimiento.stock_trabajado} {i.producto?.unidad}
                                                                        </span>
                                                                    ) : i.producto && (
                                                                        <span className={`text-[9px] font-bold uppercase tracking-tighter ${i.producto.cantidad <= i.producto.reposicion ? 'text-red-500' : 'text-emerald-500'}`}>
                                                                            Stock: {i.producto.cantidad} {i.producto.unidad}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-2xl border border-gray-100 dark:border-gray-600">
                                                        <p className="text-[10px] text-gray-400 font-black uppercase tracking-tighter mb-1 flex items-center gap-1">
                                                            <Coins size={10} /> Coste
                                                        </p>
                                                        <p className="text-lg font-black text-gray-900 dark:text-gray-100">
                                                            {costo.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                                        </p>
                                                    </div>
                                                    <div className={`p-4 rounded-2xl border ${margen > 0 ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800/30' : 'bg-red-50 dark:bg-red-900/20 border-red-100'}`}>
                                                        <p className="text-[10px] text-gray-400 font-black uppercase tracking-tighter mb-1 flex items-center gap-1">
                                                            <TrendingUp size={10} /> Margen
                                                        </p>
                                                        <p className={`text-lg font-black ${margen > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600'}`}>
                                                            {margen.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="space-y-2">
                                                    <div className="flex justify-between items-center px-1">
                                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Rendimiento</span>
                                                        <span className={`text-xs font-black ${getMargenColor(porcMargen)}`}>
                                                            {porcMargen}% Bruto
                                                        </span>
                                                    </div>
                                                    <div className="h-3 w-full bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                                                        <div
                                                            className={`h-full transition-all duration-1000 ${getMargenBarColor(porcMargen)}`}
                                                            style={{ width: `${Math.max(0, Math.min(100, porcMargen))}%` }}
                                                        ></div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </AnimatedCard>
                            );
                        })}
                        {platos.length === 0 && (
                            <div className="col-span-full py-24 text-center bg-gray-50 dark:bg-gray-800/50 rounded-[3rem] border-4 border-dashed border-gray-100 dark:border-gray-700">
                                <div className="w-24 h-24 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                                    <ChefHat size={48} className="text-gray-200" />
                                </div>
                                <p className="text-gray-400 dark:text-gray-500 font-bold text-xl">No hay platos registrados</p>
                                <p className="text-gray-400 dark:text-gray-500 mt-2">Prueba ajustando los filtros o crea uno nuevo</p>
                            </div>
                        )}
                    </AnimatedList>
                )}
            </AnimatePresence>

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

            {/* Modal de Advertencia de Precio 0 */}
            <AlertModal
                isOpen={showZeroPriceModal}
                onClose={() => setShowZeroPriceModal(false)}
                title="¿Precio en Cero?"
                message={<>Parece que has establecido el precio en <span className="font-black text-blue-600 underline">0,00 €</span>. Esto hará que el plato sea gratuito. ¿Deseas continuar?</>}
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
            <AlertModal
                isOpen={!!error}
                onClose={() => setError(null)}
                title="Error al guardar"
                message={error}
                type="error"
            />
        </div>
    )
}

export default Platos
