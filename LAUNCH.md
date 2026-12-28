# AasCreation launch checklist

## Before buying a domain

1. Run `node --env-file=.env scripts/check-launch.mjs --preview` to check local settings. This skips domain, email, unselected inventory mode, Git release and migration checks. Run the full check before deployment.
2. In Admin → Products, review duplicate names, long titles and category suggestions. Hide unavailable pieces and show them again when ready. This changes public visibility only when you click the control. It does not reserve quantities.
3. Open the shopping bag. Continuing to checkout rechecks active listings. A new price requires another click after review. Remove unavailable items to continue. Direct checkout visits and payment handling are separate.
4. Test the contact page. With WhatsApp configured but email delivery unset, customers review a draft in WhatsApp and decide whether to send. No automatic message is sent. Configure Resend later to switch back to email submission.
5. For private testing, use a local build or a protected preview URL. Configure the exact preview callback and password recovery URLs in your test Supabase project. Verify login, logout, recovery and profile editing with a test account. A preview URL with no indexing is still accessible to anyone with access to the deployment.
6. Confirm the business policies and inventory model, then connect the final domain and business email as the last setup step.

## Store settings

Set these values in the production project and rebuild. Public settings are embedded at build time. Keep secrets out of Git.

| Variable | Value |
| --- | --- |
| NEXT_PUBLIC_SITE_URL | Final HTTPS origin, without a path. Until set, metadata uses the Vercel deployment URL or localhost and the root metadata requests no indexing. |
| NEXT_PUBLIC_INSTAGRAM_USERNAME | Instagram username, with or without @. The existing fallback is aaas.crochets. |
| NEXT_PUBLIC_WHATSAPP_NUMBER | Ten Indian mobile digits or the full international number. Verify the chat destination. |
| NEXT_PUBLIC_CONTACT_EMAIL | Public support mailbox used across the site and for form submissions. |
| RESEND_API_KEY | Server-only API key for your Resend account. |
| RESEND_FROM_EMAIL | Sender on a verified domain, e.g. AasCreation <orders@example.com>. |
| ADMIN_NOTIFICATION_EMAIL | Private order alert address. Also receives enquiries if no public support address is set. |
| RESEND_REPLY_TO | Optional reply mailbox for order emails. Defaults to public support. |
| INVENTORY_MODE | Leave blank to omit availability. Use made_to_order, ready_stock or mixed once confirmed. |
| MADE_TO_ORDER_IDS | In mixed mode, comma-separated product IDs made to order. Other active products are declared in stock. Recheck this list after catalog changes. |

Inventory settings only affect product structured data. They do not reserve items or update quantities. For limited stock, implement reservations before accepting simultaneous purchases. Keep catalog availability accurate.

## Production review

1. Set your domain, DNS and HTTPS. In Supabase Auth, configure the production site URL and allowed callback and password recovery URLs. Check account creation, login, password recovery, profile edits, saved addresses and order tracking using a test account.
2. Verify Supabase credentials, database backups, access policies and admin credentials in the host. Confirm a signed-out visitor cannot access account or admin data. Review admin order progression on staging. It advances from pending to processing to shipped to delivered, one step at a time. There is no reverse action.
3. Review the migration history against a backup before deploying schema changes. Product and profile rollback scripts now live under supabase/rollbacks. The former specifications script is archived because a subsequent migration dropped that column. **Do not run the migrations directory wholesale.** The payment concurrency rollback still shares a version with its forward migration. Handle it separately during payment review. No remote migrations were applied.
4. Verify sender DNS and delivery in Resend. Send a test enquiry, confirm it arrives and reply to it. Check customer and admin order emails separately. Transient email failures retry up to three total attempts within the request. The provider accepting a message does not guarantee inbox delivery. The existing payment handler records its confirmation timestamp before emailing. Review that separately. Contact rate limiting is per server instance. Use a hosting-level rule on POST /api/contact for a shared limit across instances.
5. Review the Bow Clip assigned to Handbags, duplicated product names, listings, product availability, support channels and business policies. No product records were edited.
6. Review Git changes and include new routes, components, logos, photos, tests and relocated SQL files in the release. Keep .env and build output private. Deploy a preview before publishing, then check the actual domain, metadata, sitemap and mobile links.
7. Complete your separate payment review, including payment capture, checkout amount consistency, confirmation timestamps and the expiry job. Restore the temporary price and shipping settings when testing is complete.

## Local checks

Use Node 24 from the repository root.

```powershell
node --env-file=.env scripts/check-launch.mjs
node --test scripts/storefront.test.mjs scripts/order-items.test.mjs
node scripts/test-profile-fix-contracts.cjs
npm run lint
npm run build
```

The first command reports unresolved settings without printing credentials. It exits with a nonzero status when review is needed. It checks the current environment only. A successful build does not validate hosted configuration or end-to-end delivery.
