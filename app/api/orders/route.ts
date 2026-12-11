import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient, ensureCustomerProfile } from "@/lib/supabase/server";
import { SupabaseClient } from "@supabase/supabase-js";
import { getCustomerSession } from "@/lib/auth/customer-session-server";
import { getActiveProductsServer } from "@/lib/supabase/products-server";
import { calculateShipping } from "@/lib/shipping";
import {
  isNonEmptyString,
  isValidEmail,
  isValidIndianPhone,
  isValidPinCode,
  isValidUuid,
  parseJsonObject,
} from "@/lib/utils/validation";

// Helper to generate a sequential order number
async function generateOrderNumber(supabase: SupabaseClient): Promise<string> {
  try {
    const { data, error } = await supabase
      .from("orders")
      .select("order_number")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Error fetching latest order number:", error);
      // Safe fallback using timestamp slice in case query fails
      return `AAAS-${Date.now().toString().slice(-6)}`;
    }

    if (!data || !data.order_number) {
      return "AAAS-1001";
    }

    // Match sequential order numbers in format AAAS-XXXX or legacy CM-XXXX
    const match = data.order_number.match(/(?:AAAS|CM)-(\d+)/);
    if (match) {
      const lastNum = parseInt(match[1], 10);
      return `AAAS-${lastNum + 1}`;
    }

    return "AAAS-1001";
  } catch (err) {
    console.error("Failed to generate order number:", err);
    return `AAAS-${Date.now().toString().slice(-6)}`;
  }
}


export async function POST(req: NextRequest) {
  try {
    const parsed = await parseJsonObject(req);
    if (!parsed.ok) {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const { customer: rawCustomer, address: rawAddress, items } = parsed.data;
    const customerSession = await getCustomerSession();

    if (!customerSession) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Guest checkout is not allowed." },
        { status: 401 }
      );
    }

    if (!rawCustomer || typeof rawCustomer !== "object" || Array.isArray(rawCustomer)) {
      return NextResponse.json(
        { success: false, error: "Invalid customer information." },
        { status: 400 }
      );
    }
    const customer = rawCustomer as Record<string, unknown>;

    // 1. Validation: Required customer fields exist with valid formats
    if (
      !isNonEmptyString(customer.fullName, 120) ||
      !isValidEmail(customer.email) ||
      !isValidIndianPhone(customer.phone)
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid or missing customer information (fullName, email, phone)." },
        { status: 400 }
      );
    }

    if (!rawAddress || typeof rawAddress !== "object" || Array.isArray(rawAddress)) {
      return NextResponse.json(
        { success: false, error: "Invalid shipping address details." },
        { status: 400 }
      );
    }
    const address = rawAddress as Record<string, unknown>;

    // 2. Validation: Required shipping address fields exist with valid formats
    const rawHouseFlat = address.houseFlat ?? address.shipping_address ?? address.address_line1;
    const rawCity = address.city ?? address.shipping_city;
    const rawState = address.state ?? address.shipping_state;
    const rawPinCode = address.pinCode ?? address.pincode ?? address.shipping_pincode;

    if (
      !isNonEmptyString(rawHouseFlat, 300) ||
      (address.street !== undefined && typeof address.street !== "string") ||
      (address.landmark !== undefined && address.landmark !== null && typeof address.landmark !== "string") ||
      !isNonEmptyString(rawCity, 100) ||
      !isNonEmptyString(rawState, 100) ||
      !isValidPinCode(rawPinCode)
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid or missing shipping address details." },
        { status: 400 }
      );
    }

    const customerFullName = customer.fullName.trim();
    const customerEmail = customer.email.trim();
    const customerPhone = customer.phone.trim();

    // 3. Validation: Items array is not empty and contains valid UUID product IDs + integer quantities
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Items list cannot be empty." },
        { status: 400 }
      );
    }

    // 4. Trust only the product ID and quantity from the client. Price, title,
    // and every other product detail is re-fetched from the database so that
    // the amount actually charged can never be set by the request body.
    const requestedItems = items.map((item: unknown) => {
      const record = item && typeof item === "object" ? (item as { product?: { id?: unknown }; quantity?: unknown }) : {};
      return {
        productId: record.product?.id,
        quantity: Number(record.quantity),
      };
    });

    const hasInvalidItem = requestedItems.some(
      ({ productId, quantity }) =>
        !isValidUuid(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99
    );

    if (hasInvalidItem) {
      return NextResponse.json(
        { success: false, error: "One or more items in the cart are invalid." },
        { status: 400 }
      );
    }

    const catalogProducts = await getActiveProductsServer();
    const productById = new Map(catalogProducts.map((product) => [product.id, product]));

    const verifiedItems: { product: (typeof catalogProducts)[number]; quantity: number }[] = [];
    for (const { productId, quantity } of requestedItems) {
      const product = productById.get(productId as string);
      if (!product || product.is_active === false) {
        return NextResponse.json(
          { success: false, error: "One or more items in the cart are no longer available." },
          { status: 400 }
        );
      }
      verifiedItems.push({ product, quantity });
    }

    const subtotal = verifiedItems.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );
    const total = subtotal + calculateShipping(subtotal);

    // Create the server-side Supabase client using Service Role key
    const supabase = createServerSupabaseClient();

    // Ensure profile row exists for verified session before insert to satisfy orders_user_id_fkey
    await ensureCustomerProfile(
      customerSession.user.id,
      customerSession.user.email,
      customerFullName || customerSession.user.fullName
    );

    // Insert order into Supabase with retry logic for unique constraint violations
    let insertedOrder = null;
    let insertError = null;
    let attempts = 0;
    const maxAttempts = 5;

    while (attempts < maxAttempts) {
      attempts++;
      // Generate sequential order number
      const orderNumber = await generateOrderNumber(supabase);

      const shippingAddressStr = (
        typeof address.shipping_address === "string" && address.shipping_address.trim()
          ? address.shipping_address
          : [address.houseFlat, address.street, address.landmark]
              .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
              .join(", ") ||
            (typeof address.address_line1 === "string" ? address.address_line1 : "")
      ).trim();
      const shippingCity = (rawCity as string).trim();
      const shippingState = (rawState as string).trim();
      const shippingPincode = (rawPinCode as string).trim();
      const shippingCountry = (
        typeof address.shipping_country === "string" && address.shipping_country.trim()
          ? address.shipping_country
          : typeof address.country === "string" && address.country.trim()
          ? address.country
          : "India"
      ).trim();
      const shippingFee = calculateShipping(subtotal);

      // Prepare Database Record structure matching live orders schema
      const orderRecord = {
        order_number: orderNumber,
        user_id: customerSession.user.id,
        customer_id: customerSession.user.id,
        customer_name: customerFullName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        shipping_name: customerFullName,
        shipping_email: customerEmail,
        shipping_phone: customerPhone,
        shipping_address: shippingAddressStr,
        shipping_city: shippingCity,
        shipping_state: shippingState,
        shipping_pincode: shippingPincode,
        shipping_country: shippingCountry,
        items: verifiedItems, // Server-verified against the products table, never trusted from the client
        subtotal: subtotal,
        shipping_fee: shippingFee,
        discount_amount: 0,
        total: total,
        total_amount: total,
        currency: "INR",
        payment_status: "pending",
        order_status: "pending",
        status: "pending",
      };

      const { data, error } = await supabase
        .from("orders")
        .insert([orderRecord])
        .select("id, order_number")
        .single();


      if (error) {
        insertError = error;
        // Check for Postgres unique key violation (23505)
        if (error.code === "23505") {
          console.warn(`Order number collision detected on attempt ${attempts} (order_number: ${orderNumber}). Retrying...`);
          // Small delay before retrying (exponential backoff)
          await new Promise((resolve) => setTimeout(resolve, Math.random() * 100));
          continue;
        }
        break;
      }

      insertedOrder = data;
      insertError = null;
      break;
    }

    if (insertError || !insertedOrder) {
      console.error("Failed to insert order in Supabase after multiple attempts:", insertError);
      return NextResponse.json(
        { success: false, error: "Internal server error. Failed to save order record." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      orderId: insertedOrder.id,
      orderNumber: insertedOrder.order_number,
    });
  } catch (err) {
    console.error("Server-side error in order creation API:", err);
    return NextResponse.json(
      { success: false, error: "Internal server error. Processing failed." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const parsed = await parseJsonObject(req);
    if (!parsed.ok) {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const { orderId, payment_status, customer: rawCustomer, address: rawAddress } = parsed.data;
    const customerSession = await getCustomerSession();

    if (!customerSession) {
      return NextResponse.json(
        { success: false, error: "Unauthorized." },
        { status: 401 }
      );
    }

    if (!isValidUuid(orderId) || typeof payment_status !== "string") {
      return NextResponse.json(
        { success: false, error: "Valid orderId (UUID) and payment_status are required." },
        { status: 400 }
      );
    }

    const allowedPaymentStatuses = ["pending", "failed", "expired"];
    if (!allowedPaymentStatuses.includes(payment_status)) {
      return NextResponse.json(
        { success: false, error: "Invalid payment_status. Can only transition to pending, failed, or expired." },
        { status: 400 }
      );
    }

    const updateFields: Record<string, unknown> = {
      payment_status,
      updated_at: new Date().toISOString(),
    };

    if (rawCustomer !== undefined) {
      if (!rawCustomer || typeof rawCustomer !== "object" || Array.isArray(rawCustomer)) {
        return NextResponse.json({ success: false, error: "Invalid customer payload." }, { status: 400 });
      }
      const customer = rawCustomer as Record<string, unknown>;
      if (customer.fullName !== undefined) {
        if (!isNonEmptyString(customer.fullName, 120)) {
          return NextResponse.json({ success: false, error: "Invalid customer fullName." }, { status: 400 });
        }
        updateFields.customer_name = customer.fullName.trim();
        updateFields.shipping_name = customer.fullName.trim();
      }
      if (customer.email !== undefined) {
        if (!isValidEmail(customer.email)) {
          return NextResponse.json({ success: false, error: "Invalid customer email." }, { status: 400 });
        }
        updateFields.customer_email = customer.email.trim();
        updateFields.shipping_email = customer.email.trim();
      }
      if (customer.phone !== undefined) {
        if (!isValidIndianPhone(customer.phone)) {
          return NextResponse.json({ success: false, error: "Invalid customer phone." }, { status: 400 });
        }
        updateFields.customer_phone = customer.phone.trim();
        updateFields.shipping_phone = customer.phone.trim();
      }
    }

    if (rawAddress !== undefined) {
      if (!rawAddress || typeof rawAddress !== "object" || Array.isArray(rawAddress)) {
        return NextResponse.json({ success: false, error: "Invalid address payload." }, { status: 400 });
      }
      const address = rawAddress as Record<string, unknown>;
      const addrStr = (
        typeof address.shipping_address === "string" && address.shipping_address.trim()
          ? address.shipping_address
          : [address.houseFlat, address.street, address.landmark]
              .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
              .join(", ") ||
            (typeof address.address_line1 === "string" ? address.address_line1 : "")
      ).trim();
      if (addrStr) updateFields.shipping_address = addrStr;

      const cityVal = address.city ?? address.shipping_city;
      if (cityVal !== undefined) {
        if (!isNonEmptyString(cityVal, 100)) {
          return NextResponse.json({ success: false, error: "Invalid city." }, { status: 400 });
        }
        updateFields.shipping_city = cityVal.trim();
      }

      const stateVal = address.state ?? address.shipping_state;
      if (stateVal !== undefined) {
        if (!isNonEmptyString(stateVal, 100)) {
          return NextResponse.json({ success: false, error: "Invalid state." }, { status: 400 });
        }
        updateFields.shipping_state = stateVal.trim();
      }

      const pin = address.pinCode ?? address.pincode ?? address.shipping_pincode;
      if (pin !== undefined) {
        if (!isValidPinCode(pin)) {
          return NextResponse.json({ success: false, error: "Invalid PIN code." }, { status: 400 });
        }
        updateFields.shipping_pincode = pin.trim();
      }
    }


    const supabase = createServerSupabaseClient();

    // Check existing order status to prevent late failure or retry updates from overwriting a verified 'paid' status
    const { data: existingOrder } = await supabase
      .from("orders")
      .select("id, order_number, payment_status")
      .eq("id", orderId.trim())
      .eq("user_id", customerSession.user.id)
      .maybeSingle();

    if (!existingOrder) {
      return NextResponse.json(
        { success: false, error: "Order not found." },
        { status: 404 }
      );
    }

    if (existingOrder.payment_status === "paid") {
      // Never overwrite a verified paid status with pending/failed/expired
      return NextResponse.json({
        success: true,
        order: existingOrder,
        message: "Order is already paid; payment status transition ignored.",
      });
    }

    const { data: updatedOrder, error: updateError } = await supabase
      .from("orders")
      .update(updateFields)
      .eq("id", orderId.trim())
      .eq("user_id", customerSession.user.id)
      .neq("payment_status", "paid")
      .select("id, order_number, payment_status")
      .maybeSingle();

    if (updateError) {
      console.error("Failed to update order payment status:", updateError);
      return NextResponse.json(
        { success: false, error: "Failed to update order payment record." },
        { status: 500 }
      );
    }

    if (!updatedOrder) {
      return NextResponse.json(
        { success: false, error: "Order not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      order: updatedOrder
    });
  } catch (err) {
    console.error("Error in PATCH /api/orders:", err);
    return NextResponse.json(
      { success: false, error: "Internal server error." },
      { status: 500 }
    );
  }
}
