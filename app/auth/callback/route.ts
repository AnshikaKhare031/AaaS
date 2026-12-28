import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { ensureCustomerProfile } from "@/lib/supabase/server";
import { getSafeRedirectPath } from "@/lib/auth/redirect";

function resolveCallbackBaseUrl(request: NextRequest, origin: string): string {
  // Next may normalize 127.0.0.1 to localhost. Keep the local callback
  // on the exact host that received the session cookies.
  const localHost = request.headers.get("host");
  if (localHost && /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(localHost) &&
      ["localhost", "127.0.0.1"].includes(new URL(origin).hostname)) {
    return new URL(origin).protocol + "//" + localHost;
  }
  if (process.env.NODE_ENV === "development") {
    return origin;
  }

  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim().toLowerCase();
  const siteUrlRaw = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (siteUrlRaw) {
    try {
      const siteUrl = new URL(siteUrlRaw);
      const allowedHost = siteUrl.host.toLowerCase();
      if (forwardedHost && forwardedHost === allowedHost) {
        return `${siteUrl.protocol}//${allowedHost}`;
      }
      return siteUrl.origin;
    } catch {
      // Fall through if NEXT_PUBLIC_SITE_URL is malformed
    }
  }

  try {
    const originUrl = new URL(origin);
    if (forwardedHost && forwardedHost === originUrl.host.toLowerCase()) {
      return `https://${forwardedHost}`;
    }
  } catch {
    // Fall through to origin
  }

  return origin;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next");
  const next = getSafeRedirectPath(rawNext, "/");
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");

  // Handle provider-level errors (e.g. user canceled or provider misconfigured)
  if (error || errorDescription) {
    console.error("Auth callback error from provider:", error, errorDescription);
    const errorMessage = errorDescription || error || "Authentication failed.";
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(errorMessage)}`);
  }

  if (code) {
    const baseUrl = resolveCallbackBaseUrl(request, origin);
    const redirectUrl = `${baseUrl}${next}`;

    const response = NextResponse.redirect(redirectUrl, { status: 303, headers: { "Cache-Control": "private, no-store" } });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

    if (supabaseUrl && supabaseAnonKey) {
      const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      });

      const { data: exchangeData, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (!exchangeError && exchangeData.session && exchangeData.user) {
        if (exchangeData?.user) {
          const userMeta = exchangeData.user.user_metadata;
          const fullName =
            (userMeta?.full_name as string | undefined) ??
            (userMeta?.name as string | undefined) ??
            exchangeData.user.email?.split("@")[0] ??
            null;
          try {
            await ensureCustomerProfile(exchangeData.user.id, exchangeData.user.email, fullName);
          } catch (profileErr) {
            console.error("Auth callback ensureCustomerProfile error:", profileErr);
          }
        }
        return response;
      }
      console.error("Auth callback exchange failed", exchangeError?.code);
    }

    return NextResponse.redirect(`${baseUrl}/login?error=auth-code-error&next=${encodeURIComponent(next)}`);
  }

  // If there is no code in the query string, this may be an implicit flow redirect
  // where tokens are in the URL hash (e.g. #access_token=...&refresh_token=...).
  // The hash is only visible to the client browser, not the server.
  // Return an HTML client page that preserves and processes the hash.
  const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <title>Authenticating | AasCreation</title>
  </head>
  <body style="margin:0;display:flex;align-items:center;justify-content:center;height:100vh;background:#F8F2E7;color:#25382E;font-family:sans-serif;">
    <div style="text-align:center;">
      <h2 style="font-weight:400;margin-bottom:8px;">Verifying your account...</h2>
      <p style="color:#5C745F;font-size:14px;">Please wait while we complete your sign in.</p>
    </div>
    <script>
      (function() {
        var hash = window.location.hash;
        var next = ${JSON.stringify(next).replace(/</g, "\\u003c")};
        if (hash && hash.indexOf("access_token") !== -1) {
          window.location.replace(next + hash);
        } else {
          window.location.replace("/login?error=auth-code-error");
        }
      })();
    </script>
  </body>
</html>`;

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}
