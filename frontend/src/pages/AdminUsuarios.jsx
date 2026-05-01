import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../services/api';

export default function AdminUsuarios() {
    const { token, user: currentUser } = useAuth();
    const navigate = useNavigate();
    const [usuarios, setUsuarios] = useState([]);
    const [planes, setPlanes] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [newEmail, setNewEmail] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [newPlanId, setNewPlanId] = useState('');
    const [loading, setLoading] = useState(true);
    const [expandedManagers, setExpandedManagers] = useState({});

    useEffect(() => {
        if (!token) {
            navigate('/login');
            return;
        }
        fetchData();
    }, [token]);

    const fetchData = async () => {
        try {
            const [usersRes, planesRes] = await Promise.all([
                adminService.listarArbol(),
                adminService.listarPlanes()
            ]);
            setUsuarios(usersRes.data);
            setPlanes(planesRes.data);
        } catch (err) {
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    };

    const crearManager = async (e) => {
        e.preventDefault();
        try {
            await adminService.crearManager({
                email: newEmail,
                password: newPassword,
                plan_id: newPlanId ? Number.parseInt(newPlanId) : null
            });
            setShowModal(false);
            setNewEmail('');
            setNewPassword('');
            setNewPlanId('');
            fetchData();
        } catch (err) {
            alert(err.response?.data?.detail || 'Error al crear manager');
        }
    };

    const asignarPlan = async (userId, planId) => {
        try {
            await adminService.asignarPlan(userId, Number.parseInt(planId));
            fetchData();
        } catch (err) {
            console.error('Error assigning plan:', err);
        }
    };

    const toggleActivo = async (userId, estaActivo, isManager = false) => {
        try {
            if (estaActivo) {
                await adminService.desactivar(userId);
            } else {
                await adminService.activar(userId);
            }
            fetchData();
        } catch (err) {
            console.error('Error toggling status:', err);
        }
    };

    const toggleExpand = (managerId) => {
        setExpandedManagers(prev => ({
            ...prev,
            [managerId]: !prev[managerId]
        }));
    };

    if (loading) return <div className="p-4">Cargando...</div>;

    return (
        <div className="p-4">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-2xl font-bold">Gestión de Usuarios</h1>
                <button
                    onClick={() => setShowModal(true)}
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                    Crear Manager
                </button>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full bg-white dark:bg-gray-800 rounded-lg">
                    <thead>
                        <tr className="bg-gray-100 dark:bg-gray-700">
                            <th className="px-4 py-2 text-left">Usuario</th>
                            <th className="px-4 py-2 text-left">Rol</th>
                            <th className="px-4 py-2 text-left">Plan</th>
                            <th className="px-4 py-2 text-left">Estado</th>
                        </tr>
                    </thead>
                    <tbody>
                        {usuarios.map((item) => {
                            const manager = item;
                            const isOrphan = manager.orphan;
                            const isExpanded = expandedManagers[manager.id] || false;
                            
                            return (
                                <>
                                    <tr key={manager.id || 'orphan'} className="border-t dark:border-gray-700">
                                        <td className="px-4 py-2">
                                            <div className="flex items-center gap-2">
                                                {manager.cajeros && manager.cajeros.length > 0 && (
                                                    <button
                                                        onClick={() => toggleExpand(manager.id)}
                                                        className="text-gray-500 hover:text-gray-700"
                                                    >
                                                        {isExpanded ? '▼' : '▶'}
                                                    </button>
                                                )}
                                                <span className={manager.rol === 'manager' && !isOrphan ? 'font-bold' : ''}>
                                                    {manager.email}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2 capitalize">
                                            {isOrphan ? 'Sin asignar' : manager.rol}
                                        </td>
                                        <td className="px-4 py-2">
                                            {manager.rol === 'manager' && !isOrphan ? (
                                                <select
                                                    value={manager.plan_id || ''}
                                                    onChange={(e) => asignarPlan(manager.id, e.target.value)}
                                                    className="border rounded px-2 py-1"
                                                >
                                                    <option value="">Sin plan</option>
                                                    {planes.map((plan) => (
                                                        <option key={plan.id} value={plan.id}>
                                                            {plan.nombre} ({plan.max_cajeros} cajeros)
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : '-'}
                                        </td>
                                        <td className="px-4 py-2">
                                            <span className={`px-2 py-1 rounded text-sm mr-2 ${manager.esta_activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                                {manager.esta_activo ? 'Activo' : 'Inactivo'}
                                            </span>
                                            {currentUser && currentUser.id !== manager.id && (
                                                <button
                                                    onClick={() => toggleActivo(manager.id, manager.esta_activo, true)}
                                                    className={`px-2 py-1 rounded text-sm hover:opacity-80 ${
                                                        manager.esta_activo 
                                                            ? 'bg-red-500 text-white' 
                                                            : 'bg-green-500 text-white'
                                                    }`}
                                                >
                                                    {manager.esta_activo ? 'Desactivar' : 'Activar'}
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                    
                                    {isExpanded && manager.cajeros?.map((cajero) => (
                                        <tr 
                                            key={cajero.id} 
                                            className={`border-t dark:border-gray-700 ${manager.esta_activo ? '' : 'opacity-50'}`}
                                        >
                                            <td className="px-4 py-2 pl-8">
                                                └── {cajero.email}
                                            </td>
                                            <td className="px-4 py-2 capitalize pl-8">{cajero.rol}</td>
                                            <td className="px-4 py-2 pl-8">-</td>
                                            <td className="px-4 py-2 pl-8">
                                                <span className={`px-2 py-1 rounded text-sm mr-2 ${cajero.esta_activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                                    {cajero.esta_activo ? 'Activo' : 'Inactivo'}
                                                </span>
                                                <button
                                                    onClick={() => toggleActivo(cajero.id, cajero.esta_activo, false)}
                                                    className={`px-2 py-1 rounded text-sm hover:opacity-80 ${
                                                        cajero.esta_activo 
                                                            ? 'bg-red-500 text-white' 
                                                            : 'bg-green-500 text-white'
                                                    }`}
                                                >
                                                    {cajero.esta_activo ? 'Desactivar' : 'Activar'}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </>
                            );
                        })}
                        
                        {usuarios.length === 0 && (
                            <tr>
                                <td colSpan={4} className="px-4 py-4 text-center text-gray-500">
                                    No hay usuarios registrados
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-96">
                        <h2 className="text-xl font-bold mb-4">Crear Manager</h2>
                        <form onSubmit={crearManager}>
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
                            <div className="mb-4">
                                <label htmlFor="plan" className="block mb-1">Plan Inicial (Opcional)</label>
                                <select
                                    id="plan"
                                    value={newPlanId}
                                    onChange={(e) => setNewPlanId(e.target.value)}
                                    className="w-full border rounded px-3 py-2"
                                >
                                    <option value="">Sin plan</option>
                                    {planes.map(plan => (
                                        <option key={plan.id} value={plan.id}>
                                            {plan.nombre} ({plan.max_cajeros} cajeros)
                                        </option>
                                    ))}
                                </select>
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