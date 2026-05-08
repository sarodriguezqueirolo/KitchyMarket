import { motion, AnimatePresence } from 'framer-motion';
import logoMolesto from '../assets/logo_molesto_dark.png';
import PropTypes from 'prop-types';

const AlertModal = ({ isOpen, onClose, title, message, onConfirm, confirmText = 'CONTINUAR', type = 'warning' }) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[11000] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-blue-900/40 backdrop-blur-md"
                        onClick={onClose}
                    ></motion.div>

                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        transition={{ type: "spring", damping: 25, stiffness: 300 }}
                        className="relative bg-white p-10 rounded-[3rem] shadow-2xl border-4 border-blue-600 w-full max-w-2xl overflow-hidden"
                    >
                        {/* Decorative background element */}
                        <div className="absolute -top-24 -right-24 w-64 h-64 bg-blue-600/5 rounded-full"></div>

                        <div className="flex flex-col md:flex-row items-center gap-10 relative z-10">
                            <div className="shrink-0">
                                <motion.img
                                    animate={{
                                        rotate: [0, -5, 5, -5, 0],
                                        scale: [1, 1.05, 1]
                                    }}
                                    transition={{
                                        duration: 4,
                                        repeat: Infinity,
                                        ease: "easeInOut"
                                    }}
                                    src={logoMolesto}
                                    alt="Alert Logo"
                                    className="w-40 h-40 object-contain"
                                />
                            </div>

                            <div className="text-center md:text-left flex-1">
                                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-blue-600 text-white rounded-full text-xs font-black uppercase tracking-widest mb-4 shadow-lg shadow-blue-200">
                                    <span className="text-lg">⚠️</span> {type === 'warning' ? 'ATENCIÓN' : 'ERROR'}
                                </div>
                                <h3 className="text-4xl font-black text-gray-900 mb-4 leading-tight">{title}</h3>
                                <p className="text-gray-500 text-lg mb-8 leading-relaxed">
                                    {message}
                                </p>

                                <div className="flex flex-col sm:flex-row gap-4">
                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                        onClick={onConfirm || onClose}
                                        className="flex-1 bg-blue-600 text-white py-4 px-8 rounded-2xl font-black hover:bg-blue-700 transition-all shadow-xl shadow-blue-200"
                                    >
                                        {confirmText}
                                    </motion.button>
                                    {onConfirm && (
                                        <motion.button
                                            whileHover={{ scale: 1.02 }}
                                            whileTap={{ scale: 0.98 }}
                                            onClick={onClose}
                                            className="flex-1 bg-white text-blue-600 border-2 border-blue-600 py-4 px-8 rounded-2xl font-black hover:bg-blue-50 transition-all"
                                        >
                                            CANCELAR
                                        </motion.button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

AlertModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    title: PropTypes.string.isRequired,
    message: PropTypes.oneOfType([PropTypes.string, PropTypes.node]).isRequired,
    onConfirm: PropTypes.func,
    confirmText: PropTypes.string,
    type: PropTypes.string
};

export default AlertModal;
