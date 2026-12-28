// Read-only. Run in the deployment environment or locally with node --env-file=.env.
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";

const value = name => process.env[name]?.trim() || "";
const preview = process.argv.includes("--preview");
let problems = 0;
function check(condition, description) {
  if (condition) return;
  console.error("Review:", description);
  problems++;
}
for (const key of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY",
  "ADMIN_PASSWORD", "ADMIN_SESSION_SECRET", "RESEND_API_KEY", "RESEND_FROM_EMAIL",
  "ADMIN_NOTIFICATION_EMAIL", "NEXT_PUBLIC_CONTACT_EMAIL", "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_WHATSAPP_NUMBER", "NEXT_PUBLIC_INSTAGRAM_USERNAME"]) {
  if (preview && ["RESEND_API_KEY", "RESEND_FROM_EMAIL", "ADMIN_NOTIFICATION_EMAIL", "NEXT_PUBLIC_CONTACT_EMAIL", "NEXT_PUBLIC_SITE_URL"].includes(key)) continue;
  check(value(key) && !/your_|replace_me/i.test(value(key)), key);
}
const url = value("NEXT_PUBLIC_SITE_URL");
if (url) check(URL.canParse(url) && url.startsWith("https://") && new URL(url).origin === url.replace(/\/$/, ""), "Set an HTTPS origin without a path");
for (const key of ["NEXT_PUBLIC_CONTACT_EMAIL", "ADMIN_NOTIFICATION_EMAIL"]) {
  if (value(key)) check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value(key)), key + " format");
}
check(/^(91)?[6-9]\d{9}$/.test(value("NEXT_PUBLIC_WHATSAPP_NUMBER").replace(/\D/g, "")), "Confirm Indian WhatsApp number");
if (!preview || value("INVENTORY_MODE")) check(["ready_stock", "mixed", "made_to_order"].includes(value("INVENTORY_MODE")), "Choose catalog availability mode");
if (value("INVENTORY_MODE") === "mixed") check(value("MADE_TO_ORDER_IDS"), "List made-to-order IDs");
if (!preview) for (const name of readdirSync("supabase/migrations")) {
  check(/^\d+_.*\.sql$/.test(name) && !name.endsWith("_rollback.sql"), "Exclude from migration run: " + name);
}
try {
  const result = execFileSync("git", ["--no-optional-locks", "status", "--porcelain", "--untracked-files=all"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  if (!preview) check(!result.trim(), "Review uncommitted files before Git deployment");
} catch {
  console.warn("Git deployment contents not checked in this environment.");
}
console.log(preview ? "Local preview settings requiring review:" : "Non-payment checks requiring review:", problems);
process.exitCode = problems ? 1 : 0;
