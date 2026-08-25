import React from 'react';

/**
 * Cabecera de página reutilizable. Elimina la duplicación de 9+ páginas.
 */
const PageHeader = ({ icon: Icon, iconColor = 'blue', title, subtitle, children }) => {
    return (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
                <h1 className="text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-3">
                    {Icon && <Icon className={`text-${iconColor}-600`} size={36} />}
                    {title}
                </h1>
                {subtitle && (
                    <p className="text-gray-500 dark:text-gray-400 mt-1 font-medium">{subtitle}</p>
                )}
            </div>
            {children}
        </div>
    );
};

export default PageHeader;
