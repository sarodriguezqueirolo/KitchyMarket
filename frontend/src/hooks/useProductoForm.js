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
        costo_unitario: 0 
    });
    const [error, setError] = useState(null);

    const resetForm = () => {
        setForm({ 
            nombre: '', 
            unidad: '', 
            unidad_preferida: '', 
            cantidad: 0, 
            reposicion: 0, 
            costo_unitario: 0 
        });
        setEditingId(null);
        setShowForm(false);
        setError(null);
    };

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();

        // Validación cliente
        if (!editingId) {
            if (form.cantidad <= 0) {
                alert('El stock inicial debe ser mayor a 0');
                return;
            }
            if (form.costo_unitario <= 0) {
                alert('El costo unitario debe ser mayor a 0');
                return;
            }
        }

        try {
            if (editingId) {
                // Modo Edición: Actualizar producto existente
                await productosService.actualizar(editingId, form);
            } else {
                // Modo Creación: Crear nuevo producto
                await productosService.crear(form);
            }
            // Recargar lista y limpiar formulario
            await cargarProductos();
            resetForm();
        } catch (error) {
            console.error('Error al guardar el producto:', error);
            alert(error.response?.data?.detail?.[0]?.msg || error.response?.data?.detail || 'Error al guardar el producto');
            setError(error.response?.data?.detail?.[0]?.msg || error.response?.data?.detail || 'Error al guardar el producto');
        }
    };

    const handleEditar = (producto) => {
        setForm({
            nombre: producto.nombre,
            unidad: producto.unidad,
            unidad_preferida: producto.unidad_preferida || '',
            cantidad: producto.cantidad,
            reposicion: producto.reposicion,
            costo_unitario: producto.costo_unitario || 0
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
        resetForm
    };
};

export default useProductoForm;
