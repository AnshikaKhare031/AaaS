import { Order } from "@/types/order";

/**
 * Normalizes a raw Supabase `orders` row so frontend/email compatibility aliases
 * (`email`, `phone`, `house_flat`, `city`, `state`, `pin_code`, etc.) are populated
 * from database columns (`customer_email`, `customer_phone`, `shipping_address`, etc.)
 * while preserving all existing fields.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeOrder(raw: any): Order {
  if (!raw) return raw;

  return {
    ...raw,
    customer_name: raw.customer_name || raw.shipping_name || "Customer",
    email: raw.email || raw.customer_email || raw.shipping_email || "",
    phone: raw.phone || raw.customer_phone || raw.shipping_phone || "",
    house_flat: raw.house_flat || raw.shipping_address || "",
    street: raw.street || "",
    landmark: raw.landmark ?? null,
    city: raw.city || raw.shipping_city || "",
    state: raw.state || raw.shipping_state || "",
    pin_code: raw.pin_code || raw.shipping_pincode || "",
  } as Order;
}
