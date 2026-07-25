import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { productoSchema } from '../schemas/productoSchema'
import { productosService } from '../services/api'

const defaultValues = {
  nombre: '',
  unidad: '',
  unidad_preferida: null,
  cantidad: 0,
  reposicion: 0,
  costo_unitario: 0,
  grupo_id: null,
}

const useProductoForm = (cargarProductos) => {
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [error, setError] = useState(null)
  const [showZeroStockModal, setShowZeroStockModal] = useState(false)
  const [showZeroCostModal, setShowZeroCostModal] = useState(false)

  const form = useForm({
    resolver: zodResolver(productoSchema),
    defaultValues,
  })

  const {
    reset,
    handleSubmit: rhfHandleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = form

  // Watch para que el botón de Numpad muestre el valor en vivo
  const watchedValues = watch()

  const resetForm = () => {
    reset(defaultValues)
    setEditingId(null)
    setShowForm(false)
    setError(null)
    setShowZeroStockModal(false)
    setShowZeroCostModal(false)
  }

  const ejecutarGuardado = async (data) => {
    try {
      if (editingId) {
        await productosService.actualizar(editingId, data)
      } else {
        await productosService.crear(data)
      }
      await cargarProductos()
      resetForm()
      globalThis.dispatchEvent(
        new CustomEvent('tutorial-action', {
          detail: { action: 'product-created' },
        })
      )
    } catch (err) {
      console.error('Error al guardar el producto:', err)
      setError(
        err.response?.data?.detail?.[0]?.msg ||
          err.response?.data?.detail ||
          'Error al guardar el producto'
      )
    }
  }

  const onSubmit = (data) => {
    if (!editingId) {
      if (data.cantidad <= 0) {
        setShowZeroStockModal(true)
        return
      }
      if (data.costo_unitario <= 0) {
        setShowZeroCostModal(true)
        return
      }
    }
    ejecutarGuardado(data)
  }

  /** Carga los valores de un producto existente en el formulario para editar */
  const handleEditar = (producto) => {
    setValue('nombre', producto.nombre)
    setValue('unidad', producto.unidad)
    setValue('unidad_preferida', producto.unidad_preferida || null)
    setValue('cantidad', producto.cantidad)
    setValue('reposicion', producto.reposicion)
    setValue('costo_unitario', producto.costo_unitario || 0)
    setValue('grupo_id', producto.grupo_id ?? null)
    setEditingId(producto.id)
    setShowForm(true)
  }

  return {
    // React Hook Form
    form,
    register: form.register,
    handleSubmit: rhfHandleSubmit(onSubmit),
    setValue,
    watch,
    errors,
    watchedValues,

    // Estados del hook
    showForm,
    setShowForm,
    editingId,
    error,
    resetForm,
    handleEditar,
    ejecutarGuardado: () => ejecutarGuardado(watchedValues),

    // Modales de confirmación
    showZeroStockModal,
    setShowZeroStockModal,
    showZeroCostModal,
    setShowZeroCostModal,
  }
}

export default useProductoForm
