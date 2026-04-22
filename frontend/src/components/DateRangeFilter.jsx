import React from 'react';
import { Calendar, Play } from 'lucide-react';
import { useDarkMode } from './ThemeToggle';

const DateRangeFilter = ({ inicio, fin, onChange, onGenerar, variant = 'gray', showButton = false }) => {
    const isDark = useDarkMode();

    const containerClasses = variant === 'white'
        ? `flex items-center gap-3 p-2 rounded-2xl border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'}`
        : `flex items-center gap-3 p-1.5 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-50'}`;

    const inputContainerClasses = variant === 'white'
        ? "flex items-center gap-2 px-3 py-1"
        : "flex items-center gap-2 px-3";

    const inputClasses = variant === 'white'
        ? `text-sm font-semibold focus:outline-none border-none cursor-pointer ${isDark ? 'text-gray-100' : 'text-gray-700'}`
        : `bg-transparent text-xs font-bold focus:outline-none border-none cursor-pointer ${isDark ? 'text-gray-100' : 'text-gray-700'}`;

    const separator = variant === 'white'
        ? <div className={`h-6 w-px ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`} />
        : <span className={`font-bold ${isDark ? 'text-gray-500' : 'text-gray-300'}`}>→</span>;

    const iconSize = variant === 'white' ? 18 : 16;

    const canGenerate = inicio && fin && onGenerar;

    return (
        <div className={containerClasses}>
            <div className={inputContainerClasses}>
                <Calendar size={iconSize} className="text-indigo-500" />
                <input
                    type="date"
                    value={inicio}
                    onChange={(e) => onChange('inicio', e.target.value)}
                    className={inputClasses}
                    placeholder="Inicio"
                />
            </div>
            {separator}
            <div className={inputContainerClasses}>
                <input
                    type="date"
                    value={fin}
                    onChange={(e) => onChange('fin', e.target.value)}
                    className={inputClasses}
                    placeholder="Fin"
                />
            </div>
            {showButton && (
                <button
                    type="button"
                    onClick={onGenerar}
                    disabled={!canGenerate}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold text-sm transition-all ${
                        canGenerate
                            ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm'
                            : 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                    }`}
                >
                    <Play size={14} />
                    Generar
                </button>
            )}
        </div>
    );
};

export default DateRangeFilter;
