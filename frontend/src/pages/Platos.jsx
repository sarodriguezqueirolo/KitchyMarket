import { useState, useEffect } from 'react'
import { platosService, productosService } from '../services/api'
import NumpadModal from '../components/NumpadModal'
import NumericNumpad from '../components/NumericNumpad'

function Platos() {
    // Estados para datos
    const [platos, setPlatos] = useState([])
    const [productos, setProductos] = useState([])
    const [loading, setLoading] = useState(true)
    
    // Estados para el formulario
    const [showForm, setShowForm] = useState(false)
    const [editingId, setEditingId] = useState(null)
    const [form, setForm] = useState({ nombre: '', precio_venta: 0, ingredientes: [] })

    // Estado para el acordeón
    const [expandedId, setExpandedId] = useState(null)

    // Estados para el NumPad
    const [numpad, setNumpad] = useState({ 
        isOpen: false, 
        index: null, 
        label: '', 
        value: 0 
    })

    useEffect(() => {
        cargarDatos()
    }, [])

    // Carga inicial de platos y productos disponibles
    const cargarDatos = async () => {
        try {
            const [platosRes, productosRes] = await Promise.all([
                platosService.listar(),
                productosService.listar()
            ])
            
            // Filtrar platos que el usuario ha marcado para remover de la vista (localStorage)
            const removidos = JSON.parse(localStorage.getItem('platos_removidos') || '[]')
            const platosFiltrados = platosRes.data.filter(p => !removidos.includes(p.id))
            
            setPlatos(platosFiltrados)
            setProductos(productosRes.data)
        } catch (error) {
            console.error('Error cargando datos:', error)
        } finally {
            setLoading(false)
        }
    }

    // Unidades soportadas por el sistema de conversión
    const UNIDADES = ['kg', 'g', 'oz', 'l', 'ml', 'und']

    // Lógica para gestionar ingredientes en el formulario
    const agregarIngrediente = () => {
        setForm({
            ...form,
            ingredientes: [...form.ingredientes, { producto_id: '', cantidad: 0, unidad_receta: '' }]
        })
    }

    const actualizarIngrediente = (index, campo, valor) => {
        const nuevos = [...form.ingredientes]
        if (campo === 'cantidad') {
            nuevos[index][campo] = parseFloat(valor)
        } else if (campo === 'producto_id') {
            const pid = parseInt(valor)
            nuevos[index][campo] = pid
            // Auto-completar la unidad con la preferida del producto
            const prod = productos.find(p => p.id === pid)
            if (prod) {
                nuevos[index]['unidad_receta'] = prod.unidad_preferida || prod.unidad || ''
            }
        } else {
            nuevos[index][campo] = valor
        }
        setForm({ ...form, ingredientes: nuevos })
    }

    // Formatear números para el frontend
    const formatear = (valor, unidad) => {
        if (valor === undefined || valor === null) return '0'
        const u = unidad?.toLowerCase()
        if (u === 'kg' || u === 'l') {
            return Number(valor).toLocaleString('es-ES', { maximumFractionDigits: 3 })
        }
        if (u === 'oz') {
            return Number(valor).toLocaleString('es-ES', { maximumFractionDigits: 4 })
        }
        return Math.round(valor).toString()
    }

    // Calcula el valor convertido a unidad base para mostrar al usuario o para cálculos
    const getConversionFactor = (unidadReceta, unidadBase) => {
        if (!unidadReceta || unidadReceta === unidadBase) return 1
        const factores = {
            'g->kg': 0.001, 'kg->g': 1000,
            'ml->l': 0.001, 'l->ml': 1000,
            'oz->g': 28.3495, 'oz->kg': 0.0283495,
        }
        return factores[`${unidadReceta}->${unidadBase}`] || 1
    }

    const getConversionHint = (ing) => {
        const prod = productos.find(p => p.id === parseInt(ing.producto_id))
        if (!prod || !ing.unidad_receta || ing.unidad_receta === prod.unidad || !ing.cantidad) return null
        const factor = getConversionFactor(ing.unidad_receta, prod.unidad)
        if (factor === 1) return null
        const convertido = parseFloat(ing.cantidad) * factor
        return `≈ ${formatear(convertido, prod.unidad)} ${prod.unidad} en stock`
    }

    // Cálculos Financieros
    const calcularCostoPlato = (plato) => {
        return plato.ingredientes.reduce((total, ing) => {
            const factor = getConversionFactor(ing.unidad_receta, ing.producto.unidad)
            const cantidadBase = ing.cantidad * factor
            return total + (cantidadBase * (ing.producto.costo_unitario || 0))
        }, 0)
    }

    const eliminarIngrediente = (index) => {
        const nuevos = form.ingredientes.filter((_, i) => i !== index)
        setForm({ ...form, ingredientes: nuevos })
    }

    // Envío del formulario (Crear o Actualización)
    const handleSubmit = async (e) => {
        e.preventDefault()

        // Validación cliente
        if (!editingId) {
            if (form.precio_venta <= 0) {
                alert('El precio de venta debe ser mayor a 0')
                return
            }
        }

        try {
            if (editingId) {
                await platosService.actualizar(editingId, form)
            } else {
                await platosService.crear(form)
            }
            await cargarDatos()
            resetForm()
        } catch (error) {
            console.error('Error al guardar plato:', error)
            alert(error.response?.data?.detail?.[0]?.msg || error.response?.data?.detail || 'Error al guardar el plato')
        }
    }

    // Prepara el formulario para editar un plato existente
    const handleEditar = async (id) => {
        try {
            const res = await platosService.obtener(id)
            const plato = res.data
            setForm({
                nombre: plato.nombre,
                precio_venta: plato.precio_venta || 0,
                // Incluir unidad_receta guardada para cada ingrediente
                ingredientes: plato.ingredientes.map(i => ({
                    producto_id: i.producto_id,
                    cantidad: i.cantidad,
                    unidad_receta: i.unidad_receta || i.producto.unidad_preferida || i.producto.unidad || ''
                }))
            })
            setEditingId(id)
            setShowForm(true)
        } catch (error) {
            console.error('Error al obtener detalles del plato:', error)
        }
    }

    const handleEliminar = async (id) => {
        if (!confirm('¿Estás seguro de desactivar este plato?')) return
        try {
            await platosService.eliminar(id)
            await cargarDatos()
        } catch (error) {
            console.error('Error eliminando plato:', error)
        }
    }

    const handleRemoverDeVista = (id) => {
        if (!confirm('¿Deseas remover este plato de la lista permanentemente? No se borrará de la base de datos, pero no volverá a aparecer en esta vista.')) return
        
        // Guardar en localStorage para persistencia tras recarga
        const removidos = JSON.parse(localStorage.getItem('platos_removidos') || '[]')
        if (!removidos.includes(id)) {
            removidos.push(id)
            localStorage.setItem('platos_removidos', JSON.stringify(removidos))
        }

        setPlatos(prev => prev.filter(p => p.id !== id))
    }

    const handleReactivar = async (id) => {
        try {
            await platosService.actualizar(id, { esta_activo: true })
            await cargarDatos()
        } catch (error) {
            console.error('Error reactivando plato:', error)
        }
    }

    const resetForm = () => {
        setForm({ nombre: '', precio_venta: 0, ingredientes: [] })
        setEditingId(null)
        setShowForm(false)
    }

    // Funciones del NumPad
    const abrirNumpad = (index, label, value) => {
        setNumpad({ isOpen: true, index, label, value })
    }

    const confirmarNumpad = (nuevoValor) => {
        if (numpad.field === 'precio_venta' || numpad.field === 'nombre') {
            setForm(prev => ({ ...prev, [numpad.field]: nuevoValor }))
        } else {
            actualizarIngrediente(numpad.index, 'cantidad', nuevoValor)
        }
        setNumpad({ ...numpad, isOpen: false })
    }

    const manejarExpansion = (id) => {
        setExpandedId(prevId => prevId === id ? null : id)
    }

    if (loading) return <p className="text-center text-gray-500 mt-8 font-medium">Cargando platos...</p>

    return (
        <div className="max-w-6xl mx-auto">
            {/* Cabecera */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-3xl font-bold text-gray-800">Recetario de Platos</h2>
                    <p className="text-gray-500 text-sm">Gestiona tus platos y la composición de sus recetas.</p>
                </div>
                <button
                    onClick={() => {
                        if (showForm) resetForm()
                        else setShowForm(true)
                    }}
                    className={`${showForm ? 'bg-gray-500' : 'bg-blue-600'} text-white px-5 py-2.5 rounded-xl font-semibold shadow-sm hover:opacity-90 transition-all`}
                >
                    {showForm ? 'Cancelar' : '+ Crear Nuevo Plato'}
                </button>
            </div>

            {/* Formulario */}
            {showForm && (
                <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-lg mb-8 border border-gray-100 animate-in fade-in slide-in-from-top-4 duration-300">
                    <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                        {editingId ? '✏️ Editando Plato' : '🍽️ Nuevo Plato'}
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Nombre del Plato</label>
                            <input
                                type="text"
                                value={form.nombre}
                                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                                className="w-full border-2 border-gray-100 rounded-xl px-4 py-3 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                                placeholder="Ej: Hamburguesa Especial"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Precio de Venta</label>
                            <div 
                                onClick={() => setNumpad({ isOpen: true, field: 'precio_venta', label: 'Precio de Venta', value: form.precio_venta })}
                                className="w-full border-2 border-green-100 rounded-xl px-4 py-3 bg-green-50/20 cursor-pointer hover:border-green-500 transition-all font-mono font-bold text-green-700 text-lg"
                            >
                                {form.precio_venta?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                            </div>
                        </div>
                    </div>

                    <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 mb-6">
                        <div className="flex justify-between items-center mb-4">
                            <label className="text-sm font-bold text-gray-700">Composición de la Receta</label>
                            <button
                                type="button"
                                onClick={agregarIngrediente}
                                className="bg-white border-2 border-blue-500 text-blue-600 px-4 py-1.5 rounded-lg text-sm font-bold hover:bg-blue-50 transition-colors"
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
                                        className="flex-1 bg-white border-2 border-gray-100 rounded-lg px-3 py-2.5 focus:border-blue-500 outline-none"
                                        required
                                    >
                                        <option value="">Seleccionar Producto</option>
                                        {productos.filter(p => p.esta_activo).map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.nombre} (stock: {formatear(p.cantidad, p.unidad)} {p.unidad})
                                            </option>
                                        ))}
                                    </select>
                                    <div 
                                        onClick={() => {
                                            const p = productos.find(x => x.id === ing.producto_id)
                                            abrirNumpad(index, p ? p.nombre : 'Ingrediente', ing.cantidad)
                                        }}
                                        className="w-28 bg-white border-2 border-gray-100 rounded-lg px-3 py-2.5 cursor-pointer hover:border-blue-500 font-mono font-bold text-gray-700 text-center"
                                    >
                                        {ing.cantidad || 0}
                                    </div>
                                    <select
                                        value={ing.unidad_receta}
                                        onChange={(e) => actualizarIngrediente(index, 'unidad_receta', e.target.value)}
                                        className="w-24 bg-white border-2 border-blue-100 text-blue-700 font-semibold rounded-lg px-2 py-2.5 focus:border-blue-500 outline-none"
                                    >
                                        <option value="">unidad</option>
                                        {UNIDADES.map(u => (
                                            <option key={u} value={u}>{u}</option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        onClick={() => eliminarIngrediente(index)}
                                        className="p-2 text-red-400 hover:text-red-600 transition-colors flex-shrink-0"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                    </button>
                                </div>
                                {getConversionHint(ing) && (
                                    <p className="text-xs text-blue-500 ml-1 flex items-center gap-1">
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
                            className="px-6 py-3 bg-white border-2 border-gray-200 text-gray-600 rounded-xl font-bold hover:bg-gray-50 transition-all"
                        >
                            Cancelar
                        </button>
                    </div>
                </form>
            )}

            {/* Listado de Platos */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                {platos.map((plato) => {
                    const tieneIngredientesInactivos = plato.ingredientes.some(i => !i.producto.esta_activo);
                    const estaInactivo = !plato.esta_activo;

                    return (
                        <div key={plato.id} className={`rounded-2xl shadow-md border overflow-hidden hover:shadow-xl transition-all duration-300 group ${estaInactivo ? 'bg-gray-100 opacity-60 border-gray-300' : tieneIngredientesInactivos ? 'bg-red-50 border-red-200' : 'bg-white border-gray-100'}`}>
                            <div className="p-6">
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <h3 className={`text-xl font-bold ${tieneIngredientesInactivos ? 'text-red-800' : 'text-gray-800'}`}>
                                            {plato.nombre}
                                            {estaInactivo && <span className="ml-2 text-xs text-gray-500 uppercase font-black">(Eliminado)</span>}
                                        </h3>
                                        <div className="text-lg font-mono font-bold text-green-600 mt-1">
                                            {plato.precio_venta?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleEditar(plato.id)}
                                            className="p-2 text-yellow-500 hover:bg-yellow-50 rounded-lg transition-colors"
                                            title="Editar receta"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                            </svg>
                                        </button>
                                        {!estaInactivo ? (
                                            <button
                                                onClick={() => handleEliminar(plato.id)}
                                                className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                title="Eliminar plato"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                            </button>
                                        ) : (
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => handleReactivar(plato.id)}
                                                    className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                                    title="Rehabilitar plato"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                                    </svg>
                                                </button>
                                                <button
                                                    onClick={() => handleRemoverDeVista(plato.id)}
                                                    className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors"
                                                    title="Remover de la lista"
                                                >
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                
                                {tieneIngredientesInactivos && !estaInactivo && (
                                    <p className="text-red-500 text-[10px] font-bold uppercase mb-4 flex items-center gap-1">
                                        ⚠️ Ingredientes Faltantes
                                    </p>
                                )}

                                <button
                                    onClick={() => manejarExpansion(plato.id)}
                                    className={`w-full py-2 border-2 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${expandedId === plato.id ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-100 text-indigo-600 hover:bg-indigo-50'}`}
                                >
                                    {expandedId === plato.id ? 'Ocultar Detalle' : 'Ver Detalle Receta'}
                                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 transition-transform duration-300 ${expandedId === plato.id ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>

                                {/* Detalle Expandido (Acordeón) */}
                                <div className={`transition-all duration-300 ease-in-out ${expandedId === plato.id ? 'max-h-[1000px] opacity-100 mt-6 visible' : 'max-h-0 opacity-0 invisible overflow-hidden'}`}>
                                    <div className="space-y-4">
                                        <div className="border-t border-gray-100 pt-4">
                                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Ingredientes</h4>
                                            <ul className="space-y-2">
                                                {plato.ingredientes.map((i, idx) => (
                                                    <li key={idx} className="flex justify-between text-sm">
                                                        <span className="text-gray-600">
                                                            {i.producto.esta_activo ? '•' : '🚨'} {i.producto.nombre}
                                                        </span>
                                                        <span className="font-bold text-gray-800">
                                                            {i.cantidad} {i.unidad_receta || i.producto.unidad}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>

                                        <div className="bg-gray-50 rounded-2xl p-4 mt-4 grid grid-cols-2 gap-4">
                                            <div>
                                                <p className="text-[10px] text-gray-400 font-bold uppercase">Coste Receta</p>
                                                <p className="text-lg font-bold text-gray-700">
                                                    {calcularCostoPlato(plato).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-gray-400 font-bold uppercase">Margen (Bruto)</p>
                                                <p className={`text-lg font-bold ${plato.precio_venta - calcularCostoPlato(plato) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                    {(plato.precio_venta - calcularCostoPlato(plato)).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                                </p>
                                            </div>
                                            <div className="col-span-2 pt-2 border-t border-gray-200">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-[10px] text-gray-400 font-bold uppercase">% Margen</span>
                                                    <span className="text-sm font-black text-indigo-600">
                                                        {plato.precio_venta > 0 ? Math.round(((plato.precio_venta - calcularCostoPlato(plato)) / plato.precio_venta) * 100) : 0}%
                                                    </span>
                                                </div>
                                                <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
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
                        </div>
                    );
                })}
                {platos.length === 0 && (
                    <div className="col-span-full bg-white p-12 rounded-2xl border-2 border-dashed border-gray-200 text-center">
                        <p className="text-gray-400">Aún no has registrado ningún plato en tu menú.</p>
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

export default Platos