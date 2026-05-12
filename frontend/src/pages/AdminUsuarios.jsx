import {
    ChevronDown,
    ChevronRight,
    CreditCard,
    Edit3,
    Layers,
    Lock,
    Mail,
    Power,
    Shield,
    Trash2,
    User,
    UserCheck,
    UserPlus,
    Users,
    UserX,
    X
} from 'lucide-react';
import { Fragment, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AlertModal from '../components/AlertModal';
import { AnimatedCard, AnimatedHoverRow, AnimatedTableBody } from '../components/AnimatedWrapper';
import PremiumSelect from '../components/PremiumSelect';
import { useAuth } from '../context/AuthContext';
import { adminCajerosService, adminService } from '../services/api';

const getRolBadgeClass = (rol) => {
    if (rol === 'admin') return 'bg-purple-50 text-purple-600 border border-purple-100';
    if (rol === 'manager') return 'bg-blue-50 text-blue-600 border border-blue-100';
    return 'bg-gray-50 text-gray-500 border border-gray-100';
};

const getActivoBadgeClass = (estaActivo) =>
    estaActivo ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600';

const getToggleButtonClass = (estaActivo) =>
    estaActivo
        ? 'bg-red-50 text-red-500 hover:bg-red-500 hover:text-white'
        : 'bg-emerald-50 text-emerald-500 hover:bg-emerald-500 hover:text-white';

const getCajeroToggleClass = (estaActivo) =>
    estaActivo
        ? 'text-red-400 hover:bg-red-50 hover:text-red-600'
        : 'text-emerald-400 hover:bg-emerald-50 hover:text-emerald-600';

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
    const [error, setError] = useState(null);

    // ── Estado del modal de edición ───────────────────────────────────────────
    const [showEditModal, setShowEditModal] = useState(false);
    const [managerEditando, setManagerEditando] = useState(null);
    const [editEmail, setEditEmail] = useState('');
    const [editPassword, setEditPassword] = useState('');

    // ── Estado del AlertModal de confirmación de eliminación ──────────────────
    const [managerAEliminar, setManagerAEliminar] = useState(null);
    const [cajeroHuerfanoAEliminar, setCajeroHuerfanoAEliminar] = useState(null);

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
            setError(err.response?.data?.detail || 'Error al crear manager');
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

    // Abre el modal de edición precargando el email actual
    const abrirEditModal = (manager) => {
        setManagerEditando(manager);
        setEditEmail(manager.email);
        setEditPassword('');
        setShowEditModal(true);
    };

    // Envía al backend solo los campos que hayan cambiado
    const editarManager = async (e) => {
        e.preventDefault();
        const payload = {};
        if (editEmail !== managerEditando.email) payload.email = editEmail;
        if (editPassword) payload.password = editPassword;

        // Si no cambió nada, cierra el modal sin hacer petición
        if (Object.keys(payload).length === 0) {
            setShowEditModal(false);
            return;
        }

        try {
            await adminService.editarManager(managerEditando.id, payload);
            setShowEditModal(false);
            fetchData();
        } catch (err) {
            setError(err.response?.data?.detail || 'Error al editar manager');
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500 font-medium italic">Cargando gestión de usuarios...</div>;

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-3">
                        <Users className="text-blue-600" size={36} />
                        Usuarios
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">Control de acceso y jerarquía del sistema</p>
                </div>

                <button
                    onClick={() => setShowModal(true)}
                    className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-2xl font-black shadow-lg shadow-blue-200 dark:shadow-none hover:bg-blue-700 transition-all active:scale-95"
                >
                    <UserPlus size={20} />
                    CREAR MANAGER
                </button>
            </div>

            {/* User Tree Table */}
            <AnimatedCard className="overflow-hidden border border-gray-100 dark:border-gray-700 shadow-sm bg-white dark:bg-gray-800 rounded-4xl">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
                                <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                    <div className="flex items-center gap-2"><User size={12} /> Usuario / Email</div>
                                </th>
                                <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                    <div className="flex items-center gap-2"><Shield size={12} /> Rol</div>
                                </th>
                                <th className="px-8 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                    <div className="flex items-center gap-2"><Layers size={12} /> Plan Asignado</div>
                                </th>
                                <th className="px-8 py-5 text-right text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                    Estado y Acciones
                                </th>
                            </tr>
                        </thead>
                        <AnimatedTableBody>
                            {[...usuarios].sort((a, b) => a.id - b.id).map((item) => {
                                const manager = item;
                                const isOrphan = manager.orphan;
                                const isExpanded = expandedManagers[manager.id] || false;
                                const hasCajeros = manager.cajeros && manager.cajeros.length > 0;

                                return (
                                    <Fragment key={manager.id || 'orphan'}>
                                        <AnimatedHoverRow className={`group border-b border-gray-50 dark:border-gray-700/50 last:border-none ${manager.esta_activo ? 'opacity-100' : ''}`}>
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-3">
                                                    {hasCajeros && (
                                                        <button
                                                            onClick={() => toggleExpand(manager.id)}
                                                            className="p-1 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-400 hover:text-blue-600 transition-colors"
                                                        >
                                                            {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                                        </button>
                                                    )}
                                                    {!hasCajeros && <div className="w-6" />}
                                                    <div className="flex flex-col">
                                                        <span className={`font-black text-gray-900 dark:text-gray-100 ${manager.rol === 'manager' && !isOrphan ? 'text-blue-600' : ''}`}>
                                                            {manager.email}
                                                        </span>
                                                        {manager.rol === 'manager' && <span className="text-[9px] font-black text-blue-400 uppercase tracking-tighter">Propietario / Manager</span>}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider ${getRolBadgeClass(manager.rol)}`}>
                                                    {isOrphan ? 'Sin asignar' : manager.rol}
                                                </span>
                                            </td>
                                            <td className="px-8 py-6">
                                                {manager.rol === 'manager' && !isOrphan ? (
                                                    <div className="min-w-[150px]">
                                                        <PremiumSelect
                                                            value={manager.plan_id || ''}
                                                            onChange={(val) => asignarPlan(manager.id, val)}
                                                            options={[
                                                                { value: '', label: 'Sin plan' },
                                                                ...planes.map(plan => ({ value: plan.id, label: `${plan.nombre} (${plan.max_cajeros} terminales)` }))
                                                            ]}
                                                            icon={CreditCard}
                                                            placeholder="Asignar Plan"
                                                        />
                                                    </div>
                                                ) : <span className="text-gray-300">N/A</span>}
                                            </td>
                                            <td className="px-8 py-6 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    {/* Badge de estado */}
                                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase ${getActivoBadgeClass(manager.esta_activo)}`}>
                                                        {manager.esta_activo ? <UserCheck size={10} /> : <UserX size={10} />}
                                                        {manager.esta_activo ? 'Activo' : 'Inactivo'}
                                                    </span>

                                                    {/* Botones de acción — ocultos hasta hover, no disponibles para el admin propio ni para el bloque huérfano */}
                                                    {currentUser && currentUser.id !== manager.id && !isOrphan && (
                                                        <>
                                                            {/* Editar */}
                                                            <button
                                                                onClick={() => abrirEditModal(manager)}
                                                                className="p-2 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                                                                title="Editar"
                                                            >
                                                                <Edit3 size={15} />
                                                            </button>

                                                            {/* Toggle activo/inactivo */}
                                                            <button
                                                                onClick={() => toggleActivo(manager.id, manager.esta_activo, true)}
                                                                className={`p-2 rounded-xl transition-all shadow-sm opacity-0 group-hover:opacity-100 ${getToggleButtonClass(manager.esta_activo)}`}
                                                                title={manager.esta_activo ? 'Desactivar' : 'Activar'}
                                                            >
                                                                <Power size={15} />
                                                            </button>

                                                            {/* Eliminar */}
                                                            <button
                                                                onClick={() => setManagerAEliminar(manager)}
                                                                className="p-2 rounded-xl bg-gray-100 text-gray-400 hover:bg-red-500 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                                                                title="Eliminar"
                                                            >
                                                                <Trash2 size={15} />
                                                            </button>
                                                        </>
                                                    )}

                                                    {/* El admin no puede eliminarse, mostrar solo toggle sin editar/eliminar */}
                                                    {currentUser && currentUser.id === manager.id && (
                                                        <span className="text-[9px] text-gray-300 italic ml-1">Tu cuenta</span>
                                                    )}
                                                </div>
                                            </td>
                                        </AnimatedHoverRow>

                                        {isExpanded && manager.cajeros?.map((cajero) => (
                                            <AnimatedHoverRow
                                                key={cajero.id}
                                                className={`border-b border-gray-50 dark:border-gray-700/30 bg-gray-50/30 dark:bg-gray-800/20 ${!cajero.esta_activo || !manager.esta_activo ? 'opacity-40' : ''}`}
                                            >
                                                <td className="px-8 py-4 pl-16">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-px h-8 bg-gray-200 dark:bg-gray-700 relative -top-4">
                                                            <div className="absolute bottom-0 left-0 w-4 h-px bg-gray-200 dark:bg-gray-700" />
                                                        </div>
                                                        <div className="flex flex-col">
                                                            <span className="font-bold text-gray-600 dark:text-gray-400 text-sm">{cajero.email}</span>
                                                            <span className="text-[9px] font-black text-gray-400 uppercase">Personal de Caja</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-8 py-4">
                                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{cajero.rol}</span>
                                                </td>
                                                <td className="px-8 py-4">
                                                    <span className="text-gray-300 text-xs">-</span>
                                                </td>
                                                <td className="px-8 py-4 text-right">
                                                    <div className="flex items-center justify-end gap-3">
                                                        <button
                                                            onClick={() => toggleActivo(cajero.id, cajero.esta_activo, false)}
                                                            className={`p-1.5 rounded-lg transition-all ${getCajeroToggleClass(cajero.esta_activo)}`}
                                                        >
                                                            <Power size={14} />
                                                        </button>

                                                        {/* Botón eliminar solo para cajeros huérfanos */}
                                                        {isOrphan && (
                                                            <button
                                                                onClick={() => setCajeroHuerfanoAEliminar(cajero)}
                                                                className="p-1.5 rounded-lg bg-red-50 text-red-400 hover:bg-red-500 hover:text-white transition-all"
                                                                title="Eliminar cajero huérfano"
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </AnimatedHoverRow>
                                        ))}
                                    </Fragment>
                                );
                            })}
                        </AnimatedTableBody>
                    </table>
                </div>
                {usuarios.length === 0 && (
                    <div className="text-center py-24">
                        <Users size={48} className="mx-auto text-gray-200 mb-4" />
                        <p className="text-gray-400 font-black uppercase tracking-widest">Sin Usuarios</p>
                    </div>
                )}
            </AnimatedCard>

            {/* ── MODAL CREAR MANAGER ─────────────────────────────────────────────── */}
            {showModal && (
                <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
                    <AnimatedCard className="bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] w-full max-w-md shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-5">
                            <UserPlus size={100} className="text-blue-600" />
                        </div>

                        <div className="flex justify-between items-center mb-8 relative z-10">
                            <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-2">
                                <UserPlus className="text-blue-600" />
                                Nuevo Manager
                            </h2>
                            <button onClick={() => setShowModal(false)} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={crearManager} className="space-y-6 relative z-10">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                    <Mail size={10} /> Email de acceso
                                </label>
                                <input
                                    type="email"
                                    value={newEmail}
                                    onChange={(e) => setNewEmail(e.target.value)}
                                    className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:bg-white outline-none transition-all shadow-sm"
                                    placeholder="ejemplo@correo.com"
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
                                    className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:bg-white outline-none transition-all shadow-sm"
                                    placeholder="••••••••"
                                    minLength={4}
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <PremiumSelect
                                    label="Plan Inicial"
                                    value={newPlanId}
                                    onChange={setNewPlanId}
                                    options={[
                                        { value: '', label: 'Sin plan (Gratis)' },
                                        ...planes.map(plan => ({ value: plan.id, label: `${plan.nombre} (${plan.max_cajeros} cajeros)` }))
                                    ]}
                                    icon={Layers}
                                    placeholder="Seleccionar plan..."
                                />
                            </div>

                            <div className="pt-4 flex gap-3">
                                <button
                                    type="submit"
                                    className="flex-1 bg-blue-600 text-white py-4 rounded-2xl font-black shadow-lg shadow-blue-100 dark:shadow-none hover:bg-blue-700 transition-all active:scale-[0.98]"
                                >
                                    CREAR MANAGER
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

            {/* ── MODAL EDITAR MANAGER ────────────────────────────────────────────── */}
            {showEditModal && managerEditando && (
                <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
                    <AnimatedCard className="bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] w-full max-w-md shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-5">
                            <Edit3 size={100} className="text-blue-600" />
                        </div>

                        <div className="flex justify-between items-start mb-8 relative z-10">
                            <div>
                                <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-2">
                                    <Edit3 className="text-blue-600" size={22} />
                                    Editar Manager
                                </h2>
                                {/* Email actual a modo de subtítulo */}
                                <p className="text-xs text-gray-400 font-medium mt-1 ml-8">{managerEditando.email}</p>
                            </div>
                            <button onClick={() => setShowEditModal(false)} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={editarManager} className="space-y-5 relative z-10">
                            <div className="space-y-2">
                                <label htmlFor="edit-email" className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                    <Mail size={10} /> Nuevo Email
                                </label>
                                <input
                                    id="edit-email"
                                    type="email"
                                    value={editEmail}
                                    onChange={(e) => setEditEmail(e.target.value)}
                                    className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:bg-white outline-none transition-all"
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <label htmlFor="edit-password" className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                    <Lock size={10} /> Nueva Contraseña
                                </label>
                                <input
                                    id="edit-password"
                                    type="password"
                                    value={editPassword}
                                    onChange={(e) => setEditPassword(e.target.value)}
                                    className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:bg-white outline-none transition-all"
                                    placeholder="Dejar vacío para no cambiar"
                                    minLength={4}
                                />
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

            {/* ── ALERTMODAL ERROR GENERAL ────────────────────────────────────────── */}
            <AlertModal
                isOpen={!!error}
                onClose={() => setError(null)}
                title="Error de Gestión"
                message={error}
                type="error"
            />

            {/* ── ALERTMODAL CONFIRMACIÓN ELIMINAR ───────────────────────────────── */}
            <AlertModal
                isOpen={!!managerAEliminar}
                onClose={() => setManagerAEliminar(null)}
                title="Eliminar Manager"
                message={`¿Estás seguro de eliminar permanentemente al manager ${managerAEliminar?.email}? Sus cajeros quedarán sin asignar. Esta acción no se puede deshacer.`}
                confirmText="SÍ, ELIMINAR"
                type="error"
                onConfirm={async () => {
                    try {
                        await adminService.eliminarManager(managerAEliminar.id);
                        fetchData();
                    } catch (err) {
                        setError(err.response?.data?.detail || 'Error al eliminar manager');
                    } finally {
                        setManagerAEliminar(null);
                    }
                }}
            />

            {/* ── ALERTMODAL CONFIRMACIÓN ELIMINAR CAJERO HUÉRFANO ────────────────── */}
            <AlertModal
                isOpen={!!cajeroHuerfanoAEliminar}
                onClose={() => setCajeroHuerfanoAEliminar(null)}
                title="Eliminar Cajero Huérfano"
                message={`¿Estás seguro de eliminar permanentemente al cajero ${cajeroHuerfanoAEliminar?.email}? Este cajero no tiene manager asignado. Esta acción no se puede deshacer.`}
                confirmText="SÍ, ELIMINAR"
                type="error"
                onConfirm={async () => {
                    try {
                        await adminCajerosService.eliminarCajeroDirecto(cajeroHuerfanoAEliminar.id);
                        fetchData();
                    } catch (err) {
                        setError(err.response?.data?.detail || 'Error al eliminar cajero');
                    } finally {
                        setCajeroHuerfanoAEliminar(null);
                    }
                }}
            />
        </div>
    );
}