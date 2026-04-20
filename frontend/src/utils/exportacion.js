import * as XLSX from 'xlsx';

export const exportarOrdenesExcel = (ordenes, filterDates) => {
    if (!ordenes || ordenes.length === 0) {
        alert('No hay datos para exportar');
        return;
    }

    // Aplanar los datos para el Excel
    const datosAplanados = ordenes.flatMap(orden => 
        orden.items.map(item => ({
            'ID Venta': orden.id,
            'Estado': orden.status === 'paid' ? 'Pagada' : orden.status === 'pending' ? 'Pendiente' : 'Cancelada',
            'Fecha': new Date(orden.creado_en).toLocaleDateString('es-ES'),
            'Hora': new Date(orden.creado_en).toLocaleTimeString('es-ES'),
            'Plato': item.plato?.nombre || 'Desconocido',
            'Cantidad': item.cantidad,
            'Precio Unitario (€)': item.precio_unitario,
            'Subtotal (€)': item.cantidad * item.precio_unitario,
            'Total de la Orden (€)': orden.total
        }))
    );

    const ws = XLSX.utils.json_to_sheet(datosAplanados);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Historial de Ventas");
    
    // Formatear el nombre del archivo con el rango de fechas
    const nombreArchivo = `Ventas_${filterDates.inicio}_${filterDates.fin}.xlsx`;
    XLSX.writeFile(wb, nombreArchivo);
};
