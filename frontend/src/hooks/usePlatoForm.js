import { useCallback, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { platoSchema } from '../schemas/platoSchema';
import { platosService } from '../services/api';

const emptyForm = { nombre: '', precio_venta: 0, grupo_id: null, ingredientes: [] };

const usePlatoForm = (productos, cargarDatos, selectedManager = null) => {
    const { control, register, handleSubmit: rhfHandleSubmit, formState: { errors }, reset, setValue, watch, trigger } = useForm({
        resolver: zodResolver(platoSchema),
        defaultValues: emptyForm,
    });

    const { fields, append, remove } = useFieldArray({ control, name: 'ingredientes' });

    // UI state (no mezclar con RHF)
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [showZeroPriceModal, setShowZeroPriceModal] = useState(false);
    const [error, setError] = useState(null);

    // Agregar ingrediente
    const agregarIngrediente = useCallback(() => {
        append({ producto_id: '', cantidad: 0, unidad_receta: '', rendimiento_id: null });
    }, [append]);

    // Actualizar campo de un ingrediente (usado por Numpad y PremiumSelect)
    const actualizarIngrediente = useCallback((index, campo, valor) => {
        const current = watch(`ingredientes.${index}`);
        if (!current) return;

        if (campo === 'producto_id') {
            const pid = Number.parseInt(valor);
            const prod = productos.find(p => p.id === pid);
            const unidad = prod?.unidad_preferida || prod?.unidad || '';
            // Necesitamos reemplazar el objeto entero
            setValue(`ingredientes.${index}`, {
                ...current,
                producto_id: pid,
                rendimiento_id: null,
                unidad_receta: unidad,
            }, { shouldValidate: true });
        } else if (campo === 'cantidad') {
            setValue(`ingredientes.${index}.cantidad`, Number.parseFloat(valor) || 0, { shouldValidate: true });
        } else if (campo === 'rendimiento_id') {
            setValue(`ingredientes.${index}.rendimiento_id`, valor ? Number.parseInt(valor) : null, { shouldValidate: true });
        } else {
            setValue(`ingredientes.${index}.${campo}`, valor, { shouldValidate: true });
        }
    }, [watch, productos, setValue]);

    // Eliminar ingrediente
    const eliminarIngrediente = useCallback((index) => {
        remove(index);
    }, [remove]);

    // Limpiar formulario
    const resetForm = useCallback(() => {
        reset(emptyForm);
        setEditingId(null);
        setShowForm(false);
        setShowZeroPriceModal(false);
        setError(null);
    }, [reset]);

    // Ejecutar guardado
    const ejecutarGuardadoImpl = useCallback(async (data) => {
        try {
            if (editingId) {
                await platosService.actualizar(editingId, data);
            } else {
                const payload = { ...data };
                if (selectedManager && selectedManager !== '') {
                    payload.created_by_id = Number.parseInt(selectedManager);
                }
                await platosService.crear(payload);
            }
            resetForm();
            globalThis.dispatchEvent(new CustomEvent('tutorial-action', { detail: { action: 'plato-created' } }));
            await cargarDatos(true);
        } catch (err) {
            const msg = err.response?.data?.detail?.[0]?.msg || err.response?.data?.detail || 'Error al guardar el plato';
            setError(msg);
        }
    }, [editingId, selectedManager, resetForm, cargarDatos]);

    // Submit del formulario (RHF ya valida con Zod)
    const onSubmit = useCallback(async (data) => {
        if (data.precio_venta === 0) {
            setShowZeroPriceModal(true);
            return;
        }
        await ejecutarGuardadoImpl(data);
    }, [ejecutarGuardadoImpl]);

    const handleSubmit = rhfHandleSubmit(onSubmit);

    // Confirmar guardado desde modal de precio 0
    const confirmarGuardadoConCero = useCallback(async () => {
        setShowZeroPriceModal(false);
        const data = watch();
        await ejecutarGuardadoImpl(data);
    }, [watch, ejecutarGuardadoImpl]);

    // Cargar datos para editar
    const handleEditar = useCallback(async (id) => {
        try {
            const res = await platosService.obtener(id);
            const plato = res.data;
            reset({
                nombre: plato.nombre,
                precio_venta: plato.precio_venta || 0,
                grupo_id: plato.grupo_id || null,
                ingredientes: (plato.ingredientes || []).map(i => ({
                    producto_id: i.producto_id,
                    cantidad: i.cantidad,
                    unidad_receta: i.unidad_receta || i.producto?.unidad_preferida || i.producto?.unidad || '',
                    rendimiento_id: i.rendimiento_id,
                })),
            });
            setEditingId(id);
            setShowForm(true);
        } catch (err) {
            console.error('Error al obtener detalles del plato:', err);
        }
    }, [reset]);

    return {
        // RHF
        register,
        errors,
        fields,
        watch,
        setValue,
        trigger,
        control,

        // UI state
        showForm,
        setShowForm,
        editingId,
        showZeroPriceModal,
        setShowZeroPriceModal,
        error,
        setError,

        // Actions
        agregarIngrediente,
        actualizarIngrediente,
        eliminarIngrediente,
        handleSubmit,
        handleEditar,
        ejecutarGuardado: confirmarGuardadoConCero,
        resetForm,
    };
};

export default usePlatoForm;
