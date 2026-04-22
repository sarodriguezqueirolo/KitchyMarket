import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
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
        // Al cargar la app, verificamos si hay sesión guardada en el navegador
        const storedUser = localStorage.getItem('user');
        if (storedUser && token) {
            setUser(JSON.parse(storedUser));
        }
        setLoading(false);
    }, [token]);

    /**
     * Función para iniciar sesión.
     * Guarda el token y los datos del usuario en el estado y en localStorage.
     */
    const login = (newToken, userData) => {
        localStorage.setItem('token', newToken);
        localStorage.setItem('user', JSON.stringify(userData));
        setToken(newToken);
        setUser(userData);
        // Redirige a la página principal tras el éxito
        navigate('/');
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
