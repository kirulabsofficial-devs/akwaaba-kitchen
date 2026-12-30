import { RESTAURANT_CONFIG, getDishSizes, getExtraById } from '../config/restaurantConfig';
import type { BagItem, CheckoutFormState, Dish, ExtraId, SizeId } from '../types/restaurant';

export function formatAmount(amount: number): string {
  return new Intl.NumberFormat('en-GH', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPrice(amount: number): string {
  return `${RESTAURANT_CONFIG.currency.symbol}${formatAmount(amount)}`;
}

export function computeUnitPrice(dish: Dish, sizeId: SizeId, extras: ExtraId[]): number {
  const sizes = getDishSizes(dish.id);
  const size = sizes.find((s) => s.id === sizeId) ?? sizes[0];
  const extrasTotal = extras.reduce((sum, id) => sum + (getExtraById(id)?.price ?? 0), 0);
  return dish.basePrice + (size?.priceDelta ?? 0) + extrasTotal;
}

export function makeBagKey(dishId: string, sizeId: SizeId, extras: ExtraId[]): string {
  const sorted = [...extras].sort().join(',');
  return `${dishId}__${sizeId}__${sorted}`;
}

export function getDeliveryFee(areaName: string): number {
  const match = RESTAURANT_CONFIG.deliveryAreas.find(
    (a) => a.name.toLowerCase() === areaName.trim().toLowerCase()
  );
  return match ? match.fee : 25;
}

export function getPaymentLabel(method: CheckoutFormState['paymentMethod'], isPickup: boolean): string {
  switch (method) {
    case 'mtn_momo':
      return 'Mobile Money (MTN MoMo)';
    case 'telecel_cash':
      return 'Mobile Money (Telecel Cash)';
    case 'cash':
      return isPickup ? 'Cash on pickup' : 'Cash on delivery';
  }
}

export function buildWhatsAppOrderSummary(items: BagItem[], form: CheckoutFormState): string {
  const isPickup = form.fulfillment === 'pickup';
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const deliveryFee = isPickup ? 0 : getDeliveryFee(form.area);
  const total = subtotal + deliveryFee;

  const lines: string[] = [
    `Hello ${RESTAURANT_CONFIG.name} (DEMO ORDER SUMMARY),`,
    '',
    'Items:',
  ];

  items.forEach((item) => {
    const extrasText = item.extras.length
      ? ` + ${item.extras.map((id) => getExtraById(id)?.label ?? id).join(', ')}`
      : '';
    lines.push(
      `• ${item.quantity}x ${item.name} (${item.sizeLabel})${extrasText} — ${formatPrice(
        item.unitPrice * item.quantity
      )}`
    );
  });

  lines.push('');
  lines.push(`Subtotal: ${formatPrice(subtotal)}`);
  lines.push(
    isPickup
      ? `Fulfillment: Pickup at ${RESTAURANT_CONFIG.location.address}`
      : `Delivery (${form.area || 'Accra'}): ${formatPrice(deliveryFee)}`
  );
  lines.push(`Estimated total: ${formatPrice(total)}`);
  lines.push('');
  lines.push(`Name: ${form.customerName.trim()}`);
  lines.push(`Phone: ${form.phone.trim()}`);
  if (!isPickup) {
    lines.push(`Location / landmark: ${form.landmark.trim() || form.area}`);
  }
  lines.push(`Payment preference: ${getPaymentLabel(form.paymentMethod, isPickup)} (no payment collected online)`);
  if (form.note.trim()) {
    lines.push(`Note: ${form.note.trim()}`);
  }
  lines.push('');
  lines.push('Sent from the Kirulabs demo ordering experience.');
  return lines.join('\n');
}

export function getWhatsAppUrl(message: string): string | null {
  const clean = RESTAURANT_CONFIG.contact.whatsappNumber.replace(/[^\d]/g, '');
  if (!clean) return null;
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}
