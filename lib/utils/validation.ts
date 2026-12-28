const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
const PIN_CODE_REGEX = /^[1-9]\d{5}$/;

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

export function isNonEmptyString(value: unknown, maxLength = 500): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= maxLength;
}

export function isValidEmail(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return trimmed.length <= 254 && EMAIL_REGEX.test(trimmed);
}

export function isValidIndianPhone(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const cleaned = value.trim().replace(/[\s-]/g, "").replace(/^\+91/, "").replace(/^0/, "");
  return INDIAN_PHONE_REGEX.test(cleaned);
}

export function isValidPinCode(value: unknown): value is string {
  if (typeof value !== "string") return false;
  return PIN_CODE_REGEX.test(value.trim());
}

export function isSafeImageUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export async function parseJsonObject(
  request: Request
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false }> {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return { ok: false };
    }
    return { ok: true, data: body as Record<string, unknown> };
  } catch {
    return { ok: false };
  }
}

// A cart has one line per product. Enforce the same 99-unit cap across duplicate lines.
export function parseOrderItems(items: unknown) {
  if (!Array.isArray(items) || !items.length) return null;
  const quantities = new Map<string, number>();
  for (const item of items) {
    const id = item?.product?.id;
    const quantity = item?.quantity;
    if (!isValidUuid(id) || !Number.isInteger(quantity) || quantity < 1) return null;
    const productId = id.trim().toLowerCase();
    const total = (quantities.get(productId) ?? 0) + quantity;
    if (total > 99) return null;
    quantities.set(productId, total);
  }
  return Array.from(quantities, ([productId, quantity]) => ({ productId, quantity }));
}
