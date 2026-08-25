import React from 'react';

/**
 * Estado vacío reutilizable. Elimina la duplicación de 5+ páginas.
 */
const EmptyState = ({ icon: Icon, title, subtitle }) => {
    return (
        <div className="text-center py-24">
            <div className="w-24 h-24 bg-gray-50 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
                {Icon && <Icon size={48} className="text-gray-200 dark:text-gray-600" />}
            </div>
            <p className="text-gray-400 dark:text-gray-500 font-bold text-xl">{title}</p>
            {subtitle && <p className="text-gray-400 dark:text-gray-500 mt-2">{subtitle}</p>}
        </div>
    );
};

export default EmptyState;
