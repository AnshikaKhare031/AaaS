import { NextResponse } from "next/server";
import { createServerUserClient, ensureCustomerProfile } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createServerUserClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: true, session: null });
    }

    const fullName =
      (user.user_metadata?.full_name as string | undefined) ??
      (user.user_metadata?.name as string | undefined) ??
      user.email?.split("@")[0] ??
      null;

    const profile = await ensureCustomerProfile(user.id, user.email, fullName);
    if (!profile) return NextResponse.json({ success: false, error: "Unable to load profile." }, { status: 503 });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: profile.full_name || fullName,
        avatarUrl: null,
      },
      profile,
    });
  } catch (error) {
    console.error("Customer session sync error:", error);
    return NextResponse.json({ success: false, error: "Unable to sync session." }, { status: 500 });
  }
}
