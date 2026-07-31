import {
    ChevronDown,
    ChevronRight,
    Edit3,
    Info,
    Layers,
    Lock,
    Mail,
    Monitor,
    Trash2,
    User,
    UserPlus,
    X
} from 'lucide-react';
import { Fragment, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AlertModal from '../components/AlertModal';
import { AnimatedCard, AnimatedHoverRow, AnimatedTableBody } from '../components/AnimatedWrapper';
import { useAuth } from '../context/AuthContext';
import { adminCajerosService, stockGruposService } from '../services/api';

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
    const [error, setError] = useState(null);
    const [grupos, setGrupos] = useState([]);
    const [newGrupoId, setNewGrupoId] = useState('');
    const [showEditModal, setShowEditModal] = useState(false);
    const [cajeroEditando, setCajeroEditando] = useState(null);
    const [editEmail, setEditEmail] = useState('');
    const [editPassword, setEditPassword] = useState('');
    const [editGrupoId, setEditGrupoId] = useState('');
    const [editGrupos, setEditGrupos] = useState([]);
    const [cajeroAEliminar, setCajeroAEliminar] = useState(null);

    useEffect(() => {
        if (!token) {
            navigate('/login');
            return;
        }
        fetchManagers();
    }, [token]);

    const fetchManagers = async () => {
        try {
            const res = await adminCajerosService.resumen();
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
            const res = await adminCajerosService.listarPorManager(managerId);
            setCajerosExpanded(prev => ({ ...prev, [managerId]: res.data }));
        } catch (err) {
            console.error('Error fetching cajeros:', err);
        }
    };

    const getIndicadorColor = (activos, max) => {
        if (max === 0) return 'bg-gray-100 text-gray-400';
        const porcentaje = activos / max;
        if (porcentaje >= 1) return 'bg-red-50 text-red-600 border-red-100';
        if (porcentaje >= 0.75) return 'bg-orange-50 text-orange-600 border-orange-100';
        return 'bg-emerald-50 text-emerald-600 border-emerald-100';
    };

    const getIndicadorTexto = (activos, max) => {
        if (max === 0) return 'Sin plan';
        return `${activos} / ${max}`;
    };

    const puedeCrear = (manager) => {
        if (!manager.tiene_plan) return false;
        return manager.cajeros_activos < manager.max_cajeros;
    };

    const abrirModal = async (manager) => {
        setSelectedManager(manager);
        setNewEmail('');
        setNewPassword('');
        setNewGrupoId('');
        try {
            const res = await stockGruposService.listar(manager.manager_id);
            setGrupos(res.data);
        } catch (err) {
            console.error('Error al cargar grupos:', err)
            setGrupos([]);
        }
        setShowModal(true);
    };

    const crearCajero = async (e) => {
        e.preventDefault();
        try {
            await adminCajerosService.crear({
                email: newEmail,
                password: newPassword,
                manager_id: selectedManager.manager_id,
                grupo_id: newGrupoId || null
            });
            setShowModal(false);
            fetchManagers();
        } catch (err) {
            setError(err.response?.data?.detail || 'Error al crear cajero');
        }
    };

    const abrirEditModal = async (cajero, managerId) => {
        setCajeroEditando({ ...cajero, managerId });
        setEditEmail(cajero.email);
        setEditPassword('');
        setEditGrupoId(cajero.grupo?.id || '');
        try {
            const res = await stockGruposService.listar(managerId);
            setEditGrupos(res.data);
        } catch (err) {
            console.error('Error al cargar grupos para editar:', err)
            setEditGrupos([]);
        }
        setShowEditModal(true);
    };

    const editarCajero = async (e) => {
        e.preventDefault();
        const payload = {};
        if (editEmail !== cajeroEditando.email) payload.email = editEmail;
        if (editPassword) payload.password = editPassword;
        if (editGrupoId !== String(cajeroEditando.grupo?.id || '')) {
            payload.grupo_id = editGrupoId ? Number(editGrupoId) : 0;
        }
        try {
            await adminCajerosService.editarCajero(cajeroEditando.managerId, cajeroEditando.id, payload);
            setShowEditModal(false);
            const res = await adminCajerosService.listarPorManager(cajeroEditando.managerId);
            setCajerosExpanded(prev => ({ ...prev, [cajeroEditando.managerId]: res.data }));
        } catch (err) {
            setError(err.response?.data?.detail || 'Error al editar cajero');
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500 font-medium italic">Cargando gestión de cajeros...</div>;

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-3">
                        <Monitor className="text-emerald-600" size={36} />
                        Cajeros (Global)
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">Control administrativo de terminales por manager</p>
                </div>
            </div>

            {/* Managers Table */}
            <AnimatedCard className="overflow-hidden border border-gray-100 dark:border-gray-700 shadow-sm bg-white dark:bg-gray-800 rounded-4xl">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
                                <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                    <div className="flex items-center gap-2"><User size={12} /> Manager / Propietario</div>
                                </th>
                                <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                    <div className="flex items-center gap-2"><Layers size={12} /> Plan</div>
                                </th>
                                <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                    <div className="flex items-center gap-2"><Monitor size={12} /> Capacidad</div>
                                </th>
                                <th className="px-8 py-5 text-right text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                    Acciones
                                </th>
                            </tr>
                        </thead>
                        <AnimatedTableBody>
                            {[...managers].sort((a, b) => a.manager_id - b.manager_id).map((manager) => (
                                <Fragment key={manager.manager_id}>
                                    <AnimatedHoverRow className="group border-b border-gray-50 dark:border-gray-700/50 last:border-none">
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-3">
                                                <button
                                                    onClick={() => fetchCajeros(manager.manager_id)}
                                                    className="p-1 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-400 hover:text-emerald-600 transition-colors"
                                                >
                                                    {cajerosExpanded[manager.manager_id] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                                </button>
                                                <span className="font-black text-gray-900 dark:text-gray-100">{manager.manager_email}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-600 border border-indigo-100">
                                                {manager.plan_nombre || 'Sin plan'}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className={`inline-flex items-center px-3 py-1 rounded-xl text-[10px] font-black border ${getIndicadorColor(manager.cajeros_activos, manager.max_cajeros)}`}>
                                                {getIndicadorTexto(manager.cajeros_activos, manager.max_cajeros)}
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-right">
                                            <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => abrirModal(manager)}
                                                    disabled={!puedeCrear(manager)}
                                                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black transition-all ${puedeCrear(manager)
                                                        ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white'
                                                        : 'bg-gray-50 text-gray-300 cursor-not-allowed'
                                                        }`}
                                                >
                                                    <UserPlus size={14} />
                                                    NUEVO CAJERO
                                                </button>
                                            </div>
                                        </td>
                                    </AnimatedHoverRow>

                                    {cajerosExpanded[manager.manager_id] && (
                                        <AnimatedHoverRow className="bg-gray-50/30 dark:bg-gray-800/20 border-b border-gray-50 dark:border-gray-700/30">
                                            <td colSpan={4} className="px-8 py-4">
                                                <div className="pl-12 space-y-3">
                                                    {cajerosExpanded[manager.manager_id].length === 0 ? (
                                                        <div className="flex items-center gap-2 text-gray-400 text-xs italic py-2">
                                                            <Info size={14} />
                                                            No hay cajeros asignados a este manager
                                                        </div>
                                                    ) : (
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                            {cajerosExpanded[manager.manager_id].map((cajero) => (
                                                                <div key={cajero.id} className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
                                                                    <div className="flex items-center gap-3">
                                                                        <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center text-emerald-600">
                                                                            <Monitor size={16} />
                                                                        </div>
                                                                        <div>
                                                                            <p className="text-sm font-bold text-gray-700 dark:text-gray-300">{cajero.email}</p>
                                                                            <p className="text-[9px] font-black text-gray-400 uppercase">
                                                                                {cajero.grupo ? cajero.grupo.nombre : '⚠ Sin grupo asignado'}
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                    <div className="flex items-center gap-2">
                                                                        <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase ${cajero.esta_activo ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                                                                            {cajero.esta_activo ? 'Activo' : 'Inactivo'}
                                                                        </span>
                                                                        <button
                                                                            onClick={() => abrirEditModal(cajero, manager.manager_id)}
                                                                            className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-600 hover:text-white transition-all"
                                                                            title="Editar"
                                                                        >
                                                                            <Edit3 size={14} />
                                                                        </button>
                                                                        <button
                                                                            onClick={() => setCajeroAEliminar({ ...cajero, managerId: manager.manager_id })}
                                                                            className="p-1.5 bg-red-50 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-all"
                                                                            title="Eliminar"
                                                                        >
                                                                            <Trash2 size={14} />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                        </AnimatedHoverRow>
                                    )}
                                </Fragment>
                            ))}
                        </AnimatedTableBody>
                    </table>
                </div>
            </AnimatedCard>

            {showModal && (
                <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
                    <AnimatedCard className="bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] w-full max-w-md shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-5">
                            <Monitor size={100} className="text-emerald-600" />
                        </div>

                        <div className="flex justify-between items-center mb-8 relative z-10">
                            <div>
                                <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-2">
                                    <UserPlus className="text-emerald-600" />
                                    Nuevo Cajero
                                </h2>
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Asignado a: {selectedManager?.manager_email}</p>
                            </div>
                            <button onClick={() => setShowModal(false)} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={crearCajero} className="space-y-6 relative z-10">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                    <Mail size={10} /> Email del Terminal
                                </label>
                                <input
                                    type="email"
                                    value={newEmail}
                                    onChange={(e) => setNewEmail(e.target.value)}
                                    className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-emerald-500 focus:bg-white outline-none transition-all shadow-sm"
                                    placeholder="cajero@negocio.com"
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                    <Lock size={10} /> Contraseña
                                </label>
                                <input
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-emerald-500 focus:bg-white outline-none transition-all shadow-sm"
                                    placeholder="••••••••"
                                    minLength={4}
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                    <Monitor size={10} /> Grupo asignado
                                </label>
                                <select
                                    value={newGrupoId}
                                    onChange={(e) => setNewGrupoId(e.target.value)}
                                    className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-emerald-500 focus:bg-white outline-none transition-all shadow-sm"
                                >
                                    <option value="">Sin grupo asignado</option>
                                    {grupos.map(g => (
                                        <option key={g.id} value={g.id}>{g.nombre}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="pt-4 flex gap-3">
                                <button
                                    type="submit"
                                    className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl font-black shadow-lg shadow-emerald-100 dark:shadow-none hover:bg-emerald-700 transition-all active:scale-[0.98]"
                                >
                                    CREAR TERMINAL
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-6 py-4 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-2xl font-bold hover:bg-gray-200 transition-all"
                                >
                                    SALIR
                                </button>
                            </div>
                        </form>
                    </AnimatedCard>
                </div>
            )}

            {showEditModal && (
                <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
                    <AnimatedCard className="bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] w-full max-w-md shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-5">
                            <Monitor size={100} className="text-blue-600" />
                        </div>

                        <div className="flex justify-between items-center mb-8 relative z-10">
                            <div>
                                <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-2">
                                    <Edit3 className="text-blue-600" />
                                    Editar Cajero
                                </h2>
                            </div>
                            <button onClick={() => setShowEditModal(false)} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={editarCajero} className="space-y-6 relative z-10">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                    <Mail size={10} /> Email del Terminal
                                </label>
                                <input
                                    type="email"
                                    value={editEmail}
                                    onChange={(e) => setEditEmail(e.target.value)}
                                    className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:bg-white outline-none transition-all shadow-sm"
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                    <Lock size={10} /> Contraseña
                                </label>
                                <input
                                    type="password"
                                    value={editPassword}
                                    onChange={(e) => setEditPassword(e.target.value)}
                                    className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:bg-white outline-none transition-all shadow-sm"
                                    placeholder="Dejar vacío para no cambiar"
                                    minLength={4}
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                    <Monitor size={10} /> Grupo asignado
                                </label>
                                <select
                                    value={editGrupoId}
                                    onChange={(e) => setEditGrupoId(e.target.value)}
                                    className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:bg-white outline-none transition-all shadow-sm"
                                >
                                    <option value="">Sin grupo asignado</option>
                                    {editGrupos.map(g => (
                                        <option key={g.id} value={g.id}>{g.nombre}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="pt-4 flex gap-3">
                                <button
                                    type="submit"
                                    className="flex-1 bg-blue-600 text-white py-4 rounded-2xl font-black shadow-lg shadow-blue-100 dark:shadow-none hover:bg-blue-700 transition-all active:scale-[0.98]"
                                >
                                    GUARDAR CAMBIOS
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowEditModal(false)}
                                    className="px-6 py-4 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-2xl font-bold hover:bg-gray-200 transition-all"
                                >
                                    CANCELAR
                                </button>
                            </div>
                        </form>
                    </AnimatedCard>
                </div>
            )}

            <AlertModal
                isOpen={!!cajeroAEliminar}
                onClose={() => setCajeroAEliminar(null)}
                title="Eliminar Cajero"
                message={`¿Estás seguro de eliminar permanentemente al cajero ${cajeroAEliminar?.email}? Esta acción no se puede deshacer.`}
                confirmText="SÍ, ELIMINAR"
                type="error"
                onConfirm={async () => {
                    try {
                        await adminCajerosService.eliminarCajero(cajeroAEliminar.managerId, cajeroAEliminar.id);
                        const res = await adminCajerosService.listarPorManager(cajeroAEliminar.managerId);
                        setCajerosExpanded(prev => ({ ...prev, [cajeroAEliminar.managerId]: res.data }));
                        await fetchManagers();
                    } catch (err) {
                        setError(err.response?.data?.detail || 'Error al eliminar cajero');
                    } finally {
                        setCajeroAEliminar(null);
                    }
                }}
            />

            <AlertModal
                isOpen={!!error}
                onClose={() => setError(null)}
                title="Error en Cajeros"
                message={error}
                type="error"
            />
        </div>
    );
}