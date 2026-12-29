export const escapeHtml = value => String(value ?? "").replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

export const labelStyle = "font: bold 10px/16px Arial,sans-serif;letter-spacing:1.8px;text-transform:uppercase;color:#893545";
export const table = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';

export function mailLayout({ origin, preview, label, title, intro, link, action, photo = "", content = "", admin = false }) {
  const site = escapeHtml(origin);
  const support = escapeHtml(process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || process.env.RESEND_REPLY_TO?.trim() || "support.aascreation.in@gmail.com");
  const button = `<a href="${site}${link}" style="display:inline-block;background:#702333;color:#fffaf5;border-radius:30px;padding:14px 23px;text-decoration:none;font:bold 14px/18px Arial,sans-serif">${action} &nbsp; &#8594;</a>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(preview)}</title>
<style>@media only screen and (max-width:520px){
.outer{padding:0!important}.pad{padding-left:20px!important;padding-right:20px!important}
.hero{display:block!important;width:100%!important;text-align:center!important}
.photo{display:none!important}h1{font-size:33px!important}.item{width:52px!important;height:58px!important}
}</style></head>
<body style="margin:0;background:#f4ebe2;color:#4a302e;font:15px/1.6 Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${escapeHtml(preview)}</div>
<table ${table}><tr><td align="center" class="outer" style="padding:25px 10px">
<!--[if mso]><table role="presentation" width="600"><tr><td><![endif]-->
<table ${table} style="max-width:600px;background:#fffcf8;border-top:5px solid #702333;text-align:left;font:15px/1.6 Arial,sans-serif;color:#4a302e;overflow-wrap:anywhere">
<tr><td align="center" style="padding:24px"><a href="${site}/"><img width="197" style="display:block;border:0;color:#541b1b;font:26px Georgia,serif" alt="AasCreation" src="${site}/images/aascreation-header.webp"></a></td></tr>
<tr><td class="pad" style="background:#faeddf;padding:32px 36px">
<table ${table}><tr><td class="hero" align="${photo ? "left" : "center"}">
<div style="${labelStyle}">${escapeHtml(label)}</div>
<h1 style="font:normal 38px/1.1 Georgia,serif;letter-spacing:-1px;color:#591c25;margin:12px 0 14px">${title}</h1>
<p style="margin:0 auto;max-width:430px;font:15px/23px Arial,sans-serif;color:#62423b">${escapeHtml(intro)}</p>
${photo ? '<div style="padding-top:21px">' + button + '</div>' : ""}
</td>${photo ? `<td class="photo" width="184" style="padding-left:22px"><img src="${site}/images/${photo}" alt="" width="184" style="display:block;border-radius:100px 100px 10px 10px"></td>` : ""}</tr></table>
</td></tr>
${content ? '<tr><td class="pad" style="padding:26px 36px 0">' + content + '</td></tr>' : ""}
${!photo ? '<tr><td align="center" style="padding-top:24px">' + button + '</td></tr>' : ""}
<tr><td align="center" class="pad" style="padding:26px 32px;color:#873746;font:italic 19px/26px Georgia,serif">
${admin ? "For the AasCreation team" : "With love, AasCreation &nbsp; &#9825;"}</td></tr>
<tr><td align="center" style="background:#521824;color:#fff6e9;padding:22px 14px;font:13px/22px Arial,sans-serif">
${admin ? "Internal order notification &nbsp; &middot; &nbsp; AasCreation" : `Need a hand? Reply to this email or write to<br><a style="color:#ffe2c6" href="mailto:${support}">${support}</a>`}
</td></tr></table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
}
