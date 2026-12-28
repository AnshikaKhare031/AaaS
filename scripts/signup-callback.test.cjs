// Exercise the callback with the installed Supabase SSR client and no remote requests.
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const ts = require("typescript");
const { NextRequest } = require("next/server");
const { createServerClient } = require("@supabase/ssr");
const redirect = require("../lib/auth/redirect.ts");

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://fixture.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-only";
delete process.env.NEXT_PUBLIC_SITE_URL;
const source = readFileSync("app/auth/callback/route.ts", "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});

function fixture(success) {
  const route = {};
  const modules = {
    "next/server": require("next/server"),
    "@/lib/auth/redirect": redirect,
    "@/lib/supabase/server": { ensureCustomerProfile: async () => null },
    "@supabase/ssr": {
      createServerClient(url, key, options) {
        return createServerClient(url, key, {
          ...options, global: { fetch: async (url, init) => {
            assert.equal(new URL(url).pathname, "/auth/v1/token");
            assert.equal(JSON.parse(init.body).code_verifier, "local-verifier");
            if (!success) return Response.json({ message: "Expired" }, { status: 400 });
            return Response.json({
              user: { id: "fixture", email: "test@example.com", user_metadata: {} },
              access_token: "test-access", refresh_token: "test-refresh",
              expires_in: 3600, token_type: "bearer"
            });
          } },
        });
      },
    },
  };
  new Function("exports", "require", outputText)(route, name => modules[name]);
  return route.GET;
}

for (const [query, target] of [["", "/"], ["&next=%2F", "/"], ["&next=%2Fcheckout", "/checkout"], ["&next=%2F%2Fexample.com", "/"]]) {
  test("confirmed signup redirects with session " + query, async () => {
    const response = await fixture(true)(new NextRequest("http://localhost:3128/auth/callback?code=test" + query, {
      headers: { cookie: "sb-fixture-auth-token-code-verifier=%22local-verifier%22", host: "localhost:3128" },
    }));
    assert.equal(response.status, 303);
    assert.equal(response.headers.get("location"), "http://localhost:3128" + target);
    assert.ok(response.cookies.get("sb-fixture-auth-token")?.value);
    assert.match(response.headers.get("cache-control"), /no-store/);
  });
}

test("expired confirmation returns to login without a session", async () => {
  const response = await fixture(false)(new NextRequest("http://localhost:3128/auth/callback?code=expired", {
    headers: { cookie: "sb-fixture-auth-token-code-verifier=%22local-verifier%22" },
  }));
  assert.equal(new URL(response.headers.get("location")).pathname, "/login");
  assert.equal(response.cookies.get("sb-fixture-auth-token"), undefined);
});
