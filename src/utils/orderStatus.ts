import type { OrderStatus } from '@/types';

export interface StatusMeta {
  value: OrderStatus;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  dotClass: string;
  actionLabel?: string;
}

export const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'SERVED',
  'PAID',
];

export const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  PENDING: {
    value: 'PENDING',
    label: 'En attente',
    shortLabel: 'Attente',
    description: 'Commande enregistrée, en attente de validation par la caisse.',
    badgeClass:
      'bg-amber-400/15 text-amber-200 border-amber-400/35 light:bg-amber-100 light:text-amber-900 light:border-amber-500/45',
    dotClass: 'bg-amber-300',
    actionLabel: 'Confirmer',
  },
  CONFIRMED: {
    value: 'CONFIRMED',
    label: 'Confirmée',
    shortLabel: 'Confirmée',
    description: 'Commande validée, prête à être transmise en cuisine.',
    badgeClass:
      'bg-sky-400/15 text-sky-200 border-sky-400/35 light:bg-sky-100 light:text-sky-900 light:border-sky-500/45',
    dotClass: 'bg-sky-300',
    actionLabel: 'Envoyer en cuisine',
  },
  PREPARING: {
    value: 'PREPARING',
    label: 'En cuisine',
    shortLabel: 'Cuisine',
    description: 'Nos chefs préparent votre commande. Facture disponible.',
    badgeClass:
      'bg-[#D98C4A]/20 text-[#F5C596] border-[#D98C4A]/45 light:bg-orange-100 light:text-orange-900 light:border-orange-500/45',
    dotClass: 'bg-[#D98C4A]',
    actionLabel: 'Marquer servie',
  },
  SERVED: {
    value: 'SERVED',
    label: 'Servie',
    shortLabel: 'Servie',
    description: 'Commande servie à table. En attente de règlement à la caisse.',
    badgeClass:
      'bg-lime-400/15 text-lime-200 border-lime-400/35 light:bg-lime-100 light:text-lime-900 light:border-lime-600/40',
    dotClass: 'bg-lime-300',
    actionLabel: 'Encaisser',
  },
  PAID: {
    value: 'PAID',
    label: 'Payée',
    shortLabel: 'Payée',
    description: 'Commande réglée et clôturée définitivement.',
    badgeClass:
      'bg-emerald-500/20 text-emerald-200 border-emerald-400/45 light:bg-emerald-100 light:text-emerald-900 light:border-emerald-600/45',
    dotClass: 'bg-emerald-400',
  },
  CANCELLED: {
    value: 'CANCELLED',
    label: 'Annulée',
    shortLabel: 'Annulée',
    description: 'Commande annulée.',
    badgeClass:
      'bg-rose-500/15 text-rose-200 border-rose-400/40 light:bg-rose-100 light:text-rose-900 light:border-rose-500/45',
    dotClass: 'bg-rose-400',
  },
};

export const VALID_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['SERVED', 'CANCELLED'],
  SERVED: ['PAID'],
  PAID: [],
  CANCELLED: [],
};

export function getAllowedNextStatuses(status: OrderStatus): OrderStatus[] {
  return VALID_STATUS_TRANSITIONS[status] ?? [];
}

export function canTransitionStatus(from: OrderStatus, to: OrderStatus): boolean {
  return VALID_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isOrderImmutable(status: OrderStatus): boolean {
  return status === 'PAID' || status === 'CANCELLED';
}

export function canGenerateInvoice(status: OrderStatus): boolean {
  return status === 'PREPARING' || status === 'SERVED' || status === 'PAID';
}

export function getPrimaryNextStatus(status: OrderStatus): OrderStatus | null {
  const candidates = VALID_STATUS_TRANSITIONS[status].filter((s) => s !== 'CANCELLED');
  return candidates[0] ?? null;
}
