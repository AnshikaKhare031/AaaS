import { sendWithRetry } from "@/lib/email/retry";
import { Resend } from "resend";
import { createHash } from "node:crypto";
import { inquiryDelivery } from "@/lib/email/inquiry";
import { createLimiter, parseInquiry } from "@/lib/contact-request";

const allow = createLimiter(5, 10 * 60_000);
const allowedSize = 24 * 1024;
const fail = (status: number) => Response.json({ success: false }, { status });

export async function POST(req: Request) {
  if (req.headers.get("sec-fetch-site") === "cross-site") return fail(403);
  if (req.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return fail(415);
  if (Number(req.headers.get("content-length")) > allowedSize) return fail(413);
  const ip = req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-forwarded-for") || "local";
  if (!allow(ip.split(",")[0].trim().slice(0, 64))) return fail(429);
  const reader = req.body?.getReader();
  if (!reader) return fail(400);
  let inquiry;
  try {
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > allowedSize) {
        await reader.cancel();
        return fail(413);
      }
      chunks.push(value);
    }
    inquiry = parseInquiry(JSON.parse(Buffer.concat(chunks).toString("utf8")));
  } catch {
    return fail(400);
  }
  if (!inquiry) return fail(400);

  const delivery = inquiryDelivery();
  if (!delivery) return fail(503);
  const { key, from, to } = delivery;

  const { name, email, subject, message } = inquiry;
  const payload = {
    from, to, replyTo: email,
    subject: "AasCreation enquiry — " + (subject || "General"),
    text: [name, email, "", message].join("\n"),
  };
  const idempotencyKey = "contact/" + createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  try {
    const resend = new Resend(key);
    const accepted = await sendWithRetry(() => resend.emails.send(payload, { idempotencyKey }));
    if (!accepted) return fail(502);
    return Response.json({ success: true });
  } catch {
    return fail(502);
  }
}
