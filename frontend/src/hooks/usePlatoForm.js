import { useState } from 'react';
import { platosService } from '../services/api';

const usePlatoForm = (productos, cargarDatos, selectedManager = null, stockGrupos = []) => {
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({ nombre: '', precio_venta: 0, grupo_id: null, ingredientes: [] });
    const [showZeroPriceModal, setShowZeroPriceModal] = useState(false);
    const [error, setError] = useState(null);

    const agregarIngrediente = () => {
        setForm({
            ...form,
            ingredientes: [...form.ingredientes, { producto_id: '', cantidad: 0, unidad_receta: '', rendimiento_id: null }]
        });
    };

    const actualizarIngrediente = (index, campo, valor) => {
        const nuevos = [...form.ingredientes];
        if (campo === 'cantidad') {
            nuevos[index][campo] = Number.parseFloat(valor) || 0;
        } else if (campo === 'producto_id') {
            const pid = Number.parseInt(valor);
            nuevos[index][campo] = pid;
            nuevos[index]['rendimiento_id'] = null; // Reset yield when changing product
            // Auto-completar la unidad con la preferida del producto
            const prod = productos.find(p => p.id === pid);
            if (prod) {
                nuevos[index]['unidad_receta'] = prod.unidad_preferida || prod.unidad || '';
            }
        } else if (campo === 'rendimiento_id') {
            const rid = valor ? Number.parseInt(valor) : null;
            nuevos[index][campo] = rid;
        } else {
            nuevos[index][campo] = valor;
        }
        setForm({ ...form, ingredientes: nuevos });
    };

    const eliminarIngrediente = (index) => {
        const nuevos = form.ingredientes.filter((_, i) => i !== index);
        setForm({ ...form, ingredientes: nuevos });
    };

    const resetForm = () => {
        setForm({ nombre: '', precio_venta: 0, grupo_id: null, ingredientes: [] });
        setEditingId(null);
        setShowForm(false);
        setShowZeroPriceModal(false);
        setError(null);
    };

    const ejecutarGuardado = async () => {
        try {
            let resultado;
            if (editingId) {
                resultado = await platosService.actualizar(editingId, form);
            } else {
                const payload = { ...form };
                if (selectedManager && selectedManager !== '') {
                    payload.created_by_id = Number.parseInt(selectedManager);
                }
                resultado = await platosService.crear(payload);
            }
            resetForm();
            globalThis.dispatchEvent(new CustomEvent('tutorial-action', { detail: { action: 'plato-created' } }));
            await cargarDatos(true);
        } catch (err) {
            console.error('Error al guardar plato:', err);
            console.error('Response data:', JSON.stringify(err.response?.data, null, 2)); // ← añade esto
            setError(err.response?.data?.detail?.[0]?.msg || err.response?.data?.detail || 'Error al guardar el plato');
        }
    };

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();

        // Validación cliente: precio negativo
        if (form.precio_venta < 0) {
            setError('El precio de venta no puede ser negativo');
            return;
        }

        // Si el precio es 0, advertir al usuario
        if (form.precio_venta === 0) {
            setShowZeroPriceModal(true);
            return;
        }

        await ejecutarGuardado();
    };

    const handleEditar = async (id) => {
        try {
            const res = await platosService.obtener(id);
            const plato = res.data;
            setForm({
                nombre: plato.nombre,
                precio_venta: plato.precio_venta || 0,
                grupo_id: plato.grupo_id || null, // ← añadir esta línea
                // Incluir unidad_receta guardada para cada ingrediente
                ingredientes: plato.ingredientes.map(i => ({
                    producto_id: i.producto_id,
                    cantidad: i.cantidad,
                    unidad_receta: i.unidad_receta || i.producto?.unidad_preferida || i.producto?.unidad || '',
                    rendimiento_id: i.rendimiento_id
                }))
            });
            setEditingId(id);
            setShowForm(true);
        } catch (error) {
            console.error('Error al obtener detalles del plato:', error);
        }
    };

    return {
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
        resetForm,
        error
    };
};

export default usePlatoForm;
