import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTutorial } from '../context/TutorialContext';
import { HelpCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const RestartTutorialButton = () => {
    const { isActive, restartTutorial } = useTutorial();
    const { user } = useAuth();

    // No mostrar si el tutorial está activo o si no hay usuario
    if (isActive || !user) return null;

    return (
        <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={restartTutorial}
            className="fixed bottom-8 right-8 z-[5000] p-4 bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 rounded-full shadow-2xl border border-blue-100 dark:border-gray-700 flex items-center gap-2 group transition-all"
            title="Reiniciar Tutorial"
        >
            <HelpCircle size={24} />
            <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-[200px] transition-all duration-500 font-bold text-sm">
                ¿Necesitas ayuda? Iniciar Tutorial
            </span>
        </motion.button>
    );
};

export default RestartTutorialButton;
