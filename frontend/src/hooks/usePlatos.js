import { useState, useEffect, useCallback } from 'react';
import { platosService, productosService } from '../services/api';

const usePlatos = () => {
    const [platos, setPlatos] = useState([]);
    const [productos, setProductos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [initialLoadDone, setInitialLoadDone] = useState(false);

    const cargarDatos = useCallback(async (forceRefresh = false) => {
        if (forceRefresh) {
            setLoading(true);
        }
        try {
            const [platosRes, productosRes] = await Promise.all([
                platosService.listar(),
                productosService.listar()
            ]);

            const removidos = JSON.parse(localStorage.getItem('platos_removidos') || '[]');
            const platosFiltrados = platosRes.data.filter(p => !removidos.includes(p.id));

            setPlatos(platosFiltrados);
            setProductos(productosRes.data);
            setInitialLoadDone(true);
        } catch (error) {
            console.error('Error cargando datos:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!initialLoadDone) {
            cargarDatos();
        }
    }, [initialLoadDone, cargarDatos]);

    const handleEliminar = async (id) => {
        if (!confirm('¿Estás seguro de desactivar este plato?')) return;
        try {
            await platosService.eliminar(id);
            setPlatos(prev => prev.map(p =>
                p.id === id ? { ...p, esta_activo: false } : p
            ));
        } catch (error) {
            console.error('Error eliminando plato:', error);
            await cargarDatos(true);
        }
    };

    const handleRemoverDeVista = (id) => {
        if (!confirm('¿Deseas remover este plato de la lista permanentemente? No se borrará de la base de datos, pero no volverá a aparecer en esta vista.')) return;

        const removidos = JSON.parse(localStorage.getItem('platos_removidos') || '[]');
        if (!removidos.includes(id)) {
            removidos.push(id);
            localStorage.setItem('platos_removidos', JSON.stringify(removidos));
        }

        setPlatos(prev => prev.filter(p => p.id !== id));
    };

    const handleReactivar = async (id) => {
        try {
            await platosService.actualizar(id, { esta_activo: true });
            setPlatos(prev => prev.map(p =>
                p.id === id ? { ...p, esta_activo: true } : p
            ));
        } catch (error) {
            console.error('Error reactivando plato:', error);
            await cargarDatos(true);
        }
    };

    const actualizarPlatoLocal = (id, updates) => {
        setPlatos(prev => prev.map(p =>
            p.id === id ? { ...p, ...updates } : p
        ));
    };

    const agregarPlatoLocal = (nuevoPlato) => {
        setPlatos(prev => [nuevoPlato, ...prev]);
    };

    return {
        platos,
        productos,
        loading,
        cargarDatos,
        handleEliminar,
        handleReactivar,
        handleRemoverDeVista,
        actualizarPlatoLocal,
        agregarPlatoLocal
    };
};

export default usePlatos;
