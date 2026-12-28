import { NextResponse } from "next/server";
import { createServerUserClient, ensureCustomerProfile } from "@/lib/supabase/server";
import {
  isNonEmptyString,
  isValidIndianPhone,
  isValidPinCode,
  isValidUuid,
  parseJsonObject,
} from "@/lib/utils/validation";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function formatAddressRow(row: any) {
  if (!row) return row;
  return {
    ...row,
    id: row.id,
    user_id: row.user_id,
    full_name: row.full_name,
    fullName: row.full_name,
    phone: row.phone,
    address_line1: row.address_line1,
    address_line2: row.address_line2,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    country: row.country || "India",
    is_default: Boolean(row.is_default),
    created_at: row.created_at,
    updated_at: row.updated_at,
    // Frontend compatibility aliases:
    house_flat: row.address_line1,
    street: row.address_line2 || "",
    landmark: row.landmark ?? null,
    pin_code: row.pincode,
  };
}

// GET /api/customer/addresses
export async function GET() {
  try {
    const supabase = await createServerUserClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: "Unable to access saved addresses. Please try again." }, { status: 500 });
    }

    const formattedAddresses = (data || []).map(formatAddressRow);
    return NextResponse.json({ success: true, addresses: formattedAddresses });
  } catch (error) {
    console.error("Fetch addresses error:", error);
    return NextResponse.json({ success: false, error: "Unable to fetch addresses." }, { status: 500 });
  }
}

// POST /api/customer/addresses
export async function POST(request: Request) {
  try {
    const supabase = await createServerUserClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const parsed = await parseJsonObject(request);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: "Invalid request payload." }, { status: 400 });
    }
    const body = parsed.data;

    const rawFullName = body.fullName ?? body.full_name;
    const rawPhone = body.phone;
    const rawHouseFlat = body.houseFlat ?? body.house_flat;
    const rawStreet = body.street;
    const rawLandmark = body.landmark;
    const rawCity = body.city;
    const rawState = body.state;
    const rawPinCode = body.pinCode ?? body.pin_code ?? body.pincode;
    const rawCountry = body.country ?? "India";

    const fullName = typeof rawFullName === "string" ? rawFullName.trim() : "";
    const phone = typeof rawPhone === "string" ? rawPhone.trim() : "";
    const houseFlat = typeof rawHouseFlat === "string" ? rawHouseFlat.trim() : "";
    const street = typeof rawStreet === "string" ? rawStreet.trim() : "";
    const landmark = typeof rawLandmark === "string" ? rawLandmark.trim() : "";
    const city = typeof rawCity === "string" ? rawCity.trim() : "";
    const state = typeof rawState === "string" ? rawState.trim() : "";
    const pinCode = typeof rawPinCode === "string" ? rawPinCode.trim() : "";
    const country = typeof rawCountry === "string" && rawCountry.trim() ? rawCountry.trim() : "India";
    const isDefault = body.isDefault ?? body.is_default ?? false;
    if (typeof isDefault !== "boolean") {
      return NextResponse.json({ success: false, error: "Invalid default address selection." }, { status: 400 });
    }

    const rawAddressLine1 = body.address_line1;
    const addressLine1 =
      typeof rawAddressLine1 === "string" && rawAddressLine1.trim()
        ? rawAddressLine1.trim()
        : houseFlat && street
        ? houseFlat
        : houseFlat || street;

    const addressLine2 =
      body.address_line2 !== undefined
        ? typeof body.address_line2 === "string" && body.address_line2.trim()
          ? body.address_line2.trim()
          : null
        : houseFlat && street
        ? landmark
          ? `${street}, ${landmark}`
          : street
        : landmark || null;

    if (
      !isNonEmptyString(fullName, 120) ||
      !isValidIndianPhone(phone) ||
      !isNonEmptyString(addressLine1, 300) ||
      !isNonEmptyString(city, 100) ||
      !isNonEmptyString(state, 100) ||
      !isValidPinCode(pinCode)
    ) {
      return NextResponse.json({ success: false, error: "Invalid or missing required address fields." }, { status: 400 });
    }

    // Ensure profile row exists for verified session before insert to satisfy addresses_user_id_fkey
    await ensureCustomerProfile(
      user.id,
      user.email,
      fullName || (user.user_metadata?.full_name as string) || (user.user_metadata?.name as string)
    );

    // Insert new address first before modifying other addresses' is_default flag
    const { data, error } = await supabase
      .from("addresses")
      .insert({
        user_id: user.id,
        full_name: fullName,
        phone: phone,
        address_line1: addressLine1,
        address_line2: addressLine2,
        city: city,
        state: state,
        pincode: pinCode,
        country: country,
        is_default: isDefault,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: "Unable to access saved addresses. Please try again." }, { status: 500 });
    }

    // Only clear previous default addresses after the replacement insert has succeeded
    if (isDefault && data?.id) {
      const { error: resetError } = await supabase
        .from("addresses")
        .update({ is_default: false })
        .eq("user_id", user.id)
        .neq("id", data.id);
      if (resetError) {
        console.error("Reset default addresses error:", resetError);
      }
    }

    return NextResponse.json({ success: true, address: formatAddressRow(data) });
  } catch (error) {
    console.error("Create address error:", error);
    return NextResponse.json({ success: false, error: "Unable to create address." }, { status: 500 });
  }
}

// PATCH /api/customer/addresses
export async function PATCH(request: Request) {
  try {
    const supabase = await createServerUserClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const parsed = await parseJsonObject(request);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: "Invalid request payload." }, { status: 400 });
    }
    const body = parsed.data;
    const id = body.id;

    if (!isValidUuid(id)) {
      return NextResponse.json({ success: false, error: "A valid address ID is required." }, { status: 400 });
    }
    const addressId = id.trim();

    // Verify address ownership first
    const { data: existingAddress, error: checkError } = await supabase
      .from("addresses")
      .select("id")
      .eq("id", addressId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (checkError || !existingAddress) {
      return NextResponse.json({ success: false, error: "Address not found or unauthorized." }, { status: 404 });
    }

    const isDefault = body.isDefault ?? body.is_default;
    if (isDefault !== undefined && typeof isDefault !== "boolean") {
      return NextResponse.json({ success: false, error: "Invalid default address selection." }, { status: 400 });
    }

    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (body.fullName !== undefined || body.full_name !== undefined) {
      const val = body.fullName ?? body.full_name;
      if (!isNonEmptyString(val, 120)) {
        return NextResponse.json({ success: false, error: "Invalid full name." }, { status: 400 });
      }
      updatePayload.full_name = val.trim();
    }
    if (body.phone !== undefined) {
      if (!isValidIndianPhone(body.phone)) {
        return NextResponse.json({ success: false, error: "Invalid phone number." }, { status: 400 });
      }
      updatePayload.phone = body.phone.trim();
    }
    if (body.address_line1 !== undefined) {
      if (!isNonEmptyString(body.address_line1, 300)) {
        return NextResponse.json({ success: false, error: "Invalid address line 1." }, { status: 400 });
      }
      updatePayload.address_line1 = body.address_line1.trim();
    } else if (body.houseFlat !== undefined || body.house_flat !== undefined) {
      const hf = body.houseFlat ?? body.house_flat;
      if (!isNonEmptyString(hf, 300)) {
        return NextResponse.json({ success: false, error: "Invalid house/flat detail." }, { status: 400 });
      }
      updatePayload.address_line1 = hf.trim();
    }

    if (body.address_line2 !== undefined) {
      if (body.address_line2 !== null && typeof body.address_line2 !== "string") {
        return NextResponse.json({ success: false, error: "Invalid address line 2." }, { status: 400 });
      }
      updatePayload.address_line2 = body.address_line2 ? body.address_line2.trim() : null;
    } else if (body.street !== undefined || body.landmark !== undefined) {
      const street = typeof body.street === "string" ? body.street.trim() : "";
      const landmark = typeof body.landmark === "string" ? body.landmark.trim() : "";
      updatePayload.address_line2 = street ? (landmark ? `${street}, ${landmark}` : street) : (landmark || null);
    }

    if (body.city !== undefined) {
      if (!isNonEmptyString(body.city, 100)) {
        return NextResponse.json({ success: false, error: "Invalid city." }, { status: 400 });
      }
      updatePayload.city = body.city.trim();
    }
    if (body.state !== undefined) {
      if (!isNonEmptyString(body.state, 100)) {
        return NextResponse.json({ success: false, error: "Invalid state." }, { status: 400 });
      }
      updatePayload.state = body.state.trim();
    }
    if (body.pinCode !== undefined || body.pin_code !== undefined || body.pincode !== undefined) {
      const pin = body.pinCode ?? body.pin_code ?? body.pincode;
      if (!isValidPinCode(pin)) {
        return NextResponse.json({ success: false, error: "Invalid PIN code." }, { status: 400 });
      }
      updatePayload.pincode = pin.trim();
    }
    if (body.country !== undefined) {
      if (!isNonEmptyString(body.country, 100)) {
        return NextResponse.json({ success: false, error: "Invalid country." }, { status: 400 });
      }
      updatePayload.country = body.country.trim();
    }
    if (isDefault !== undefined) updatePayload.is_default = isDefault;

    const { data, error } = await supabase
      .from("addresses")
      .update(updatePayload)
      .eq("id", addressId)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: "Unable to access saved addresses. Please try again." }, { status: 500 });
    }

    // Only clear previous default addresses after the replacement update has succeeded
    if (isDefault) {
      const { error: resetError } = await supabase
        .from("addresses")
        .update({ is_default: false })
        .eq("user_id", user.id)
        .neq("id", addressId);
      if (resetError) {
        console.error("Reset default addresses error:", resetError);
      }
    }

    return NextResponse.json({ success: true, address: formatAddressRow(data) });
  } catch (error) {
    console.error("Update address error:", error);
    return NextResponse.json({ success: false, error: "Unable to update address." }, { status: 500 });
  }
}

// DELETE /api/customer/addresses?id=uuid
export async function DELETE(request: Request) {
  try {
    const supabase = await createServerUserClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!isValidUuid(id)) {
      return NextResponse.json({ success: false, error: "A valid address ID is required." }, { status: 400 });
    }

    const { error } = await supabase
      .from("addresses")
      .delete()
      .eq("id", id.trim())
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ success: false, error: "Unable to access saved addresses. Please try again." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete address error:", error);
    return NextResponse.json({ success: false, error: "Unable to delete address." }, { status: 500 });
  }
}


