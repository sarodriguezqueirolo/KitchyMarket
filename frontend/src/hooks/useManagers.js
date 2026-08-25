import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/api';

/**
 * Hook compartido para cargar la lista de managers (solo admin).
 * Elimina la duplicación entre usePlatos.js y useProductos.js.
 */
const useManagers = () => {
    const { user } = useAuth();
    const [managers, setManagers] = useState([]);
    const [selectedManager, setSelectedManager] = useState('');
    const [loadingManagers, setLoadingManagers] = useState(false);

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

    useEffect(() => {
        cargarManagers();
    }, [cargarManagers]);

    return {
        managers,
        selectedManager,
        setSelectedManager,
        loadingManagers,
    };
};

export default useManagers;
