import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

export const exportarOrdenesExcel = async (ordenes, filterDates) => {
    if (!ordenes || ordenes.length === 0) {
        alert('No hay datos para exportar');
        return;
    }

    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet('Historial de Ventas');

    // ─── COLORES ────────────────────────────────────────────
    const COLOR_HEADER = '1E3A5F';
    const COLOR_PAGADA = 'D4EDDA';
    const COLOR_PENDIENTE = 'FFF3CD';
    const COLOR_CANCELADA = 'F8D7DA';
    const COLOR_TOTAL_ROW = 'D6E4F0';
    const COLOR_RESUMEN = 'EAF2FB';

    // ─── PRE-CALCULAR MÉTRICAS ──────────────────────────────
    const ordenesPagadas = ordenes.filter(o => o.status === 'paid');
    const ordenesCanceladas = ordenes.filter(o => o.status === 'cancelled' || o.status === 'canceled');
    const ordenesPendientes = ordenes.filter(o => o.status === 'pending');

    const totalVentas = ordenesPagadas.reduce((sum, o) => sum + o.total, 0);
    const montoCancelado = ordenesCanceladas.reduce((sum, o) => sum + o.total, 0);
    const ticketMedio = ordenesPagadas.length > 0 ? totalVentas / ordenesPagadas.length : 0;

    // Plato más vendido (solo en pagadas)
    const conteoPlatos = {};
    ordenesPagadas.forEach(orden => {
        orden.items.forEach(item => {
            const nombre = item.plato?.nombre || 'Desconocido';
            conteoPlatos[nombre] = (conteoPlatos[nombre] || 0) + item.cantidad;
        });
    });
    const platoTop = Object.entries(conteoPlatos).sort((a, b) => b[1] - a[1])[0];

    // ─── TÍTULO PRINCIPAL ───────────────────────────────────
    ws.mergeCells('A1:I1');
    const titleCell = ws.getCell('A1');
    titleCell.value = `Reporte de Ventas — ${filterDates.inicio} al ${filterDates.fin}`;
    titleCell.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + COLOR_HEADER } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).height = 30;

    ws.addRow([]);

    // ─── BLOQUE RESUMEN EJECUTIVO ───────────────────────────
    const agregarFilaResumen = (label, value, formato = null) => {
        ws.mergeCells(`A${ws.rowCount + 1}:D${ws.rowCount + 1}`);
        ws.mergeCells(`E${ws.rowCount}:I${ws.rowCount}`);

        const fila = ws.lastRow;
        const celdaLabel = ws.getCell(`A${fila.number}`);
        const celdaValue = ws.getCell(`E${fila.number}`);

        celdaLabel.value = label;
        celdaValue.value = value;

        [celdaLabel, celdaValue].forEach(cell => {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + COLOR_RESUMEN } };
            cell.alignment = { vertical: 'middle', horizontal: 'left' };
            cell.font = { size: 11 };
            cell.border = { bottom: { style: 'thin', color: { argb: 'FFCCCCCC' } } };
        });

        celdaLabel.font = { bold: true, size: 11 };
        if (formato) celdaValue.numFmt = formato;
        fila.height = 20;
    };

    // Título resumen
    ws.mergeCells(`A${ws.rowCount + 1}:I${ws.rowCount + 1}`);
    const resumenTitle = ws.lastRow.getCell(1);
    resumenTitle.value = '📊 Resumen Ejecutivo';
    resumenTitle.font = { bold: true, size: 12, color: { argb: 'FF' + COLOR_HEADER } };
    resumenTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD6E4F0' } };
    resumenTitle.alignment = { horizontal: 'left', vertical: 'middle' };
    ws.lastRow.height = 22;

    agregarFilaResumen('💰 Total ventas (pagadas)', totalVentas, '#,##0.00 €');
    agregarFilaResumen('🧾 Nº órdenes pagadas', ordenesPagadas.length);
    agregarFilaResumen('⏳ Nº órdenes pendientes', ordenesPendientes.length);
    agregarFilaResumen('🎯 Ticket medio por orden', ticketMedio, '#,##0.00 €');
    agregarFilaResumen('⭐ Plato más vendido', platoTop ? `${platoTop[0]} (${platoTop[1]} uds)` : 'N/A');
    agregarFilaResumen('❌ Órdenes canceladas', ordenesCanceladas.length);
    agregarFilaResumen('💸 Monto cancelado', montoCancelado, '#,##0.00 €');

    ws.addRow([]);

    // ─── CABECERAS TABLA ────────────────────────────────────
    const headerRow = ws.addRow([
        'ID Venta', 'Estado', 'Fecha', 'Hora',
        'Plato', 'Cantidad', 'Precio Unitario (€)', 'Subtotal (€)', 'Total Orden (€)'
    ]);

    headerRow.eachCell(cell => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + COLOR_HEADER } };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.border = { bottom: { style: 'medium', color: { argb: 'FFFFFFFF' } } };
    });
    headerRow.height = 22;

    // ─── DATOS ──────────────────────────────────────────────
    let totalCantidad = 0;


    ordenes.forEach(orden => {
        orden.items.forEach(item => {
            let estadoTexto;
            if (orden.status === 'paid') {
                estadoTexto = 'Pagada';
            } else if (orden.status === 'pending') {
                estadoTexto = 'Pendiente';
            } else {
                estadoTexto = 'Cancelada';
            }

            const subtotal = item.cantidad * item.precio_unitario;

            const row = ws.addRow([
                orden.id,
                estadoTexto,
                new Date(orden.creado_en).toLocaleDateString('es-ES'),
                new Date(orden.creado_en).toLocaleTimeString('es-ES'),
                item.plato?.nombre || 'Desconocido',
                item.cantidad,
                item.precio_unitario,
                subtotal,
                orden.total
            ]);

            let colorFila;
            if (orden.status === 'paid') {
                colorFila = COLOR_PAGADA;
            } else if (orden.status === 'pending') {
                colorFila = COLOR_PENDIENTE;
            } else {
                colorFila = COLOR_CANCELADA;
            }

            row.eachCell(cell => {
                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + colorFila } };
                cell.alignment = { vertical: 'middle', horizontal: 'center' };
                cell.border = { bottom: { style: 'thin', color: { argb: 'FFCCCCCC' } } };
            });

            ['G', 'H', 'I'].forEach(col => {
                ws.getCell(`${col}${row.number}`).numFmt = '#,##0.00 €';
            });

            if (orden.status === 'paid') {
                totalCantidad += item.cantidad;
            }
        });
    });

    // ─── FILA TOTALES ────────────────────────────────────────
    ws.addRow([]);
    const totalRow = ws.addRow([
        '', '', '', '', 'TOTAL (órdenes pagadas)',
        totalCantidad, '', '', totalVentas
    ]);

    totalRow.eachCell(cell => {
        cell.font = { bold: true, size: 11 };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + COLOR_TOTAL_ROW } };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });
    ws.getCell(`I${totalRow.number}`).numFmt = '#,##0.00 €';
    totalRow.height = 20;

    // ─── ANCHO COLUMNAS ─────────────────────────────────────
    ws.columns = [
        { width: 10 },
        { width: 12 },
        { width: 14 },
        { width: 12 },
        { width: 28 },
        { width: 10 },
        { width: 20 },
        { width: 16 },
        { width: 18 },
    ];

    // ─── EXPORTAR ───────────────────────────────────────────
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    saveAs(blob, `Ventas_${filterDates.inicio}_${filterDates.fin}.xlsx`);
};