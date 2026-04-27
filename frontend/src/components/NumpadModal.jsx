import React from 'react';

/**
 * NumpadModal: Envoltorio modal para centrar el teclado numérico.
 */
const NumpadModal = ({ isOpen, onClose, children }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop con Blur */}
            <button
                type="button"
                className="absolute inset-0 bg-gray-900/40 backdrop-blur-md animate-in fade-in duration-300 cursor-default"
                onClick={onClose}
                aria-label="Cerrar"
            ></button>

            {/* Contenido del Modal */}
            <div className="relative bg-white/95 backdrop-blur-xl p-8 rounded-[2.5rem] shadow-2xl border border-white/20 w-full max-w-sm animate-in fade-in zoom-in-95 duration-300 shadow-indigo-500/10">
                {children}
            </div>
        </div>
    );
};

export default NumpadModal;
