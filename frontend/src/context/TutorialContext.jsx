import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

const TutorialContext = createContext();

export const TUTORIAL_STEPS = [
    {
        id: 'welcome',
        title: '¡Bienvenido a Almacén Gastronómico! 🍽️',
        content: 'Estamos encantados de ayudarte a optimizar tu negocio. ¿Quieres que te mostremos cómo funciona todo paso a paso?',
        target: 'body',
        position: 'center',
        type: 'modal'
    },
    // INVENTARIO - GRUPOS
    {
        id: 'nav-inventario',
        title: '1. Tu Inventario',
        content: 'Primero, vamos a la pestaña de Inventario para organizar tus sedes.',
        target: '#nav-link-inventario',
        position: 'bottom',
        route: '/'
    },
    {
        id: 'gestionar-grupos',
        title: 'Gestión de Sedes',
        content: 'Haz clic en "Gestionar" para crear tu primer grupo de stock (ej: Cocina Central).',
        target: '#btn-gestionar-grupos',
        position: 'bottom',
        interaction: 'click'
    },
    {
        id: 'crear-grupo-form',
        title: 'Crea tu Negocio',
        content: 'Escribe el nombre de tu sede y pulsa "CREAR GRUPO". El tutorial avanzará cuando lo logres.',
        target: '#grupos-modal-content',
        position: 'right',
        requiredAction: 'group-created'
    },
    // INVENTARIO - PRODUCTOS
    {
        id: 'crear-producto-btn',
        title: 'Registra Ingredientes',
        content: '¡Genial! Ahora registra tu primer ingrediente bruto (ej: Papa con cáscara).',
        target: '#btn-nuevo-producto',
        position: 'bottom',
        interaction: 'click'
    },
    {
        id: 'form-producto-save',
        title: 'Guarda tu Producto',
        content: 'Completa el nombre, unidad y costo. Luego pulsa "GUARDAR PRODUCTO".',
        target: '#producto-form',
        position: 'top',
        requiredAction: 'product-created'
    },
    {
        id: 'edit-producto-btn',
        title: 'Modificar Producto',
        content: 'Si te equivocaste, puedes editar cualquier producto pulsando el lápiz azul.',
        target: '#btn-edit-producto',
        position: 'left',
        interaction: 'click'
    },
    {
        id: 'form-producto-edit-save',
        title: 'Actualiza los Datos',
        content: 'Cambia lo que necesites y vuelve a guardar para aplicar los cambios.',
        target: '#producto-form',
        position: 'top',
        requiredAction: 'product-created'
    },
    {
        id: 'delete-producto-btn',
        title: 'Desactivar Producto',
        content: 'Si un producto ya no se usa, puedes desactivarlo. Pulsa la papelera roja.',
        target: '#btn-delete-producto',
        position: 'left',
        interaction: 'click'
    },
    {
        id: 'wait-product-deleted',
        title: 'Producto Desactivado',
        content: 'El producto ahora está inactivo. No aparecerá en recetas nuevas pero conservas su historial.',
        target: 'body',
        position: 'center',
        requiredAction: 'product-deleted'
    },
    {
        id: 'delete-permanent-producto-btn',
        title: 'Eliminación Definitiva',
        content: 'Si quieres borrarlo para siempre de la base de datos, usa el botón negro de papelera.',
        target: '#btn-delete-permanent-producto',
        position: 'left',
        interaction: 'click'
    },
    {
        id: 'wait-product-permanent-deleted',
        title: 'Limpieza Completada',
        content: '¡Listo! El producto ha sido eliminado permanentemente.',
        target: 'body',
        position: 'center',
        requiredAction: 'product-permanent-deleted'
    },
    // RENDIMIENTOS
    {
        id: 'nav-rendimientos',
        title: '2. Control de Merma',
        content: 'Ahora vamos a definir cuánto rinden tus productos en la pestaña Rendimientos.',
        target: '#nav-link-rendimientos',
        position: 'bottom',
        route: '/rendimientos'
    },
    {
        id: 'crear-rendimiento-btn',
        title: 'Nuevo Rendimiento',
        content: 'Pulsa aquí para crear un vínculo de aprovechamiento.',
        target: '#btn-nuevo-rendimiento',
        position: 'bottom',
        interaction: 'click'
    },
    {
        id: 'form-rendimiento-save',
        title: 'Define el Aprovechamiento',
        content: 'Elige el producto bruto y ponle nombre al trabajado (ej: Papa Pelada). Pulsa "GUARDAR".',
        target: '#rendimiento-form',
        position: 'top',
        requiredAction: 'yield-created'
    },
    {
        id: 'edit-rendimiento-btn',
        title: 'Corregir Rendimiento',
        content: 'Si necesitas cambiar el porcentaje de merma, pulsa "Editar" en la tarjeta.',
        target: '#btn-edit-rendimiento',
        position: 'bottom',
        interaction: 'click'
    },
    {
        id: 'form-rendimiento-edit-save',
        title: 'Actualiza el Cálculo',
        content: 'Ajusta los valores y guarda para que tus costos se actualicen automáticamente.',
        target: '#rendimiento-form',
        position: 'top',
        requiredAction: 'yield-created'
    },
    {
        id: 'delete-rendimiento-btn',
        title: 'Eliminar Vínculo',
        content: 'Si ya no fabricas este producto trabajado, puedes eliminarlo aquí.',
        target: '#btn-delete-rendimiento',
        position: 'bottom',
        interaction: 'click'
    },
    {
        id: 'wait-yield-deleted',
        title: 'Rendimiento Eliminado',
        content: 'El vínculo ha sido eliminado correctamente.',
        target: 'body',
        position: 'center',
        requiredAction: 'yield-deleted'
    },
    {
        id: 'procesar-stock-btn',
        title: 'Procesar Material',
        content: 'Cuando peles las papas, usa este botón para transformar el stock.',
        target: '#btn-procesar-stock',
        position: 'left',
        interaction: 'click'
    },
    {
        id: 'procesar-stock-action',
        title: 'Confirma la Transformación',
        content: 'Pon la cantidad bruta y dale a "PROCESAR". Verás cómo se descuenta el bruto y suma el neto.',
        target: '#procesar-modal-content',
        position: 'top',
        requiredAction: 'yield-processed'
    },
    // MENU
    {
        id: 'nav-menu',
        title: '3. Tu Menú',
        content: '¡Ya casi eres un experto! Vamos a crear una receta en el Menú.',
        target: '#nav-link-platos',
        position: 'bottom',
        route: '/platos'
    },
    {
        id: 'crear-plato-btn',
        title: 'Nueva Receta',
        content: 'Pulsa para abrir el creador de platos.',
        target: '#btn-nuevo-plato',
        position: 'bottom',
        interaction: 'click'
    },
    {
        id: 'form-plato-save',
        title: 'Ingeniería de Menú',
        content: 'Añade los ingredientes (¡usa los trabajados para ver el costo real!). Pulsa "GUARDAR" al terminar.',
        target: '#plato-form',
        position: 'top',
        requiredAction: 'plato-created'
    },
    // ORDENES
    {
        id: 'nav-ordenes',
        title: '4. Ventas',
        content: 'Por último, registra una venta en la pestaña Órdenes.',
        target: '#nav-link-ordenes',
        position: 'bottom',
        route: '/ordenes'
    },
    {
        id: 'nueva-orden-btn',
        title: 'Registrar Venta',
        content: 'Pulsa para abrir el panel de ventas.',
        target: '#btn-nueva-orden',
        position: 'bottom',
        interaction: 'click'
    },
    {
        id: 'form-orden-save',
        title: 'Confirma la Venta',
        content: 'Elige el plato y pulsa "CONFIRMAR Y PAGAR". Esto descontará el stock automáticamente.',
        target: '#orden-form',
        position: 'top',
        requiredAction: 'order-created'
    },
    {
        id: 'tutorial-fin',
        title: '¡Maestría Completada! 🏆',
        content: 'Has realizado el flujo completo de un negocio exitoso. ¡Ahora el éxito depende de ti!',
        target: 'body',
        position: 'center',
        type: 'modal'
    }
];

export const TutorialProvider = ({ children }) => {
    const [isActive, setIsActive] = useState(false);
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [hasSeenWelcome, setHasSeenWelcome] = useState(() => {
        return localStorage.getItem('tutorial_completed') === 'true';
    });

    useEffect(() => {
        if (!hasSeenWelcome) {
            setIsActive(true);
        }
    }, [hasSeenWelcome]);

    const { user } = useAuth();
    
    // Memoizar los pasos filtrados para evitar recalculaciones que rompan el índice
    const filteredSteps = React.useMemo(() => {
        return TUTORIAL_STEPS.filter(step => {
            if (!step.role) return true;
            return step.role === user?.rol;
        });
    }, [user?.rol]);

    const currentStep = filteredSteps[currentStepIndex];

    const startTutorial = () => {
        setCurrentStepIndex(0);
        setIsActive(true);
    };

    const nextStep = () => {
        if (currentStepIndex < filteredSteps.length - 1) {
            setCurrentStepIndex(prev => prev + 1);
        } else {
            completeTutorial();
        }
    };

    const prevStep = () => {
        if (currentStepIndex > 0) {
            setCurrentStepIndex(prev => prev - 1);
        }
    };

    const skipTutorial = () => {
        completeTutorial();
    };

    const completeTutorial = () => {
        setIsActive(false);
        setHasSeenWelcome(true);
        localStorage.setItem('tutorial_completed', 'true');
    };

    const restartTutorial = () => {
        localStorage.removeItem('tutorial_completed');
        setHasSeenWelcome(false);
        setCurrentStepIndex(0);
        setIsActive(true);
    };

    // Función de escape para saltar pasos requeridos si el usuario ya los cumplió antes del tutorial
    const advanceIfBlocked = () => {
        nextStep();
    };

    return (
        <TutorialContext.Provider value={{
            isActive,
            currentStep,
            currentStepIndex,
            nextStep,
            prevStep,
            skipTutorial,
            startTutorial,
            restartTutorial,
            advanceIfBlocked,
            steps: filteredSteps
        }}>
            {children}
        </TutorialContext.Provider>
    );
};

export const useTutorial = () => useContext(TutorialContext);
