import { previousStage } from "@/lib/orders/fulfillment";
import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/utils/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isValidUuid, parseJsonObject } from "@/lib/utils/validation";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, { params }: RouteParams) {
  let id = "";
  try {
    // 1. Authenticate check
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    id = (await params).id;
    if (!isValidUuid(id)) {
      return NextResponse.json({ error: "Invalid order ID format." }, { status: 400 });
    }

    const parsed = await parseJsonObject(request);
    if (!parsed.ok) {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }
    const { order_status } = parsed.data;

    // 2. Validate order status parameter
    const previous = typeof order_status === "string" && previousStage(order_status);
    if (!previous) {
      return NextResponse.json({ error: "Invalid fulfillment stage." }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();

    // 3. Perform database update
    const { data: updatedOrder, error: updateError } = await supabase
      .from("orders")
      .update({
        order_status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("order_status", previous)
      .select("id, order_status, updated_at")
      .maybeSingle();

    if (updateError) {
      console.error(`Database error updating order ${id}:`, updateError);
      return NextResponse.json(
        { error: "Failed to update order status in the database." },
        { status: 500 }
      );
    }

    if (!updatedOrder) {
      return NextResponse.json(
        { error: "Order changed or unavailable. Refresh and advance one stage at a time." },
        { status: 409 }
      );
    }

    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (err) {
    console.error(`PUT /api/admin/orders/${id} error:`, err);
    return NextResponse.json({ error: "Unable to update order status." }, { status: 500 });
  }
}
