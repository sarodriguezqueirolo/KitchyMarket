import { useState, useEffect } from 'react'
import { ordenesService, platosService } from '../services/api'
import NumpadModal from '../components/NumpadModal'
import NumericNumpad from '../components/NumericNumpad'

function Ordenes() {
    // Estados para datos
    const [ordenes, setOrdenes] = useState([])
    const [platos, setPlatos] = useState([])
    const [loading, setLoading] = useState(true)

    // Estados para el formulario
    const [showForm, setShowForm] = useState(false)
    const [form, setForm] = useState({ 
        items: [{ plato_id: '', cantidad: 1 }] 
    })
    const [error, setError] = useState(null)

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

    const cargarDatos = async () => {
        try {
            const [ordenesRes, platosRes] = await Promise.all([
                ordenesService.listar(),
                platosService.listar()
            ])
            setOrdenes(ordenesRes.data)
            setPlatos(platosRes.data)
        } catch (error) {
            console.error('Error cargando datos:', error)
        } finally {
            setLoading(false)
        }
    }

    // Funciones para manejar los items dinámicos
    const agregarFila = () => {
        setForm({
            ...form,
            items: [...form.items, { plato_id: '', cantidad: 1 }]
        })
    }

    const eliminarFila = (index) => {
        if (form.items.length === 1) return // No dejar el formulario vacío
        const nuevosItems = form.items.filter((_, i) => i !== index)
        setForm({ ...form, items: nuevosItems })
    }

    const actualizarItem = (index, campo, valor) => {
        const nuevosItems = [...form.items]
        nuevosItems[index][campo] = valor
        setForm({ ...form, items: nuevosItems })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError(null)
        try {
            // Limpiar y formatear items
            const payload = {
                items: form.items.map(item => ({
                    plato_id: parseInt(item.plato_id),
                    cantidad: parseInt(item.cantidad)
                }))
            }

            // Validación básica en frontend
            if (payload.items.some(item => isNaN(item.plato_id))) {
                setError('Por favor selecciona un plato para todos los items.')
                return
            }

            await ordenesService.crear(payload)
            await cargarDatos()
            resetForm()
        } catch (error) {
            setError(error.response?.data?.detail || 'Error al procesar la orden')
        }
    }

    const handlePagarOrden = async (id) => {
        if (!window.confirm('¿Confirmar que la orden ha sido pagada?')) return
        try {
            await ordenesService.pagar(id)
            await cargarDatos()
        } catch (error) {
            console.error('Error al procesar el pago:', error)
            alert(error.response?.data?.detail || 'Error al procesar el pago')
        }
    }

    const handleCancelarOrden = async (id) => {
        if (!window.confirm('¿Estás seguro de cancelar esta orden? El stock se devolverá al inventario.')) return
        try {
            await ordenesService.cancelar(id)
            await cargarDatos()
        } catch (error) {
            console.error('Error al cancelar:', error)
            alert(error.response?.data?.detail || 'Error al cancelar la orden')
        }
    }

    const resetForm = () => {
        setForm({ items: [{ plato_id: '', cantidad: 1 }] })
        setShowForm(false)
        setError(null)
    }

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

    const calcularTotalForm = () => {
        return form.items.reduce((total, item) => {
            const plato = platos.find(p => p.id === parseInt(item.plato_id))
            return total + (item.cantidad * (plato?.precio_venta || 0))
        }, 0)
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
                <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-lg mb-8 border border-gray-100 animate-in fade-in slide-in-from-top-4 duration-300">
                    <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                        🛒 Nueva Venta Múltiple
                    </h3>

                    {error && (
                        <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-lg mb-6 flex items-start gap-3">
                            <span className="text-xl">⚠️</span>
                            <div>
                                <p className="font-bold">Error en la Orden</p>
                                <p className="text-sm">{error}</p>
                            </div>
                        </div>
                    )}

                    <div className="space-y-4 mb-8">
                        {form.items.map((item, index) => (
                            <div key={index} className="flex flex-col md:flex-row gap-4 items-end bg-gray-50 p-4 rounded-xl border border-gray-100 relative group">
                                <div className="flex-1 w-full">
                                    <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Plato</label>
                                    <select
                                        value={item.plato_id}
                                        onChange={(e) => actualizarItem(index, 'plato_id', e.target.value)}
                                        className="w-full border-2 border-gray-100 rounded-xl px-4 py-2.5 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 outline-none transition-all"
                                        required
                                    >
                                        <option value="">Seleccionar plato...</option>
                                        {platos.filter(p => p.esta_activo).map((p) => (
                                            <option key={p.id} value={p.id}>{p.nombre}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="w-full md:w-32">
                                    <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Cantidad</label>
                                    <div 
                                        onClick={() => {
                                            const p = platos.find(x => x.id === parseInt(item.plato_id))
                                            abrirNumpad(index, p ? p.nombre : 'Plato', item.cantidad)
                                        }}
                                        className="w-full border-2 border-gray-100 rounded-xl px-4 py-2 bg-white cursor-pointer hover:border-indigo-500 font-mono font-bold text-gray-700 text-center"
                                    >
                                        {item.cantidad}
                                    </div>
                                </div>
                                {form.items.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => eliminarFila(index)}
                                        className="bg-red-50 text-red-500 p-2.5 rounded-xl hover:bg-red-100 transition-colors"
                                        title="Eliminar plato de la orden"
                                    >
                                        🗑️
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-between items-center bg-indigo-50 p-6 rounded-xl border border-indigo-100 mb-8">
                        <div>
                            <p className="text-xs font-bold text-indigo-400 uppercase">Total Estimado</p>
                            <p className="text-3xl font-black text-indigo-700">
                                {calcularTotalForm().toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                            </p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs font-bold text-indigo-400 uppercase">Items seleccionados</p>
                            <p className="text-xl font-bold text-indigo-600">{form.items.length}</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-4">
                        <button
                            type="button"
                            onClick={agregarFila}
                            className="bg-white border-2 border-indigo-600 text-indigo-600 px-6 py-3 rounded-xl font-bold hover:bg-indigo-50 transition-all flex items-center gap-2"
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
                            className="px-6 py-3 bg-white border-2 border-gray-200 text-gray-600 rounded-xl font-bold hover:bg-gray-50 transition-all"
                        >
                            Cancelar
                        </button>
                    </div>
                </form>
            )}

            {/* Tabla de Órdenes */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Orden ID</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Detalles de la Venta</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Total</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">Fecha y Hora</th>
                            <th className="px-6 py-4 text-right text-xs font-bold text-gray-400 uppercase tracking-wider">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {ordenes.map((orden) => (
                            <tr key={orden.id} className={`transition-colors group ${orden.status === 'cancelled' ? 'opacity-60 bg-gray-50' : 'hover:bg-gray-50'}`}>
                                <td className="px-6 py-4">
                                    <div className="text-sm text-gray-400 font-mono mb-1">#{orden.id}</div>
                                    <div className="flex">
                                        {orden.status === 'pending' && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-yellow-100 text-yellow-800">🟡 Pendiente</span>}
                                        {orden.status === 'paid' && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-green-100 text-green-800">✅ Pagada</span>}
                                        {orden.status === 'cancelled' && <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-800">❌ Cancelada</span>}
                                    </div>
                                </td>
                                <td className="px-6 py-4">                                    <div className="flex flex-wrap gap-2">
                                        {orden.items?.map((item, i) => (
                                            <span key={item.id} className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-medium border ${!item.plato?.esta_activo ? 'bg-gray-100 text-gray-500 border-gray-200' : 'bg-indigo-50 text-indigo-700 border-indigo-100'}`}>
                                                <span className="font-bold">{item.cantidad}x</span> 
                                                {item.plato?.nombre || 'Plato no encontrado'}
                                                <span className="text-xs opacity-60 ml-1">({item.precio_unitario?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })})</span>
                                                {!item.plato?.esta_activo && <span className="text-[10px] uppercase font-black opacity-60">(Desc.)</span>}
                                            </span>
                                        ))}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-sm font-black text-gray-800">
                                        {orden.total?.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500">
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
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-sm font-bold hover:bg-green-100 transition-colors cursor-pointer"
                                            >
                                                Pagar
                                            </button>
                                        )}
                                        {orden.status !== 'cancelled' && (
                                            <button
                                                onClick={() => handleCancelarOrden(orden.id)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-sm font-bold hover:bg-red-100 transition-colors cursor-pointer"
                                            >
                                                Cancelar Orden
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {ordenes.length === 0 && (
                    <div className="text-center py-16">
                        <div className="text-4xl mb-4 text-gray-200">📊</div>
                        <p className="text-gray-400 font-medium">No hay registros de ventas todavía.</p>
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