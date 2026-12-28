import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCustomerSession } from "@/lib/auth/customer-session-server";

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Order not found." },
        { status: 404 }
      );
    }

    const { orderNumber, email } = body as { orderNumber?: unknown; email?: unknown };

    // 1. Validation: check that both parameters exist and are strings
    if (typeof orderNumber !== "string" || typeof email !== "string") {
      return NextResponse.json(
        { success: false, error: "Order not found." },
        { status: 404 }
      );
    }

    const trimmedOrderNumber = orderNumber.trim();
    const trimmedEmail = email.trim();

    if (!trimmedOrderNumber || trimmedOrderNumber.length > 100 || !trimmedEmail || trimmedEmail.length > 254) {
      return NextResponse.json(
        { success: false, error: "Order not found." },
        { status: 404 }
      );
    }

    const supabase = createServerSupabaseClient();

    const customerSession = await getCustomerSession();
    if (!customerSession) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Please log in to track orders." },
        { status: 401 }
      );
    }

    // 2. Query Supabase using parameterized .eq() filters (never raw string interpolation into .or()).
    // We select only tracking-relevant fields. Never expose signatures, IDs, or metadata.
    const { data: order, error } = await supabase
      .from("orders")
      .select(`
        id,
        order_number,
        created_at,
        customer_name,
        customer_email,
        customer_phone,
        shipping_name,
        shipping_email,
        shipping_phone,
        shipping_address,
        shipping_city,
        shipping_state,
        shipping_pincode,
        shipping_country,
        items,
        subtotal,
        shipping_fee,
        total,
        payment_status,
        order_status,
        status,
        tracking_number
      `)
      .eq("order_number", trimmedOrderNumber)
      .eq("user_id", customerSession.user.id)
      .maybeSingle();

    if (error) {
      console.error("Order tracking query failed", error.code);
      return NextResponse.json(
        { success: false, error: "Order tracking is temporarily unavailable." },
        { status: 503 }
      );
    }

    // 3. Prevent information leak (never return 200 with empty data)
    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order not found." },
        { status: 404 }
      );
    }

    // Exact case-insensitive email match check (avoids PostgREST .or() injection and wildcard matching)
    const normalizedInputEmail = trimmedEmail.toLowerCase();
    const matchesCustomerEmail =
      typeof order.customer_email === "string" &&
      order.customer_email.trim().toLowerCase() === normalizedInputEmail;
    const matchesShippingEmail =
      typeof order.shipping_email === "string" &&
      order.shipping_email.trim().toLowerCase() === normalizedInputEmail;

    if (!matchesCustomerEmail && !matchesShippingEmail) {
      return NextResponse.json(
        { success: false, error: "Order not found." },
        { status: 404 }
      );
    }

    const mappedOrder = {
      ...order,
      email: order.customer_email || order.shipping_email || "",
      phone: order.customer_phone || order.shipping_phone || "",
      house_flat: order.shipping_address || "",
      street: "",
      landmark: null,
      city: order.shipping_city || "",
      state: order.shipping_state || "",
      pin_code: order.shipping_pincode || "",
    };

    return NextResponse.json({
      success: true,
      order: mappedOrder,
    });

  } catch {
    return NextResponse.json(
      { success: false, error: "Order tracking is temporarily unavailable." },
      { status: 503 }
    );
  }
}
