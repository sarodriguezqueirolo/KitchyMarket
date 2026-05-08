import { getConversionFactor } from './conversiones';

// Cálculos Financieros
export const calcularCostoPlato = (plato, todosLosRendimientos = []) => {
    return (plato.ingredientes || []).reduce((total, ing) => {
        if (!ing.producto) return total;
        
        const factor = getConversionFactor(ing.unidad_receta, ing.producto.unidad)
        let cantidadBase = ing.cantidad * factor
        
        // Buscar el objeto rendimiento si solo tenemos el ID (útil en formularios reactivos)
        let rendimiento = ing.rendimiento;
        if (!rendimiento && ing.rendimiento_id && todosLosRendimientos.length > 0) {
            rendimiento = todosLosRendimientos.find(r => r.id === Number(ing.rendimiento_id));
        }

        // Si usa rendimiento, necesitamos más producto bruto para obtener esa cantidad trabajada
        if (rendimiento && rendimiento.porcentaje_rendimiento > 0) {
            cantidadBase = cantidadBase / rendimiento.porcentaje_rendimiento
        }
        
        return total + (cantidadBase * (ing.producto.costo_unitario || 0))
    }, 0)
}

export const calcularMargen = (plato, todosLosRendimientos = []) => {
    const costo = calcularCostoPlato(plato, todosLosRendimientos)
    return (plato.precio_venta || 0) - costo
}
