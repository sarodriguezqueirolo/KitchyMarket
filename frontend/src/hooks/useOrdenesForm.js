import { useCallback, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ordenSchema } from '../schemas/ordenSchema';
import { ordenesService } from '../services/api';

const emptyForm = { items: [{ plato_id: '', cantidad: 1 }] };

const useOrdenesForm = (platos, cargarDatos) => {
    const { control, register, handleSubmit: rhfHandleSubmit, formState: { errors }, reset, setValue, watch } = useForm({
        resolver: zodResolver(ordenSchema),
        defaultValues: emptyForm,
    });

    const { fields, append, remove } = useFieldArray({ control, name: 'items' });

    // UI state
    const [showForm, setShowForm] = useState(false);
    const [error, setError] = useState(null);

    const resetForm = useCallback(() => {
        reset(emptyForm);
        setShowForm(false);
        setError(null);
    }, [reset]);

    const agregarFila = useCallback(() => {
        append({ plato_id: '', cantidad: 1 });
    }, [append]);

    const eliminarFila = useCallback((index) => {
        if (fields.length === 1) return; // No dejar el formulario vacío
        remove(index);
    }, [fields.length, remove]);

    const actualizarItem = useCallback((index, campo, valor) => {
        setValue(`items.${index}.${campo}`, valor === '' ? '' : Number(valor), { shouldValidate: true });
    }, [setValue]);

    const calcularTotalForm = useCallback(() => {
        const items = watch('items');
        return (items || []).reduce((total, item) => {
            const plato = platos.find(p => p.id === Number.parseInt(item.plato_id));
            return total + (Number(item.cantidad) || 0) * (plato?.precio_venta || 0);
        }, 0);
    }, [platos, watch]);

    // Submit
    const onSubmit = useCallback(async (data) => {
        setError(null);
        try {
            const payload = {
                items: data.items.map(item => ({
                    plato_id: Number.parseInt(item.plato_id),
                    cantidad: Number.parseInt(item.cantidad),
                })),
            };
            await ordenesService.crear(payload);
            await cargarDatos();
            resetForm();
            globalThis.dispatchEvent(new CustomEvent('tutorial-action', { detail: { action: 'order-created' } }));
        } catch (err) {
            setError(err.response?.data?.detail || 'Error al procesar la orden');
        }
    }, [cargarDatos, resetForm]);

    const handleSubmit = rhfHandleSubmit(onSubmit);

    return {
        // RHF
        register,
        errors,
        fields,
        watch,
        setValue,
        control,

        // UI state
        showForm,
        setShowForm,
        error,
        setError,

        // Actions
        agregarFila,
        eliminarFila,
        actualizarItem,
        handleSubmit,
        resetForm,
        calcularTotalForm,
    };
};

export default useOrdenesForm;
