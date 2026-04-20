import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/api';

function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await authService.login(email, password);
            login(response.data.access_token, response.data.user);
        } catch (err) {
            // Manejamos el error para mostrar el mensaje solicitado
            setError(err.response?.data?.detail || 'Error al iniciar sesión');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-[80vh] flex items-center justify-center">
            <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-100 dark:border-gray-700">
                <div className="text-center mb-8">
                    <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100">Bienvenido</h2>
                    
                    {/* Mensaje dinámico según si hay error o no */}
                    {error ? (
                        <p className="text-red-500 mt-2 font-medium">
                            Ingrese su contraseña o usuario correctamente
                        </p>
                    ) : (
                        <p className="text-gray-500 dark:text-gray-400 mt-2">
                            Ingresa tus credenciales para continuar
                        </p>
                    )}
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Email
                        </label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={`w-full px-4 py-3 rounded-xl border focus:ring-2 outline-none transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 ${
                                error ? 'border-red-300 ring-red-100' : 'border-gray-200 dark:border-gray-600 focus:ring-blue-500'
                            }`}
                            placeholder="admin@ejemplo.com"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Contraseña
                        </label>
                        <input
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={`w-full px-4 py-3 rounded-xl border focus:ring-2 outline-none transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 ${
                                error ? 'border-red-300 ring-red-100' : 'border-gray-200 dark:border-gray-600 focus:ring-blue-500'
                            }`}
                            placeholder="••••••••"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full py-3 rounded-xl font-bold text-white transition-all ${
                            loading 
                            ? 'bg-blue-400 cursor-not-allowed' 
                            : 'bg-blue-600 hover:bg-blue-700 active:scale-[0.98]'
                        }`}
                    >
                        {loading ? 'Iniciando sesión...' : 'Entrar'}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default Login;
