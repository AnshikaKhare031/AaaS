import { createServerSupabaseClient } from "./server";
import { normalizeOrder } from "@/lib/orders/normalize";
import { Order } from "@/types/order";

/**
 * Fetch all customer orders on the server, ordered by created_at desc.
 * Note: Order expiration sweeps are decoupled and handled asynchronously via /api/cron/expire-orders.
 */
export async function getOrdersServer(): Promise<Order[]> {
  const supabase = createServerSupabaseClient();

  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Server error fetching orders:", error);
    throw new Error(error.message);
  }

  // Cast and normalize return type safely
  return (data || []).map(normalizeOrder);
}


