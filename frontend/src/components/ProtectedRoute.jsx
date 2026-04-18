import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Componente de Orden Superior (HOC) para proteger rutas.
 * Verifica si el usuario está autenticado y si tiene los roles permitidos.
 */
const ProtectedRoute = ({ children, allowedRoles }) => {
    const { token, user } = useAuth();

    // Si no hay token, el usuario no está logueado -> Redirigir al login
    if (!token) {
        return <Navigate to="/login" replace />;
    }

    // Si la ruta requiere roles específicos y el usuario no los tiene -> Redirigir al Home
    if (allowedRoles && (!user || !allowedRoles.includes(user.rol))) {
        return <Navigate to="/" replace />;
    }

    // Si todo es correcto, renderizar los componentes hijos
    return children;
};

export default ProtectedRoute;
