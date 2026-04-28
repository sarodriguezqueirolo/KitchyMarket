import { useState, useEffect, useCallback } from 'react';
import { productosService } from '../services/api';

const useProductos = () => {
    const [productos, setProductos] = useState([]);
    const [loading, setLoading] = useState(true);

    const [stockGroups, setStockGroups] = useState([]);
    const [selectedStockGroup, setSelectedStockGroup] = useState('');

    const cargarStockGroups = useCallback(async () => {
        try {
            const res = await productosService.obtenerStockGroups();
            setStockGroups(res.data.stock_groups || []);
        } catch (error) {
            console.error(error);
        }
    }, []);

    const cargarProductos = useCallback(async () => {
        setLoading(true);
        try {
            const res = await productosService.listar(
                selectedStockGroup === '' ? null : selectedStockGroup
            );
            setProductos(res.data);
        } finally {
            setLoading(false);
        }
    }, [selectedStockGroup]);

    useEffect(() => {
        cargarProductos();
    }, [cargarProductos]);

    useEffect(() => {
        cargarStockGroups();
    }, [cargarStockGroups]);

    const handleEliminar = async (id) => {
        if (!confirm('¿Estás seguro de desactivar este producto?')) return;
        try {
            await productosService.eliminar(id);
            await cargarProductos();
        } catch (error) {
            console.error('Error eliminando producto:', error);
        }
    };

    const handleBorradoCompleto = async (id) => {
        if (!confirm('⚠️ ¿ESTÁS SEGURO? Esta acción es irreversible y eliminará el producto de la base de datos permanentemente.')) return;
        try {
            await productosService.eliminarFisico(id);
            await cargarProductos();
        } catch (error) {
            console.error('Error en borrado completo:', error);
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
        handleEliminar,
        handleBorradoCompleto,
        handleReactivar,
        stockGroups,
        selectedStockGroup,
        setSelectedStockGroup
    };
};

export default useProductos;
