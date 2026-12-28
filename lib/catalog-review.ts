import type { Product } from "@/types/product";

type Line = { product: Product; quantity: number };

export function reviewCart(lines: Line[], products: Product[]) {
  const active = new Map(products.filter(p => p.is_active !== false && Number.isFinite(p.price) && p.price > 0)
    .map(p => [p.id, p]));
  const unavailable: string[] = [];
  const changed: string[] = [];
  const items = lines.map(line => {
    const current = active.get(line.product.id);
    if (!current) {
      unavailable.push(line.product.name || line.product.title || "An item");
      return line;
    }
    if (line.product.price !== current.price) changed.push(current.name);
    return { ...line, product: current };
  });
  return { items, unavailable, changed };
}

export function catalogWarnings(products: Product[]) {
  const counts = new Map<string, number>();
  for (const product of products) {
    const name = product.name.trim().toLowerCase();
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  const warnings = new Map<string, string>();
  for (const product of products) {
    const name = product.name.trim().toLowerCase();
    const issues = [];
    if ((counts.get(name) || 0) > 1) issues.push("Duplicate name");
    if (product.category === "Handbags" && /\b(?:hairclips?|clips?|keychains?)\b/.test(name)) issues.push("Check category");
    if (name.length > 60) issues.push("Long title");
    if (issues.length) warnings.set(product.id, issues.join(" · "));
  }
  return warnings;
}
