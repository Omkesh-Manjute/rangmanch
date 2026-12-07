import type { Customer, RentalOrder, WhatsAppConfig, WhatsAppTemplateKey } from './types';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateShort(dateStr?: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function normalizeIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function renderWhatsAppTemplate(
  templateKey: WhatsAppTemplateKey,
  config: WhatsAppConfig,
  customer: Customer,
  order?: RentalOrder
): string {
  const raw = config.templates[templateKey];
  const costumeSummary = order
    ? order.items.map((i) => `${i.quantity}x ${i.costumeName}`).join(', ')
    : 'your costume rental';
  const balanceDue = order ? Math.max(0, order.totalRent - order.advancePaid) : 0;

  return raw
    .replaceAll('{customer_name}', customer.name)
    .replaceAll('{shop_name}', config.shopName)
    .replaceAll('{booking_code}', order?.bookingCode ?? 'Inquiry')
    .replaceAll('{costume_name}', costumeSummary)
    .replaceAll('{pickup_date}', order ? formatDateShort(order.pickupDate) : 'TBD')
    .replaceAll('{return_date}', order ? formatDateShort(order.expectedReturnDate) : 'TBD')
    .replaceAll('{total_rent}', order ? formatINR(order.totalRent) : '₹0')
    .replaceAll('{advance_paid}', order ? formatINR(order.advancePaid) : '₹0')
    .replaceAll('{balance_due}', formatINR(balanceDue));
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizeIndianPhone(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
