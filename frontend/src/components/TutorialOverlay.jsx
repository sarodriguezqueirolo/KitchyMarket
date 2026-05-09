import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTutorial } from '../context/TutorialContext';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X, Play, Hand } from 'lucide-react';

const TutorialOverlay = () => {
    const { isActive, currentStep, currentStepIndex, nextStep, prevStep, skipTutorial, steps, advanceIfBlocked } = useTutorial();
    const [targetRect, setTargetRect] = useState(null);
    const navigate = useNavigate();

    const updateRect = useCallback(() => {
        if (!isActive || !currentStep || currentStep.type === 'modal') {
            setTargetRect(null);
            return;
        }
        const el = document.querySelector(currentStep.target);
        if (el) {
            setTargetRect(el.getBoundingClientRect());
        } else {
            setTargetRect(null);
        }
    }, [currentStep, isActive]);

    useEffect(() => {
        if (!isActive || !currentStep) return;

        // Solo navegar si es una ruta distinta para evitar bucles
        if (currentStep.route && window.location.pathname !== currentStep.route) {
            navigate(currentStep.route);
        }

        // Aumentado a 800ms para asegurar renderizados y transiciones de React Router
        const timer = setTimeout(updateRect, 800);
        window.addEventListener('resize', updateRect);
        window.addEventListener('scroll', updateRect);

        // Action Listener
        const handleAction = (e) => {
            if (currentStep.requiredAction && e.detail.action === currentStep.requiredAction) {
                nextStep();
            }
        };
        window.addEventListener('tutorial-action', handleAction);

        let interactionEl = null;
        const handleInteraction = () => {
            nextStep();
        };

        if (currentStep.interaction === 'click') {
            const checkEl = setInterval(() => {
                interactionEl = document.querySelector(currentStep.target);
                if (interactionEl) {
                    interactionEl.addEventListener('click', handleInteraction);
                    clearInterval(checkEl);
                }
            }, 100);
            return () => {
                clearInterval(checkEl);
                if (interactionEl) interactionEl.removeEventListener('click', handleInteraction);
                window.removeEventListener('tutorial-action', handleAction);
                window.removeEventListener('resize', updateRect);
                window.removeEventListener('scroll', updateRect);
            };
        }

        return () => {
            clearTimeout(timer);
            window.removeEventListener('tutorial-action', handleAction);
            window.removeEventListener('resize', updateRect);
            window.removeEventListener('scroll', updateRect);
        };
    }, [currentStep, isActive, navigate, updateRect, nextStep]);

    // Guarda defensiva para prevenir popovers vacíos si currentStep pierde sincronía
    if (!isActive || !currentStep || !currentStep.id) return null;

    const isLastStep = currentStepIndex === steps.length - 1;
    const isFirstStep = currentStepIndex === 0;

    // Smart Popover Positioning
    const getPopoverStyle = () => {
        if (!targetRect) return { left: '50%', top: '50%', transform: 'translate(-50%, -50%)', position: 'fixed' };

        const padding = 20;
        const popoverWidth = 340;
        const pos = currentStep.position || 'bottom';

        let top = 0;
        let left = 0;

        switch (pos) {
            case 'bottom':
                top = targetRect.bottom + padding;
                left = targetRect.left + (targetRect.width / 2) - (popoverWidth / 2);
                break;
            case 'top':
                top = targetRect.top - padding - 200; // rough height
                left = targetRect.left + (targetRect.width / 2) - (popoverWidth / 2);
                break;
            case 'right':
                top = targetRect.top + (targetRect.height / 2) - 100;
                left = targetRect.right + padding;
                break;
            case 'left':
                top = targetRect.top + (targetRect.height / 2) - 100;
                left = targetRect.left - popoverWidth - padding;
                break;
            default:
                top = targetRect.bottom + padding;
                left = targetRect.left;
        }

        // Boundary Checks
        left = Math.max(20, Math.min(window.innerWidth - popoverWidth - 20, left));
        top = Math.max(20, Math.min(window.innerHeight - 300, top));

        return { left, top, position: 'absolute' };
    };

    return (
        <div className="fixed inset-0 z-[9999] pointer-events-none overflow-hidden">
            {/* SVG Backdrop with Hole (Even-Odd rule for real pass-through) */}
            <svg 
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox={`0 0 ${window.innerWidth} ${window.innerHeight}`}
            >
                <path
                    fill="rgba(0,0,0,0.6)"
                    fillRule="evenodd"
                    className={`${targetRect ? 'pointer-events-auto' : 'pointer-events-none'} transition-all duration-500`}
                    onClick={() => {
                        if (!currentStep.interaction && !currentStep.requiredAction) {
                            skipTutorial();
                        }
                    }}
                    d={(() => {
                        const w = window.innerWidth;
                        const h = window.innerHeight;
                        if (!targetRect) return `M 0 0 h ${w} v ${h} h -${w} z`;
                        
                        const { left: x, top: y, width: holeW, height: holeH } = targetRect;
                        const r = 16; // border radius
                        const pad = 5;
                        const X = x - pad;
                        const Y = y - pad;
                        const W = holeW + pad * 2;
                        const H = holeH + pad * 2;
                        
                        // Outer rect (clockwise) + Inner rounded rect (counter-clockwise)
                        return `
                            M 0 0 h ${w} v ${h} h -${w} z
                            M ${X + r} ${Y}
                            h ${W - 2 * r}
                            a ${r} ${r} 0 0 1 ${r} ${r}
                            v ${H - 2 * r}
                            a ${r} ${r} 0 0 1 -${r} ${r}
                            h -${W - 2 * r}
                            a ${r} ${r} 0 0 1 -${r} -${r}
                            v -${H - 2 * r}
                            a ${r} ${r} 0 0 1 ${r} -${r}
                            z
                        `.replace(/\s+/g, ' ');
                    })()}
                />
            </svg>

            {/* Interaction Indicator */}
            {currentStep.interaction === 'click' && targetRect && (
                <motion.div 
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: [1, 1.2, 1], opacity: 1 }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="absolute z-[10000] text-white pointer-events-none"
                    style={{
                        left: targetRect.left + targetRect.width / 2,
                        top: targetRect.top + targetRect.height / 2,
                    }}
                >
                    <Hand size={32} className="drop-shadow-lg" />
                </motion.div>
            )}

            {/* Content Popover */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={currentStep?.id ?? 'loading'}
                    drag
                    dragMomentum={false}
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="absolute pointer-events-auto bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-2xl p-8 w-[340px] border border-blue-50 dark:border-gray-700 cursor-move"
                    style={getPopoverStyle()}
                >
                    <div className="absolute top-2 left-1/2 -translate-x-1/2 w-8 h-1 bg-gray-200 dark:bg-gray-700 rounded-full opacity-50" />
                    <button 
                        onClick={skipTutorial}
                        className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                    >
                        <X size={20} />
                    </button>

                    <div className="mb-6">
                        <div className="flex items-center gap-3 mb-2">
                            <span className="px-3 py-1 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full text-[10px] font-black uppercase tracking-widest">
                                Paso {currentStepIndex + 1} / {steps.length}
                            </span>
                        </div>
                        <h4 className="text-2xl font-black text-gray-900 dark:text-gray-100 leading-tight">
                            {currentStep.title}
                        </h4>
                    </div>

                    <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed mb-8">
                        {currentStep.content}
                    </p>

                    {!targetRect && currentStep.target !== 'body' && (
                        <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-2xl flex items-center gap-3 border border-dashed border-gray-200 dark:border-gray-600 animate-pulse">
                            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-xs font-bold text-gray-500">
                                Esperando a que cargue la interfaz...
                            </span>
                        </div>
                    )}

                    {currentStep.interaction === 'click' && (
                        <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center gap-3 border border-blue-100 dark:border-blue-900/30">
                            <Hand size={20} className="text-blue-600" />
                            <span className="text-xs font-bold text-blue-700 dark:text-blue-300">
                                Haz clic en el elemento resaltado para continuar
                            </span>
                        </div>
                    )}

                    {/* Controles de navegación */}
                    <div className="flex items-center justify-between gap-4">
                        {!isFirstStep && (
                            <button
                                onClick={prevStep}
                                className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
                            >
                                <ChevronLeft size={18} />
                                Volver
                            </button>
                        )}
                        
                        {/* Botón de escape para casos donde el usuario ya cumplió el requerimiento antes del tutorial */}
                        {currentStep.requiredAction && (
                            <button
                                onClick={advanceIfBlocked}
                                className="text-[10px] font-bold text-gray-400 hover:text-blue-500 underline decoration-dotted transition-colors ml-2 px-2 py-1"
                            >
                                Ya lo hice / Saltar
                            </button>
                        )}
                        
                        <div className="flex-1" />

                        {!currentStep.interaction && !currentStep.requiredAction && (
                            <button
                                onClick={nextStep}
                                className="flex items-center gap-2 px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-xl shadow-blue-200 dark:shadow-none transition-all active:scale-95"
                            >
                                {isFirstStep ? (
                                    <>
                                        <Play size={18} fill="currentColor" />
                                        Comenzar Guía
                                    </>
                                ) : (
                                    <>
                                        {isLastStep ? '¡Finalizar!' : 'Entendido'}
                                        <ChevronRight size={18} />
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

export default TutorialOverlay;
