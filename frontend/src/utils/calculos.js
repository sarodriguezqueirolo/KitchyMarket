import { getConversionFactor } from './conversiones';

// Cálculos Financieros
export const calcularCostoPlato = (plato, todosLosRendimientos = [], productos = []) => {
    return (plato.ingredientes || []).reduce((total, ing) => {
        // Buscar producto por ID si el objeto completo no está disponible
        // (útil para formularios reactivos que solo tienen producto_id)
        let producto = ing.producto;
        if (!producto && ing.producto_id && productos.length > 0) {
            producto = productos.find(p => p.id === Number(ing.producto_id));
        }
        if (!producto) return total;
        
        const factor = getConversionFactor(ing.unidad_receta, producto.unidad)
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
        
        return total + (cantidadBase * (producto.costo_unitario || 0))
    }, 0)
}

export const calcularMargen = (plato, todosLosRendimientos = [], productos = []) => {
    const costo = calcularCostoPlato(plato, todosLosRendimientos, productos)
    return (plato.precio_venta || 0) - costo
}
