import {
    AlertTriangle,
    ArrowUpRight,
    BookOpen,
    ChevronRight,
    Circle,
    CircleCheck,
    DollarSign,
    Package,
    Sparkles,
    TrendingUp,
    Users
} from 'lucide-react';
import PropTypes from 'prop-types';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Area,
    Bar,
    CartesianGrid,
    ComposedChart,
    Legend,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from 'recharts';
import { AnimatedCard, AnimatedList, AnimatedTableBody, AnimatedTableRow } from '../components/AnimatedWrapper';
import DateRangeFilter from '../components/DateRangeFilter';
import { useAuth } from '../context/AuthContext';
import { useTutorial } from '../context/TutorialContext';
import { adminService, onboardingService, ordenesService } from '../services/api';

const StatCard = ({ title, value, icon: Icon, colorClass, subtitle }) => (
    <AnimatedCard className="p-8 flex items-center gap-6 relative overflow-hidden group">
        <div className={`p-5 rounded-4xl transition-transform group-hover:scale-110 duration-500 ${colorClass}`}>
            <Icon size={28} />
        </div>
        <div className="space-y-1">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{title}</p>
            <p className="text-3xl font-black text-gray-900 dark:text-gray-100 tracking-tight">{value}</p>
            {subtitle && <p className="text-[10px] text-gray-400 font-bold">{subtitle}</p>}
        </div>
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
            <Icon size={80} />
        </div>
    </AnimatedCard>
);

StatCard.propTypes = {
    title: PropTypes.string.isRequired,
    value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    icon: PropTypes.elementType.isRequired,
    colorClass: PropTypes.string.isRequired,
    subtitle: PropTypes.string
};

const Dashboard = () => {
    const today = new Date().toISOString().split('T')[0];
    const lastWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const [dates, setDates] = useState({
        inicio: lastWeek,
        fin: today
    });

    const [appliedDates, setAppliedDates] = useState({
        inicio: lastWeek, fin: today
    });
    const [data, setData] = useState({
        datos_grafico: [],
        resumen_platos: [],
        platos_disponibles: []
    });

    const { user } = useAuth();
    const { startTutorial } = useTutorial();
    const [managers, setManagers] = useState([]);
    const [selectedManager, setSelectedManager] = useState('');
    const [onboarding, setOnboarding] = useState(null);

    useEffect(() => {
        if (user?.rol === 'manager') {
            onboardingService.estado()
                .then(res => setOnboarding(res.data))
                .catch(err => { console.error('Error al cargar onboarding:', err) });
        }
    }, [user?.rol]);

    useEffect(() => {
        if (user?.rol === 'admin') {
            adminService.listarArbol().then(res => {
                setManagers(res.data.filter(m => m.id !== null));
            });
        }
    }, [user]);

    const fetchData = useCallback(async () => {
        try {
            const response = await ordenesService.reportes(
                appliedDates.inicio,
                appliedDates.fin,
                selectedManager === '' ? null : selectedManager
            );
            setData(response.data);
        } catch (err) {
            console.error(err);
        }
    }, [appliedDates, selectedManager]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleDateChange = (campo, valor) => {
        setDates(prev => ({ ...prev, [campo]: valor }));
    };

    const handleGenerarReporte = () => {
        setAppliedDates(dates);
    };

    // Cálculos derivados (memoizados para optimizar rendimiento)
    const totalIngresos = useMemo(() =>
        data.resumen_platos.reduce((acc, curr) => acc + curr.ingresos, 0),
        [data.resumen_platos]);

    const totalUnidades = useMemo(() =>
        data.resumen_platos.reduce((acc, curr) => acc + curr.unidades, 0),
        [data.resumen_platos]);

    const colors = [
        '#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6',
        '#8b5cf6', '#f43f5e', '#06b6d4', '#84cc16'
    ];

    return (
        <div className="max-w-7xl mx-auto space-y-10">
            {/* Header & Filters */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                <div>
                    <h1 className="text-5xl font-black text-gray-900 dark:text-gray-100 tracking-tighter flex items-center gap-4">
                        <TrendingUp className="text-blue-600" size={48} />
                        Resumen
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium text-lg">Análisis de rendimiento y ventas en tiempo real</p>
                </div>

                <div id="dashboard-filters" className="flex flex-wrap items-center gap-4">
                    {user?.rol === 'admin' && (
                        <div className="flex items-center gap-3 bg-white dark:bg-gray-800 p-2 px-5 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
                            <Users size={20} className="text-gray-400" />
                            <select
                                value={selectedManager}
                                onChange={(e) => setSelectedManager(e.target.value)}
                                className="bg-transparent border-none text-sm font-bold text-gray-700 dark:text-gray-300 outline-none cursor-pointer min-w-37.5"
                            >
                                <option value="">Todos los managers</option>
                                {managers.map(m => (
                                    <option key={m.id} value={m.id}>{m.email}</option>
                                ))}
                            </select>
                        </div>
                    )}
                    <DateRangeFilter
                        inicio={dates.inicio}
                        fin={dates.fin}
                        onChange={handleDateChange}
                        onGenerar={handleGenerarReporte}
                        variant="white"
                        showButton={true}
                    />
                </div>
            </div>

            {user?.rol === 'manager' && (!user.plan || user.plan?.estado === 'past_due') && (
                <div className="p-5 bg-yellow-50 dark:bg-yellow-900/20 rounded-3xl border border-yellow-200 dark:border-yellow-700/50 flex items-center gap-4">
                    <div className="p-3 bg-yellow-100 dark:bg-yellow-800/30 rounded-2xl shrink-0">
                        <AlertTriangle size={24} className="text-yellow-600 dark:text-yellow-400" />
                    </div>
                    <div className="flex-1">
                        <p className="font-black text-yellow-800 dark:text-yellow-300">
                            {!user.plan
                                ? 'No tienes un plan activo. Contrata una suscripción para seguir usando el sistema.'
                                : 'Tu pago está pendiente. Regulariza tu situación para evitar la suspensión del servicio.'}
                        </p>
                    </div>
                    <Link
                        to="/suscripciones"
                        className="px-5 py-2.5 bg-yellow-400 hover:bg-yellow-500 text-yellow-900 font-black rounded-2xl text-sm transition-all shrink-0"
                    >
                        {!user.plan ? 'Ver planes' : 'Ir a mi plan'}
                    </Link>
                </div>
            )}

            {user?.rol === 'manager' && onboarding && !onboarding.completo && (
                <AnimatedCard className="p-8 bg-gradient-to-br from-indigo-600 via-blue-600 to-blue-500 rounded-[3rem] shadow-xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                        <Sparkles size={140} />
                    </div>
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 relative z-10">
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="p-3 bg-white/15 rounded-2xl">
                                    <Sparkles size={26} className="text-white" />
                                </div>
                                <h2 className="text-2xl font-black text-white tracking-tight">¡Bienvenido a Kitchy!</h2>
                            </div>
                            <p className="text-blue-50 font-medium max-w-xl">
                                Completa los pasos iniciales para empezar a gestionar tu negocio. Te llevará unos minutos.
                            </p>
                            <ul className="space-y-2 text-blue-50 font-bold text-sm">
                                <li className="flex items-center gap-2">
                                    {onboarding.pasos.producto
                                        ? <CircleCheck size={18} strokeWidth={2.5} className="text-white shrink-0" />
                                        : <Circle size={18} strokeWidth={2.5} className="text-white/40 shrink-0" />}
                                    Productos e inventario{' '}
                                    <span className="opacity-60">(crea tu primer producto)</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    {onboarding.pasos.plato
                                        ? <CircleCheck size={18} strokeWidth={2.5} className="text-white shrink-0" />
                                        : <Circle size={18} strokeWidth={2.5} className="text-white/40 shrink-0" />}
                                    Platos y recetas{' '}
                                    <span className="opacity-60">(arma tu primer plato con ingredientes)</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    {onboarding.pasos.orden
                                        ? <CircleCheck size={18} strokeWidth={2.5} className="text-white shrink-0" />
                                        : <Circle size={18} strokeWidth={2.5} className="text-white/40 shrink-0" />}
                                    Órdenes y ventas{' '}
                                    <span className="opacity-60">(registra tu primera venta)</span>
                                </li>
                            </ul>
                        </div>
                        <div className="flex flex-col gap-3 shrink-0">
                            <button
                                onClick={startTutorial}
                                className="px-6 py-3 bg-white text-indigo-700 font-black rounded-2xl text-sm transition-all hover:bg-indigo-50 shadow-lg"
                            >
                                Iniciar guía
                            </button>
                            <Link
                                to="/manual"
                                className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-black rounded-2xl text-sm transition-all flex items-center justify-center gap-2"
                            >
                                <BookOpen size={16} />
                                Leer manual
                            </Link>
                        </div>
                    </div>
                </AnimatedCard>
            )}

            {/* Stats Grid */}
            <AnimatedList className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <StatCard
                    title="Ingresos Brutos"
                    value={totalIngresos.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                    icon={DollarSign}
                    colorClass="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400"
                    subtitle="Recaudación total del periodo"
                />
                <StatCard
                    title="Ventas Realizadas"
                    value={totalUnidades}
                    icon={Package}
                    colorClass="bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                    subtitle="Unidades despachadas"
                />
                <StatCard
                    title="Producto Estrella"
                    value={data.resumen_platos.length > 0 ? [...data.resumen_platos].sort((a, b) => b.ingresos - a.ingresos)[0].plato : "N/A"}
                    icon={TrendingUp}
                    colorClass="bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                    subtitle="Mayor volumen de ingresos"
                />
            </AnimatedList>
            {/* Chart Section */}
            <AnimatedCard className="bg-white dark:bg-gray-800 p-10 rounded-[3rem] shadow-xl border border-gray-100 dark:border-gray-700 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-10 opacity-5">
                    <TrendingUp size={200} className="text-blue-600" />
                </div>

                <div className="flex items-center justify-between mb-10 relative z-10">
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100 tracking-tight">Tendencia de Ventas</h2>
                        <p className="text-gray-500 dark:text-gray-400 font-medium">Ingresos diarios proyectados por plato</p>
                    </div>
                    <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-xl text-blue-600 dark:text-blue-400 font-black text-[10px] uppercase tracking-widest border border-blue-100 dark:border-blue-800/50">
                        <ArrowUpRight size={14} />
                        Histórico Real
                    </div>
                </div>

                <div className="h-112.5 w-full relative z-10 min-w-0">
                    <ResponsiveContainer width="100%" height={450}>
                        <ComposedChart data={data.datos_grafico}>
                            <defs>
                                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis
                                dataKey="dia"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#64748b', fontSize: 11, fontWeight: 700 }}
                                dy={15}
                                textAnchor="end"
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#64748b', fontSize: 11, fontWeight: 700 }}
                                tickFormatter={(value) => `${value}€`}
                            />
                            <Tooltip
                                contentStyle={{
                                    borderRadius: '24px',
                                    border: 'none',
                                    boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.15)',
                                    padding: '20px',
                                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                                    backdropFilter: 'blur(8px)'
                                }}
                                itemStyle={{ fontWeight: 800, fontSize: '12px' }}
                                labelStyle={{ fontWeight: 900, marginBottom: '10px', color: '#1e293b' }}
                            />
                            <Legend
                                verticalAlign="top"
                                align="right"
                                iconType="circle"
                                wrapperStyle={{ paddingBottom: '30px', fontSize: '11px', fontWeight: 700 }}
                            />
                            {data.platos_disponibles.map((plato, idx) => (
                                <Bar
                                    key={plato}
                                    dataKey={plato}
                                    stackId="a"
                                    fill={colors[idx % colors.length]}
                                    radius={idx === data.platos_disponibles.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                                    barSize={32}
                                />
                            ))}
                            <Area
                                type="monotone"
                                dataKey="total"
                                stroke="transparent"
                                fillOpacity={1}
                                fill="url(#colorTotal)"
                            />
                            <Line
                                type="monotone"
                                dataKey="total"
                                stroke="#2563eb"
                                strokeWidth={4}
                                dot={{ fill: '#2563eb', strokeWidth: 3, r: 5, stroke: '#fff' }}
                                activeDot={{ r: 8, strokeWidth: 0 }}
                                name="Recaudación Total"
                            />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            </AnimatedCard>

            {/* Table Section */}
            <AnimatedCard className="bg-white dark:bg-gray-800 rounded-[3rem] shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
                <div className="p-10 border-b border-gray-50 dark:border-gray-700 flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100 tracking-tight">Rendimiento por Plato</h2>
                        <p className="text-gray-500 dark:text-gray-400 font-medium">Análisis detallado del volumen de ventas</p>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-gray-700/50">
                                <th className="px-10 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Plato</th>
                                <th className="px-10 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Unidades</th>
                                <th className="px-10 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest">Ingresos Brutos</th>
                                <th className="px-10 py-6 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Cuota de Mercado</th>
                            </tr>
                        </thead>
                        <AnimatedTableBody className="divide-y divide-gray-50 dark:divide-gray-700/50">
                            {data.resumen_platos.map((plato, idx) => {
                                const cuota = (plato.ingresos / totalIngresos) * 100;
                                return (
                                    <AnimatedTableRow key={plato.plato} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 transition-all group">
                                        <td className="px-10 py-6">
                                            <div className="flex items-center gap-4">
                                                <div
                                                    className="w-3 h-3 rounded-full shadow-sm"
                                                    style={{ backgroundColor: colors[idx % colors.length] }}
                                                />
                                                <span className="font-black text-gray-900 dark:text-gray-100">{plato.plato}</span>
                                            </div>
                                        </td>
                                        <td className="px-10 py-6">
                                            <span className="bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 px-4 py-1.5 rounded-xl text-xs font-black border border-blue-100 dark:border-blue-800/30">
                                                {plato.unidades} <span className="opacity-60 text-[10px]">UDS</span>
                                            </span>
                                        </td>
                                        <td className="px-10 py-6">
                                            <span className="text-gray-900 dark:text-gray-100 font-black text-lg">
                                                {plato.ingresos.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                                            </span>
                                        </td>
                                        <td className="px-10 py-6 text-right">
                                            <div className="flex items-center justify-end gap-3">
                                                <div className="w-24 bg-gray-100 dark:bg-gray-700 rounded-full h-2 overflow-hidden hidden md:block">
                                                    <div
                                                        className="h-full bg-emerald-500 rounded-full transition-all duration-1000"
                                                        style={{ width: `${cuota}%` }}
                                                    />
                                                </div>
                                                <span className="text-emerald-500 font-black text-sm min-w-11.25">
                                                    {cuota.toFixed(1)}%
                                                </span>
                                                <ChevronRight size={18} className="text-gray-300 group-hover:text-emerald-500 group-hover:translate-x-1 transition-all" />
                                            </div>
                                        </td>
                                    </AnimatedTableRow>
                                );
                            })}
                        </AnimatedTableBody>
                    </table>
                </div>
            </AnimatedCard>
        </div>
    );
};

export default Dashboard;
