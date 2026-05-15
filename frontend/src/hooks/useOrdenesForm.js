import { useState } from 'react';
import { ordenesService } from '../services/api';

const useOrdenesForm = (platos, cargarDatos) => {
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({
        items: [{ plato_id: '', cantidad: 1 }]
    });
    const [error, setError] = useState(null);

    const resetForm = () => {
        setForm({ items: [{ plato_id: '', cantidad: 1 }] });
        setShowForm(false);
        setError(null);
    };

    const agregarFila = () => {
        setForm({
            ...form,
            items: [...form.items, { plato_id: '', cantidad: 1 }]
        });
    };

    const eliminarFila = (index) => {
        if (form.items.length === 1) return; // No dejar el formulario vacío
        const nuevosItems = form.items.filter((_, i) => i !== index);
        setForm({ ...form, items: nuevosItems });
    };

    const actualizarItem = (index, campo, valor) => {
        const nuevosItems = [...form.items];
        nuevosItems[index][campo] = valor;
        setForm({ ...form, items: nuevosItems });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        try {
            // Limpiar y formatear items
            const payload = {
                items: form.items.map(item => ({
                    plato_id: Number.parseInt(item.plato_id),
                    cantidad: Number.parseInt(item.cantidad)
                }))
            };

            // Validación básica en frontend
            if (payload.items.some(item => Number.isNaN(item.plato_id))) {
                setError('Por favor selecciona un plato para todos los items.');
                return;
            }

            await ordenesService.crear(payload);
            await cargarDatos();
            resetForm();
            globalThis.dispatchEvent(new CustomEvent('tutorial-action', { detail: { action: 'order-created' } }));
        } catch (error) {
            setError(error.response?.data?.detail || 'Error al procesar la orden');
        }
    };

    const calcularTotalForm = () => {
        return form.items.reduce((total, item) => {
            const plato = platos.find(p => p.id === Number.parseInt(item.plato_id));
            return total + (item.cantidad * (plato?.precio_venta || 0));
        }, 0);
    };

    return {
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
    };
};

export default useOrdenesForm;
