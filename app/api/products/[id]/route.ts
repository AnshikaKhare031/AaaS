import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/utils/auth";
import { updateProductServer, deleteProductServer, getProductServer, deleteImageServer } from "@/lib/supabase/products-server";
import { revalidatePath } from "next/cache";
import { getCategoryPath, getCanonicalCategoryName } from "@/lib/constants/categories";
import { isNonEmptyString, isSafeImageUrl, isValidUuid, parseJsonObject } from "@/lib/utils/validation";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, { params }: RouteParams) {
  let id = "";
  try {
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    id = (await params).id;
    if (!isValidUuid(id)) {
      return NextResponse.json({ error: "Invalid product ID format" }, { status: 400 });
    }

    const parsed = await parseJsonObject(request);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }
    const body = parsed.data;

    const sanitizedUpdate: {
      name?: string;
      description?: string;
      price?: number;
      category?: string;
      image_url?: string;
      is_active?: boolean;
    } = {};

    if (body.name !== undefined || body.title !== undefined) {
      const rawName = body.name ?? body.title;
      if (!isNonEmptyString(rawName, 200)) {
        return NextResponse.json({ error: "Product name must be a valid non-empty string" }, { status: 400 });
      }
      sanitizedUpdate.name = rawName.trim();
    }

    if (body.description !== undefined) {
      if (!isNonEmptyString(body.description, 5000)) {
        return NextResponse.json({ error: "Product description must be a valid non-empty string" }, { status: 400 });
      }
      sanitizedUpdate.description = body.description.trim();
    }

    if (body.price !== undefined) {
      const priceNum = Number(body.price);
      if (!Number.isFinite(priceNum) || priceNum <= 0) {
        return NextResponse.json({ error: "Price must be a positive number" }, { status: 400 });
      }
      sanitizedUpdate.price = priceNum;
    }

    if (body.category !== undefined) {
      if (typeof body.category !== "string") {
        return NextResponse.json({ error: "Category must be a string" }, { status: 400 });
      }
      const canonical = getCanonicalCategoryName(body.category);
      if (!canonical) {
        return NextResponse.json(
          { error: "Category must be one of: Handbags, Keychains, Accessories" },
          { status: 400 }
        );
      }
      sanitizedUpdate.category = canonical;
    }

    if (body.is_active !== undefined) {
      if (typeof body.is_active !== "boolean") {
        return NextResponse.json({ error: "Invalid visibility." }, { status: 400 });
      }
      sanitizedUpdate.is_active = body.is_active;
    }

    if (body.image_url !== undefined) {
      if (!isSafeImageUrl(body.image_url)) {
        return NextResponse.json({ error: "Image URL must be a valid URL" }, { status: 400 });
      }
      sanitizedUpdate.image_url = body.image_url.trim();
    }

    // Fetch existing product to verify existence and get old image url
    const oldProduct = await getProductServer(id);
    if (!oldProduct) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Update product
    const updatedProduct = await updateProductServer(id, sanitizedUpdate);

    // If update succeeded and image changed, delete old image from storage
    if (oldProduct && sanitizedUpdate.image_url && oldProduct.image_url !== sanitizedUpdate.image_url) {
      try {
        await deleteImageServer(oldProduct.image_url);
      } catch (err) {
        console.warn("Failed to delete old image from storage on server during update:", err);
      }
    }

    // Invalidate caches to ensure storefront is immediately updated
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/product/${id}`);
    revalidatePath(getCategoryPath(updatedProduct.category));
    if (oldProduct && oldProduct.category !== updatedProduct.category) {
      revalidatePath(getCategoryPath(oldProduct.category));
    }
    revalidatePath("/admin/products");

    return NextResponse.json(updatedProduct);
  } catch (err) {
    console.error(`PUT /api/products/${id} error:`, err);
    const errorMessage = "Failed to update product";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  let id = "";
  try {
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    id = (await params).id;
    if (!isValidUuid(id)) {
      return NextResponse.json({ error: "Invalid product ID format" }, { status: 400 });
    }

    // Fetch product to verify existence and find its image_url before deleting
    const product = await getProductServer(id);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Delete from database
    await deleteProductServer(id);

    // Clean up image from storage if it exists
    if (product?.image_url) {
      try {
        await deleteImageServer(product.image_url);
      } catch (err) {
        console.warn("Failed to delete product image from storage on server:", err);
      }
    }

    // Invalidate caches to ensure storefront is immediately updated
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/product/${id}`);
    if (product) {
      revalidatePath(getCategoryPath(product.category));
    }
    revalidatePath("/admin/products");

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(`DELETE /api/products/${id} error:`, err);
    const errorMessage = "Failed to delete product";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
