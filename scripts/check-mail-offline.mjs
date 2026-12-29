// Run in a dedicated Node 24 process. Pass an optional absolute path to @electric-sql/pglite (0.6.4).
// No .env, network passthrough, hosted database, payment code, or real messages.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import ts from "typescript";
import { createBrowserClient } from "@supabase/ssr";
import { Resend } from "resend";
import { renderNotice, validOrigin, validMailbox } from "../lib/email/lifecycle.ts";
import { sendWithRetry } from "../lib/email/retry.ts";
import * as templates from "../lib/email/templates.ts";

const require = createRequire(import.meta.url);
const { PGlite } = require(process.argv[2] || "@electric-sql/pglite");
const db = new PGlite();
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const site = "https://shop.example.com";
const buyer = "buyer@example.com";
const admin = "support@example.com";
const auth = "https://auth.example.com";
const secret = "offline-only".repeat(4);
Object.assign(process.env, {
  RESEND_API_KEY: "re_offline", RESEND_FROM_EMAIL: "shop@example.com", RESEND_REPLY_TO: admin,
  ADMIN_NOTIFICATION_EMAIL: admin, NEXT_PUBLIC_CONTACT_EMAIL: admin, NEXT_PUBLIC_SITE_URL: site,
  STORE_MAIL_SECRET: secret, VERCEL_ENV: "development", RESEND_BASE_URL: "https://api.resend.com",
});

const inbox = new Map();
const requests = [];
let retry = false;
globalThis.fetch = async (input, options) => {
  const req = new Request(input, options);
  const url = new URL(req.url);
  const payload = await req.json();
  assert.equal(req.method, "POST");
  if (url.origin === auth) {
    requests.push({ url, email: payload.email });
    return Response.json({ id: crypto.randomUUID(), email: buyer });
  }
  assert.equal(url.href, "https://api.resend.com/emails");
  const key = req.headers.get("idempotency-key");
  assert.ok(key);
  if (retry) {
    retry = false;
    return Response.json({ name: "rate_limit_exceeded", message: "simulated" }, { status: 429 });
  }
  if (inbox.has(key)) assert.deepEqual(inbox.get(key).payload, payload);
  else inbox.set(key, { id: crypto.randomUUID(), payload });
  return Response.json({ id: inbox.get(key).id });
};

const query = async (sql, params) => (await db.query(sql, params)).rows;
const local = {
  async rpc(name) {
    assert.equal(name, "claim_store_mail");
    return { data: await query("select * from claim_store_mail()") };
  },
  from(table) {
    assert.equal(table, "lifecycle_mail");
    return { update({ state }) {
      const filters = {};
      return { eq(k, v) {
        filters[k] = v;
        if (k !== "attempts") return this;
        return query("update lifecycle_mail set state=$1 where id=$2 and state=$3 and attempts=$4 returning id",
          [state, filters.id, filters.state, filters.attempts]).then(rows => {
          assert.equal(rows.length, 1);
          return { error: null };
        });
      } };
    } };
  },
};

// Load the real route and sender with only the specified local dependencies.
const modules = {
  resend: { Resend }, "node:crypto": require("node:crypto"), "node:timers/promises": { setTimeout: async () => {} },
  "@/lib/contact": { contactConfig: { supportEmail: admin } },
  "@/lib/supabase/server": { createServerSupabaseClient: () => local },
  "./retry": { sendWithRetry }, "./templates": templates,
  "./lifecycle": { validOrigin, validMailbox }, "@/lib/email/lifecycle": { renderNotice, validOrigin, validMailbox },
};
function loadModule(path) {
  const result = {};
  const code = ts.transpileModule(read(path), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function("require", "exports", code)(name => {
    assert.ok(Object.hasOwn(modules, name), name);
    return modules[name];
  }, result);
  return result;
}
const { sendOrderEmails } = loadModule("lib/email/resend.ts");
const { POST } = loadModule("app/api/cron/store-mail/route.ts");
const worker = (token = secret) => POST(new Request(site + "/api/cron/store-mail", {
  method: "POST", headers: { authorization: "Bearer " + token },
}));
async function cycle(count) {
  const res = await worker();
  assert.equal(res.status, 200);
  const report = await res.json();
  assert.equal(report.accepted, count, JSON.stringify(report));
  return report;
}

async function checkAuth() {
  const jar = new Map();
  const client = createBrowserClient(auth, "offline", { isSingleton: false, cookies: {
    getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
    setAll: entries => entries.forEach(({ name, value }) => jar.set(name, value)),
  } });
  for (const [name, page, route, endpoint, type] of [
    ["confirmation", "signup", "/auth/callback", "signup", "signup"],
    ["recovery", "forgot-password", "/reset-password", "recover", "recovery"],
  ]) {
    const dest = route + "?next=" + encodeURIComponent(type === "signup" ? "/" : "/profile");
    assert.ok(read("app/" + page + "/page.tsx").includes(route + "?next="));
    const result = type === "signup" ?
      await client.auth.signUp({ email: buyer, password: crypto.randomUUID(), options: { emailRedirectTo: site + dest } }) :
      await client.auth.resetPasswordForEmail(buyer, { redirectTo: site + dest });
    assert.ifError(result.error);
    const { url, email } = requests.shift();
    assert.equal(email, buyer);
    assert.equal(url.pathname, "/auth/v1/" + endpoint);
    assert.equal(url.searchParams.get("redirect_to"), site + dest);
    const link = new URL(auth + "/auth/v1/verify");
    link.search = new URLSearchParams({ type, token: "fixture", redirect_to: site + dest });
    const html = read("supabase/templates/" + name + ".html").replaceAll("{{ .SiteURL }}", site)
      .replaceAll("{{ .ConfirmationURL }}", link.href);
    assert.doesNotMatch(html, /{{|undefined/);
    assert.equal(html.match(/href="([^"]+)"/)[1], link.href);
    console.log("PASS", name, "SDK request and simulated link to", route);
  }
}

async function checkStore() {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key default gen_random_uuid(), email text,
      email_confirmed_at timestamptz, deleted_at timestamptz);
    create table orders(id uuid primary key default gen_random_uuid(), order_number text,
      customer_email text, shipping_email text, status text default 'pending', order_status text default 'pending',
      tracking_number text, carrier_name text, razorpay_payment_id text);
    create table webhook_events(provider text,event_type text,status text,processed_at timestamptz,payload jsonb);
  `);
  await db.exec(read("supabase/migrations/202612300001_lifecycle_email.sql"));
  await query("insert into auth.users(email) values ($1)", [buyer]);
  await cycle(0);
  await db.exec("update auth.users set email_confirmed_at=now()");
  assert.equal((await worker("wrong")).status, 401);
  process.env.VERCEL_ENV = "preview";
  assert.equal((await worker()).status, 503);
  process.env.VERCEL_ENV = "development";
  await cycle(1);
  await db.exec("update auth.users set email_confirmed_at=now()");
  await cycle(0);
  const [order] = await query("insert into orders(order_number,customer_email,tracking_number,carrier_name) values ('DEMO-1',$1,'TRACK123','Demo Post') returning *", [buyer]);
  const fixture = { ...order, customer_name: "Demo Buyer", email: buyer, total: 120, subtotal: 120,
    created_at: new Date().toISOString(), items: [{ product: { name: "Rose Bag", image_url: "/images/potli.webp", price: 60 }, quantity: 2 }] };
  await sendOrderEmails(fixture);
  await sendOrderEmails(fixture);
  assert.equal(inbox.size, 3);
  await db.exec("update orders set order_status='shipped'");
  retry = true;
  assert.equal((await cycle(0)).pending, 1);
  await cycle(0);
  await db.exec("update lifecycle_mail set available_at=now() where state='pending'");
  await cycle(1);
  await db.exec("update orders set order_status='delivered'");
  await cycle(1);
  await query("insert into orders(order_number,shipping_email,razorpay_payment_id) values ('DEMO-2',$1,'pay_fixture')", [buyer]);
  await db.exec("update orders set order_status='shipped' where order_number='DEMO-2'; update orders set status='cancelled' where order_number='DEMO-2'");
  assert.equal((await cycle(1)).skipped, 1);
  // A synthetic read-model row only. No payment or webhook handlers are invoked.
  await query("insert into webhook_events values ('razorpay','refund.processed','pending',now(),$1)", [
    JSON.stringify({payload:{ refund:{entity:{ id:"rfnd_fixture", payment_id:"pay_fixture", status:"processed" }}}}),
  ]);
  await cycle(0);
  await db.exec("update webhook_events set status='processed'");
  await cycle(1);
  await cycle(0);
  assert.equal(inbox.size, 7);
  const jobs = await query("select id, kind, attempts from lifecycle_mail where state='accepted'");
  assert.equal(jobs.length, 5);
  assert.equal(jobs.find(job => job.kind === "shipped").attempts, 2);
  assert.equal((await query("select id from lifecycle_mail where state='pending'")).length, 0);
  const expected = {
    customer: ["/track-order", "Qty 2", "Rose Bag", "₹120"],
    admin: ["/admin/orders", "DEMO-1", "Demo Buyer"],
    welcome: ["/products", "Your email is verified"],
    shipped: ["/track-order", "TRACK123", "Demo Post"],
    delivered: ["/contact", "DEMO-1", "delivered"],
    cancelled: ["/contact", "DEMO-2", "cancelled"],
    refunded: ["/contact", "DEMO-2", "Refund processed"],
  };
  for (const [kind, [route, ...details]] of Object.entries(expected)) {
    const job = jobs.find(row => row.kind === kind);
    const key = job ? "store-notice/" + job.id : "order/" + order.id + "/" + kind;
    assert.ok(inbox.has(key), kind);
    const { payload } = inbox.get(key);
    const recipient = kind === "admin" ? admin : buyer;
    assert.deepEqual([payload.to].flat(), [recipient]);
    assert.equal(payload.reply_to, admin);
    assert.ok(payload.subject && payload.html.includes('href="' + site + route + '"'));
    assert.ok(existsSync("app" + route + "/page.tsx"));
    if (kind !== "admin") assert.ok(!payload.html.includes("/admin/"));
    for (const part of details) assert.ok(payload.html.includes(part), kind + " " + part);
    assert.doesNotMatch(payload.html, /undefined|localhost|{{/);
    console.log("PASS", kind, recipient, route);
  }
  console.log("PASS duplicate keys, cron access, retries, obsolete shipment suppression and refund gating");
}
try {
  await checkAuth();
  await checkStore();
} finally {
  await db.close();
}
