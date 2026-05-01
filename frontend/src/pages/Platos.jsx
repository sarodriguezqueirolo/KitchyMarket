import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import NumpadModal from '../components/NumpadModal'
import NumericNumpad from '../components/NumericNumpad'
import usePlatos from '../hooks/usePlatos'
import usePlatoForm from '../hooks/usePlatoForm'
import { UNIDADES, formatear, getConversionHint as _getConversionHint } from '../utils/conversiones'
import { calcularCostoPlato } from '../utils/calculos'
import { AnimatedList, AnimatedHoverWrapper } from '../components/AnimatedWrapper'
function Platos() {
    const {
        platos,
        productos,
        loading,
        cargarDatos,
        handleEliminar,
        handleReactivar,
        handleRemoverDeVista,
        handleEliminarFisico,
        managers,
        selectedManager,
        setSelectedManager
    } = usePlatos()
    const { user } = useAuth()

    const {
        form,
        setForm,
        editingId,
        showForm,
        setShowForm,
        showZeroPriceModal,
        setShowZeroPriceModal,
        agregarIngrediente,
        actualizarIngrediente,
        eliminarIngrediente,
        handleSubmit,
        handleEditar,
        ejecutarGuardado,
        resetForm
    } = usePlatoForm(productos, cargarDatos, selectedManager)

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
            setForm(prev => ({ ...prev, precio_venta: nuevoValor }))
        } else {
            actualizarIngrediente(numpad.index, 'cantidad', nuevoValor)
        }
        setNumpad({ ...numpad, isOpen: false })
    }

    const manejarExpansion = (id) => {
        setExpandedId(prevId => prevId === id ? null : id)
    }

    if (loading) return <p className="text-center text-gray-500 dark:text-gray-400 mt-8 font-medium">Cargando platos...</p>

    return (
        <div className="max-w-6xl mx-auto">
            {/* Cabecera */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Recetario de Platos</h2>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">Gestiona tus platos y la composición de sus recetas.</p>
                </div>
                
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                    {user?.rol === 'admin' && (
                        <div className="flex items-center gap-2 bg-white dark:bg-gray-800 p-1.5 px-3 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
                            <span className="text-xs font-bold text-gray-400 uppercase">Filtrar por:</span>
                            <select
                                value={selectedManager}
                                onChange={(e) => setSelectedManager(e.target.value)}
                                className="bg-transparent border-none text-sm font-bold text-blue-600 dark:text-blue-400 outline-none cursor-pointer min-w-[150px]"
                            >
                                <option value="">Todos los managers</option>
                                {managers.map(m => (
                                    <option key={m.id} value={m.id}>{m.email}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    <button
                        onClick={() => {
                            if (showForm) resetForm()
                            else setShowForm(true)
                        }}
                        className={`${showForm ? 'bg-gray-500' : 'bg-blue-600'} text-white px-5 py-2.5 rounded-xl font-semibold shadow-sm hover:opacity-90 transition-all flex items-center gap-2`}
                    >
                        {showForm ? 'Cancelar' : (
                            <>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                                </svg>
                                Crear Nuevo Plato
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Formulario */}
            {showForm && (
                <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-lg mb-8 border border-gray-100 dark:border-gray-700 animate-in fade-in slide-in-from-top-4 duration-300">
                    <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-6 flex items-center gap-2">
                        {editingId ? '✏️ Editando Plato' : '🍽️ Nuevo Plato'}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        <div>
                            <label htmlFor="plato_nombre" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Nombre del Plato</label>
                            <input
                                id="plato_nombre"
                                type="text"
                                value={form.nombre}
                                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                                className="w-full border-2 border-gray-100 dark:border-gray-700 rounded-xl px-4 py-3 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:focus:ring-blue-900 outline-none transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                                placeholder="Ej: Hamburguesa Especial"
                                required
                            />
                        </div>
                        <div>
                            <label htmlFor="plato_precio_venta" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Precio de Venta</label>
                            <button
                                id="plato_precio_venta"
                                type="button"
                                onClick={() => abrirNumpad(0, 'Precio de Venta', form.precio_venta, 'precio_venta')}
                                className="w-full border-2 border-green-100 dark:border-green-900 rounded-xl px-4 py-3 bg-green-50/20 dark:bg-green-900/20 cursor-pointer hover:border-green-500 transition-all font-mono font-bold text-green-700 dark:text-green-400 text-lg text-left"
                            >
                                {form.precio_venta?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                            </button>
                        </div>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-700/50 p-6 rounded-xl border border-gray-200 dark:border-gray-600 mb-6">
                        <div className="flex justify-between items-center mb-4">
                            <p className="text-sm font-bold text-gray-700 dark:text-gray-300">Composición de la Receta</p>
                            <button
                                type="button"
                                onClick={agregarIngrediente}
                                className="bg-white dark:bg-gray-700 border-2 border-blue-500 text-blue-600 dark:text-blue-400 px-4 py-1.5 rounded-lg text-sm font-bold hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors"
                            >
                                + Añadir Ingrediente
                            </button>
                        </div>

                        {form.ingredientes.map((ing, index) => (
                            <div key={index} className="flex flex-col gap-1 mb-3">
                                <div className="flex gap-3 items-center">
                                    <select
                                        value={ing.producto_id}
                                        onChange={(e) => actualizarIngrediente(index, 'producto_id', e.target.value)}
                                        className="flex-1 bg-white dark:bg-gray-700 border-2 border-gray-100 dark:border-gray-600 rounded-lg px-3 py-2.5 focus:border-blue-500 outline-none text-gray-900 dark:text-gray-100"
                                        required
                                    >
                                        <option value="">Seleccionar Producto</option>
                                        {productos.filter(p => p.esta_activo).map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.nombre} (stock: {formatear(p.cantidad, p.unidad)} {p.unidad})
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const p = productos.find(x => x.id === ing.producto_id)
                                            abrirNumpad(index, p ? p.nombre : 'Cantidad', ing.cantidad)
                                        }}
                                        className="w-28 bg-white dark:bg-gray-700 border-2 border-gray-100 dark:border-gray-600 rounded-lg px-3 py-2.5 cursor-pointer hover:border-blue-500 font-mono font-bold text-gray-700 dark:text-gray-300 text-center"
                                    >
                                        {ing.cantidad || 0}
                                    </button>
                                    <select
                                        value={ing.unidad_receta}
                                        onChange={(e) => actualizarIngrediente(index, 'unidad_receta', e.target.value)}
                                        className="w-24 bg-white dark:bg-gray-700 border-2 border-blue-100 dark:border-blue-900 text-blue-700 dark:text-blue-400 font-semibold rounded-lg px-2 py-2.5 focus:border-blue-500 outline-none"
                                    >
                                        <option value="">unidad</option>
                                        {UNIDADES.map(u => (
                                            <option key={u} value={u}>{u}</option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        onClick={() => eliminarIngrediente(index)}
                                        className="p-2 text-red-400 hover:text-red-600 dark:hover:text-red-400 transition-colors flex-shrink-0"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    </button>
                                </div>
                                {getConversionHint(ing) && (
                                    <p className="text-xs text-blue-500 dark:text-blue-400 ml-1 flex items-center gap-1">
                                        🔄 {getConversionHint(ing)}
                                    </p>
                                )}
                            </div>
                        ))}
                        {form.ingredientes.length === 0 && (
                            <p className="text-center text-gray-400 py-4 text-sm italic">Haz clic en "Añadir Ingrediente" para empezar la receta.</p>
                        )}
                    </div>

                    <div className="flex gap-4">
                        <button
                            type="submit"
                            className="flex-1 bg-green-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-green-700 shadow-md transition-all"
                        >
                            {editingId ? 'Actualizar Receta' : 'Crear Plato'}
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

            {/* Listado de Platos */}
            <AnimatedList keyProp="platos-list" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                {platos.map((plato) => {
                    const tieneIngredientesInactivos = (plato.ingredientes || []).some(i => i.producto && !i.producto.esta_activo);
                    const estaInactivo = !plato.esta_activo;
                    // Extracted class computation using if/else to avoid nested ternaries
                    let cardClass;
                    if (estaInactivo) {
                        cardClass = 'bg-gray-100 dark:bg-gray-700 opacity-60 border-gray-300 dark:border-gray-600';
                    } else if (tieneIngredientesInactivos) {
                        cardClass = 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800';
                    } else {
                        cardClass = 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700';
                    }

                    return (
                        <AnimatedHoverWrapper key={plato.id} className={`rounded-2xl shadow-md border overflow-hidden hover:shadow-xl transition-all duration-300 group ${cardClass}`}>
                            <div className="p-6">
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <h3 className={`text-xl font-bold ${tieneIngredientesInactivos ? 'text-red-800 dark:text-red-400' : 'text-gray-800 dark:text-gray-100'}`}>
                                            {plato.nombre}
                                            {estaInactivo && <span className="ml-2 text-xs text-gray-500 dark:text-gray-400 uppercase font-black">(Eliminado)</span>}
                                        </h3>
                                        <div className="text-lg font-mono font-bold text-green-600 dark:text-green-400 mt-1">
                                            {plato.precio_venta?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleEditar(plato.id)}
                                            className="p-2 text-yellow-500 hover:bg-yellow-50/50 dark:hover:bg-yellow-900/20 rounded-lg transition-colors duration-200"
                                            title="Editar receta"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                            </svg>
                                        </button>
                                        {estaInactivo ? (
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleReactivar(plato.id)}
                                                    className="p-2 text-green-600 hover:bg-green-50/50 dark:hover:bg-green-900/20 rounded-lg transition-colors duration-200"
                                                    title="Rehabilitar plato"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                                    </svg>
                                                </button>
                                                <button
                                                    onClick={() => handleEliminarFisico(plato.id)}
                                                    className="p-2 text-red-700 hover:bg-red-100/50 dark:hover:bg-red-900/30 rounded-lg transition-colors duration-200"
                                                    title="Eliminar permanentemente"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                                <button
                                                    onClick={() => handleRemoverDeVista(plato.id)}
                                                    className="p-2 text-gray-400 hover:bg-gray-100/50 dark:hover:bg-gray-700/50 rounded-lg transition-colors duration-200"
                                                    title="Remover de la lista"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => handleEliminar(plato.id)}
                                                className="p-2 text-red-500 hover:bg-red-50/50 dark:hover:bg-red-900/20 rounded-lg transition-colors duration-200"
                                                title="Eliminar plato"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {tieneIngredientesInactivos && !estaInactivo && (
                                    <p className="text-red-500 dark:text-red-400 text-[10px] font-bold uppercase mb-4 flex items-center gap-1">
                                        ⚠️ Ingredientes Faltantes
                                    </p>
                                )}

                                <button
                                    onClick={() => manejarExpansion(plato.id)}
                                    className={`w-full py-2 border-2 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${expandedId === plato.id ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-100 dark:border-gray-700 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30'}`}
                                >
                                    {expandedId === plato.id ? 'Ocultar Detalle' : 'Ver Detalle Receta'}
                                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 transition-transform duration-300 ${expandedId === plato.id ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {/* Detalle Expandido (Acordeón) */}
                                <div className={`transition-all duration-300 ease-in-out ${expandedId === plato.id ? 'max-h-[1000px] opacity-100 mt-6 visible' : 'max-h-0 opacity-0 invisible overflow-hidden'}`}>
                                    <div className="space-y-4">
                                        <div className="border-t border-gray-100 dark:border-gray-700 pt-4">
                                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Ingredientes</h4>
                                            <ul className="space-y-2">
                                                {(plato.ingredientes || []).map((i, idx) => (
                                                    <li key={i.id || idx} className="flex justify-between text-sm">
                                                        <span className="text-gray-600 dark:text-gray-400">
                                                            {(i.producto && i.producto.esta_activo) ? '•' : '🚨'} {i.producto ? i.producto.nombre : 'Producto eliminado'}
                                                        </span>
                                                        <span className="font-bold text-gray-800 dark:text-gray-200">
                                                            {i.cantidad} {i.unidad_receta || (i.producto ? i.producto.unidad : '')}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>

                                        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-2xl p-4 mt-4 grid grid-cols-2 gap-4">
                                            <div>
                                                <p className="text-[10px] text-gray-400 font-bold uppercase">Coste Receta</p>
                                                <p className="text-lg font-bold text-gray-700 dark:text-gray-300">
                                                    {calcularCostoPlato(plato).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-gray-400 font-bold uppercase">Margen (Bruto)</p>
                                                <p className={`text-lg font-bold ${plato.precio_venta - calcularCostoPlato(plato) > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                                    {(plato.precio_venta - calcularCostoPlato(plato)).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                                </p>
                                            </div>
                                            <div className="col-span-2 pt-2 border-t border-gray-200 dark:border-gray-600">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-[10px] text-gray-400 font-bold uppercase">% Margen</span>
                                                    <span className="text-sm font-black text-indigo-600 dark:text-indigo-400">
                                                        {plato.precio_venta > 0 ? Math.round(((plato.precio_venta - calcularCostoPlato(plato)) / plato.precio_venta) * 100) : 0}%
                                                    </span>
                                                </div>
                                                <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-1.5 mt-1">
                                                    <div
                                                        className="bg-indigo-500 h-1.5 rounded-full transition-all duration-500"
                                                        style={{ width: `${Math.max(0, Math.min(100, plato.precio_venta > 0 ? ((plato.precio_venta - calcularCostoPlato(plato)) / plato.precio_venta) * 100 : 0))}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </AnimatedHoverWrapper>
                    );
                })}
                {platos.length === 0 && (
                    <div className="col-span-full bg-white dark:bg-gray-800 p-12 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 text-center">
                        <p className="text-gray-400 mb-4">Aún no hay platos que mostrar con los filtros actuales.</p>
                        {localStorage.getItem('platos_removidos') && (
                            <button 
                                onClick={() => {
                                    localStorage.removeItem('platos_removidos');
                                    window.location.reload();
                                }}
                                className="text-blue-500 hover:underline font-bold"
                            >
                                Reestablecer todos los platos ocultos
                            </button>
                        )}
                    </div>
                )}
            </AnimatedList>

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
            {showZeroPriceModal && (
                <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
                    <button
                        className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm animate-in fade-in duration-300"
                        onClick={() => setShowZeroPriceModal(false)}
                        aria-label="Close modal"
                    ></button>
                    <div className="relative bg-white p-8 rounded-[2rem] shadow-2xl border border-gray-100 w-full max-w-md animate-in fade-in zoom-in-95 duration-300 text-center">
                        <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
                            <span className="text-4xl">⚠️</span>
                        </div>
                        <h3 className="text-2xl font-bold text-gray-800 mb-2">Precio en Cero</h3>
                        <p className="text-gray-500 mb-8">
                            Has establecido el precio de este plato en <span className="font-bold text-gray-800">0,00 €</span>.
                            ¿Estás seguro de que deseas proceder con este precio?
                        </p>
                        <div className="flex flex-col gap-3">
                            <button
                                onClick={ejecutarGuardado}
                                className="w-full bg-gray-800 text-white py-4 rounded-2xl font-bold hover:bg-black transition-all shadow-lg"
                            >
                                Sí, proceder con precio 0
                            </button>
                            <button
                                onClick={() => setShowZeroPriceModal(false)}
                                className="w-full bg-gray-100 text-gray-600 py-4 rounded-2xl font-bold hover:bg-gray-200 transition-all"
                            >
                                Cancelar y corregir
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Platos