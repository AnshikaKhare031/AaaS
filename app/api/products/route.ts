import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/utils/auth";
import { getActiveProductsServer, getProductsServer, createProductServer } from "@/lib/supabase/products-server";
import { revalidatePath } from "next/cache";
import { getCategoryPath, getCanonicalCategoryName } from "@/lib/constants/categories";
import { isNonEmptyString, isSafeImageUrl, parseJsonObject } from "@/lib/utils/validation";

export async function GET() {
  try {
    const admin = await isAuthenticated();
    const products = admin ? await getProductsServer() : await getActiveProductsServer();
    return NextResponse.json(products);
  } catch (err) {
    console.error("GET /api/products error:", err);
    const errorMessage = err instanceof Error ? err.message : "Failed to fetch products";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = await parseJsonObject(request);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }
    const body = parsed.data;
    const rawName = body.name ?? body.title;
    const rawDescription = body.description;
    const numericPrice = Number(body.price);
    const rawCategory = body.category;
    const rawImageUrl = body.image_url ?? (Array.isArray(body.images) ? body.images[0] : "");

    if (!isNonEmptyString(rawName, 200)) {
      return NextResponse.json({ error: "Product name is required" }, { status: 400 });
    }

    if (!isNonEmptyString(rawDescription, 5000)) {
      return NextResponse.json({ error: "Product description is required" }, { status: 400 });
    }

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return NextResponse.json({ error: "Price must be a positive number" }, { status: 400 });
    }

    const canonicalCategory = typeof rawCategory === "string" ? getCanonicalCategoryName(rawCategory) : null;
    if (!canonicalCategory) {
      return NextResponse.json(
        { error: "Category must be one of: Handbags, Keychains, Accessories" },
        { status: 400 }
      );
    }

    if (!isSafeImageUrl(rawImageUrl)) {
      return NextResponse.json({ error: "Product image URL must be valid" }, { status: 400 });
    }

    const newProduct = await createProductServer({
      name: rawName.trim(),
      description: rawDescription.trim(),
      price: numericPrice,
      category: canonicalCategory,
      image_url: rawImageUrl.trim(),
    });

    // Invalidate caches to ensure storefront is immediately updated
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(getCategoryPath(canonicalCategory));
    revalidatePath("/admin/products");

    return NextResponse.json(newProduct, { status: 201 });
  } catch (err) {
    console.error("POST /api/products error:", err);
    const errorMessage = err instanceof Error ? err.message : "Failed to create product";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}


