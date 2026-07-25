import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Creamos el contexto para que cualquier componente pueda acceder al estado de autenticación
const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    // Estado del usuario (datos como email, rol)
    const [user, setUser] = useState(null);
    // Token de acceso (se recupera de localStorage si ya existe)
    const [token, setToken] = useState(localStorage.getItem('token'));
    // Estado de carga para evitar parpadeos antes de recuperar el usuario
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        const storedToken = localStorage.getItem('token');

        if (storedUser && storedToken && typeof storedToken === 'string') {
            try {
                const parsedUser = JSON.parse(storedUser);
                // Validamos que tenga la forma esperada
                if (parsedUser && typeof parsedUser === 'object' && parsedUser.email) {
                    setUser(parsedUser);
                } else {
                    // Si el dato es raro, limpiamos 
                    localStorage.removeItem('user');
                    localStorage.removeItem('token');
                }
            } catch {
                // Si el JSON está corrupto, limpiamos
                localStorage.removeItem('user');
                localStorage.removeItem('token');
            }
        }
        setLoading(false);
    }, [token]);

    /**
     * Función para iniciar sesión.
     * Guarda el token y los datos del usuario en el estado y en localStorage.
     */
    const login = (newToken, userData, redirectTo) => {

        if (!newToken || typeof newToken !== 'string') {
            if (process.env.NODE_ENV !== 'production') {
                console.error('Token inválido');
            }
            return;
        }

        if (!userData || typeof userData !== 'object' || !userData.email) {
            if (process.env.NODE_ENV !== 'production') {
                console.error('Usuario inválido');
            }
            return;
        }
        localStorage.setItem('token', newToken);
        localStorage.setItem('user', JSON.stringify(userData));
        setToken(newToken);
        setUser(userData);
        let destino;
        if (redirectTo && typeof redirectTo === 'string') {
            destino = redirectTo;
        } else if (userData.rol === 'cajero') {
            destino = '/platos';
        } else {
            destino = '/';
        }
        queueMicrotask(() => navigate(destino));
    };

    /**
     * Función para cerrar sesión.
     * Limpia rastro de autenticación y redirige al login.
     */
    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
        navigate('/login');
    };

    const value = useMemo(() => ({ user, token, loading, login, logout }), [user, token, loading]);

    return (
        <AuthContext.Provider value={value}>
            {/* Solo renderizamos el contenido una vez terminada la carga inicial */}
            {!loading && children}
        </AuthContext.Provider>
    );
};

// Hook personalizado para usar el contexto fácilmente: const { user, logout } = useAuth();
export const useAuth = () => useContext(AuthContext);
