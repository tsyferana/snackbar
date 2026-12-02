import { describe, expect, it } from 'vitest';
import {
  canGenerateInvoice,
  canTransitionStatus,
  getAllowedNextStatuses,
  isOrderImmutable,
} from '@/utils/orderStatus';

describe('orderStatus lifecycle rules', () => {
  it('allows only valid forward transitions and cancellations prior to PAID', () => {
    expect(canTransitionStatus('PENDING', 'CONFIRMED')).toBe(true);
    expect(canTransitionStatus('PENDING', 'CANCELLED')).toBe(true);
    expect(canTransitionStatus('PENDING', 'PAID')).toBe(false);
    expect(canTransitionStatus('CONFIRMED', 'PREPARING')).toBe(true);
    expect(canTransitionStatus('PREPARING', 'SERVED')).toBe(true);
    expect(canTransitionStatus('SERVED', 'PAID')).toBe(true);
    expect(canTransitionStatus('SERVED', 'PENDING')).toBe(false);
  });

  it('treats PAID and CANCELLED orders as strictly immutable', () => {
    expect(isOrderImmutable('PAID')).toBe(true);
    expect(isOrderImmutable('CANCELLED')).toBe(true);
    expect(isOrderImmutable('PREPARING')).toBe(false);

    expect(getAllowedNextStatuses('PAID')).toEqual([]);
    expect(getAllowedNextStatuses('CANCELLED')).toEqual([]);
    expect(canTransitionStatus('PAID', 'SERVED')).toBe(false);
  });

  it('enables invoice generation starting at PREPARING', () => {
    expect(canGenerateInvoice('PENDING')).toBe(false);
    expect(canGenerateInvoice('CONFIRMED')).toBe(false);
    expect(canGenerateInvoice('PREPARING')).toBe(true);
    expect(canGenerateInvoice('SERVED')).toBe(true);
    expect(canGenerateInvoice('PAID')).toBe(true);
    expect(canGenerateInvoice('CANCELLED')).toBe(false);
  });
});
