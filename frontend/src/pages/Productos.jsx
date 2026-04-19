import { useState, useEffect } from 'react'
import { productosService } from '../services/api'
import NumpadModal from '../components/NumpadModal'
import NumericNumpad from '../components/NumericNumpad'

function Productos() {
    // Estados para la lista de productos y el cargando
    const [productos, setProductos] = useState([])
    const [loading, setLoading] = useState(true)
    // Estados para el formulario (visibilidad, modo edición y datos)
    const [showForm, setShowForm] = useState(false)
    const [editingId, setEditingId] = useState(null)
    const [form, setForm] = useState({ nombre: '', unidad: '', unidad_preferida: '', cantidad: 0, reposicion: 0, costo_unitario: 0 })
    const [error, setError] = useState(null)

    // Estados para el NumPad
    const [numpad, setNumpad] = useState({ 
        isOpen: false, 
        field: null, 
        label: '', 
        value: 0 
    })

    useEffect(() => {
        cargarProductos()
    }, [])

    // Carga la lista de productos desde la API
    const cargarProductos = async () => {
        try {
            const res = await productosService.listar()
            setProductos(res.data)
        } catch (error) {
            console.error('Error cargando productos:', error)
        } finally {
            setLoading(false)
        }
    }

    // Gestiona el envío del formulario (Creación o Actualización)
    const handleSubmit = async (e) => {
        e.preventDefault()

        // Validación cliente
        if (!editingId) {
            if (form.cantidad <= 0) {
                alert('El stock inicial debe ser mayor a 0')
                return
            }
            if (form.costo_unitario <= 0) {
                alert('El costo unitario debe ser mayor a 0')
                return
            }
        }

        try {
            if (editingId) {
                // Modo Edición: Actualizar producto existente
                await productosService.actualizar(editingId, form)
            } else {
                // Modo Creación: Crear nuevo producto
                await productosService.crear(form)
            }
            // Recargar lista y limpiar formulario
            await cargarProductos()
            resetForm()
        } catch (error) {
            console.error('Error al guardar el producto:', error)
            alert(error.response?.data?.detail?.[0]?.msg || error.response?.data?.detail || 'Error al guardar el producto')
        }
    }

    // Prepara el formulario con los datos del producto a editar
    const handleEditar = (producto) => {
        setForm({
            nombre: producto.nombre,
            unidad: producto.unidad,
            unidad_preferida: producto.unidad_preferida || '',
            cantidad: producto.cantidad,
            reposicion: producto.reposicion,
            costo_unitario: producto.costo_unitario || 0
        })
        setEditingId(producto.id)
        setShowForm(true)
    }

    // Elimina un producto tras confirmación (Borrado Lógico)
    const handleEliminar = async (id) => {
        if (!confirm('¿Estás seguro de desactivar este producto?')) return
        try {
            await productosService.eliminar(id)
            await cargarProductos()
        } catch (error) {
            console.error('Error eliminando producto:', error)
        }
    }

    // Elimina un producto físicamente
    const handleBorradoCompleto = async (id) => {
        if (!confirm('⚠️ ¿ESTÁS SEGURO? Esta acción es irreversible y eliminará el producto de la base de datos permanentemente.')) return
        try {
            await productosService.eliminarFisico(id)
            await cargarProductos()
        } catch (error) {
            console.error('Error en borrado completo:', error)
        }
    }

    // Reactiva un producto inactivado
    const handleReactivar = async (producto) => {
        try {
            await productosService.actualizar(producto.id, { esta_activo: true })
            await cargarProductos()
        } catch (error) {
            console.error('Error reactivando producto:', error)
        }
    }

    // Resetea el formulario a su estado inicial
    const resetForm = () => {
        setForm({ nombre: '', unidad: '', unidad_preferida: '', cantidad: 0, reposicion: 0, costo_unitario: 0 })
        setEditingId(null)
        setShowForm(false)
        setError(null)
    }

    // Formatea un número según su unidad para el frontend
    const formatear = (valor, unidad) => {
        if (valor === undefined || valor === null) return '0'
        const u = unidad?.toLowerCase()
        if (u === 'kg' || u === 'l') {
            // Hasta 3 decimales para kg/l, quitando ceros a la derecha innecesarios
            return Number(valor).toLocaleString('es-ES', { maximumFractionDigits: 3 })
        }
        if (u === 'oz') {
            return Number(valor).toLocaleString('es-ES', { maximumFractionDigits: 4 })
        }
        // Para g, ml, und: sin decimales
        return Math.round(valor).toString()
    }

    // Funciones del NumPad
    const abrirNumpad = (field, label, value) => {
        setNumpad({ isOpen: true, field, label, value })
    }

    const confirmarNumpad = (nuevoValor) => {
        setForm(prev => ({ ...prev, [numpad.field]: nuevoValor }))
        setNumpad({ ...numpad, isOpen: false })
    }

    if (loading) return <p className="text-center text-gray-500 mt-8">Cargando...</p>

    return (
        <div>
            {/* Cabecera y Botón de Apertura de Formulario */}
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Inventario de Productos</h2>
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

            {/* Formulario de Producto */}
            {showForm && (
                <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow mb-6 animate-in fade-in duration-300">
                    <h3 className="text-lg font-semibold mb-4 border-b pb-2">
                        {editingId ? '✏️ Editar Producto' : '📦 Nuevo Producto'}
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
                            <input
                                type="text"
                                value={form.nombre}
                                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                                className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Unidad Base (almacén)</label>
                            <select
                                value={form.unidad}
                                onChange={(e) => setForm({ ...form, unidad: e.target.value })}
                                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Unidad preferida en recetas
                                <span className="ml-1 text-xs text-gray-400 font-normal">(opcional)</span>
                            </label>
                            <select
                                value={form.unidad_preferida}
                                onChange={(e) => setForm({ ...form, unidad_preferida: e.target.value })}
                                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                                <p className="text-xs text-blue-600 mt-1">
                                    🔄 Las recetas usarán <b>{form.unidad_preferida}</b>, el stock se guardará en <b>{form.unidad}</b>
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Stock Disponible</label>
                            <div 
                                onClick={() => abrirNumpad('cantidad', 'Stock Disponible', form.cantidad)}
                                className="w-full border-2 border-gray-100 rounded-xl px-4 py-2.5 bg-white cursor-pointer hover:border-indigo-500 transition-all font-mono font-bold text-gray-700"
                            >
                                {form.cantidad} <span className="text-[10px] text-gray-400 uppercase ml-1">{form.unidad}</span>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Punto Reposición</label>
                            <div 
                                onClick={() => abrirNumpad('reposicion', 'Punto de Reposición', form.reposicion)}
                                className="w-full border-2 border-gray-100 rounded-xl px-4 py-2.5 bg-white cursor-pointer hover:border-indigo-500 transition-all font-mono font-bold text-gray-700"
                            >
                                {form.reposicion} <span className="text-[10px] text-gray-400 uppercase ml-1">{form.unidad}</span>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Costo por {form.unidad || "unidad"}</label>
                            <div 
                                onClick={() => abrirNumpad('costo_unitario', 'Costo Unitario Base', form.costo_unitario)}
                                className="w-full border-2 border-indigo-50 rounded-xl px-4 py-2.5 bg-indigo-50/30 cursor-pointer hover:border-indigo-500 transition-all font-mono font-bold text-indigo-700"
                            >
                                {form.costo_unitario?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                            </div>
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
            <div className="bg-white rounded-lg shadow overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Nombre</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Stock</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Precio</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Mínimo</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Estado</th>
                            <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {productos.map((producto) => (
                            <tr key={producto.id} className={`hover:bg-gray-50 transition-colors ${!producto.esta_activo ? 'bg-gray-100 opacity-60' : ''}`}>
                                <td className="px-6 py-4 font-medium text-gray-900">
                                    {producto.nombre}
                                    {!producto.esta_activo && <span className="ml-2 text-xs font-bold text-red-500 uppercase">(Eliminado)</span>}
                                </td>
                                <td className="px-6 py-4 text-gray-600 font-mono font-bold">
                                    {formatear(producto.cantidad, producto.unidad)} <span className="text-[10px] text-gray-400 font-normal uppercase">{producto.unidad}</span>
                                </td>
                                <td className="px-6 py-4 text-indigo-600 font-mono font-bold">
                                    {producto.costo_unitario?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                </td>
                                <td className="px-6 py-4 text-gray-400 text-sm font-mono">
                                    {formatear(producto.reposicion, producto.unidad)} <span className="text-[10px] uppercase">{producto.unidad}</span>
                                </td>
                                <td className="px-6 py-4">
                                    {!producto.esta_activo ? (
                                        <span className="bg-gray-200 text-gray-500 px-2 py-1 rounded-full text-xs font-bold border border-gray-300">
                                            🚫 INACTIVO
                                        </span>
                                    ) : producto.cantidad <= producto.reposicion ? (
                                        <span className="bg-red-100 text-red-700 px-2 py-1 rounded-full text-xs font-bold border border-red-200">
                                            ⚠️ REPOSICIÓN
                                        </span>
                                    ) : (
                                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-bold border border-green-200">
                                            ✅ OK
                                        </span>
                                    )}
                                </td>
                                <td className="px-6 py-4 flex gap-2">
                                    <button
                                        onClick={() => handleEditar(producto)}
                                        className="bg-yellow-400 text-white px-3 py-1 rounded-lg hover:bg-yellow-500 transition-colors text-sm font-medium flex items-center gap-1"
                                    >
                                        ✏️ Editar
                                    </button>
                                    {producto.esta_activo ? (
                                        <button
                                            onClick={() => handleEliminar(producto.id)}
                                            className="bg-red-500 text-white px-3 py-1 rounded-lg hover:bg-red-600 transition-colors text-sm font-medium flex items-center gap-1"
                                        >
                                            🗑️ Desactivar
                                        </button>
                                    ) : (
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleReactivar(producto)}
                                                className="bg-green-600 text-white px-3 py-1 rounded-lg hover:bg-green-700 transition-colors text-sm font-medium flex items-center gap-1"
                                            >
                                                ♻️ Reponer
                                            </button>
                                            <button
                                                onClick={() => handleBorradoCompleto(producto.id)}
                                                className="bg-gray-800 text-white px-3 py-1 rounded-lg hover:bg-black transition-colors text-sm font-medium flex items-center gap-1"
                                            >
                                                💀 Borrado Completo
                                            </button>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {productos.length === 0 && (
                    <div className="text-center py-12">
                        <p className="text-gray-400 text-lg">No hay productos registrados en el inventario</p>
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

export default Productos
