import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
    ComposedChart,
    Bar,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    Area
} from 'recharts';
import { ordenesService } from '../services/api';
import {
    Calendar,
    TrendingUp,
    Package,
    DollarSign,
    Filter,
    ChevronRight,
    ArrowUpRight
} from 'lucide-react';
import DateRangeFilter from '../components/DateRangeFilter';
import { AnimatedList, AnimatedCard, AnimatedTableBody, AnimatedTableRow, AnimatedHoverWrapper } from '../components/AnimatedWrapper';

const Dashboard = () => {
    const today = new Date().toISOString().split('T')[0];
    const lastWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const [dates, setDates] = useState({
        inicio: lastWeek,
        fin: today
    });
    const [data, setData] = useState({
        datos_grafico: [],
        resumen_platos: [],
        platos_disponibles: []
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [initialLoadDone, setInitialLoadDone] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await ordenesService.reportes(dates.inicio, dates.fin);
            setData(response.data);
            setInitialLoadDone(true);
        } catch (err) {
            console.error("Error fetching report data:", err);
            setError("No se pudieron cargar los datos del reporte.");
        } finally {
            setLoading(false);
        }
    }, [dates]);

    useEffect(() => {
        if (!initialLoadDone) {
            fetchData();
        }
    }, [initialLoadDone, fetchData]);

    const handleDateChange = (campo, valor) => {
        setDates(prev => ({ ...prev, [campo]: valor }));
    };

    const handleGenerarReporte = () => {
        fetchData();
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

    const StatCard = ({ title, value, icon: Icon, colorClass }) => (
        <div className="flex items-center gap-4">
            <div className={`p-4 rounded-2xl ${colorClass}`}>
                <Icon size={24} />
            </div>
            <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{title}</p>
                <p className="text-2xl font-bold text-gray-800 dark:text-gray-100">{value}</p>
            </div>
        </div>
    );

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-8">
            {/* Header & Filters */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tight">Dashboard</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">Visualiza el rendimiento de tus ventas</p>
                </div>

                <DateRangeFilter
                    inicio={dates.inicio}
                    fin={dates.fin}
                    onChange={handleDateChange}
                    onGenerar={handleGenerarReporte}
                    variant="white"
                    showButton={true}
                />
            </div>

            {/* Stats Grid */}
            <AnimatedList className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <AnimatedHoverWrapper className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 transition-all hover:shadow-md">
                    <StatCard
                        title="Ingresos Totales"
                        value={`$${totalIngresos.toLocaleString()}`}
                        icon={DollarSign}
                        colorClass="bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"
                    />
                </AnimatedHoverWrapper>
                <AnimatedHoverWrapper className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 transition-all hover:shadow-md">
                    <StatCard
                        title="Unidades Vendidas"
                        value={totalUnidades}
                        icon={Package}
                        colorClass="bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                    />
                </AnimatedHoverWrapper>
                <AnimatedHoverWrapper className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center gap-4 transition-all hover:shadow-md">
                    <StatCard
                        title="Mejor Plato"
                        value={data.resumen_platos.length > 0 ? data.resumen_platos.sort((a, b) => b.ingresos - a.ingresos)[0].plato : "N/A"}
                        icon={TrendingUp}
                        colorClass="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400"
                    />
                </AnimatedHoverWrapper>
            </AnimatedList>

            {/* Chart Section */}
            <AnimatedHoverWrapper className="bg-white dark:bg-gray-800 p-8 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Tendencia de Ventas</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Ingresos diarios agrupados por plato</p>
                    </div>
                    <div className="flex items-center gap-2 bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1.5 rounded-full text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                        <ArrowUpRight size={14} />
                        VENTAS REALES
                    </div>
                </div>

                <div className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={data.datos_grafico}>
                            <defs>
                                <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1} />
                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                            <XAxis
                                dataKey="dia"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#9ca3af', fontSize: 12, fontWeight: 500 }}
                                dy={10}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: '#9ca3af', fontSize: 12, fontWeight: 500 }}
                            />
                            <Tooltip
                                contentStyle={{
                                    borderRadius: '16px',
                                    border: 'none',
                                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                                    padding: '12px'
                                }}
                            />
                            <Legend
                                verticalAlign="top"
                                align="right"
                                iconType="circle"
                                wrapperStyle={{ paddingBottom: '20px' }}
                            />
                            {data.platos_disponibles.map((plato, idx) => (
                                <Bar
                                    key={plato}
                                    dataKey={plato}
                                    stackId="a"
                                    fill={colors[idx % colors.length]}
                                    radius={idx === data.platos_disponibles.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]}
                                    barSize={40}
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
                                stroke="#6366f1"
                                strokeWidth={3}
                                dot={{ fill: '#6366f1', strokeWidth: 2, r: 4, stroke: '#fff' }}
                                activeDot={{ r: 6, strokeWidth: 0 }}
                                name="Ingreso Total"
                            />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            </AnimatedHoverWrapper>

            {/* Table Section */}
            <AnimatedCard className="bg-white dark:bg-gray-800 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                <div className="p-8 border-b border-gray-50 dark:border-gray-700 flex items-center justify-between">
                    <div>
                        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Resumen por Plato</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Desglose detallado de ventas</p>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-gray-700/50">
                                <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Plato</th>
                                <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Unidades Vendidas</th>
                                <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Ingresos Totales</th>
                                <th className="px-8 py-4 text-xs font-bold text-gray-400 uppercase tracking-widest text-right">Rendimiento</th>
                            </tr>
                        </thead>
                        <AnimatedTableBody className="divide-y divide-gray-50 dark:divide-gray-700">
                            {data.resumen_platos.map((plato, idx) => (
                                <AnimatedTableRow key={idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/50 transition-colors group">
                                    <td className="px-8 py-5">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className="w-2 h-2 rounded-full"
                                                style={{ backgroundColor: colors[idx % colors.length] }}
                                            />
                                            <span className="font-bold text-gray-700 dark:text-gray-300">{plato.plato}</span>
                                        </div>
                                    </td>
                                    <td className="px-8 py-5">
                                        <span className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-3 py-1 rounded-lg text-sm font-bold">
                                            {plato.unidades} uds
                                        </span>
                                    </td>
                                    <td className="px-8 py-5">
                                        <span className="text-gray-900 dark:text-gray-100 font-bold">
                                            ${plato.ingresos.toLocaleString()}
                                        </span>
                                    </td>
                                    <td className="px-8 py-5 text-right">
                                        <div className="flex items-center justify-end gap-1 text-emerald-500 font-bold text-sm">
                                            {((plato.ingresos / totalIngresos) * 100).toFixed(1)}%
                                            <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
                                        </div>
                                    </td>
                                </AnimatedTableRow>
                            ))}
                        </AnimatedTableBody>
                    </table>
                </div>
            </AnimatedCard>
        </div>
    );
};

export default Dashboard;
