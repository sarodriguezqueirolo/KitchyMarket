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
    const login = (newToken, userData) => {

        // Validamos que el token sea un string no vacío
        if (!newToken || typeof newToken !== 'string') {
            console.error('Token inválido');
            return;
        }

        // Validamos que userData sea un objeto con al menos un email
        if (!userData || typeof userData !== 'object' || !userData.email) {
            console.error('Usuario inválido');
            return;
        }
        localStorage.setItem('token', newToken);
        localStorage.setItem('user', JSON.stringify(userData));
        setToken(newToken);
        setUser(userData);
        // Redirige según el rol
        if (userData.rol === 'cajero') {
            navigate('/platos');
        } else {
            navigate('/');
        }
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
