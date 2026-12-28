// Catalog declarations only. An active listing alone does not prove stock.
export function offerAvailability(id: string, mode = process.env.INVENTORY_MODE, ids = process.env.MADE_TO_ORDER_IDS) {
  if (mode === "made_to_order") return "https://schema.org/MadeToOrder";
  if (mode === "ready_stock") return "https://schema.org/InStock";
  if (mode === "mixed" && ids?.trim()) {
    return ids.split(",").some(value => value.trim() === id)
      ? "https://schema.org/MadeToOrder" : "https://schema.org/InStock";
  }
  return undefined;
}
