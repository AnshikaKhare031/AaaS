import { NextRequest, NextResponse } from "next/server";
import { recordPaymentFailure } from "@/lib/payment/record-failure";
import { getCustomerSession } from "@/lib/auth/customer-session-server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  try {
    const customerSession = await getCustomerSession();
    if (!customerSession || !customerSession.user?.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request payload." },
        { status: 400 }
      );
    }

    const {
      orderId,
      orderNumber,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      error,
      // Support flat error fields as fallback
      error_code,
      error_description,
      error_source,
      error_step,
      error_reason,
    } = body;

    const trimmedOrderId = typeof orderId === "string" ? orderId.trim() : "";
    const trimmedOrderNumber = typeof orderNumber === "string" ? orderNumber.trim() : "";
    const trimmedRzpOrderId = typeof razorpay_order_id === "string" ? razorpay_order_id.trim() : "";

    if (!trimmedOrderId && !trimmedOrderNumber && !trimmedRzpOrderId) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required order identifier (orderId, orderNumber, or razorpay_order_id).",
        },
        { status: 400 }
      );
    }

    // Verify order exists and belongs to the authenticated customer before mutating state
    const supabase = createServerSupabaseClient();
    let targetOrder: { id: string; order_number: string; user_id: string | null } | null = null;

    if (trimmedOrderId) {
      if (UUID_REGEX.test(trimmedOrderId)) {
        const { data } = await supabase
          .from("orders")
          .select("id, order_number, user_id")
          .eq("id", trimmedOrderId)
          .maybeSingle();
        if (data) targetOrder = data;
      } else if (!trimmedOrderNumber) {
        const { data } = await supabase
          .from("orders")
          .select("id, order_number, user_id")
          .eq("order_number", trimmedOrderId)
          .maybeSingle();
        if (data) targetOrder = data;
      }
    }

    if (!targetOrder && trimmedOrderNumber) {
      const { data } = await supabase
        .from("orders")
        .select("id, order_number, user_id")
        .eq("order_number", trimmedOrderNumber)
        .maybeSingle();
      if (data) targetOrder = data;
    }

    if (!targetOrder && trimmedRzpOrderId) {
      const { data } = await supabase
        .from("orders")
        .select("id, order_number, user_id")
        .eq("razorpay_order_id", trimmedRzpOrderId)
        .maybeSingle();
      if (data) targetOrder = data;
    }

    if (!targetOrder) {
      return NextResponse.json(
        { success: false, error: "Order not found." },
        { status: 404 }
      );
    }

    if (targetOrder.user_id !== customerSession.user.id) {
      return NextResponse.json(
        { success: false, error: "Forbidden." },
        { status: 403 }
      );
    }

    const normalizedError = {
      code: error?.code || error_code || null,
      description: error?.description || error_description || null,
      source: error?.source || error_source || null,
      step: error?.step || error_step || null,
      reason: error?.reason || error_reason || null,
      metadata: error?.metadata || null,
    };

    const result = await recordPaymentFailure({
      orderId: targetOrder.id,
      orderNumber: targetOrder.order_number,
      razorpay_order_id: trimmedRzpOrderId || undefined,
      razorpay_payment_id: typeof razorpay_payment_id === "string" ? razorpay_payment_id.trim() || undefined : undefined,
      razorpay_signature: typeof razorpay_signature === "string" ? razorpay_signature.trim() || null : null,
      error: normalizedError,
      rawPayload: body,
      source: "client",
    });

    return NextResponse.json(
      {
        success: true,
        message: result.message,
        alreadyPaid: result.alreadyPaid || false,
        orderId: result.order?.id,
        orderNumber: result.order?.order_number,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("Error in /api/razorpay/payment-failed:", err);
    const errorMessage = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
