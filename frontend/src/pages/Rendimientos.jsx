import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Edit2, Info, Play, Plus, RefreshCw, Save, Scale, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../components/Modal';
import PremiumSelect from '../components/PremiumSelect';
import { useAuth } from '../context/AuthContext';
import { adminService, productosService, rendimientosService, stockGruposService } from '../services/api';

const Rendimientos = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [rendimientos, setRendimientos] = useState([]);
    const [productos, setProductos] = useState([]);
    const [grupos, setGrupos] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters
    const [managers, setManagers] = useState([]);
    const [selectedManager, setSelectedManager] = useState('');
    const [selectedGrupo, setSelectedGrupo] = useState('');

    // UI States
    const [showModal, setShowModal] = useState(false);
    const [showProcesarModal, setShowProcesarModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [rendimientoAEliminar, setRendimientoAEliminar] = useState(null);
    const [modoReposicion, setModoReposicion] = useState('descartar');
    const [editingRendimiento, setEditingRendimiento] = useState(null);
    const [processingRendimiento, setProcessingRendimiento] = useState(null);
    const [impactoEliminacion, setImpactoEliminacion] = useState(null);
    const [setLoadingImpacto] = useState(false);

    // Form States
    const [form, setForm] = useState({
        producto_id: '',
        nombre_trabajado: '',
        porcentaje_rendimiento: 0.75,
        reposicion_trabajado: 0,
        grupo_id: ''
    });
    const [cantidadBruta, setCantidadBruta] = useState(0);

    useEffect(() => {
        cargarDatos();
    }, [selectedManager, selectedGrupo]);

    useEffect(() => {
        if (user?.rol === 'admin') {
            adminService.listarArbol().then(res => {
                setManagers(res.data.filter(m => m.id !== null));
            });
        }
    }, [user]);

    const cargarDatos = async () => {
        setLoading(true);
        try {
            const params = {
                manager_id: selectedManager || null,
                grupo_id: selectedGrupo || null
            };
            const [rendRes, prodRes, gruposRes] = await Promise.all([
                rendimientosService.listar(params),
                productosService.listar(params.grupo_id, params.manager_id),
                stockGruposService.listar(params.manager_id)
            ]);
            setRendimientos(rendRes.data);
            setProductos(prodRes.data.filter(p => p.esta_activo));
            setGrupos(gruposRes.data);
        } catch (error) {
            console.error("Error cargando datos:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenCreate = () => {
        setEditingRendimiento(null);
        setForm({
            producto_id: '',
            nombre_trabajado: '',
            porcentaje_rendimiento: 0.75,
            reposicion_trabajado: 0,
            grupo_id: ''
        });
        setShowModal(true);
    };

    const handleOpenEdit = (rend) => {
        setEditingRendimiento(rend);
        setForm({
            producto_id: rend.producto_id,
            nombre_trabajado: rend.nombre_trabajado,
            porcentaje_rendimiento: rend.porcentaje_rendimiento,
            reposicion_trabajado: rend.reposicion_trabajado,
            grupo_id: rend.grupo_id || ''
        });
        setShowModal(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            if (editingRendimiento) {
                await rendimientosService.actualizar(editingRendimiento.id, form);
            } else {
                await rendimientosService.crear(form);
            }
            setShowModal(false);
            cargarDatos();
            globalThis.dispatchEvent(new CustomEvent('tutorial-action', { detail: { action: 'yield-created' } }));
        } catch (error) {
            alert(error.response?.data?.detail || "Error al guardar");
        }
    };

    // Función intermedia que comprueba el stock trabajado antes de eliminar
    const handleEliminarClick = async (rend) => {
        setLoadingImpacto(true);
        try {
            const res = await rendimientosService.consultarImpacto(rend.id);
            setImpactoEliminacion(res.data);
        } catch (error) {
            console.error('Error consultando impacto:', error);
            setImpactoEliminacion({ tiene_impacto: false, platos_afectados: [] });
        } finally {
            setLoadingImpacto(false);
        }

        if (rend.stock_trabajado > 0) {
            setRendimientoAEliminar(rend);
            setModoReposicion('descartar');
            setShowDeleteModal(true);
        } else {
            setRendimientoAEliminar(rend);
            setShowDeleteModal(true);
        }
    };

    // Confirmación final desde el modal
    const handleConfirmarEliminacion = async () => {
        if (!rendimientoAEliminar) return;
        await handleEliminar(rendimientoAEliminar.id, modoReposicion);
        setShowDeleteModal(false);
        setRendimientoAEliminar(null);
    };

    // Ejecuta la petición al servidor con el modo seleccionado
    const handleEliminar = async (id, modo = 'descartar') => {
        try {
            await rendimientosService.eliminar(id, modo);
            cargarDatos();
            globalThis.dispatchEvent(new CustomEvent('tutorial-action', { detail: { action: 'yield-deleted' } }));
        } catch (error) {
            console.error("Error al eliminar", error);
            alert(error.response?.data?.detail || "Error al eliminar");
        }
    };

    const handleOpenProcesar = (rend) => {
        setProcessingRendimiento(rend);
        setCantidadBruta(0);
        setShowProcesarModal(true);
    };

    const handleProcesar = async (e) => {
        e.preventDefault();
        try {
            await rendimientosService.procesar(processingRendimiento.id, cantidadBruta);
            setShowProcesarModal(false);
            cargarDatos();
            globalThis.dispatchEvent(new CustomEvent('tutorial-action', { detail: { action: 'yield-processed' } }));
        } catch (error) {
            alert(error.response?.data?.detail || "Error al procesar");
        }
    };

    return (
        <div className="space-y-8 max-w-7xl mx-auto">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-3">
                        <Scale className="text-blue-600" size={36} />
                        Rendimientos
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">
                        Control de merma: de producto bruto a producto trabajado.
                    </p>
                </div>
                {user?.rol !== 'cajero' && (
                    <button
                        id="btn-nuevo-rendimiento"
                        onClick={handleOpenCreate}
                        className="flex items-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-4xl font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 dark:shadow-none active:scale-95"
                    >
                        <Plus size={24} />
                        Nuevo Rendimiento
                    </button>
                )}
            </header>

            <div className="flex flex-wrap items-center gap-4 bg-white dark:bg-gray-800/50 p-4 rounded-3xl border border-gray-100 dark:border-gray-700">
                {user?.rol === 'admin' && (
                    <PremiumSelect
                        value={selectedManager}
                        onChange={setSelectedManager}
                        options={[
                            { value: '', label: 'Todos los managers' },
                            ...managers.map(m => ({ value: m.id, label: m.email }))
                        ]}
                        icon={ArrowRight}
                        placeholder="Manager"
                        className="min-w-50"
                    />
                )}

                <AnimatePresence>
                    {((user?.rol === 'admin' && selectedManager) || user?.rol === 'manager') && (
                        <motion.div
                            initial={{ opacity: 0, x: -20, scale: 0.95 }}
                            animate={{ opacity: 1, x: 0, scale: 1 }}
                            exit={{ opacity: 0, x: -20, scale: 0.95 }}
                            transition={{ duration: 0.3, ease: "easeOut" }}
                        >
                            <PremiumSelect
                                value={selectedGrupo}
                                onChange={setSelectedGrupo}
                                options={[
                                    { value: '', label: 'Todos los negocios' },
                                    ...grupos.map(g => ({ value: g.id, label: g.nombre }))
                                ]}
                                icon={ArrowRight}
                                placeholder="Negocio"
                                className="min-w-50"
                            />
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {loading ? (
                <div className="flex justify-center py-40">
                    <RefreshCw className="animate-spin text-blue-600" size={60} />
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {rendimientos.map((rend, index) => (
                        <motion.div
                            key={rend.id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-white dark:bg-gray-800 p-8 rounded-[2.5rem] shadow-xl shadow-gray-200/50 dark:shadow-none border border-gray-100 dark:border-gray-700 relative overflow-hidden group"
                        >
                            <div className="absolute top-0 right-0 p-8 opacity-5">
                                <Scale size={100} />
                            </div>

                            <div className="flex justify-between items-start mb-6 relative z-10">
                                <div>
                                    <h3 className="text-2xl font-black text-gray-900 dark:text-gray-100 leading-tight">
                                        {rend.nombre_trabajado}
                                    </h3>
                                    <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mt-1">
                                        {rend.producto?.nombre} {rend.grupo && <span className="text-blue-400 opacity-50 ml-1">| {rend.grupo.nombre}</span>}
                                    </p>
                                </div>
                                <div className="bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 px-4 py-2 rounded-2xl text-sm font-black shadow-sm">
                                    {(rend.porcentaje_rendimiento * 100).toFixed(0)}%
                                </div>
                            </div>

                            <div className="bg-gray-50 dark:bg-gray-900/50 p-6 rounded-3xl mb-8 border border-gray-100 dark:border-gray-700/50 relative z-10">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-[10px] uppercase font-black text-gray-400 tracking-widest mb-1">Stock Trabajado</p>
                                        <p className="text-3xl font-black text-gray-900 dark:text-gray-100">
                                            {rend.stock_trabajado} <span className="text-sm font-medium text-gray-400 lowercase">{rend.producto?.unidad}</span>
                                        </p>
                                    </div>
                                    <button
                                        id="btn-procesar-stock"
                                        onClick={() => handleOpenProcesar(rend)}
                                        className="p-4 bg-gray-900 dark:bg-blue-600 text-white rounded-2xl hover:bg-black dark:hover:bg-blue-700 transition-all shadow-lg active:scale-95"
                                        title="Procesar Bruto"
                                    >
                                        <Play size={24} fill="currentColor" />
                                    </button>
                                </div>

                                {rend.stock_trabajado <= rend.reposicion_trabajado && (
                                    <div className="mt-4 flex items-center gap-2 text-orange-500 font-bold text-[10px] uppercase tracking-tighter">
                                        <Info size={14} /> Stock bajo reposición
                                    </div>
                                )}
                            </div>

                            <div className="flex gap-3 relative z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                    id={index === 0 ? "btn-edit-rendimiento" : undefined}
                                    onClick={() => handleOpenEdit(rend)}
                                    className="flex-1 flex justify-center items-center gap-2 py-3 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-2xl font-bold hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
                                >
                                    <Edit2 size={18} /> Editar
                                </button>
                                <button
                                    id={index === 0 ? "btn-delete-rendimiento" : undefined}
                                    onClick={() => handleEliminarClick(rend)}
                                    className="p-3 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-2xl transition-all"
                                >
                                    <Trash2 size={24} />
                                </button>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}

            {rendimientos.length === 0 && !loading && (
                <div className="text-center py-32 bg-white dark:bg-gray-800 rounded-[3rem] border-4 border-dashed border-gray-100 dark:border-gray-700">
                    <div className="w-24 h-24 bg-gray-50 dark:bg-gray-900 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Scale size={48} className="text-gray-200" />
                    </div>
                    <p className="text-gray-400 dark:text-gray-500 font-bold text-xl">No hay rendimientos configurados.</p>
                    <p className="text-gray-400 dark:text-gray-500 mt-2">Crea uno para empezar a controlar la merma.</p>
                </div>
            )}

            {/* Modal de Creación/Edición */}
            <Modal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                title={editingRendimiento ? "Editar Rendimiento" : "Nuevo Rendimiento"}
                maxWidth="max-w-xl"
            >
                <form
                    id="rendimiento-form"
                    onSubmit={handleSave}
                    className="space-y-6"
                >
                    <div className="space-y-2">
                        <label htmlFor="producto_id" className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Producto Bruto</label>
                        <PremiumSelect
                            inputId="producto_id"
                            value={form.producto_id}
                            onChange={(val) => {
                                const prod = productos.find(p => p.id === Number.parseInt(val));
                                setForm({ ...form, producto_id: val, grupo_id: prod?.grupo_id || form.grupo_id });
                            }}
                            options={productos.map(p => ({ value: p.id, label: p.nombre }))}
                            placeholder="Selecciona producto..."
                        />
                    </div>

                    <div className="space-y-2">
                        <label htmlFor='grupo_id' className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Negocio / Grupo de Stock</label>
                        <PremiumSelect
                            inputId="grupo_id"
                            value={form.grupo_id}
                            onChange={(val) => setForm({ ...form, grupo_id: val })}
                            options={[
                                { value: '', label: 'Sin grupo específico' },
                                ...grupos.map(g => ({ value: g.id, label: g.nombre }))
                            ]}
                            placeholder="Selecciona grupo..."
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label htmlFor='nombre_trabajado' className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Nombre Trabajado</label>
                            <input
                                id='nombre_trabajado'
                                type="text"
                                value={form.nombre_trabajado}
                                onChange={(e) => setForm({ ...form, nombre_trabajado: e.target.value })}
                                className="w-full px-5 py-4 rounded-2xl bg-gray-50 dark:bg-gray-700 border-2 border-transparent focus:border-blue-500 outline-none transition-all dark:text-white"
                                placeholder="Ej: Papa pelada"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label htmlFor='porcentaje_rendimiento' className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">% Rendimiento (0-1)</label>
                            <input
                                id='porcentaje_rendimiento'
                                type="number"
                                step="0.01"
                                min="0"
                                max="1"
                                value={form.porcentaje_rendimiento}
                                onChange={(e) => setForm({ ...form, porcentaje_rendimiento: Number.parseFloat(e.target.value) })}
                                className="w-full px-5 py-4 rounded-2xl bg-gray-50 dark:bg-gray-700 border-2 border-transparent focus:border-blue-500 outline-none transition-all dark:text-white"
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label htmlFor='reposicion_trabajado' className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Stock de Reposición (Trabajado)</label>
                        <input
                            id='reposicion_trabajado'
                            type="number"
                            value={form.reposicion_trabajado}
                            onChange={(e) => setForm({ ...form, reposicion_trabajado: Number.parseFloat(e.target.value) })}
                            className="w-full px-5 py-4 rounded-2xl bg-gray-50 dark:bg-gray-700 border-2 border-transparent focus:border-blue-500 outline-none transition-all dark:text-white"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-blue-600 text-white py-5 rounded-4xl font-black shadow-xl shadow-blue-200 dark:shadow-none hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                    >
                        <Save size={20} />
                        {editingRendimiento ? "ACTUALIZAR" : "CREAR RENDIMIENTO"}
                    </button>
                </form>
            </Modal>

            {/* Modal de Procesar */}
            <Modal
                isOpen={showProcesarModal}
                onClose={() => setShowProcesarModal(false)}
                title="Procesar Alimento"
                maxWidth="max-w-md"
                className="z-11000"
            >
                <div className="mb-8 p-6 bg-blue-50 dark:bg-blue-900/20 rounded-3xl border border-blue-100 dark:border-blue-800/30">
                    <div className="flex items-center justify-between mb-4">
                        <div className="text-center flex-1">
                            <p className="text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest">Bruto</p>
                            <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{processingRendimiento?.producto?.nombre}</p>
                        </div>
                        <ArrowRight className="text-blue-400" />
                        <div className="text-center flex-1">
                            <p className="text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest">Trabajado</p>
                            <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{processingRendimiento?.nombre_trabajado}</p>
                        </div>
                    </div>
                    <div className="text-center">
                        <span className="text-xs font-bold text-blue-500">Rendimiento: {(processingRendimiento?.porcentaje_rendimiento * 100).toFixed(0)}%</span>
                    </div>
                </div>

                <form onSubmit={handleProcesar} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Cantidad Bruta a Procesar ({processingRendimiento?.producto?.unidad})</label>
                        <input
                            type="number"
                            step="0.1"
                            value={cantidadBruta}
                            onChange={(e) => setCantidadBruta(Number.parseFloat(e.target.value))}
                            className="w-full px-6 py-6 text-3xl font-black text-center rounded-4xl bg-gray-50 dark:bg-gray-700 border-2 border-transparent focus:border-blue-500 outline-none transition-all dark:text-white"
                            autoFocus
                            required
                        />
                    </div>

                    <div className="bg-gray-900 text-white p-6 rounded-4xl text-center">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Resultado Estimado</p>
                        <p className="text-2xl font-black">
                            {(cantidadBruta * (processingRendimiento?.porcentaje_rendimiento || 0)).toFixed(2)} {processingRendimiento?.producto?.unidad}
                        </p>
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-blue-600 text-white py-5 rounded-4xl font-black shadow-xl shadow-blue-200 dark:shadow-none hover:bg-blue-700 transition-all"
                    >
                        CONFIRMAR PROCESO
                    </button>
                </form>
            </Modal>

            {/* Modal de Opciones de Eliminación */}
            <Modal
                isOpen={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                title={
                    <div className="flex items-center gap-3 text-orange-600 dark:text-orange-400">
                        <AlertTriangle size={24} />
                        ¿Qué hacemos con el stock trabajado?
                    </div>
                }
                maxWidth="max-w-lg"
            >
                {rendimientoAEliminar && (
                    <div className="space-y-6">
                        {/* Contenido del modal según impacto */}
                        {impactoEliminacion?.tiene_impacto ? (
                            // BLOQUEADO — hay recetas afectadas
                            <>
                                <div className="bg-orange-50 dark:bg-orange-900/20 p-6 rounded-3xl border border-orange-200 dark:border-orange-800/30 mb-6">
                                    <div className="flex items-center gap-2 text-orange-800 dark:text-orange-300 mb-4">
                                        <AlertTriangle size={20} className="text-orange-600 dark:text-orange-400" />
                                        <h4 className="font-black">No se puede eliminar este rendimiento sin antes eliminar el ingrediente de la receta</h4>
                                    </div>
                                    <ul className="space-y-2 mb-4">
                                        {impactoEliminacion.platos_afectados.map(plato => (
                                            <li key={plato.id} className="flex justify-between items-center text-sm p-3 bg-white/50 dark:bg-gray-800/50 rounded-xl">
                                                <span className="font-bold text-gray-800 dark:text-gray-200">{plato.nombre}</span>
                                                {plato.grupo_nombre && (
                                                    <span className="text-xs font-bold uppercase tracking-tighter text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2 py-1 rounded-lg">
                                                        {plato.grupo_nombre}
                                                    </span>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                    <p className="text-xs font-bold text-orange-700 dark:text-orange-400 uppercase tracking-tighter">
                                        El rendimiento debe salir de la receta para poder eliminarlo. Edita cada receta y elimina o reemplaza el ingrediente que usa este rendimiento. Luego vuelve aquí para eliminarlo.
                                    </p>
                                </div>

                                <div className="flex flex-col gap-3 pt-4">
                                    <button
                                        onClick={() => navigate('/platos')}
                                        className="flex-1 bg-blue-600 text-white py-4 rounded-2xl font-black hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                                    >
                                        Ir a Menú para editar recetas
                                    </button>
                                    <button
                                        onClick={() => {
                                            setShowDeleteModal(false);
                                            setRendimientoAEliminar(null);
                                            setImpactoEliminacion(null);
                                        }}
                                        className="px-6 py-4 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-2xl font-bold hover:bg-gray-200 transition-all"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </>
                        ) : (
                            // LIBRE — no hay recetas afectadas, mostrar opciones de reposición normales
                            <>
                                {rendimientoAEliminar.stock_trabajado > 0 && (
                                    <div className="bg-orange-50 dark:bg-orange-900/20 p-6 rounded-3xl border border-orange-100 dark:border-orange-800/30">
                                        <p className="text-sm font-bold text-orange-800 dark:text-orange-300 mb-2">
                                            El rendimiento <span className="font-black">"{rendimientoAEliminar.nombre_trabajado}"</span> tiene stock acumulado.
                                        </p>
                                        <div className="flex items-end gap-2">
                                            <span className="text-3xl font-black text-orange-600 dark:text-orange-400">
                                                {rendimientoAEliminar.stock_trabajado}
                                            </span>
                                            <span className="text-sm font-bold uppercase text-orange-500 mb-1">
                                                {rendimientoAEliminar.producto?.unidad}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                <div className="space-y-3">
                                    {/* Opción 1: Reconvertir */}
                                    <button
                                        onClick={() => setModoReposicion('reconvertir')}
                                        className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${modoReposicion === 'reconvertir'
                                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                            : 'border-gray-100 dark:border-gray-700 hover:border-blue-300 dark:hover:border-gray-600'
                                            }`}
                                    >
                                        <div className="font-black text-gray-900 dark:text-gray-100 mb-1 flex items-center justify-between">
                                            RECONVERTIR (Recomendado)
                                            {modoReposicion === 'reconvertir' && <div className="w-3 h-3 bg-blue-500 rounded-full" />}
                                        </div>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            Devolver <span className="font-bold">{(rendimientoAEliminar.stock_trabajado / rendimientoAEliminar.porcentaje_rendimiento).toFixed(2)} {rendimientoAEliminar.producto?.unidad}</span> de <span className="font-bold">{rendimientoAEliminar.producto?.nombre}</span> al almacén aplicando la inversa del rendimiento ({(rendimientoAEliminar.porcentaje_rendimiento * 100).toFixed(0)}%).
                                        </p>
                                    </button>

                                    {/* Opción 2: Reponer directo */}
                                    <button
                                        onClick={() => setModoReposicion('reponer')}
                                        className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${modoReposicion === 'reponer'
                                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                            : 'border-gray-100 dark:border-gray-700 hover:border-blue-300 dark:hover:border-gray-600'
                                            }`}
                                    >
                                        <div className="font-black text-gray-900 dark:text-gray-100 mb-1 flex items-center justify-between">
                                            REPONER DIRECTO
                                            {modoReposicion === 'reponer' && <div className="w-3 h-3 bg-blue-500 rounded-full" />}
                                        </div>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            Devolver <span className="font-bold">{rendimientoAEliminar.stock_trabajado} {rendimientoAEliminar.producto?.unidad}</span> directamente al stock de <span className="font-bold">{rendimientoAEliminar.producto?.nombre}</span> sin calcular inversa.
                                        </p>
                                    </button>

                                    {/* Opción 3: Descartar */}
                                    <button
                                        onClick={() => setModoReposicion('descartar')}
                                        className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${modoReposicion === 'descartar'
                                            ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                                            : 'border-gray-100 dark:border-gray-700 hover:border-red-300 dark:hover:border-gray-600'
                                            }`}
                                    >
                                        <div className="font-black text-gray-900 dark:text-gray-100 mb-1 flex items-center justify-between">
                                            DESCARTAR
                                            {modoReposicion === 'descartar' && <div className="w-3 h-3 bg-red-500 rounded-full" />}
                                        </div>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            No reponer nada. El stock trabajado se da por perdido.
                                        </p>
                                    </button>
                                </div>

                                <div className="flex gap-4 pt-4">
                                    <button
                                        onClick={() => setShowDeleteModal(false)}
                                        className="flex-1 px-6 py-4 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-2xl font-bold hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        onClick={handleConfirmarEliminacion}
                                        className="flex-1 px-6 py-4 bg-red-600 text-white rounded-2xl font-black shadow-xl shadow-red-200 dark:shadow-none hover:bg-red-700 transition-all"
                                    >
                                        Confirmar Eliminación
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default Rendimientos;
