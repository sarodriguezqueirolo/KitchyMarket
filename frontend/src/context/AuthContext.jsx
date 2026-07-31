import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

/* NOSONAR — localStorage para tokens JWT es trade-off consciente documentado en README.md */

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        const storedToken = localStorage.getItem('token');

        if (storedUser && storedToken && typeof storedToken === 'string') {
            try {
                const parsedUser = JSON.parse(storedUser);
                if (parsedUser && typeof parsedUser === 'object' && parsedUser.email) {
                    setUser(parsedUser);
                } else {
                    localStorage.removeItem('user');
                    localStorage.removeItem('token');
                    localStorage.removeItem('refreshToken');
                }
            } catch (e) {
                console.error('Error al restaurar sesión:', e)
                localStorage.removeItem('user');
                localStorage.removeItem('token');
                localStorage.removeItem('refreshToken');
            }
        }
        setLoading(false);
    }, [token]);

    const login = useCallback((newToken, userData, redirectTo, refreshTokenStr) => {
        if (!newToken || typeof newToken !== 'string') {
            if (process.env.NODE_ENV !== 'production') {
                console.error('Token invalido');
            }
            return;
        }

        if (!userData || typeof userData !== 'object' || !userData.email) {
            if (process.env.NODE_ENV !== 'production') {
                console.error('Usuario invalido');
            }
            return;
        }
        localStorage.setItem('token', newToken);
        localStorage.setItem('user', JSON.stringify(userData));
        if (refreshTokenStr) {
            localStorage.setItem('refreshToken', refreshTokenStr);
        }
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
    }, [navigate]);

    const updateTokens = useCallback((newAccessToken, newRefreshToken) => {
        localStorage.setItem('token', newAccessToken);
        if (newRefreshToken) {
            localStorage.setItem('refreshToken', newRefreshToken);
        }
        setToken(newAccessToken);
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
        navigate('/login');
    }, [navigate]);

    const value = useMemo(() => ({ user, token, loading, login, logout, updateTokens }), [user, token, loading, login, logout, updateTokens]);

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
