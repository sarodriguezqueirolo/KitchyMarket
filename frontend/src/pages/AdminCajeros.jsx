import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function AdminCajeros() {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [managers, setManagers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cajerosExpanded, setCajerosExpanded] = useState({});
    const [showModal, setShowModal] = useState(false);
    const [selectedManager, setSelectedManager] = useState(null);
    const [newEmail, setNewEmail] = useState('');
    const [newPassword, setNewPassword] = useState('');

    const api = axios.create({
        baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
        headers: { Authorization: `Bearer ${token}` }
    });

    useEffect(() => {
        if (!token) {
            navigate('/login');
            return;
        }
        fetchManagers();
    }, [token]);

    const fetchManagers = async () => {
        try {
            const res = await api.get('/admin/cajeros/resumen');
            setManagers(res.data);
        } catch (err) {
            console.error('Error fetching managers:', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchCajeros = async (managerId) => {
        if (cajerosExpanded[managerId]) {
            setCajerosExpanded(prev => ({ ...prev, [managerId]: null }));
            return;
        }
        try {
            const res = await api.get(`/admin/cajeros/managers/${managerId}/cajeros`);
            setCajerosExpanded(prev => ({ ...prev, [managerId]: res.data }));
        } catch (err) {
            console.error('Error fetching cajeros:', err);
        }
    };

    const getIndicadorColor = (activos, max) => {
        if (max === 0) return 'bg-gray-300';
        const porcentaje = activos / max;
        if (porcentaje >= 1) return 'bg-red-500';
        if (porcentaje >= 0.75) return 'bg-orange-500';
        return 'bg-green-500';
    };

    const getIndicadorTexto = (activos, max) => {
        if (max === 0) return 'Sin plan';
        return `${activos} / ${max}`;
    };

    const puedeCrear = (manager) => {
        if (!manager.tiene_plan) return false;
        return manager.cajeros_activos < manager.max_cajeros;
    };

    const abrirModal = (manager) => {
        setSelectedManager(manager);
        setNewEmail('');
        setNewPassword('');
        setShowModal(true);
    };

    const crearCajero = async (e) => {
        e.preventDefault();
        try {
            await api.post('/admin/cajeros', {
                email: newEmail,
                password: newPassword,
                manager_id: selectedManager.manager_id
            });
            setShowModal(false);
            fetchManagers();
        } catch (err) {
            alert(err.response?.data?.detail || 'Error al crear cajero');
        }
    };

    if (loading) return <div className="p-4">Cargando...</div>;

    return (
        <div className="p-4">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-2xl font-bold">Gestión de Cajeros</h1>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full bg-white dark:bg-gray-800 rounded-lg">
                    <thead>
                        <tr className="bg-gray-100 dark:bg-gray-700">
                            <th className="px-4 py-2 text-left">Manager</th>
                            <th className="px-4 py-2 text-left">Plan</th>
                            <th className="px-4 py-2 text-left">Cajeros</th>
                            <th className="px-4 py-2 text-left">Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {managers.map((manager) => (
                            <>
                                <tr key={manager.manager_id} className="border-t dark:border-gray-700">
                                    <td className="px-4 py-3">{manager.manager_email}</td>
                                    <td className="px-4 py-3">
                                        <span className="px-2 py-1 rounded text-sm bg-gray-100 dark:bg-gray-700">
                                            {manager.plan_nombre || 'Sin plan'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <span className={`px-2 py-1 rounded text-sm text-white ${getIndicadorColor(manager.cajeros_activos, manager.max_cajeros)}`}>
                                                {getIndicadorTexto(manager.cajeros_activos, manager.max_cajeros)}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <button
                                            onClick={() => fetchCajeros(manager.manager_id)}
                                            className="text-blue-600 hover:text-blue-800 text-sm mr-3"
                                        >
                                            Ver cajeros
                                        </button>
                                        <button
                                            onClick={() => abrirModal(manager)}
                                            disabled={!puedeCrear(manager)}
                                            className={`text-sm ${puedeCrear(manager) ? 'text-green-600 hover:text-green-800' : 'text-gray-400 cursor-not-allowed'}`}
                                        >
                                            Añadir cajero
                                        </button>
                                    </td>
                                </tr>
                                {cajerosExpanded[manager.manager_id] && (
                                    <tr key={`${manager.manager_id}-expand`} className="bg-gray-50 dark:bg-gray-900">
                                        <td colSpan={4} className="px-4 py-3">
                                            <table className="min-w-full">
                                                <thead>
                                                    <tr className="text-left text-sm text-gray-500">
                                                        <th className="pb-2">Email del cajero</th>
                                                        <th className="pb-2">Estado</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {cajerosExpanded[manager.manager_id].length === 0 ? (
                                                        <tr>
                                                            <td colSpan={2} className="py-2 text-gray-500">
                                                                No hay cajeros asignados
                                                            </td>
                                                        </tr>
                                                    ) : (
                                                        cajerosExpanded[manager.manager_id].map((cajero) => (
                                                            <tr key={cajero.id}>
                                                                <td className="py-2">{cajero.email}</td>
                                                                <td className="py-2">
                                                                    <span className={`px-2 py-1 rounded text-xs ${cajero.esta_activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                                                        {cajero.esta_activo ? 'Activo' : 'Inactivo'}
                                                                    </span>
                                                                </td>
                                                            </tr>
                                                        ))
                                                    )}
                                                </tbody>
                                            </table>
                                        </td>
                                    </tr>
                                )}
                            </>
                        ))}
                        {managers.length === 0 && (
                            <tr>
                                <td colSpan={4} className="px-4 py-4 text-center text-gray-500">
                                    No hay managers registrados
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-96">
                        <h2 className="text-xl font-bold mb-4">
                            Crear Cajero para {selectedManager?.manager_email}
                        </h2>
                        <form onSubmit={crearCajero}>
                            <div className="mb-4">
                                <label htmlFor="email" className="block mb-1">Email</label>
                                <input
                                    id="email"
                                    type="email"
                                    value={newEmail}
                                    onChange={(e) => setNewEmail(e.target.value)}
                                    className="w-full border rounded px-3 py-2"
                                    required
                                />
                            </div>
                            <div className="mb-4">
                                <label htmlFor="password" className="block mb-1">Contraseña</label>
                                <input
                                    id="password"
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    className="w-full border rounded px-3 py-2"
                                    minLength={4}
                                    required
                                />
                            </div>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 border rounded"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                                >
                                    Crear
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}