import { parseJsonObject } from "@/lib/utils/validation";
import { NextResponse } from "next/server";
import { createServerSupabaseClient, ensureCustomerProfile, CustomerProfileRow } from "@/lib/supabase/server";
import { getCustomerSession } from "@/lib/auth/customer-session-server";

export async function GET() {
  try {
    const session = await getCustomerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const profileData: CustomerProfileRow | null = await ensureCustomerProfile(
      session.user.id, session.user.email, session.user.fullName
    );
    if (!profileData) return NextResponse.json({ success: false, error: "Unable to load profile." }, { status: 503 });
    return NextResponse.json({ success: true, profile: profileData });
  } catch (error) {
    console.error("Load profile error:", error);
    return NextResponse.json({ success: false, error: "Unable to load profile." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getCustomerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const parsed = await parseJsonObject(request);
    if (!parsed.ok) return NextResponse.json({ success: false, error: "Invalid profile." }, { status: 400 });
    const body = parsed.data;
    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";

    if (!fullName || fullName.length > 120 || /[\r\n]/.test(fullName)) {
      return NextResponse.json({ success: false, error: "Enter a name of up to 120 characters." }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from("profiles")
      .upsert(
        {
          id: session.user.id,
          full_name: fullName,
          email: session.user.email,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      )
      .select("id, full_name, email, role, created_at, updated_at")
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: "Unable to update profile." }, { status: 500 });
    }

    return NextResponse.json({ success: true, profile: data });
  } catch (error) {
    console.error("Update profile error:", error);
    return NextResponse.json({ success: false, error: "Unable to update profile." }, { status: 500 });
  }
}
