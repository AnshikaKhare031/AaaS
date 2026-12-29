-- Run once AFTER verifying the sender, deploying the worker and applying the migration.
-- Enable pg_cron and pg_net first. Vault entries are created separately.
do $$
declare
  origin text := (select decrypted_secret from vault.decrypted_secrets where name = 'store_mail_origin');
  token text := (select decrypted_secret from vault.decrypted_secrets where name = 'store_mail_secret');
begin
  if origin is null or origin !~ '^https://[a-zA-Z0-9.-]+$' or coalesce(length(token),0) < 32 then
    raise exception 'Configure store_mail_origin and store_mail_secret in Vault first';
  end if;
end $$;

select cron.schedule('aas-store-mail', '* * * * *', $job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'store_mail_origin') || '/api/cron/store-mail',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'store_mail_secret'),
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  ) where exists (select 1 from public.lifecycle_mail where state = 'pending' and available_at <= now())
    or exists (
      select 1 from public.webhook_events w
      where w.provider = 'razorpay' and w.event_type = 'refund.processed' and w.status = 'processed'
        and w.processed_at >= (select installed_at from public.lifecycle_mail_start)
        and w.processed_at > now() - interval '7 days'
        and w.payload #>> '{payload,refund,entity,status}' = 'processed'
        and not exists (
          select 1 from public.lifecycle_mail m where m.kind = 'refunded'
            and m.event_key = w.payload #>> '{payload,refund,entity,id}'
        )
    );
$job$);
