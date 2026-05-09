import { useState, useEffect, useCallback } from 'react';
import { ordenesService, platosService } from '../services/api';

const useOrdenes = (filterStatus, filterDates, selectedManager = null, selectedGrupo = null) => {
    const [ordenes, setOrdenes] = useState([]);
    const [platos, setPlatos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const cargarDatos = useCallback(async () => {
        setLoading(true);
        try {
            const [ordenesRes, platosRes] = await Promise.all([
                ordenesService.listar(
                    filterStatus || undefined,
                    filterDates.inicio || undefined,
                    filterDates.fin || undefined,
                    selectedManager === '' ? null : selectedManager,
                    selectedGrupo === '' ? null : selectedGrupo
                ),
                platosService.listar(
                    selectedManager === '' ? null : selectedManager,
                    selectedGrupo === '' ? null : selectedGrupo
                )
            ]);
            setOrdenes(ordenesRes.data);
            setPlatos(platosRes.data);
        } catch (error) {
            console.error('Error cargando datos:', error);
        } finally {
            setLoading(false);
        }
    }, [filterStatus, filterDates.inicio, filterDates.fin, selectedManager, selectedGrupo]);

    useEffect(() => {
        cargarDatos();
    }, [cargarDatos]);

    const handlePagarOrden = async (id) => {
        if (!globalThis.window.confirm('¿Confirmar que la orden ha sido pagada?')) return;
        try {
            await ordenesService.pagar(id);
            await cargarDatos();
        } catch (error) {
            console.error('Error al procesar el pago:', error);
            setError(error.response?.data?.detail || 'Error al procesar el pago');
        }
    };

    const handleCancelarOrden = async (id) => {
        if (!globalThis.window.confirm('¿Estás seguro de cancelar esta orden? El stock se devolverá al inventario.')) return;
        try {
            await ordenesService.cancelar(id);
            await cargarDatos();
        } catch (error) {
            console.error('Error al cancelar:', error);
            setError(error.response?.data?.detail || 'Error al cancelar la orden');
        }
    };

    return {
        ordenes,
        platos,
        loading,
        cargarDatos,
        handlePagarOrden,
        handleCancelarOrden,
        error,
        setError
    };
};

export default useOrdenes;
