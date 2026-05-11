import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, Loader2, Box } from 'lucide-react';
import { authService } from '../services/api';

export default function VerificarEmail() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    // Estados posibles: verificando | exito | error
    const [estado, setEstado] = useState('verificando');
    const [mensaje, setMensaje] = useState('');

    useEffect(() => {
        const token = searchParams.get('token');
        if (!token) {
            setEstado('error');
            setMensaje('Token no encontrado en la URL.');
            return;
        }

        authService.verificarEmail(token)
            .then(res => {
                setEstado('exito');
                setMensaje(res.data.message);
                // Redirigir al login automáticamente tras 3 segundos
                setTimeout(() => navigate('/login'), 3000);
            })
            .catch(err => {
                setEstado('error');
                setMensaje(err.response?.data?.detail || 'Error al verificar la cuenta.');
            });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="min-h-[80vh] flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="bg-white dark:bg-gray-800 p-10 rounded-4xl shadow-2xl w-full max-w-md border border-gray-100 dark:border-gray-700 overflow-hidden relative text-center"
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
                    {estado === 'verificando' && (
                        <motion.div
                            key="verificando"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="flex flex-col items-center gap-4"
                        >
                            <Loader2 size={56} className="text-blue-500 animate-spin" />
                            <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100">
                                Verificando cuenta...
                            </h2>
                            <p className="text-gray-500 dark:text-gray-400 font-medium">
                                Un momento por favor.
                            </p>
                        </motion.div>
                    )}

                    {estado === 'exito' && (
                        <motion.div
                            key="exito"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="flex flex-col items-center gap-4"
                        >
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.1 }}
                            >
                                <CheckCircle2 size={56} className="text-green-500" />
                            </motion.div>
                            <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100">
                                ¡Cuenta verificada!
                            </h2>
                            <p className="text-gray-600 dark:text-gray-300 font-medium">{mensaje}</p>
                            <p className="text-sm text-gray-400 dark:text-gray-500 flex items-center gap-2">
                                <Loader2 size={14} className="animate-spin" />
                                Redirigiendo al login...
                            </p>
                        </motion.div>
                    )}

                    {estado === 'error' && (
                        <motion.div
                            key="error"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="flex flex-col items-center gap-4"
                        >
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: 'spring', stiffness: 300, damping: 15, delay: 0.1 }}
                            >
                                <XCircle size={56} className="text-red-500" />
                            </motion.div>
                            <h2 className="text-2xl font-black text-gray-900 dark:text-gray-100">
                                Error de verificación
                            </h2>
                            <p className="text-gray-600 dark:text-gray-300 font-medium">{mensaje}</p>
                            <motion.button
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.97 }}
                                onClick={() => navigate('/login')}
                                className="mt-2 px-8 py-3 bg-blue-600 text-white rounded-2xl font-black hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 dark:shadow-none"
                            >
                                Volver al Login
                            </motion.button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
}
