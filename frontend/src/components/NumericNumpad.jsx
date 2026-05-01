import React, { useState, useEffect } from 'react';

const KeyButton = ({ value, onClick, className = "", variant = "number" }) => {
    const baseClass = "h-16 text-xl font-bold rounded-2xl transition-all active:scale-95 flex items-center justify-center select-none shadow-sm";
    const variants = {
        number: "bg-white text-gray-700 hover:bg-gray-50 border border-gray-100",
        action: "bg-gray-100 text-gray-600 hover:bg-gray-200",
        confirm: "bg-indigo-600 text-white hover:bg-indigo-700 col-span-2 shadow-lg shadow-indigo-100"
    };
    return (
        <button
            type="button"
            onClick={onClick}
            className={`${baseClass} ${variants[variant]} ${className}`}
        >
            {value}
        </button>
    );
};

/**
 * NumericNumpad: Componente de teclado numérico virtual.
 * @param {string|number} initialValue - Valor inicial que muestra el teclado.
 * @param {function} onConfirm - Callback que recibe el valor final como número.
 * @param {function} onCancel - Callback para cerrar el teclado sin cambios.
 * @param {string} label - Etiqueta descriptiva (ej: "Ingresar Cantidad").
 */
const NumericNumpad = ({ initialValue, onConfirm, onCancel, label = "Ingresar Valor" }) => {
    const [display, setDisplay] = useState(initialValue?.toString() || '0');
    const [isFirstInput, setIsFirstInput] = useState(true);

    // Sincroniza el display cuando initialValue cambia (ej: abres el numpad para otro producto)
    useEffect(() => {
        setDisplay(initialValue?.toString() || '0');
        setIsFirstInput(true);
    }, [initialValue]);

    // Manejar eventos de teclado físico para mayor comodidad
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key >= '0' && e.key <= '9') addDigit(e.key);
            if (e.key === '.' || e.key === ',') addDigit('.');
            if (e.key === 'Backspace') handleBackspace();
            if (e.key === 'Enter') {
                e.preventDefault();
                handleConfirm();
            }
            if (e.key === 'Escape') onCancel();
        };
        globalThis.window.addEventListener('keydown', handleKeyDown);
        return () => globalThis.window.removeEventListener('keydown', handleKeyDown);
    }, [display, isFirstInput]);

    const addDigit = (digit) => {
        if (isFirstInput) {
            let nuevoDisplay;
            if (digit === '.') {
                nuevoDisplay = '0.';
            } else if (digit === '0') {
                nuevoDisplay = '0';
            } else {
                nuevoDisplay = digit;
            }
            setDisplay(nuevoDisplay);
            setIsFirstInput(false);
        } else if (display === '0' && digit !== '.') {
            setDisplay(digit);
        } else if (digit === '.' && display.includes('.')) {
            return;
        } else {
            setDisplay(display + digit);
        }
    };

    const handleBackspace = () => {
        if (display.length <= 1) {
            setDisplay('0');
            setIsFirstInput(true); // permite volver a reemplazar desde cero
        } else {
            setDisplay(display.slice(0, -1));
        }
    };

    const handleClear = () => {
        setDisplay('0');
        setIsFirstInput(true);
    };

    const handleConfirm = () => {
        const numericValue = Number.parseFloat(display);
        onConfirm(Number.isNaN(numericValue) ? 0 : numericValue);
    };

    return (
        <div className="flex flex-col gap-4 animate-in zoom-in-95 duration-200">
            {/* Pantalla del Teclado */}
            <div className="bg-gray-50 p-6 rounded-3xl border-2 border-indigo-50 shadow-inner">
                <span className="block text-[10px] text-gray-400 font-black uppercase tracking-wider mb-1">{label}</span>
                <div className="text-4xl font-mono font-bold text-indigo-700 flex justify-between items-center transition-all">
                    <span>{display}</span>
                    <button
                        onClick={handleClear}
                        className="text-xs bg-gray-200 text-gray-500 px-3 py-1.5 rounded-lg hover:bg-gray-300 transition-colors uppercase font-black"
                    >
                        Limpiar
                    </button>
                </div>
            </div>

            {/* Grid de Teclas */}
            <div className="grid grid-cols-3 gap-3">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                    <KeyButton key={num} value={num} onClick={() => addDigit(num.toString())} />
                ))}

                <KeyButton value="." variant="action" onClick={() => addDigit('.')} />
                <KeyButton value="0" onClick={() => addDigit('0')} />
                <KeyButton value="⌫" variant="action" onClick={handleBackspace} />

                <KeyButton value="Cancelar" variant="action" className="text-sm" onClick={onCancel} />
                <KeyButton value="Confirmar ✅" variant="confirm" onClick={handleConfirm} />
            </div>
        </div>
    );
};

export default NumericNumpad;
