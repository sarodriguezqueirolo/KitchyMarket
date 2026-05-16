import { useState } from 'react';
import { productosService } from '../services/api';

const useProductoForm = (cargarProductos) => {
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({
        nombre: '',
        unidad: '',
        unidad_preferida: '',
        cantidad: 0,
        reposicion: 0,
        costo_unitario: 0,
        grupo_id: null
    });
    const [error, setError] = useState(null);
    const [showZeroStockModal, setShowZeroStockModal] = useState(false);
    const [showZeroCostModal, setShowZeroCostModal] = useState(false);

    const resetForm = () => {
        setForm({
            nombre: '',
            unidad: '',
            unidad_preferida: '',
            cantidad: 0,
            reposicion: 0,
            costo_unitario: 0,
            grupo_id: null
        });
        setEditingId(null);
        setShowForm(false);
        setError(null);
        setShowZeroStockModal(false);
        setShowZeroCostModal(false);
    };

    const ejecutarGuardado = async () => {
        try {
            if (editingId) {
                await productosService.actualizar(editingId, form);
            } else {
                await productosService.crear(form);
            }
            await cargarProductos();
            resetForm();
            globalThis.dispatchEvent(new CustomEvent('tutorial-action', { detail: { action: 'product-created' } }));
        } catch (error) {
            console.error('Error al guardar el producto:', error);
            setError(error.response?.data?.detail?.[0]?.msg || error.response?.data?.detail || 'Error al guardar el producto');
        }
    };

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();

        // Validación cliente
        if (!editingId) {
            if (form.cantidad <= 0) {
                setShowZeroStockModal(true);
                return;
            }
            if (form.costo_unitario <= 0) {
                setShowZeroCostModal(true);
                return;
            }
        }

        await ejecutarGuardado();
    };

    const handleEditar = (producto) => {
        setForm({
            nombre: producto.nombre,
            unidad: producto.unidad,
            unidad_preferida: producto.unidad_preferida || '',
            cantidad: producto.cantidad,
            reposicion: producto.reposicion,
            costo_unitario: producto.costo_unitario || 0,
            grupo_id: producto.grupo_id ?? null
        });
        setEditingId(producto.id);
        setShowForm(true);
    };

    return {
        form,
        setForm,
        showForm,
        setShowForm,
        editingId,
        error,
        handleSubmit,
        handleEditar,
        resetForm,
        showZeroStockModal,
        setShowZeroStockModal,
        showZeroCostModal,
        setShowZeroCostModal,
        ejecutarGuardado
    };
};

export default useProductoForm;
