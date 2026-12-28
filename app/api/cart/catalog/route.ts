import { getActiveProductsServer } from "@/lib/supabase/products-server";
import { isValidUuid } from "@/lib/utils/validation";

export async function GET(request: Request) {
  const ids = [...new Set(new URL(request.url).searchParams.getAll("id"))];
  if (!ids.length || ids.length > 50 || !ids.every(isValidUuid)) {
    return Response.json({ error: "Invalid product list." }, { status: 400 });
  }
  try {
    const products = await getActiveProductsServer(ids);
    return Response.json(products, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "Catalog temporarily unavailable." }, { status: 503 });
  }
}
