import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function ManagerCajeros() {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [cajeros, setCajeros] = useState([]);
    const [resumen, setResumen] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [newEmail, setNewEmail] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [loading, setLoading] = useState(true);

    const api = axios.create({
        baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
        headers: { Authorization: `Bearer ${token}` }
    });

    useEffect(() => {
        if (!token) {
            navigate('/login');
            return;
        }
        fetchData();
    }, [token]);

    const fetchData = async () => {
        try {
            const [cajerosRes, resumenRes] = await Promise.all([
                api.get('/manager/usuarios'),
                api.get('/manager/usuarios/resumen')
            ]);
            setCajeros(cajerosRes.data);
            setResumen(resumenRes.data);
        } catch (err) {
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    };

    const crearCajero = async (e) => {
        e.preventDefault();
        try {
            await api.post('/manager/usuarios', {
                email: newEmail,
                password: newPassword
            });
            setShowModal(false);
            setNewEmail('');
            setNewPassword('');
            fetchData();
        } catch (err) {
            alert(err.response?.data?.detail || 'Error al crear cajero');
        }
    };

    const toggleActivo = async (cajeroId, activo) => {
        try {
            await api.patch(`/manager/usuarios/${cajeroId}`, { esta_activo: activo });
            fetchData();
        } catch (err) {
            console.error('Error toggling activo:', err);
        }
    };

    const getBarraColor = (activos, max) => {
        if (max === 0) return 'bg-gray-300';
        const porcentaje = activos / max;
        if (porcentaje >= 1) return 'bg-red-500';
        if (porcentaje >= 0.75) return 'bg-orange-500';
        return 'bg-green-500';
    };

    const getBarraPorcentaje = (activos, max) => {
        if (max === 0) return 0;
        return Math.min((activos / max) * 100, 100);
    };

    if (loading) return <div className="p-4">Cargando...</div>;

    const cajerosActivos = resumen?.cajeros_activos ?? 0;
    const maxCajeros = resumen?.max_cajeros ?? 0;
    const tienePlan = resumen?.tiene_plan ?? false;
    const puedeCrear = tienePlan && cajerosActivos < maxCajeros;

    return (
        <div className="p-4">
            <div className="mb-4">
                <h1 className="text-2xl font-bold mb-4">Mis Cajeros</h1>
                
                {tienePlan ? (
                    <>
                        <p className="text-lg mb-2">
                            Tienes <span className="font-bold">{cajerosActivos}</span>/<span className="font-bold">{maxCajeros}</span> cajeros activos
                        </p>
                        <div className="w-full bg-gray-200 rounded-full h-4 mb-2">
                            <div
                                className={`h-4 rounded-full ${getBarraColor(cajerosActivos, maxCajeros)}`}
                                style={{ width: `${getBarraPorcentaje(cajerosActivos, maxCajeros)}%` }}
                            />
                        </div>
                        {cajerosActivos >= maxCajeros && (
                            <p className="text-red-600 text-sm">
                                Has alcanzado el límite de tu plan
                            </p>
                        )}
                    </>
                ) : (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-yellow-800">
                        Sin plan asignado. No puedes crear cajeros.
                    </div>
                )}
            </div>

            <div className="flex justify-end items-center mb-4">
                <div className="relative">
                    <button
                        onClick={() => setShowModal(true)}
                        disabled={!puedeCrear}
                        className={`px-4 py-2 rounded ${
                            puedeCrear
                                ? 'bg-blue-600 text-white hover:bg-blue-700'
                                : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                        }`}
                    >
                        Crear Cajero
                    </button>
                    {!puedeCrear && tienePlan && (
                        <div className="absolute right-0 top-full mt-1 w-48 bg-gray-800 text-white text-sm p-2 rounded shadow-lg z-10">
                            Límite de cajeros alcanzado ({maxCajeros}/{maxCajeros})
                        </div>
                    )}
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full bg-white dark:bg-gray-800 rounded-lg">
                    <thead>
                        <tr className="bg-gray-100 dark:bg-gray-700">
                            <th className="px-4 py-2 text-left">Email</th>
                            <th className="px-4 py-2 text-left">Estado</th>
                            <th className="px-4 py-2 text-left">Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {cajeros.length === 0 ? (
                            <tr>
                                <td colSpan={3} className="px-4 py-4 text-center text-gray-500">
                                    No hay cajeros asignados
                                </td>
                            </tr>
                        ) : (
                            cajeros.map((cajero) => (
                                <tr key={cajero.id} className="border-t dark:border-gray-700">
                                    <td className="px-4 py-2">{cajero.email}</td>
                                    <td className="px-4 py-2">
                                        <span className={`px-2 py-1 rounded text-sm ${
                                            cajero.esta_activo
                                                ? 'bg-green-100 text-green-800'
                                                : 'bg-red-100 text-red-800'
                                        }`}>
                                            {cajero.esta_activo ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-2">
                                        <button
                                            onClick={() => toggleActivo(cajero.id, !cajero.esta_activo)}
                                            className="text-blue-600 hover:text-blue-800 text-sm"
                                        >
                                            {cajero.esta_activo ? 'Desactivar' : 'Activar'}
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-96">
                        <h2 className="text-xl font-bold mb-4">Crear Cajero</h2>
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
                                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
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