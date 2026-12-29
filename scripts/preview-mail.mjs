// Run with Node 24 and an output folder. Uses fixtures only, with no delivery client.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderCustomerOrderHtml, renderAdminOrderHtml } from "../lib/email/templates.ts";
import { renderNotice } from "../lib/email/lifecycle.ts";

const dir = process.argv[2];
if (!dir) throw Error("Provide a preview output directory outside public/");
mkdirSync(dir, { recursive: true });
const site = "https://example.com";
process.env.NEXT_PUBLIC_SITE_URL = site;
process.env.NEXT_PUBLIC_CONTACT_EMAIL = "support.aascreation.in@gmail.com";
const order = {
  order_number: "DEMO-012", created_at: "2026-12-28T09:30:00Z",
  customer_name: "Mira Shah", email: "mira@example.com", phone: "+91 00000 00000",
  house_flat: "12 Sample Lane", city: "Pune", state: "Maharashtra", pin_code: "411001",
  subtotal: 1240, total: 1240, order_status: "pending",
  items: [
    { quantity: 1, product: { name: "Rose Bag", category: "Handbags", image_url: "/images/potli.webp", price: 990 } },
    { quantity: 1, product: { name: "Peacock Keychain", category: "Keychains", image_url: "/images/peacock.webp", price: 250 } },
  ],
};
const pages = { Confirmation: renderCustomerOrderHtml(order), Admin: renderAdminOrderHtml(order) };
for (const kind of ["welcome", "shipped", "delivered", "cancelled", "refunded"]) {
  pages[kind[0].toUpperCase() + kind.slice(1)] = renderNotice({
    kind, order_number: order.order_number, tracking_number: "DEMO123456IN", carrier_name: "India Post",
  }, site).html;
}
for (const [name, file] of [["Verification", "confirmation"], ["Password reset", "recovery"]]) {
  pages[name] = readFileSync(new URL("../supabase/templates/" + file + ".html", import.meta.url), "utf8")
    .replaceAll("{{ .SiteURL }}", site);
}
for (const [name, page] of Object.entries(pages)) {
  const local = page.replaceAll(site + "/images/", "./").replace(/href="[^"]+"/g, 'href="#"');
  for (const [,file] of local.matchAll(/src="\.\/([\w.-]+)"/g)) {
    writeFileSync(join(dir, file), readFileSync(new URL("../public/images/" + file, import.meta.url)));
  }
  writeFileSync(join(dir, name + ".html"), local);
}
writeFileSync(join(dir, "index.html"), `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>AasCreation email previews</title>
<style>body{margin:0;background:#ebddcf;font:14px Arial;color:#551b24;display:flex;flex-direction:column;height:100dvh}
header{text-align:center;padding:16px;background:#fffaf5}button,select{padding:9px 13px;border-radius:20px;border:1px solid #dfcbbc;margin:4px;background:#fffaf5;color:inherit;cursor:pointer}
button[aria-pressed=true]{color:white;background:#702333}iframe{border:none;width:100%;margin:auto;flex:1}b{font:22px Georgia}nav{margin-top:8px}</style>
<header><b>AasCreation</b> &nbsp; / &nbsp; Email previews · Sample data · Links disabled
<select aria-label="Preview width" onchange="document.querySelector('iframe').style.maxWidth=this.value"><option value="100%">Desktop</option><option value="375px">Mobile</option><option value="320px">Small mobile</option></select>
<nav>${Object.keys(pages).map(n=>'<button aria-pressed="'+(n==="Confirmation")+'">'+n+'</button>').join("")}</nav></header>
<iframe title="Email" src="Confirmation.html"></iframe>
<script>for(const b of document.querySelectorAll('button')) b.onclick=()=>{
document.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false');
b.setAttribute('aria-pressed','true');document.querySelector('iframe').src=b.textContent+'.html'}
for(const b of document.querySelectorAll('button')) if(b.textContent===location.hash.slice(1)) b.click();
</script></html>`);
