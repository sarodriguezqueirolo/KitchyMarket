// Unidades soportadas por el sistema de conversión
export const UNIDADES = ['kg', 'g', 'oz', 'l', 'ml', 'und']

// Formatear números para el frontend
export const formatear = (valor, unidad) => {
    if (valor === undefined || valor === null) return '0'
    const u = unidad?.toLowerCase()
    if (u === 'kg' || u === 'l') {
        return Number(valor).toLocaleString('es-ES', { maximumFractionDigits: 3 })
    }
    if (u === 'oz') {
        return Number(valor).toLocaleString('es-ES', { maximumFractionDigits: 4 })
    }
    return Math.round(valor).toString()
}

// Calcula el valor convertido a unidad base para mostrar al usuario o para cálculos
export const getConversionFactor = (unidadReceta, unidadBase) => {
    if (!unidadReceta || unidadReceta === unidadBase) return 1
    const factores = {
        'g->kg': 0.001, 'kg->g': 1000,
        'ml->l': 0.001, 'l->ml': 1000,
        'oz->g': 28.3495, 'oz->kg': 0.0283495,
    }
    return factores[`${unidadReceta}->${unidadBase}`] || 1
}

export const getConversionHint = (ing, productos) => {
    const prod = productos.find(p => p.id === Number.parseInt(ing.producto_id))
    if (!prod || !ing.unidad_receta || ing.unidad_receta === prod.unidad || !ing.cantidad) return null
    const factor = getConversionFactor(ing.unidad_receta, prod.unidad)
    if (factor === 1) return null
    const convertido = Number.parseFloat(ing.cantidad) * factor
    return `≈ ${formatear(convertido, prod.unidad)} ${prod.unidad} en stock`
}
