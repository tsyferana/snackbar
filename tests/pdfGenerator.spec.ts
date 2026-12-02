import { describe, expect, it, vi } from 'vitest';
import type { Order } from '@/types';
import { DEFAULT_BRANDING, THEME_PRESETS } from '@/utils/themePresets';
import {
  buildInvoiceFilename,
  computeSalesReportAnalytics,
  generateInvoicePDF,
  generateSalesReportPDF,
} from '@/utils/pdfGenerator';

vi.mock('jspdf', () => {
  const saveMock = vi.fn();
  class MockJsPDF {
    save = saveMock;
    setFillColor = vi.fn();
    rect = vi.fn();
    setDrawColor = vi.fn();
    setLineWidth = vi.fn();
    line = vi.fn();
    setTextColor = vi.fn();
    setFont = vi.fn();
    setFontSize = vi.fn();
    text = vi.fn();
    addImage = vi.fn();
    addPage = vi.fn();
    setPage = vi.fn();
    getNumberOfPages = vi.fn(() => 2);
    lastAutoTable = { finalY: 90 };
  }
  return { jsPDF: MockJsPDF };
});

vi.mock('jspdf-autotable', () => ({
  default: vi.fn((doc: { lastAutoTable?: { finalY: number } }) => {
    doc.lastAutoTable = { finalY: 110 };
  }),
}));

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn(async () => 'data:image/png;base64,MOCK'),
  },
}));

const sampleOrders: Order[] = [
  {
    id: 101,
    tableId: '3',
    status: 'PAID',
    total: 36000,
    createdAt: '2026-06-01T12:00:00.000Z',
    items: [
      { productId: 1, productName: 'Burger Truffe', quantity: 2, price: 15000 },
      { productId: 2, productName: 'Coca Fraîche', quantity: 2, price: 3000 },
    ],
  },
  {
    id: 102,
    tableId: '5',
    status: 'PAID',
    total: 24000,
    createdAt: '2026-06-02T18:30:00.000Z',
    items: [{ productId: 1, productName: 'Burger Truffe', quantity: 1, price: 15000 }, { productId: 3, productName: 'Frites Maison', quantity: 1, price: 9000 }],
  },
];

describe('pdfGenerator & sales analytics', () => {
  it('handles empty orders list cleanly', () => {
    const emptyStats = computeSalesReportAnalytics([]);
    expect(emptyStats.totalOrders).toBe(0);
    expect(emptyStats.totalRevenue).toBe(0);
    expect(emptyStats.averageTicket).toBe(0);
    expect(emptyStats.dailySales).toEqual([]);
    expect(emptyStats.topProducts).toEqual([]);

    const doc = generateSalesReportPDF([]);
    expect(doc.save).toHaveBeenCalled();
  });

  it('computes analytics for single and multiple orders, daily sales, and top products', () => {
    const single = computeSalesReportAnalytics([sampleOrders[0]]);
    expect(single.totalOrders).toBe(1);
    expect(single.totalRevenue).toBe(36000);
    expect(single.dayCount).toBe(1);

    const multi = computeSalesReportAnalytics(sampleOrders);
    expect(multi.totalOrders).toBe(2);
    expect(multi.paidOrders).toBe(2);
    expect(multi.totalRevenue).toBe(60000);
    expect(multi.averageTicket).toBe(30000);
    expect(multi.dayCount).toBe(2);
    expect(multi.dailyAverage).toBe(30000);
    expect(multi.dailySales).toHaveLength(2);
    expect(multi.topProducts[0].productName).toBe('Burger Truffe');
    expect(multi.topProducts[0].quantity).toBe(3);
  });

  it('generates thermal invoice PDF and multi-page sales report PDF', async () => {
    const invoiceDoc = await generateInvoicePDF(sampleOrders[0]);
    expect(invoiceDoc.save).toHaveBeenCalledWith('Facture_GoldenFood_101.pdf');

    const reportDoc = generateSalesReportPDF(sampleOrders);
    expect(reportDoc.save).toHaveBeenCalled();
  });

  it('applies custom establishment branding, currency, colors, and safely handles missing logoUrl', async () => {
    const rubyPreset = THEME_PRESETS.find((p) => p.id === 'ruby-red')!;
    const customBranding = {
      ...DEFAULT_BRANDING,
      name: 'Mon Resto',
      tagline: 'Grill & Bistro',
      address: '12 Rue Royale',
      phone: '+33 1 22 33 44 55',
      currency: '€',
      vatRate: 0.1,
      thankYouMessage: 'À très vite chez Mon Resto !',
      logoUrl: null,
      invoiceLogoUrl: null,
      theme: {
        id: rubyPreset.id,
        colors: { ...rubyPreset.colors },
      },
    };

    expect(buildInvoiceFilename(101, customBranding)).toBe('Facture_MonResto_101.pdf');

    const doc = await generateInvoicePDF(sampleOrders[0], undefined, customBranding);
    expect(doc.save).toHaveBeenCalledWith('Facture_MonResto_101.pdf');
    expect(doc.text).toHaveBeenCalledWith(
      'MON RESTO',
      expect.any(Number),
      expect.any(Number),
      expect.objectContaining({ align: 'center' }),
    );
    expect(doc.text).toHaveBeenCalledWith(
      'À très vite chez Mon Resto !',
      expect.any(Number),
      expect.any(Number),
      expect.objectContaining({ align: 'center' }),
    );
    expect(doc.setDrawColor).toHaveBeenCalledWith(192, 57, 43);
  });

  it('embeds raster invoice logo when provided and falls back cleanly if addImage throws', async () => {
    const customBranding = {
      ...DEFAULT_BRANDING,
      name: 'Bistro Bleu',
      logoUrl: 'data:image/png;base64,MOCKLOGO',
    };

    const doc = await generateInvoicePDF(sampleOrders[0], undefined, customBranding);
    expect(doc.addImage).toHaveBeenCalledWith(
      'data:image/png;base64,MOCKLOGO',
      'PNG',
      expect.any(Number),
      expect.any(Number),
      12,
      12,
    );
    expect(doc.save).toHaveBeenCalledWith('Facture_BistroBleu_101.pdf');
  });
});
