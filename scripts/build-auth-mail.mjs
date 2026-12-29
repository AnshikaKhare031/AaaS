// Rebuild the two paste-ready Supabase Auth templates. No credentials or network required.
import { writeFileSync } from "node:fs";
import { labelStyle, table } from "../lib/email/layout.mjs";

const templates = {
  confirmation: {
    subject: "Verify your email for AasCreation",
    preview: "Confirm your email address to finish creating your account.",
    label: "New account", title: "One last <em>stitch.</em>",
    intro: "Verify your email address to finish setting up your AasCreation account.",
    action: "Verify my email", photo: "crochet-rose.webp",
    note: "Didn’t create an account?", advice: "You can safely ignore this email.",
  },
  recovery: {
    subject: "Reset your AasCreation password",
    preview: "Use this link to choose a new password for your account.",
    label: "Account security", title: "Reset your<br><em>password.</em>",
    intro: "We received a request to reset your AasCreation password. Use the button below to choose a new one.",
    action: "Reset password", photo: "peacock.webp",
    note: "Didn’t request a reset?", advice: "Ignore this email. Your password will stay the same.",
  },
};

function render(t) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t.subject}</title>
<style>
@media only screen and (max-width:520px) {
  .outer {padding:0!important}
  .pad {padding:32px 22px!important}
  .photo {display:none!important;width:0!important}
  .copy {text-align:center!important}
  h1 {font-size:36px!important}
}
</style>
</head>
<body style="margin:0;padding:0;background:#f4ebe2">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${t.preview}</div>
<table ${table} bgcolor="#f4ebe2"><tr><td class="outer" align="center" style="padding:26px 10px">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
<table ${table} bgcolor="#fffcf8" style="max-width:600px;border-top:5px solid #702333">
<tr><td align="center" style="padding:25px">
  <img width="197" src="{{ .SiteURL }}/images/aascreation-header.webp" alt="AasCreation" style="display:block;border:0;color:#541b1b;font:26px Georgia,serif">
</td></tr>
<tr><td class="pad" bgcolor="#faeddf" style="padding:36px">
  <table ${table}><tr>
    <td class="copy" valign="middle" align="left">
      <div style="${labelStyle}">${t.label}</div>
      <h1 style="margin:12px 0 15px;font:normal 39px/1.08 Georgia,serif;letter-spacing:-1px;color:#591c25">${t.title}</h1>
      <p style="margin:0 0 23px;font:15px/23px Arial,sans-serif;color:#62423b">${t.intro}</p>
      <a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#702333;border:1px solid #702333;border-radius:32px;padding:14px 24px;font:bold 14px/18px Arial,sans-serif;color:#fffaf5;text-decoration:none;mso-padding-alt:14px 24px">${t.action} &nbsp; &#8594;</a>
    </td>
    <td class="photo" width="184" valign="middle" style="padding-left:24px">
      <img src="{{ .SiteURL }}/images/${t.photo}" alt="" width="184" style="display:block;border-radius:98px 98px 10px 10px;border:0">
    </td>
  </tr></table>
</td></tr>
<tr><td align="center" style="padding:26px 22px 28px">
  <div style="font:normal 20px/26px Georgia,serif;color:#591c25">${t.note}</div>
  <p style="margin:6px 0 0;font:14px/21px Arial,sans-serif;color:#6e5148">${t.advice}</p>
</td></tr>
<tr><td bgcolor="#521824" align="center" style="padding:19px 14px;color:#fff6e9;font:13px/22px Arial,sans-serif">
  Need a hand? Write to us at<br>
  <a href="mailto:support.aascreation.in@gmail.com" style="color:#ffe2c6">support.aascreation.in@gmail.com</a>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>
`;
}

for (const [name, template] of Object.entries(templates)) {
  writeFileSync(new URL("../supabase/templates/" + name + ".html", import.meta.url), render(template));
}
