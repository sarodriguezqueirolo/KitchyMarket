import {
    AlertTriangle,
    CheckCircle2,
    Info,
    Lock,
    Mail,
    Monitor,
    Power,
    Shield,
    User,
    UserPlus,
    X,
    Edit3,
    Trash2
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AlertModal from '../components/AlertModal';
import { AnimatedCard, AnimatedHoverRow, AnimatedTableBody } from '../components/AnimatedWrapper';
import { useAuth } from '../context/AuthContext';
import { managerService, stockGruposService } from '../services/api';

export default function ManagerCajeros() {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [cajeros, setCajeros] = useState([]);
    const [resumen, setResumen] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [newEmail, setNewEmail] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [grupos, setGrupos] = useState([]);
    const [newGrupoId, setNewGrupoId] = useState('');
    const [showEditModal, setShowEditModal] = useState(false);
    const [cajeroEditando, setCajeroEditando] = useState(null);
    const [editEmail, setEditEmail] = useState('');
    const [editPassword, setEditPassword] = useState('');
    const [editGrupoId, setEditGrupoId] = useState('');
    const [cajeroAEliminar, setCajeroAEliminar] = useState(null);

    useEffect(() => {
        if (!token) {
            navigate('/login');
            return;
        }
        fetchData();
    }, [token]);

    const fetchData = async () => {
        try {
            const [cajerosRes, resumenRes, gruposRes] = await Promise.all([
                managerService.listarCajeros(),
                managerService.getResumen(),
                stockGruposService.listar()
            ]);
            setCajeros(cajerosRes.data);
            setResumen(resumenRes.data);
            setGrupos(gruposRes.data);
        } catch (err) {
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    };

    const crearCajero = async (e) => {
        e.preventDefault();
        try {
            await managerService.crearCajero({
                email: newEmail,
                password: newPassword,
                grupo_id: newGrupoId || null
            });
            setShowModal(false);
            setNewEmail('');
            setNewPassword('');
            setNewGrupoId('');
            fetchData();
        } catch (err) {
            setError(err.response?.data?.detail || 'Error al crear cajero');
        }
    };

    const abrirEditModal = (cajero) => {
        setCajeroEditando(cajero);
        setEditEmail(cajero.email);
        setEditPassword('');
        setEditGrupoId(cajero.grupo?.id ? String(cajero.grupo.id) : '');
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
            await managerService.editarCajero(cajeroEditando.id, payload);
            setShowEditModal(false);
            fetchData();
        } catch (err) {
            setError(err.response?.data?.detail || 'Error al editar cajero');
        }
    };

    const toggleActivo = async (id, estaActivo) => {
        try {
            await managerService.toggleActivo(id, estaActivo);
            fetchData();
        } catch (err) {
            console.error('Error toggling status:', err);
        }
    };

    const getBarraColor = (activos, max) => {
        if (max === 0) return 'bg-gray-100';
        const porcentaje = activos / max;
        if (porcentaje >= 1) return 'bg-red-500';
        if (porcentaje >= 0.75) return 'bg-orange-500';
        return 'bg-blue-600';
    };

    const getBarraPorcentaje = (activos, max) => {
        if (max === 0) return 0;
        return Math.min((activos / max) * 100, 100);
    };

    if (loading) return <div className="p-8 text-center text-gray-500 font-medium italic">Cargando gestión de terminales...</div>;

    const cajerosActivos = resumen?.cajeros_activos ?? 0;
    const maxCajeros = resumen?.max_cajeros ?? 0;
    const tienePlan = resumen?.tiene_plan ?? false;
    const puedeCrear = tienePlan && cajerosActivos < maxCajeros;

    return (
        <div className="max-w-7xl mx-auto space-y-8">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-3">
                        <Monitor className="text-blue-600" size={36} />
                        Terminales de Caja
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">Administra los accesos de tus cajeros</p>
                </div>

                <button
                    id="btn-crear-cajero"
                    onClick={() => setShowModal(true)}
                    disabled={!puedeCrear}
                    className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-black shadow-lg transition-all active:scale-95 ${puedeCrear
                        ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-100 dark:shadow-none'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed border-2 border-dashed border-gray-200'
                        }`}
                >
                    <UserPlus size={20} />
                    CREAR CAJERO
                </button>
            </div>

            {/* Plan Info Card */}
            <AnimatedCard className="bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] border border-gray-100 dark:border-gray-700 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                    <Shield size={120} className="text-blue-600" />
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative z-10">
                    <div className="flex-1 space-y-6">
                        <div className="flex items-center gap-4">
                            <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-blue-600">
                                <Info size={24} />
                            </div>
                            <div>
                                <h2 className="text-xl font-black text-gray-900 dark:text-gray-100 tracking-tight">Capacidad de Terminales</h2>
                                <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">Límite de cajeros activos según tu plan actual</p>
                            </div>
                        </div>

                        {tienePlan ? (
                            <div className="space-y-4">
                                <div className="flex justify-between items-end">
                                    <p className="text-3xl font-black text-gray-900 dark:text-gray-100">
                                        {cajerosActivos} <span className="text-gray-300 text-lg font-bold">/ {maxCajeros}</span>
                                    </p>
                                    <span className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border ${cajerosActivos >= maxCajeros ? 'bg-red-50 text-red-600 border-red-100' : 'bg-blue-50 text-blue-600 border-blue-100'
                                        }`}>
                                        {cajerosActivos >= maxCajeros ? 'Límite alcanzado' : 'Espacio disponible'}
                                    </span>
                                </div>
                                <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all duration-1000 ${getBarraColor(cajerosActivos, maxCajeros)}`}
                                        style={{ width: `${getBarraPorcentaje(cajerosActivos, maxCajeros)}%` }}
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center gap-3 p-6 bg-orange-50 dark:bg-orange-900/20 rounded-2xl border border-orange-100 dark:border-orange-800/30 text-orange-700 dark:text-orange-400">
                                <AlertTriangle size={20} />
                                <p className="font-bold text-sm">Sin plan asignado. Contacta al administrador para habilitar terminales.</p>
                            </div>
                        )}
                    </div>

                    <div className="hidden lg:block w-px h-24 bg-gray-100 dark:bg-gray-700 mx-8" />

                    <div className="flex-shrink-0 bg-gray-50 dark:bg-gray-700/30 p-6 rounded-[2rem] border border-gray-100 dark:border-gray-700">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Estado del Servicio</p>
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center text-emerald-600">
                                <CheckCircle2 size={24} />
                            </div>
                            <div>
                                <p className="text-sm font-black text-gray-900 dark:text-gray-100 uppercase tracking-tight">Sistema Activo</p>
                                <p className="text-[10px] text-gray-400 font-bold uppercase">Sincronizado</p>
                            </div>
                        </div>
                    </div>
                </div>
            </AnimatedCard>

            {/* Terminal List */}
            <AnimatedCard className="overflow-hidden border border-gray-100 dark:border-gray-700 shadow-sm bg-white dark:bg-gray-800 rounded-[2.5rem]">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700">
                                <th className="px-10 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                    <div className="flex items-center gap-2"><Mail size={12} /> Acceso de Terminal</div>
                                </th>
                                <th className="px-10 py-6 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                    <div className="flex items-center gap-2"><Shield size={12} /> Estado Operativo</div>
                                </th>
                                <th className="px-10 py-6 text-right text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                    Control
                                </th>
                            </tr>
                        </thead>
                        <AnimatedTableBody>
                            {cajeros.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="px-10 py-24 text-center">
                                        <Monitor size={48} className="mx-auto text-gray-100 mb-4" />
                                        <p className="text-gray-400 font-black uppercase tracking-widest">No hay terminales activos</p>
                                    </td>
                                </tr>
                            ) : (
                                [...cajeros].sort((a, b) => a.id - b.id).map((cajero) => (
                                    <AnimatedHoverRow key={cajero.id} className={`group border-b border-gray-50 dark:border-gray-700/50 last:border-none ${cajero.esta_activo ? '' : 'opacity-50'}`}>
                                        <td className="px-10 py-8">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-2xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-400 group-hover:bg-blue-600 group-hover:text-white transition-all">
                                                    <User size={20} />
                                                </div>
                                                    <div className="flex flex-col">
                                                    <span className="font-black text-gray-900 dark:text-gray-100">{cajero.email}</span>
                                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-tighter">Terminal ID: #{cajero.id}</span>
                                                    {cajero.grupo && (
                                                        <span className="text-[10px] font-black text-blue-500 uppercase tracking-tighter">
                                                            Grupo: {cajero.grupo.nombre}
                                                        </span>
                                                    )}
                                                    {!cajero.grupo && (
                                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-tighter">
                                                            ⚠ Sin grupo asignado
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-10 py-8">
                                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider ${cajero.esta_activo
                                                ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                                                : 'bg-red-50 text-red-600 border border-red-100'
                                                }`}>
                                                {cajero.esta_activo ? 'Activo / Online' : 'Inactivo / Offline'}
                                            </span>
                                        </td>
                                        <td className="px-10 py-8 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => abrirEditModal(cajero)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[10px] font-black bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-all"
                                                >
                                                    <Edit3 size={14} /> EDITAR
                                                </button>
                                                <button
                                                    onClick={() => toggleActivo(cajero.id, !cajero.esta_activo)}
                                                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                                                        cajero.esta_activo
                                                            ? 'bg-red-50 text-red-500 hover:bg-red-500 hover:text-white'
                                                            : 'bg-emerald-50 text-emerald-500 hover:bg-emerald-500 hover:text-white'
                                                    }`}
                                                >
                                                    <Power size={14} />
                                                    {cajero.esta_activo ? 'Desactivar' : 'Activar'}
                                                </button>
                                                <button
                                                    onClick={() => setCajeroAEliminar(cajero)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[10px] font-black bg-gray-100 text-gray-500 hover:bg-red-500 hover:text-white transition-all"
                                                >
                                                    <Trash2 size={14} /> ELIMINAR
                                                </button>
                                            </div>
                                        </td>
                                    </AnimatedHoverRow>
                                ))
                            )}
                        </AnimatedTableBody>
                    </table>
                </div>
            </AnimatedCard>

            {showModal && (
                <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
                    <AnimatedCard className="bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] w-full max-w-md shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-5">
                            <Monitor size={100} className="text-blue-600" />
                        </div>

                        <div className="flex justify-between items-center mb-8 relative z-10">
                            <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-2">
                                <UserPlus className="text-blue-600" />
                                Nuevo Cajero
                            </h2>
                            <button onClick={() => setShowModal(false)} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={crearCajero} className="space-y-6 relative z-10">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                    <Mail size={10} /> Email de acceso
                                </label>
                                <input
                                    type="email"
                                    value={newEmail}
                                    onChange={(e) => setNewEmail(e.target.value)}
                                    className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:bg-white outline-none transition-all shadow-sm"
                                    placeholder="cajero@mi-negocio.com"
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                    <Lock size={10} /> Contraseña temporal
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
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                    <Monitor size={10} /> Grupo asignado
                                </label>
                                <select
                                    value={newGrupoId}
                                    onChange={(e) => setNewGrupoId(e.target.value)}
                                    className="w-full px-5 py-3 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:bg-white outline-none transition-all shadow-sm"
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
                                    className="flex-1 bg-blue-600 text-white py-4 rounded-2xl font-black shadow-lg shadow-blue-100 dark:shadow-none hover:bg-blue-700 transition-all active:scale-[0.98]"
                                >
                                    HABILITAR TERMINAL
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
                            <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-2">
                                <Edit3 className="text-blue-600" />
                                Editar Cajero
                            </h2>
                            <button onClick={() => setShowEditModal(false)} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={editarCajero} className="space-y-6 relative z-10">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 flex items-center gap-1">
                                    <Mail size={10} /> Email de acceso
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
                                    {grupos.map(g => (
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
                        await managerService.eliminarCajero(cajeroAEliminar.id);
                        fetchData();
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
                title="Error de Terminal"
                message={error}
                type="error"
            />
        </div>
    );
}