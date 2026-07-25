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
        const currentPath = window.location.pathname;
        if (currentPath === '/login') {
            return <Navigate to="/login" replace />;
        }
        return <Navigate to={`/login?redirect=${encodeURIComponent(currentPath)}`} replace />;
    }

    // Si la ruta requiere roles específicos y el usuario no los tiene -> Redirigir a su vista principal
    if (allowedRoles && (!user || !allowedRoles.includes(user.rol))) {
        return <Navigate to={user?.rol === 'cajero' ? '/platos' : '/'} replace />;
    }

    return children;
};

export default ProtectedRoute;
