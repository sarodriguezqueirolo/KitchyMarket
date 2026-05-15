import PropTypes from 'prop-types';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
        route: '/',
        role: 'manager'
    },
    {
        id: 'gestionar-grupos',
        title: 'Gestión de Sedes',
        content: 'Haz clic en "Gestionar" para crear tu primer grupo de stock (ej: Cocina Central).',
        target: '#btn-gestionar-grupos',
        position: 'bottom',
        interaction: 'click',
        role: 'manager'
    },
    {
        id: 'crear-grupo-form',
        title: 'Crea tu Negocio',
        content: 'Escribe el nombre de tu sede y pulsa "CREAR GRUPO". El tutorial avanzará cuando lo logres.',
        target: '#grupos-modal-content',
        position: 'right',
        requiredAction: 'group-created',
        role: 'manager'
    },
    // INVENTARIO - PRODUCTOS
    {
        id: 'crear-producto-btn',
        title: 'Registra Ingredientes',
        content: '¡Genial! Ahora registra tu primer ingrediente bruto (ej: Papa con cáscara).',
        target: '#btn-nuevo-producto',
        position: 'bottom',
        interaction: 'click',
        role: 'manager'
    },
    {
        id: 'form-producto-save',
        title: 'Guarda tu Producto',
        content: 'Completa el nombre, unidad y costo. Luego pulsa "GUARDAR PRODUCTO".',
        target: '#producto-form',
        position: 'top',
        requiredAction: 'product-created',
        role: 'manager'
    },
    {
        id: 'edit-producto-btn',
        title: 'Modificar Producto',
        content: 'Si te equivocaste, puedes editar cualquier producto pulsando el lápiz azul.',
        target: '#btn-edit-producto',
        position: 'left',
        interaction: 'click',
        role: 'manager'
    },
    {
        id: 'form-producto-edit-save',
        title: 'Actualiza los Datos',
        content: 'Cambia lo que necesites y vuelve a guardar para aplicar los cambios.',
        target: '#producto-form',
        position: 'top',
        requiredAction: 'product-created',
        role: 'manager'
    },
    {
        id: 'delete-producto-btn',
        title: 'Desactivar Producto',
        content: 'Si un producto ya no se usa, puedes desactivarlo. Pulsa la papelera roja.',
        target: '#btn-delete-producto',
        position: 'left',
        interaction: 'click',
        role: 'manager'
    },
    {
        id: 'wait-product-deleted',
        title: 'Producto Desactivado',
        content: 'El producto ahora está inactivo. No aparecerá en recetas nuevas pero conservas su historial.',
        target: 'body',
        position: 'center',
        requiredAction: 'product-deleted',
        role: 'manager'
    },
    {
        id: 'delete-permanent-producto-btn',
        title: 'Eliminación Definitiva',
        content: 'Si quieres borrarlo para siempre de la base de datos, usa el botón negro de papelera.',
        target: '#btn-delete-permanent-producto',
        position: 'left',
        interaction: 'click',
        role: 'manager'
    },
    {
        id: 'wait-product-permanent-deleted',
        title: 'Limpieza Completada',
        content: '¡Listo! El producto ha sido eliminado permanentemente.',
        target: 'body',
        position: 'center',
        requiredAction: 'product-permanent-deleted',
        role: 'manager'
    },
    // RENDIMIENTOS
    {
        id: 'nav-rendimientos',
        title: '2. Control de Merma',
        content: 'Ahora vamos a definir cuánto rinden tus productos en la pestaña Rendimientos.',
        target: '#nav-link-rendimientos',
        position: 'bottom',
        route: '/rendimientos',
        role: 'manager'
    },
    {
        id: 'crear-rendimiento-btn',
        title: 'Nuevo Rendimiento',
        content: 'Pulsa aquí para crear un vínculo de aprovechamiento.',
        target: '#btn-nuevo-rendimiento',
        position: 'bottom',
        interaction: 'click',
        role: 'manager'
    },
    {
        id: 'form-rendimiento-save',
        title: 'Define el Aprovechamiento',
        content: 'Elige el producto bruto y ponle nombre al trabajado (ej: Papa Pelada). Pulsa "GUARDAR".',
        target: '#rendimiento-form',
        position: 'top',
        requiredAction: 'yield-created',
        role: 'manager'
    },
    {
        id: 'edit-rendimiento-btn',
        title: 'Corregir Rendimiento',
        content: 'Si necesitas cambiar el porcentaje de merma, pulsa "Editar" en la tarjeta.',
        target: '#btn-edit-rendimiento',
        position: 'bottom',
        interaction: 'click',
        role: 'manager'
    },
    {
        id: 'form-rendimiento-edit-save',
        title: 'Actualiza el Cálculo',
        content: 'Ajusta los valores y guarda para que tus costos se actualicen automáticamente.',
        target: '#rendimiento-form',
        position: 'top',
        requiredAction: 'yield-created',
        role: 'manager'
    },
    {
        id: 'delete-rendimiento-btn',
        title: 'Eliminar Vínculo',
        content: 'Si ya no fabricas este producto trabajado, puedes eliminarlo aquí.',
        target: '#btn-delete-rendimiento',
        position: 'bottom',
        interaction: 'click',
        role: 'manager'
    },
    {
        id: 'wait-yield-deleted',
        title: 'Rendimiento Eliminado',
        content: 'El vínculo ha sido eliminado correctamente.',
        target: 'body',
        position: 'center',
        requiredAction: 'yield-deleted',
        role: 'manager'
    },
    {
        id: 'procesar-stock-btn',
        title: 'Procesar Material',
        content: 'Cuando peles las papas, usa este botón para transformar el stock.',
        target: '#btn-procesar-stock',
        position: 'left',
        interaction: 'click',
        role: 'manager'
    },
    {
        id: 'procesar-stock-action',
        title: 'Confirma la Transformación',
        content: 'Pon la cantidad bruta y dale a "PROCESAR". Verás cómo se descuenta el bruto y suma el neto.',
        target: '#procesar-modal-content',
        position: 'top',
        requiredAction: 'yield-processed',
        role: 'manager'
    },
    // CAJERO - BIENVENIDA AL MENÚ
    {
        id: 'cajero-nav-menu',
        title: '🍽️ Tu Menú',
        content: 'Aquí puedes consultar todos los platos disponibles con sus precios e ingredientes. Es tu referencia antes de atender a un cliente.',
        target: '#nav-link-platos',
        position: 'bottom',
        route: '/platos',
        role: 'cajero'
    },
    {
        id: 'cajero-ver-plato',
        title: 'Detalle de un Plato',
        content: 'Pulsa "Ver Detalle Receta" en cualquier tarjeta para ver los ingredientes, el precio y el margen del plato.',
        target: '#btn-nuevo-plato',  // No existe para cajero, apunta a body como fallback
        position: 'center',
        role: 'cajero'
    },
    // MENU (MANAGER)
    {
        id: 'nav-menu',
        title: '3. Tu Menú',
        content: '¡Ya casi eres un experto! Vamos a crear una receta en el Menú.',
        target: '#nav-link-platos',
        position: 'bottom',
        route: '/platos',
        role: 'manager'
    },
    {
        id: 'crear-plato-btn',
        title: 'Nueva Receta',
        content: 'Pulsa para abrir el creador de platos.',
        target: '#btn-nuevo-plato',
        position: 'bottom',
        interaction: 'click',
        role: 'manager'
    },
    {
        id: 'form-plato-save',
        title: 'Ingeniería de Menú',
        content: 'Añade los ingredientes (¡usa los trabajados para ver el costo real!). Pulsa "GUARDAR" al terminar.',
        target: '#plato-form',
        position: 'top',
        requiredAction: 'plato-created',
        role: 'manager'
    },
    // CAJERO - VENTAS
    {
        id: 'cajero-nav-ordenes',
        title: '🧾 Registrar una Venta',
        content: 'Aquí gestionas todas las ventas del negocio. Puedes registrar nuevas órdenes y consultar el historial.',
        target: '#nav-link-ordenes',
        position: 'bottom',
        route: '/ordenes',
        role: 'cajero'
    },
    {
        id: 'cajero-nueva-orden-btn',
        title: 'Nueva Venta',
        content: 'Pulsa "Registrar Venta" para abrir el panel de ventas.',
        target: '#btn-nueva-orden',
        position: 'bottom',
        interaction: 'click',
        role: 'cajero'
    },
    {
        id: 'cajero-form-orden',
        title: 'Añade los Platos',
        content: 'Selecciona el plato y la cantidad. Puedes añadir varios platos a la misma venta pulsando "Añadir Plato". Cuando termines pulsa "CONFIRMAR Y PAGAR".',
        target: '#orden-form',
        position: 'top',
        requiredAction: 'order-created',
        role: 'cajero'
    },
    {
        id: 'cajero-estados-orden',
        title: 'Estados de una Orden',
        content: 'Cada venta puede estar Pendiente, Pagada o Anulada. Usa los botones "PAGAR" para cobrar y "ANULAR" para cancelar si hubo un error. El stock se devuelve automáticamente al anular.',
        target: '#nav-link-ordenes',
        position: 'bottom',
        role: 'cajero'
    },
    // ORDENES (MANAGER)
    {
        id: 'nav-ordenes',
        title: '4. Ventas',
        content: 'Por último, registra una venta en la pestaña Órdenes.',
        target: '#nav-link-ordenes',
        position: 'bottom',
        route: '/ordenes',
        role: 'manager'
    },
    {
        id: 'nueva-orden-btn',
        title: 'Registrar Venta',
        content: 'Pulsa para abrir el panel de ventas.',
        target: '#btn-nueva-orden',
        position: 'bottom',
        interaction: 'click',
        role: 'manager'
    },
    {
        id: 'form-orden-save',
        title: 'Confirma la Venta',
        content: 'Elige el plato y pulsa "CONFIRMAR Y PAGAR". Esto descontará el stock automáticamente.',
        target: '#orden-form',
        position: 'top',
        requiredAction: 'order-created',
        role: 'manager'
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
    const { user } = useAuth();
    const [isActive, setIsActive] = useState(false);
    const [currentStepIndex, setCurrentStepIndex] = useState(0);

    // Cargar estado de tutorial según el rol del usuario
    useEffect(() => {
        if (user?.rol) {
            const key = `tutorial_completed_${user.rol}`;
            const completed = localStorage.getItem(key) === 'true';
            if (!completed) {
                setIsActive(true);
            }
        }
    }, [user?.rol]);
    
    // Memoizar los pasos filtrados y personalizados por rol
    const filteredSteps = React.useMemo(() => {
        const steps = TUTORIAL_STEPS.filter(step => {
            if (!step.role) return true; // Pasos genéricos como welcome y fin
            return step.role === user?.rol;
        });

        // Personalizar contenido de pasos genéricos según rol
        return steps.map(step => {
            if (step.id === 'welcome') {
                if (user?.rol === 'cajero') {
                    return { ...step, title: '¡Bienvenido, Cajero! 🧾', content: 'Te mostramos cómo registrar ventas y consultar el menú en segundos. ¿Empezamos?' };
                }
            }
            if (step.id === 'tutorial-fin') {
                if (user?.rol === 'cajero') {
                    return { ...step, title: '¡Listo para trabajar! ✅', content: 'Ya conoces todo lo que necesitas. Recuerda: Menú para consultar platos, Órdenes para registrar ventas. ¡Mucho éxito!' };
                }
            }
            return step;
        });
    }, [user?.rol]);

    const currentStep = useMemo(() => filteredSteps[currentStepIndex], [filteredSteps, currentStepIndex]);

    const startTutorial = useCallback(() => {
        setCurrentStepIndex(0);
        setIsActive(true);
    }, []);

    const completeTutorial = useCallback(() => {
        setIsActive(false);
        if (user?.rol) {
            localStorage.setItem(`tutorial_completed_${user.rol}`, 'true');
        }
    }, [user?.rol]);

    const nextStep = useCallback(() => {
        if (currentStepIndex < filteredSteps.length - 1) {
            setCurrentStepIndex(prev => prev + 1);
        } else {
            completeTutorial();
        }
    }, [currentStepIndex, filteredSteps.length, completeTutorial]);

    const prevStep = useCallback(() => {
        if (currentStepIndex > 0) {
            setCurrentStepIndex(prev => prev - 1);
        }
    }, [currentStepIndex]);

    const skipTutorial = useCallback(() => {
        completeTutorial();
    }, [completeTutorial]);

    const restartTutorial = useCallback(() => {
        if (user?.rol) {
            localStorage.removeItem(`tutorial_completed_${user.rol}`);
        }
        setCurrentStepIndex(0);
        setIsActive(true);
    }, [user?.rol]);

    const advanceIfBlocked = useCallback(() => {
        nextStep();
    }, [nextStep]);

    const contextValue = useMemo(() => ({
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
    }), [
        isActive,
        currentStep,
        currentStepIndex,
        nextStep,
        prevStep,
        skipTutorial,
        startTutorial,
        restartTutorial,
        advanceIfBlocked,
        filteredSteps
    ]);

    return (
        <TutorialContext.Provider value={contextValue}>
            {children}
        </TutorialContext.Provider>
    );
};

TutorialProvider.propTypes = {
    children: PropTypes.node.isRequired
};

export const useTutorial = () => useContext(TutorialContext);
