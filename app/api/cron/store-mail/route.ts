import { timingSafeEqual } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { Resend } from "resend";
import { renderNotice, validMailbox, validOrigin, type EmailJob } from "@/lib/email/lifecycle";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const maxDuration = 60;

// Supabase Cron calls this endpoint. No caller-supplied recipient, subject or order data.
export async function POST(request: Request) {
  const secret = process.env.STORE_MAIL_SECRET?.trim();
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + secret);
  if (!secret || secret.length < 32 || provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return new Response(null, { status: 401 });
  }
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  const replyTo = process.env.RESEND_REPLY_TO?.trim() || process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!apiKey || !site || !validOrigin(site) || !from || /@resend\.dev\b/i.test(from) ||
      !replyTo || !validMailbox(replyTo) || process.env.VERCEL_ENV === "preview") {
    return Response.json({ error: "Configure a verified production sender, reply address and site." }, { status: 503 });
  }
  const db = createServerSupabaseClient();
  const { data, error } = await db.rpc("claim_store_mail");
  if (error) {
    console.error("Store mail claim failed", error.code);
    return new Response(null, { status: 503 });
  }
  const resend = new Resend(apiKey);
  const counts = { accepted: 0, skipped: 0, failed: 0, pending: 0 };
  for (const job of data as (EmailJob & { attempts: number })[]) {
    let state: keyof typeof counts = "skipped";
    if (job.recipient && validMailbox(job.recipient)) {
      state = job.attempts >= 6 ? "failed" : "pending";
      try {
        const result = await resend.emails.send({
          ...renderNotice(job, site), from, replyTo, to: job.recipient,
        }, { idempotencyKey: "store-notice/" + job.id });
        if (result.data?.id && !result.error) state = "accepted";
      } catch {
        // The claim lease schedules another attempt even if the worker times out.
      }
      if (state !== "accepted") console.error("Store mail send failed", job.id, job.attempts);
    }
    counts[state]++;
    if (state !== "pending") {
      const { error: updateError } = await db.from("lifecycle_mail").update({ state })
        .eq("id", job.id).eq("state", "pending").eq("attempts", job.attempts);
      if (updateError) {
        console.error("Store mail acknowledgement failed", job.id, updateError.code);
        return new Response(null, { status: 503 });
      }
    }
    if (state !== "skipped") await wait(550);
  }
  return Response.json(counts);
}
