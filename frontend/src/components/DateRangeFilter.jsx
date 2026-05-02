import { Calendar, Play } from 'lucide-react';
import { useDarkMode } from './ThemeToggle';

const getClasses = (variant, isDark) => {
    const containerWhite = `flex items-center gap-3 p-2 rounded-2xl border shadow-sm ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100 shadow-sm'
        }`;

    const containerGray = `flex items-center gap-3 p-1.5 rounded-xl ${isDark ? 'bg-gray-800' : 'bg-gray-50'
        }`;

    const inputWhite = `text-sm font-semibold focus:outline-none border-none cursor-pointer ${isDark ? 'text-gray-100' : 'text-gray-700'
        }`;

    const inputGray = `bg-transparent text-xs font-bold focus:outline-none border-none cursor-pointer ${isDark ? 'text-gray-100' : 'text-gray-700'
        }`;

    return {
        container: variant === 'white' ? containerWhite : containerGray,
        inputContainer:
            variant === 'white'
                ? "flex items-center gap-2 px-3 py-1"
                : "flex items-center gap-2 px-3",
        input: variant === 'white' ? inputWhite : inputGray,
    };
};

const DateRangeFilter = ({
    inicio,
    fin,
    onChange,
    onGenerar,
    variant = 'gray',
    showButton = false
}) => {
    const isDark = useDarkMode();
    const classes = getClasses(variant, isDark);

    const separator =
        variant === 'white'
            ? <div className={`h-6 w-px ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`} />
            : <span className={`font-bold ${isDark ? 'text-gray-500' : 'text-gray-300'}`}>→</span>;

    const iconSize = variant === 'white' ? 18 : 16;
    const canGenerate = inicio && fin && onGenerar;

    const buttonClasses = canGenerate
        ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm'
        : 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed';

    return (
        <div className={classes.container}>
            <div className={classes.inputContainer}>
                <Calendar size={iconSize} className="text-indigo-500" />
                <input
                    type="date"
                    value={inicio}
                    onChange={(e) => onChange('inicio', e.target.value)}
                    className={classes.input}
                    placeholder="Inicio"
                />
            </div>

            {separator}

            <div className={classes.inputContainer}>
                <input
                    type="date"
                    value={fin}
                    onChange={(e) => onChange('fin', e.target.value)}
                    className={classes.input}
                    placeholder="Fin"
                    min={inicio}
                />
            </div>

            {showButton && (
                <button
                    type="button"
                    onClick={onGenerar}
                    disabled={!canGenerate}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold text-sm transition-all ${buttonClasses}`}
                >
                    <Play size={14} />
                    Generar
                </button>
            )}
        </div>
    );
};

export default DateRangeFilter;