/* ============================================================
   features/admin/admin-reports-export.js  –  Exportación Excel/CSV & Impresión
   ============================================================ */

import { IntipalkaApi } from '../../core/api-client.js';
import { showAdminToast, getOrders, getHistoricalOrders } from './admin-shared.js';

export function getPaymentPriority(methodStr) {
    const m = (methodStr || '').toLowerCase();
    if (m.includes('efectivo')) return 1;
    if (m.includes('tarjeta') || m.includes('visa') || m.includes('mastercard')) return 2;
    if (m.includes('digital') || m.includes('yape') || m.includes('plin')) return 3;
    return 4;
}

export function getPaymentBadgeClass(methodStr) {
    const p = getPaymentPriority(methodStr);
    if (p === 1) return 'pay-tag--efectivo';
    if (p === 2) return 'pay-tag--tarjeta';
    if (p === 3) return 'pay-tag--digital';
    return '';
}

export function buildCombinedOrders(liveOrders) {
    const combinedOrders = [...liveOrders];
    getHistoricalOrders().forEach(ho => {
        if (!combinedOrders.some(o => o.code === ho.code)) {
            combinedOrders.push(ho);
        }
    });
    return combinedOrders;
}

export function triggerClientFallbackExcelDownload() {
    const combined = buildCombinedOrders(getOrders());
    combined.sort((a, b) => getPaymentPriority(a.paymentMethod) - getPaymentPriority(b.paymentMethod));

    const csvRows = [
        ['REPORTE GENERAL DE VENTAS E HISTORIAL DE PEDIDOS - EL INTIPALKA'],
        ['Codigo', 'Cliente', 'Fecha / Hora', 'Detalle de Platos', 'Metodo de Pago', 'Estado de Pago', 'Total (S/)']
    ];

    combined.forEach(o => {
        const isPaid = Boolean(o.paid || o.stage >= 3);
        const detail = (o.items || []).map(i => `${i.qty}x ${i.name}`).join(' + ');
        csvRows.push([
            o.code,
            `"${(o.clientName || '').replace(/"/g, '""')}"`,
            `"${(o.createdAt || 'Hoy').replace(/"/g, '""')}"`,
            `"${detail.replace(/"/g, '""')}"`,
            `"${(o.paymentMethod || '').replace(/"/g, '""')}"`,
            isPaid ? 'Pagado (Cancelado)' : 'Pendiente',
            Number(o.total || 0).toFixed(2)
        ]);
    });

    const csvContent = '\uFEFF' + csvRows.map(r => r.join(';')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Reporte_Ventas_El_Intipalka.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function bindReportExportActions(printReportBtn, exportCsvBtn) {
    if (printReportBtn) {
        printReportBtn.addEventListener('click', () => {
            showAdminToast('🖨️ Abriendo vista de impresión...');
            setTimeout(() => window.print(), 120);
        });
    }

    if (exportCsvBtn) {
        exportCsvBtn.addEventListener('click', async () => {
            exportCsvBtn.disabled = true;
            try {
                const xlsxBlob = await IntipalkaApi.downloadExcelBlob();
                const blobUrl = URL.createObjectURL(xlsxBlob);
                const link = document.createElement('a');
                link.href = blobUrl;
                link.download = 'Reporte_Estadisticas_El_Intipalka.xlsx';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
                showAdminToast('✔ Libro Excel (.xlsx con 3 hojas) descargado correctamente');
            } catch (_) {
                triggerClientFallbackExcelDownload();
                showAdminToast('✔ Archivo Excel local (Reporte_Ventas_El_Intipalka.csv) descargado');
            } finally {
                exportCsvBtn.disabled = false;
            }
        });
    }
}
