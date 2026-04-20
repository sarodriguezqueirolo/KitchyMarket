import { useState, useEffect, useCallback } from 'react';
import { productosService } from '../services/api';

const useProductos = () => {
    const [productos, setProductos] = useState([]);
    const [loading, setLoading] = useState(true);

    const cargarProductos = useCallback(async () => {
        setLoading(true);
        try {
            const res = await productosService.listar();
            setProductos(res.data);
        } catch (error) {
            console.error('Error cargando productos:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        cargarProductos();
    }, [cargarProductos]);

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
        handleReactivar
    };
};

export default useProductos;
