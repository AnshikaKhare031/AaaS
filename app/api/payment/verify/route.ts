import { NextRequest, NextResponse } from "next/server";
import { reconcileOrderPayment } from "@/lib/payment/reconcile";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request payload." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body as Record<string, unknown>;

    // 1. Validate payload fields
    if (
      typeof orderId !== "string" ||
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string"
    ) {
      return NextResponse.json(
        { success: false, error: "Missing required payload fields." },
        { status: 400 }
      );
    }

    const trimmedOrderId = orderId.trim();
    const trimmedRazorpayOrderId = razorpay_order_id.trim();
    const trimmedRazorpayPaymentId = razorpay_payment_id.trim();
    const trimmedRazorpaySignature = razorpay_signature.trim();

    if (
      !trimmedOrderId ||
      !trimmedRazorpayOrderId ||
      !trimmedRazorpayPaymentId ||
      !trimmedRazorpaySignature
    ) {
      return NextResponse.json(
        { success: false, error: "Missing required payload fields." },
        { status: 400 }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      console.error("Missing RAZORPAY_KEY_SECRET on the server.");
      return NextResponse.json(
        { success: false, error: "Razorpay credentials are not configured on the server." },
        { status: 500 }
      );
    }

    // 2. Signature Verification
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(`${trimmedRazorpayOrderId}|${trimmedRazorpayPaymentId}`)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "utf8");
    const clientBuffer = Buffer.from(trimmedRazorpaySignature, "utf8");

    let isSignatureValid = false;
    if (expectedBuffer.length === clientBuffer.length) {
      isSignatureValid = crypto.timingSafeEqual(expectedBuffer, clientBuffer);
    }

    if (!isSignatureValid) {
      return NextResponse.json(
        { success: false, error: "Invalid payment signature" },
        { status: 400 }
      );
    }

    // 3. Idempotently reconcile order & trigger email dispatch
    const result = await reconcileOrderPayment({
      orderId: trimmedOrderId,
      razorpay_order_id: trimmedRazorpayOrderId,
      razorpay_payment_id: trimmedRazorpayPaymentId,
      razorpay_signature: trimmedRazorpaySignature,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || result.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      alreadyPaid: result.alreadyPaid || false,
    });
  } catch (err: unknown) {
    console.error("Error inside payment verification API:", err);
    const errorMessage = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}
