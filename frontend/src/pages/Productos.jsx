import { useState } from 'react'
import NumpadModal from '../components/NumpadModal'
import NumericNumpad from '../components/NumericNumpad'
import useProductos from '../hooks/useProductos'
import useProductoForm from '../hooks/useProductoForm'
import useNumpad from '../hooks/useNumpad'
import { formatear } from '../utils/conversiones'
import { AnimatedTableBody, AnimatedHoverRow } from '../components/AnimatedWrapper'
function Productos() {
    const {
        productos,
        loading,
        cargarProductos,
        handleEliminar,
        handleBorradoCompleto,
        handleReactivar,
        stockGroups,
        selectedStockGroup,
        setSelectedStockGroup,
        selectedManager,
        setSelectedManager,
        managers,
        loadingManagers
    } = useProductos()

    const {
        form,
        setForm,
        showForm,
        setShowForm,
        editingId,
        handleSubmit,
        handleEditar,
        resetForm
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

    if (loading) return <p className="text-center text-gray-500 dark:text-gray-400 mt-8">Cargando...</p>

    return (
        <div>
            {/* Cabecera y Botón de Apertura de Formulario */}
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Inventario de Productos</h2>
                <button
                    onClick={() => {
                        if (showForm) resetForm()
                        else setShowForm(true)
                    }}
                    className={`${showForm ? 'bg-gray-500' : 'bg-blue-600'} text-white px-4 py-2 rounded-lg hover:opacity-90 transition-colors`}
                >
                    {showForm ? 'Cancelar' : '+ Nuevo Producto'}
                </button>
            </div>

            {/* Selector de Grupo de Stock */}
            <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Grupo de Stock
                </label>
                <select
                    value={selectedStockGroup}
                    onChange={(e) => setSelectedStockGroup(e.target.value)}
                    className="w-full md:w-64 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                >
                    <option value="">Todos los grupos</option>
                    {stockGroups.map((g) => (
                        <option key={g} value={g}>
                            Grupo {g}
                        </option>
                    ))}
                </select>
                {managers && managers.length > 0 && (
                    <select
                        value={selectedManager}
                        onChange={(e) => setSelectedManager(e.target.value)}
                        className="w-full md:w-64 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    >
                        <option value="">Todos los managers</option>
                        {managers.map(m => (
                            <option key={m.id} value={m.id}>
                                {m.email}
                            </option>
                        ))}
                    </select>
                )}
            </div>

            {/* Formulario de Producto */}
            {showForm && (
                <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow mb-6 animate-in fade-in duration-300 border border-gray-100 dark:border-gray-700">
                    <h3 className="text-lg font-semibold mb-4 border-b pb-2 dark:border-gray-700 dark:text-gray-100">
                        {editingId ? '✏️ Editar Producto' : '📦 Nuevo Producto'}
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <div>
                            <label htmlFor="nombre_producto" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre</label>
                            <input
                                id="nombre_producto"
                                type="text"
                                value={form.nombre}
                                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                                className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                                required
                            />
                        </div>
                        <div>
                            <label htmlFor="unidad_base" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Unidad Base (almacén)</label>
                            <select
                                id="unidad_base"
                                value={form.unidad}
                                onChange={(e) => setForm({ ...form, unidad: e.target.value })}
                                className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                                required
                            >
                                <option value="">Seleccionar unidad</option>
                                <option value="kg">kg — Kilogramos</option>
                                <option value="g">g — Gramos</option>
                                <option value="l">l — Litros</option>
                                <option value="ml">ml — Mililitros</option>
                                <option value="oz">oz — Onzas</option>
                                <option value="und">und — Unidades</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="unidad_preferida" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Unidad preferida en recetas <span className="ml-1 text-xs text-gray-400 font-normal">(opcional)</span>
                            </label>
                            <select
                                id="unidad_preferida"
                                value={form.unidad_preferida}
                                onChange={(e) => setForm({ ...form, unidad_preferida: e.target.value })}
                                className="w-full border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                            >
                                <option value="">Igual que unidad base</option>
                                <option value="kg">kg — Kilogramos</option>
                                <option value="g">g — Gramos</option>
                                <option value="l">l — Litros</option>
                                <option value="ml">ml — Mililitros</option>
                                <option value="oz">oz — Onzas</option>
                                <option value="und">und — Unidades</option>
                            </select>
                            {form.unidad && form.unidad_preferida && form.unidad_preferida !== form.unidad && (
                                <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                                    🔄 Las recetas usarán <b>{form.unidad_preferida}</b>, el stock se guardará en <b>{form.unidad}</b>
                                </p>
                            )}
                        </div>
                        <div>
                            <label htmlFor="stock_disponible" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Stock Disponible</label>
                            <button
                                id="stock_disponible"
                                type="button"
                                onClick={() => abrirNumpad('cantidad', 'Stock Disponible', form.cantidad)}
                                className="w-full border-2 border-gray-100 dark:border-gray-600 rounded-xl px-4 py-2.5 bg-white dark:bg-gray-700 cursor-pointer hover:border-indigo-500 transition-all font-mono font-bold text-gray-700 dark:text-gray-300"
                            >
                                {form.cantidad} <span className="text-[10px] text-gray-400 uppercase ml-1">{form.unidad}</span>
                            </button>
                        </div>
                        <div>
                            <label htmlFor="punto_reposicion" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Punto Reposición</label>
                            <button
                                id="punto_reposicion"
                                type="button"
                                onClick={() => abrirNumpad('reposicion', 'Punto de Reposición', form.reposicion)}
                                className="w-full border-2 border-gray-100 dark:border-gray-600 rounded-xl px-4 py-2.5 bg-white dark:bg-gray-700 cursor-pointer hover:border-indigo-500 transition-all font-mono font-bold text-gray-700 dark:text-gray-300"
                            >
                                {form.reposicion} <span className="text-[10px] text-gray-400 uppercase ml-1">{form.unidad}</span>
                            </button>
                        </div>
                        <div>
                            <label htmlFor="costo_unitario" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Costo por {form.unidad || "unidad"}</label>
                            <button
                                id="costo_unitario"
                                type="button"
                                onClick={() => abrirNumpad('costo_unitario', 'Costo Unitario Base', form.costo_unitario)}
                                className="w-full border-2 border-indigo-50 dark:border-indigo-900 rounded-xl px-4 py-2.5 bg-indigo-50/30 dark:bg-indigo-900/30 cursor-pointer hover:border-indigo-500 transition-all font-mono font-bold text-indigo-700 dark:text-indigo-400"
                            >
                                {form.costo_unitario?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                            </button>
                        </div>
                    </div>
                    <div className="mt-4 flex gap-2">
                        <button type="submit" className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 font-medium">
                            {editingId ? 'Actualizar Producto' : 'Guardar Producto'}
                        </button>
                    </div>
                </form>
            )}

            {/* Tabla de Inventario */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden border border-gray-100 dark:border-gray-700">
                <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-gray-700 border-b dark:border-gray-600">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Nombre</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Stock</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Precio</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Mínimo</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Estado</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Acciones</th>
                        </tr>
                    </thead>
                    <AnimatedTableBody className="divide-y divide-gray-200 dark:divide-gray-700">
                        {productos.map((producto) => (
                            <AnimatedHoverRow key={producto.id} className={`hover:bg-yellow-100 dark:hover:bg-yellow-800/50 transition-colors ${producto.esta_activo ? '' : 'bg-gray-100 dark:bg-gray-700 opacity-60'}`}>
                                <td className="px-6 py-4 font-medium text-gray-900 dark:text-gray-100">
                                    {producto.nombre}
                                    {!producto.esta_activo && <span className="ml-2 text-xs font-bold text-red-500 uppercase">(Eliminado)</span>}
                                </td>
                                <td className="px-6 py-4 text-gray-600 dark:text-gray-300 font-mono font-bold">
                                    {formatear(producto.cantidad, producto.unidad)} <span className="text-[10px] text-gray-400 font-normal uppercase">{producto.unidad}</span>
                                </td>
                                <td className="px-6 py-4 text-indigo-600 dark:text-indigo-400 font-mono font-bold">
                                    {producto.costo_unitario?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                </td>
                                <td className="px-6 py-4 text-gray-400 dark:text-gray-500 text-sm font-mono">
                                    {formatear(producto.reposicion, producto.unidad)} <span className="text-[10px] uppercase">{producto.unidad}</span>
                                </td>
                                <td className="px-6 py-4">
                                    {(() => {
                                        const status = getProductoStatus(producto)
                                        return <span className={status.className}>{status.text}</span>
                                    })()}
                                </td>
                                <td className="px-6 py-4 flex gap-2">
                                    <button
                                        onClick={() => handleEditar(producto)}
                                        className="bg-yellow-400 dark:bg-yellow-600/80 text-white hover:bg-yellow-500 dark:hover:bg-yellow-500/70 px-3 py-1 rounded-lg transition-colors duration-200 text-sm font-medium flex items-center gap-1"
                                    >
                                        ✏️ Editar
                                    </button>
                                    {producto.esta_activo ? (
                                        <button
                                            onClick={() => handleEliminar(producto.id)}
                                            className="bg-red-500 dark:bg-red-600/80 text-white hover:bg-red-600 dark:hover:bg-red-500/70 px-3 py-1 rounded-lg transition-colors duration-200 text-sm font-medium flex items-center gap-1"
                                        >
                                            🗑️ Desactivar
                                        </button>
                                    ) : (
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleReactivar(producto)}
                                                className="bg-green-600 dark:bg-green-700/80 text-white hover:bg-green-700 dark:hover:bg-green-600/70 px-3 py-1 rounded-lg transition-colors duration-200 text-sm font-medium flex items-center gap-1"
                                            >
                                                ♻️ Reponer
                                            </button>
                                            <button
                                                onClick={() => handleBorradoCompleto(producto.id)}
                                                className="bg-gray-800 dark:bg-gray-600/80 text-white hover:bg-black dark:hover:bg-gray-700 px-3 py-1 rounded-lg transition-colors duration-200 text-sm font-medium flex items-center gap-1"
                                            >
                                                💀 Borrado Completo
                                            </button>
                                        </div>
                                    )}
                                </td>
                            </AnimatedHoverRow>
                        ))}
                    </AnimatedTableBody>
                </table>
                {productos.length === 0 && (
                    <div className="text-center py-12">
                        <p className="text-gray-400 dark:text-gray-500 text-lg">No hay productos registrados en el inventario</p>
                    </div>
                )}
            </div>

            {/* Modal de Teclado Numérico */}
            <NumpadModal
                isOpen={numpad.isOpen}
                onClose={cerrarNumpad}
            >
                <NumericNumpad
                    initialValue={numpad.value}
                    label={numpad.label}
                    onConfirm={confirmarNumpad}
                    onCancel={cerrarNumpad}
                />
            </NumpadModal>
        </div>
    )
}

export default Productos
