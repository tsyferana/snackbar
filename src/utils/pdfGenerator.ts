import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getActivePinia } from 'pinia';
import QRCode from 'qrcode';
import { loadBrandingFromLocalStorage } from '@/services/settings.service';
import { useBrandingStore } from '@/stores/branding.store';
import type { Order } from '@/types';
import type { BrandingConfig } from '@/types/branding';
import { hexToRgbTuple, pickAccessibleInk } from './colors';
import {
  computeVATBreakdown,
  formatDate,
  formatDateTime,
  formatPrice,
  formatTime,
  toIsoDateKey,
} from './formatters';
import { ORDER_STATUS_META } from './orderStatus';
import { DEFAULT_BRANDING } from './themePresets';

export interface DailySalesPoint {
  dateKey: string;
  dateLabel: string;
  ordersCount: number;
  revenue: number;
}

export interface TopProductPoint {
  productId: number;
  productName: string;
  quantity: number;
  revenue: number;
}

export interface SalesReportAnalytics {
  totalOrders: number;
  paidOrders: number;
  activeOrders: number;
  cancelledOrders: number;
  totalRevenue: number;
  averageTicket: number;
  dayCount: number;
  dailyAverage: number;
  dailySales: DailySalesPoint[];
  topProducts: TopProductPoint[];
}

export function getActiveBrandingForPdf(override?: BrandingConfig): BrandingConfig {
  if (override) return override;
  try {
    if (getActivePinia()) {
      return useBrandingStore().activeConfig;
    }
    return loadBrandingFromLocalStorage();
  } catch {
    return DEFAULT_BRANDING;
  }
}

export function slugifyBrandName(name: string): string {
  const cleaned = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '');
  return cleaned || 'GoldenFood';
}

export function buildInvoiceFilename(orderId: number, branding?: BrandingConfig): string {
  const active = getActiveBrandingForPdf(branding);
  return `Facture_${slugifyBrandName(active.name)}_${orderId}.pdf`;
}

function detectPdfImageFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' | null {
  const lower = dataUrl.toLowerCase();
  if (lower.startsWith('data:image/png')) return 'PNG';
  if (lower.startsWith('data:image/jpeg') || lower.startsWith('data:image/jpg')) return 'JPEG';
  if (lower.startsWith('data:image/webp')) return 'WEBP';
  return null;
}

export function buildOrderQrPayload(order: Pick<Order, 'id' | 'tableId' | 'total' | 'qrCode'>): string {
  if (order.qrCode && order.qrCode.trim().length > 0) {
    return order.qrCode;
  }
  return JSON.stringify({
    type: 'GOLDEN_SNACK_ORDER',
    orderId: order.id,
    tableId: order.tableId,
    total: order.total,
  });
}

export function computeSalesReportAnalytics(orders: Order[]): SalesReportAnalytics {
  const safeOrders = Array.isArray(orders) ? orders : [];
  const totalOrders = safeOrders.length;
  const paidList = safeOrders.filter((o) => o.status === 'PAID');
  const cancelledList = safeOrders.filter((o) => o.status === 'CANCELLED');
  const activeList = safeOrders.filter(
    (o) => o.status !== 'PAID' && o.status !== 'CANCELLED',
  );

  const revenueOrders = paidList.length > 0 ? paidList : safeOrders.filter((o) => o.status !== 'CANCELLED');
  const totalRevenue = revenueOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const averageTicket = revenueOrders.length > 0 ? Math.round(totalRevenue / revenueOrders.length) : 0;

  const dailyMap = new Map<string, { ordersCount: number; revenue: number }>();
  for (const order of safeOrders) {
    if (order.status === 'CANCELLED') continue;
    const key = toIsoDateKey(order.createdAt) || 'Inconnu';
    const current = dailyMap.get(key) ?? { ordersCount: 0, revenue: 0 };
    current.ordersCount += 1;
    current.revenue += Number(order.total) || 0;
    dailyMap.set(key, current);
  }

  const dailySales: DailySalesPoint[] = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, data]) => ({
      dateKey,
      dateLabel: dateKey === 'Inconnu' ? 'Date inconnue' : formatDate(dateKey),
      ordersCount: data.ordersCount,
      revenue: data.revenue,
    }));

  const dayCount = dailySales.length;
  const dailyAverage = dayCount > 0 ? Math.round(totalRevenue / dayCount) : 0;

  const productMap = new Map<number, TopProductPoint>();
  for (const order of safeOrders) {
    if (order.status === 'CANCELLED') continue;
    for (const item of order.items ?? []) {
      const existing = productMap.get(item.productId) ?? {
        productId: item.productId,
        productName: item.productName,
        quantity: 0,
        revenue: 0,
      };
      existing.quantity += Number(item.quantity) || 0;
      existing.revenue += (Number(item.quantity) || 0) * (Number(item.price) || 0);
      productMap.set(item.productId, existing);
    }
  }

  const topProducts = Array.from(productMap.values())
    .sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity)
    .slice(0, 10);

  return {
    totalOrders,
    paidOrders: paidList.length,
    activeOrders: activeList.length,
    cancelledOrders: cancelledList.length,
    totalRevenue,
    averageTicket,
    dayCount,
    dailyAverage,
    dailySales,
    topProducts,
  };
}

export async function generateInvoicePDF(
  order: Order,
  providedQrDataUrl?: string,
  brandingOverride?: BrandingConfig,
): Promise<jsPDF> {
  const branding = getActiveBrandingForPdf(brandingOverride);
  const colors = branding.theme.colors;
  const primaryRgb = hexToRgbTuple(colors.primary);
  const vividRgb = hexToRgbTuple(colors.primaryVivid);
  const onPrimaryRgb = hexToRgbTuple(pickAccessibleInk(colors.primary, '#111111', '#FFFFFF'));
  const brandSlug = slugifyBrandName(branding.name);
  const curr = branding.currency || 'Ar';
  const vatPercent = Math.round((branding.vatRate ?? 0.2) * 100);

  const logoSrc = branding.invoiceLogoUrl || branding.logoUrl;
  const logoFormat = logoSrc ? detectPdfImageFormat(logoSrc) : null;
  const hasRasterLogo = Boolean(logoSrc && logoFormat);

  const itemCount = order.items?.length ?? 0;
  const estimatedHeight = Math.max(182, 138 + itemCount * 9);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [80, estimatedHeight],
  });

  // Branded header band
  const headerHeight = hasRasterLogo ? 31 : 27;
  doc.setFillColor(17, 17, 17);
  doc.rect(0, 0, 80, headerHeight, 'F');
  doc.setDrawColor(primaryRgb[0], primaryRgb[1], primaryRgb[2]);
  doc.setLineWidth(0.6);
  doc.line(4, headerHeight - 2, 76, headerHeight - 2);

  let textY = 9.5;
  if (hasRasterLogo && logoSrc && logoFormat) {
    try {
      doc.addImage(logoSrc, logoFormat, 34, 2.5, 12, 12);
      textY = 18;
    } catch {
      textY = 9.5;
    }
  }

  doc.setTextColor(vividRgb[0], vividRgb[1], vividRgb[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(branding.name.toUpperCase(), 40, textY, { align: 'center', maxWidth: 72 });

  doc.setTextColor(245, 230, 211);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  if (branding.tagline) {
    doc.text(branding.tagline, 40, textY + 4.5, { align: 'center', maxWidth: 72 });
  }
  doc.setFontSize(6.4);
  if (branding.address) {
    doc.text(branding.address, 40, textY + 8.5, { align: 'center', maxWidth: 72 });
  }
  if (branding.phone) {
    doc.text(`Tél : ${branding.phone}`, 40, textY + 11.8, { align: 'center' });
  }

  const metaStartY = headerHeight + 6;
  doc.setTextColor(20, 20, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`FACTURE N° GF-${String(order.id).padStart(4, '0')}`, 5, metaStartY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Table : ${order.tableId || '—'}`, 5, metaStartY + 5);
  doc.text(
    `Date : ${formatDate(order.createdAt)} · ${formatTime(order.createdAt)}`,
    5,
    metaStartY + 9.5,
  );
  doc.text(
    `Statut : ${ORDER_STATUS_META[order.status]?.label ?? order.status}`,
    5,
    metaStartY + 14,
  );

  const tableRows = (order.items ?? []).map((item) => [
    String(item.quantity),
    item.productName,
    formatPrice(item.price, curr),
    formatPrice(item.price * item.quantity, curr),
  ]);

  autoTable(doc, {
    startY: metaStartY + 18,
    margin: { left: 4, right: 4 },
    head: [['Qté', 'Produit', 'P.U.', 'Total']],
    body: tableRows.length > 0 ? tableRows : [['—', 'Aucun article', '—', '—']],
    theme: 'plain',
    styles: {
      fontSize: 7.2,
      cellPadding: 1.4,
      textColor: [25, 25, 25],
    },
    headStyles: {
      fillColor: primaryRgb,
      textColor: onPrimaryRgb,
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { cellWidth: 28 },
      2: { halign: 'right', cellWidth: 17 },
      3: { halign: 'right', cellWidth: 19 },
    },
  });

  const lastTable = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable;
  let cursorY = (lastTable?.finalY ?? 75) + 4;

  const { totalHT, vatAmount, totalTTC } = computeVATBreakdown(order.total, branding.vatRate);

  doc.setDrawColor(primaryRgb[0], primaryRgb[1], primaryRgb[2]);
  doc.setLineWidth(0.3);
  doc.line(4, cursorY, 76, cursorY);
  cursorY += 4.5;

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text('Total HT :', 6, cursorY);
  doc.text(formatPrice(totalHT, curr), 74, cursorY, { align: 'right' });
  cursorY += 4.2;

  doc.text(`TVA (${vatPercent}%) :`, 6, cursorY);
  doc.text(formatPrice(vatAmount, curr), 74, cursorY, { align: 'right' });
  cursorY += 5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(
    Math.max(20, Math.round(primaryRgb[0] * 0.65)),
    Math.max(20, Math.round(primaryRgb[1] * 0.65)),
    Math.max(20, Math.round(primaryRgb[2] * 0.65)),
  );
  doc.text('TOTAL TTC :', 6, cursorY);
  doc.text(formatPrice(totalTTC, curr), 74, cursorY, { align: 'right' });
  cursorY += 5;

  // Payment QR Code (always high-contrast black on white)
  let qrDataUrl = providedQrDataUrl;
  if (!qrDataUrl) {
    try {
      qrDataUrl = await QRCode.toDataURL(buildOrderQrPayload(order), {
        width: 180,
        margin: 1,
        color: { dark: '#111111', light: '#FFFFFF' },
      });
    } catch {
      qrDataUrl = undefined;
    }
  }

  if (qrDataUrl) {
    doc.addImage(qrDataUrl, 'PNG', 26, cursorY, 28, 28);
    cursorY += 31;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(70, 70, 70);
    doc.text('Présentez ce QR code en caisse pour régler', 40, cursorY, { align: 'center' });
    cursorY += 5;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(20, 20, 20);
  doc.text(branding.thankYouMessage || DEFAULT_BRANDING.thankYouMessage, 40, cursorY + 2, {
    align: 'center',
  });

  doc.save(`Facture_${brandSlug}_${order.id}.pdf`);
  return doc;
}

export function generateSalesReportPDF(
  orders: Order[],
  periodLabel = 'Période complète',
  brandingOverride?: BrandingConfig,
): jsPDF {
  const branding = getActiveBrandingForPdf(brandingOverride);
  const colors = branding.theme.colors;
  const primaryRgb = hexToRgbTuple(colors.primary);
  const vividRgb = hexToRgbTuple(colors.primaryVivid);
  const lightRgb = hexToRgbTuple(colors.primaryLight);
  const onPrimaryRgb = hexToRgbTuple(pickAccessibleInk(colors.primary, '#111111', '#FFFFFF'));
  const curr = branding.currency || 'Ar';

  const logoSrc = branding.invoiceLogoUrl || branding.logoUrl;
  const logoFormat = logoSrc ? detectPdfImageFormat(logoSrc) : null;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const analytics = computeSalesReportAnalytics(orders);
  const todayIso = toIsoDateKey(new Date()) || 'rapport';

  const drawHeader = (pageTitle: string) => {
    doc.setFillColor(15, 15, 15);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setDrawColor(primaryRgb[0], primaryRgb[1], primaryRgb[2]);
    doc.setLineWidth(0.7);
    doc.line(14, 25, 196, 25);

    let titleX = 14;
    if (logoSrc && logoFormat) {
      try {
        doc.addImage(logoSrc, logoFormat, 14, 5, 16, 16);
        titleX = 34;
      } catch {
        titleX = 14;
      }
    }

    doc.setTextColor(vividRgb[0], vividRgb[1], vividRgb[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(`${branding.name.toUpperCase()} — RAPPORT DES VENTES`, titleX, 12);

    doc.setTextColor(245, 230, 211);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`${pageTitle} · ${periodLabel}`, titleX, 19);
    doc.text(`Édité le ${formatDateTime(new Date())}`, 196, 19, { align: 'right' });
  };

  drawHeader('Synthèse commerciale & analytique');

  autoTable(doc, {
    startY: 34,
    margin: { left: 14, right: 14 },
    head: [['Indicateur', 'Valeur', 'Indicateur', 'Valeur']],
    body: [
      [
        'Total commandes',
        String(analytics.totalOrders),
        'Chiffre d’affaires',
        formatPrice(analytics.totalRevenue, curr),
      ],
      [
        'Commandes payées',
        String(analytics.paidOrders),
        'Ticket moyen',
        formatPrice(analytics.averageTicket, curr),
      ],
      [
        'Commandes en cours',
        String(analytics.activeOrders),
        'Nombre de jours',
        String(analytics.dayCount),
      ],
      [
        'Commandes annulées',
        String(analytics.cancelledOrders),
        'Moyenne / jour',
        formatPrice(analytics.dailyAverage, curr),
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: primaryRgb, textColor: onPrimaryRgb, fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 3 },
  });

  const afterSummaryY =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 75) + 8;

  doc.setTextColor(20, 20, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Ventes par jour', 14, afterSummaryY);

  autoTable(doc, {
    startY: afterSummaryY + 3,
    margin: { left: 14, right: 14 },
    head: [['Date', 'Commandes', 'Chiffre d’affaires']],
    body:
      analytics.dailySales.length > 0
        ? analytics.dailySales.map((d) => [
            d.dateLabel,
            String(d.ordersCount),
            formatPrice(d.revenue, curr),
          ])
        : [['Aucune vente enregistrée', '0', formatPrice(0, curr)]],
    theme: 'striped',
    headStyles: { fillColor: [26, 26, 26], textColor: lightRgb },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
  });

  const afterDailyY =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120) + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Top 10 produits', 14, afterDailyY);

  autoTable(doc, {
    startY: afterDailyY + 3,
    margin: { left: 14, right: 14 },
    head: [['#', 'Produit', 'Quantité vendue', 'Revenu généré']],
    body:
      analytics.topProducts.length > 0
        ? analytics.topProducts.map((p, idx) => [
            String(idx + 1),
            p.productName,
            String(p.quantity),
            formatPrice(p.revenue, curr),
          ])
        : [['—', 'Aucun produit vendu', '0', formatPrice(0, curr)]],
    theme: 'striped',
    headStyles: { fillColor: [26, 26, 26], textColor: lightRgb },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
  });

  if (orders.length > 0) {
    doc.addPage();
    drawHeader('Détail des commandes');
    autoTable(doc, {
      startY: 34,
      margin: { left: 14, right: 14, top: 34 },
      head: [['N°', 'Table', 'Date & Heure', 'Articles', 'Statut', 'Total TTC']],
      body: orders.map((order) => [
        `#${order.id}`,
        order.tableId || '—',
        formatDateTime(order.createdAt),
        String((order.items ?? []).reduce((s, i) => s + i.quantity, 0)),
        ORDER_STATUS_META[order.status]?.label ?? order.status,
        formatPrice(order.total, curr),
      ]),
      theme: 'striped',
      headStyles: { fillColor: primaryRgb, textColor: onPrimaryRgb, fontStyle: 'bold' },
      styles: { fontSize: 8, cellPadding: 2.2 },
      didDrawPage: () => {
        drawHeader('Détail des commandes');
      },
    });
  }

  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    const footerContact = [branding.name, branding.address].filter(Boolean).join(' · ');
    doc.text(`${footerContact} — Page ${i} / ${totalPages}`, 105, 290, { align: 'center' });
  }

  doc.save(`Rapport_Ventes_${slugifyBrandName(branding.name)}_${todayIso}.pdf`);
  return doc;
}
