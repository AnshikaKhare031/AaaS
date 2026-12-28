import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCustomerSession } from "@/lib/auth/customer-session-server";
import { normalizeOrder } from "@/lib/orders/normalize";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const orderNumber = searchParams.get("order");

    if (!orderNumber || orderNumber.length > 100) {
      return NextResponse.json(
        { success: false, error: "Order number is required." },
        { status: 400 }
      );
    }

    const session = await getCustomerSession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized access." },
        { status: 401 }
      );
    }

    const supabase = createServerSupabaseClient();

    // 2. Fetch the order details.
    const { data: order, error: fetchError } = await supabase
      .from("orders")
      .select("id, user_id, order_number, created_at, customer_name, customer_email, customer_phone, shipping_name, shipping_phone, shipping_email, shipping_address, shipping_city, shipping_state, shipping_pincode, items, subtotal, total, payment_status, order_status, razorpay_payment_id")
      .eq("user_id", session.user.id)
      .eq("order_number", orderNumber)
      .maybeSingle();

    if (fetchError) {
      console.error("Order detail query failed", fetchError.code);
      return NextResponse.json(
        { success: false, error: "Database error occurred." },
        { status: 500 }
      );
    }

    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order not found." },
        { status: 404 }
      );
    }

    // Extra double check: Ensure user ownership in code
    if (order.user_id !== session.user.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized to view this order." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      order: normalizeOrder(order),
    });
  } catch (error) {
    console.error("Get order details error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error." },
      { status: 500 }
    );
  }
}
