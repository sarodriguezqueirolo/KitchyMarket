import React from 'react';

/**
 * Spinner de carga reutilizable. Elimina la duplicación de 6+ páginas.
 */
const LoadingSpinner = ({ minHeight = '60vh', size = 'h-10 w-10' }) => {
    return (
        <div className={`flex items-center justify-center min-h-[${minHeight}]`}>
            <div className={`animate-spin ${size} border-4 border-blue-600 border-t-transparent rounded-full`} />
        </div>
    );
};

export default LoadingSpinner;
