import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, Lock, Box, Loader2, AlertTriangle } from 'lucide-react';
import { authService } from '../services/api';

export default function ResetearPassword() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState('');
    const [exito, setExito] = useState(false);
    const [loading, setLoading] = useState(false);

    const token = searchParams.get('token');

    const handleSubmit = async (e) => {
        e.preventDefault();
        // Validación local antes de llamar al backend
        if (password !== confirm) {
            setError('Las contraseñas no coinciden');
            return;
        }
        setError('');
        setLoading(true);
        try {
            await authService.resetPassword(token, password, confirm);
            setExito(true);
            // Redirigir al login automáticamente tras 3 segundos
            setTimeout(() => navigate('/login'), 3000);
        } catch (err) {
            setError(err.response?.data?.detail || 'Error al resetear la contraseña');
        } finally {
            setLoading(false);
        }
    };

    // Caso sin token en la URL — enlace inválido o manipulado
    if (!token) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center p-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white dark:bg-gray-800 p-10 rounded-4xl shadow-2xl w-full max-w-md border border-gray-100 dark:border-gray-700 text-center"
                >
                    <XCircle size={56} className="text-red-500 mx-auto mb-4" />
                    <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100 mb-2">
                        Token no válido
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400 mb-6">
                        El enlace de recuperación no es válido o ha expirado.
                    </p>
                    <motion.button
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => navigate('/login')}
                        className="px-8 py-3 bg-blue-600 text-white rounded-2xl font-black hover:bg-blue-700 transition-all"
                    >
                        Volver al Login
                    </motion.button>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-[80vh] flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="bg-white dark:bg-gray-800 p-10 rounded-4xl shadow-2xl w-full max-w-md border border-gray-100 dark:border-gray-700 overflow-hidden relative"
            >
                {/* Decoración de fondo */}
                <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl" />

                {/* Logo */}
                <div className="flex items-center justify-center mb-8">
                    <motion.div
                        initial={{ y: -200, opacity: 0, rotate: -20 }}
                        animate={{ y: 0, opacity: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.3 }}
                        className="p-3 bg-blue-600 rounded-xl text-white shadow-lg shadow-blue-200 dark:shadow-none"
                    >
                        <Box size={28} />
                    </motion.div>
                </div>

                <AnimatePresence mode="wait">
                    {exito ? (
                        /* ── Estado éxito ───────────────────────────────── */
                        <motion.div
                            key="exito"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex flex-col items-center gap-4 text-center"
                        >
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.1 }}
                            >
                                <CheckCircle2 size={56} className="text-green-500" />
                            </motion.div>
                            <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100">
                                ¡Contraseña actualizada!
                            </h2>
                            <p className="text-gray-600 dark:text-gray-300 font-medium">
                                Ya puedes iniciar sesión con tu nueva contraseña.
                            </p>
                            <p className="text-sm text-gray-400 dark:text-gray-500 flex items-center gap-2">
                                <Loader2 size={14} className="animate-spin" />
                                Redirigiendo al login...
                            </p>
                        </motion.div>
                    ) : (
                        /* ── Formulario de nueva contraseña ─────────────── */
                        <motion.div
                            key="form"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                        >
                            <div className="text-center mb-7">
                                <h2 className="text-3xl font-black text-gray-900 dark:text-gray-100 tracking-tight">
                                    Nueva Contraseña
                                </h2>
                                <p className="text-gray-500 dark:text-gray-400 mt-2 font-medium text-sm">
                                    Introduce tu nueva contraseña.
                                </p>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-5">
                                <div>
                                    <label htmlFor="reset-password" className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1 flex items-center gap-1">
                                        <Lock size={10} /> Nueva Contraseña
                                    </label>
                                    <input
                                        id="reset-password"
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full px-5 py-4 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:bg-white outline-none transition-all"
                                        placeholder="••••••••"
                                        minLength={4}
                                        required
                                    />
                                </div>

                                <div>
                                    <label htmlFor="reset-confirm" className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1 flex items-center gap-1">
                                        <Lock size={10} /> Confirmar Contraseña
                                    </label>
                                    <input
                                        id="reset-confirm"
                                        type="password"
                                        value={confirm}
                                        onChange={(e) => setConfirm(e.target.value)}
                                        className="w-full px-5 py-4 rounded-2xl border-2 border-transparent bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-gray-100 focus:border-blue-500 focus:bg-white outline-none transition-all"
                                        placeholder="••••••••"
                                        minLength={4}
                                        required
                                    />
                                </div>

                                {/* Error */}
                                <AnimatePresence>
                                    {error && (
                                        <motion.p
                                            initial={{ opacity: 0, y: -6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0 }}
                                            className="text-red-500 font-bold text-sm flex items-center gap-2"
                                        >
                                            <AlertTriangle size={16} className="animate-pulse" />
                                            {error}
                                        </motion.p>
                                    )}
                                </AnimatePresence>

                                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className={`w-full py-4 rounded-2xl font-black text-white shadow-lg transition-all ${
                                            loading
                                                ? 'bg-gray-400 cursor-not-allowed'
                                                : 'bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700'
                                        }`}
                                    >
                                        {loading ? (
                                            <span className="flex items-center justify-center gap-2">
                                                <Loader2 size={18} className="animate-spin" />
                                                Actualizando...
                                            </span>
                                        ) : 'ACTUALIZAR CONTRASEÑA'}
                                    </button>
                                </motion.div>
                            </form>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
}
