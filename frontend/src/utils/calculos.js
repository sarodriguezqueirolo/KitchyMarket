import { getConversionFactor } from './conversiones';

// Cálculos Financieros
export const calcularCostoPlato = (plato) => {
    return plato.ingredientes.reduce((total, ing) => {
        const factor = getConversionFactor(ing.unidad_receta, ing.producto.unidad)
        const cantidadBase = ing.cantidad * factor
        return total + (cantidadBase * (ing.producto.costo_unitario || 0))
    }, 0)
}

export const calcularMargen = (plato) => {
    const costo = calcularCostoPlato(plato)
    return (plato.precio_venta || 0) - costo
}
