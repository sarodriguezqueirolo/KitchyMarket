import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminService, platosService, productosService, rendimientosService, stockGruposService } from '../services/api';

const usePlatos = () => {
    const { user } = useAuth();
    const [platos, setPlatos] = useState([]);
    const [productos, setProductos] = useState([]);
    const [rendimientos, setRendimientos] = useState([]);
    const [stockGrupos, setStockGrupos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [managers, setManagers] = useState([]);
    const [selectedManager, setSelectedManager] = useState('');
    const [selectedGrupo, setSelectedGrupo] = useState('');
    const [loadingManagers, setLoadingManagers] = useState(false);
    const [error, setError] = useState(null);

    const cargarManagers = useCallback(async () => {
        if (user?.rol === 'admin') {
            setLoadingManagers(true);
            try {
                const res = await adminService.listarArbol();
                const managersList = res.data.filter(m => m.id !== null);
                setManagers(managersList);
            } catch (error) {
                console.error("Error fetching managers:", error);
            } finally {
                setLoadingManagers(false);
            }
        }
    }, [user]);

    const cargarDatos = useCallback(async (forceRefresh = false) => {
        if (forceRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }
        try {
            const params = {
                manager_id: selectedManager === '' ? null : selectedManager,
                grupo_id: selectedGrupo === '' ? null : selectedGrupo
            };

            const [platosRes, productosRes, rendimientosRes, gruposRes] = await Promise.all([
                platosService.listar(params.manager_id, params.grupo_id),
                productosService.listar(params.grupo_id, params.manager_id),
                rendimientosService.listar(params),
                stockGruposService.listar(params.manager_id)
            ]);

            const removidos = JSON.parse(localStorage.getItem('platos_removidos') || '[]');
            const platosFiltrados = platosRes.data.filter(p => !removidos.includes(p.id));

            setPlatos(platosFiltrados);
            setProductos(productosRes.data);
            setRendimientos(rendimientosRes.data);
            setStockGrupos(gruposRes.data);
        } catch (error) {
            console.error('Error cargando datos:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [selectedManager, selectedGrupo]);

    useEffect(() => {
        cargarDatos();
    }, [cargarDatos]);

    useEffect(() => {
        cargarManagers();
    }, [cargarManagers]);

    const handleEliminar = async (id) => {
        if (!confirm('¿Estás seguro de desactivar este plato?')) return;
        try {
            await platosService.eliminar(id);
            setPlatos(prev => prev.map(p =>
                p.id === id ? { ...p, esta_activo: false } : p
            ));
        } catch (error) {
            console.error('Error eliminando plato:', error);
            setError(`Error: ${error.response?.data?.detail || error.message}`);
            await cargarDatos(true);
        }
    };

    const handleEliminarFisico = async (id) => {
        if (!confirm('¿Estás seguro de ELIMINAR PERMANENTEMENTE este plato? Esta acción no se puede deshacer.')) return;
        try {
            await platosService.eliminarFisico(id);
            setPlatos(prev => prev.filter(p => p.id !== id));
            const removidos = JSON.parse(localStorage.getItem('platos_removidos') || '[]');
            if (!removidos.includes(id)) {
                removidos.push(id);
                localStorage.setItem('platos_removidos', JSON.stringify(removidos));
            }
        } catch (error) {
            console.error('Error eliminando plato físicamente:', error);
            setError(`Error: ${error.response?.data?.detail || error.message}`);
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
        rendimientos,
        stockGrupos,
        loading,
        refreshing,
        cargarDatos,
        handleEliminar,
        handleReactivar,
        handleRemoverDeVista,
        actualizarPlatoLocal,
        agregarPlatoLocal,
        managers,
        selectedManager,
        setSelectedManager,
        selectedGrupo,
        setSelectedGrupo,
        loadingManagers,
        handleEliminarFisico,
        error,
        setError
    };
};

export default usePlatos;
