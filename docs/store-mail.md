# AasCreation customer email activation

These five messages use the existing Resend key. Contact enquiries and payment confirmation emails keep their existing paths. No storefront changes are needed.

## Activate after sender verification

1. Verify a sending domain in Resend. Set Production RESEND_FROM_EMAIL to a sender on that domain. Check RESEND_REPLY_TO, RESEND_API_KEY and NEXT_PUBLIC_SITE_URL (the HTTPS origin without a path). The worker refuses the resend.dev sender and Vercel Preview.
2. Generate a fresh random 32-byte secret, for example with a password manager. Save it as STORE_MAIL_SECRET in Vercel Production and as store_mail_secret in Supabase Vault. This authenticates the scheduler only. Never reuse a Resend key or database credential here. Save the production HTTPS origin without a trailing slash as store_mail_origin in Vault.
3. Deploy the branch to Production. Enable Supabase Cron (pg_cron) and pg_net. Verify the existing webhook_events table has the schema from 202611190000_update_webhook_events_schema.sql. Confirm the existing webhook receives refund.processed events. This implementation does not change provider subscriptions.
4. Run supabase/migrations/202612300001_lifecycle_email.sql once in the intended Supabase project, then run supabase/schedule-store-mail.sql. Apply the migration at activation time to avoid queuing old messages while waiting for a domain. The schedule checks once per minute and calls the endpoint only for pending work. Update both origin settings if the storefront moves.
5. Test with a new confirmed test account and inspect Resend delivery history. Use a separate test database for simulated fulfillment and refund events. Do not create payment events in production.

## Sources and limits

- Welcome follows the first confirmed email on an auth.users insert or update, including confirmed social registrations. Existing accounts are not backfilled.
- Shipped and delivered follow orders.order_status changes. The shipping email links to /track-order and includes tracking_number and carrier_name when present. Customers sign in to track. If already delivered or cancelled, an outstanding shipment message is skipped.
- Cancellation needs an explicit cancelled or canceled value in orders.order_status or orders.status. The admin panel does not currently record cancellations. A failed checkout or expiration does not qualify. This worker never cancels an order.
- Refund notices require processed Razorpay refund.processed records in the existing verified webhook log, matched by razorpay_payment_id. Each distinct refund ID qualifies once, including partial refunds. The worker looks back seven days at most, starting at migration installation. It never initiates a refund.
- Accepted means Resend accepted the message. Check final delivery in Resend. Skipped indicates a missing recipient or obsolete event. A batch claims up to five messages for five minutes, with six attempts and a stable Resend idempotency key. Review failed records before retrying to avoid duplicate mail.

## Operations

Inspect counts with `select kind, state, count(*) from public.lifecycle_mail group by kind, state;`. Check Supabase Cron history and pg_net responses for HTTP errors. A 401 indicates a scheduler secret mismatch, a 503 can indicate an unverified test sender, missing configuration or database error.

Pause the schedule with `select cron.unschedule('aas-store-mail');`. Triggers continue to queue events. Review pending work before restarting with the schedule script.
