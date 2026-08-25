import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { productosService, stockGruposService } from '../services/api';
import useManagers from './useManagers';

const useProductos = () => {
    const { user } = useAuth();
    const [productos, setProductos] = useState([]);
    const [loading, setLoading] = useState(true);

    const [stockGroups, setStockGroups] = useState([]);
    const [selectedStockGroup, setSelectedStockGroup] = useState('');

    const { managers, selectedManager, setSelectedManager, loadingManagers } = useManagers();
    const [error, setError] = useState(null);

    const cargarStockGroups = useCallback(async (managerId = null) => {
        try {
            const res = await stockGruposService.listar(managerId);
            setStockGroups(res.data || []);
        } catch (error) {
            console.error(error);
        }
    }, []);

    const cargarProductos = useCallback(async () => {
        setLoading(true);
        try {
            const res = await productosService.listar(
                selectedStockGroup === '' ? null : selectedStockGroup,
                selectedManager === '' ? null : selectedManager
            );
            setProductos(res.data);
        } finally {
            setLoading(false);
        }
    }, [selectedStockGroup, selectedManager]);

    useEffect(() => {
        cargarProductos();
    }, [cargarProductos]);

    useEffect(() => {
        cargarStockGroups();
    }, [cargarStockGroups]);

    useEffect(() => {
        setSelectedStockGroup('');
        if (user?.rol === 'admin') {
            cargarStockGroups(selectedManager === '' ? null : selectedManager);
        }
    }, [selectedManager, user?.rol, cargarStockGroups]);

    const handleEliminar = async (id) => {
        if (!confirm('¿Estás seguro de desactivar este producto?')) return;
        try {
            await productosService.eliminar(id);
            await cargarProductos();
            globalThis.dispatchEvent(new CustomEvent('tutorial-action', { detail: { action: 'product-deleted' } }));
        } catch (error) {
            console.error('Error eliminando producto:', error);
        }
    };

    const handleBorradoCompleto = async (id) => {
        if (!confirm('⚠️ ¿ESTÁS SEGURO? Esta acción es irreversible y eliminará el producto de la base de datos permanentemente.')) return;
        try {
            await productosService.eliminarFisico(id);
            await cargarProductos();
            globalThis.dispatchEvent(new CustomEvent('tutorial-action', { detail: { action: 'product-permanent-deleted' } }));
        } catch (error) {
            console.error('Error en borrado completo:', error);
            setError(error.response?.data?.detail || 'Ocurrió un error al intentar borrar el producto físicamente.');
        }
    };

    const handleReactivar = async (producto) => {
        try {
            await productosService.actualizar(producto.id, { esta_activo: true });
            await cargarProductos();
        } catch (error) {
            console.error('Error reactivando producto:', error);
        }
    };

    return {
        productos,
        loading,
        cargarProductos,
        cargarStockGroups,
        handleEliminar,
        handleBorradoCompleto,
        handleReactivar,
        stockGroups,
        selectedStockGroup,
        setSelectedStockGroup,
        managers,
        selectedManager,
        setSelectedManager,
        loadingManagers,
        error,
        setError
    };
};

export default useProductos;
