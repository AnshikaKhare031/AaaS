-- Only identifiers are stored. Recipients are resolved at dispatch.
begin;
create table public.lifecycle_mail (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('welcome','shipped','delivered','cancelled','refunded')),
  source_id uuid not null,
  event_key text not null,
  created_at timestamptz not null default now(),
  available_at timestamptz not null default now(),
  attempts int not null default 0,
  state text not null default 'pending' check (state in ('pending','accepted','skipped','failed')),
  unique(kind, event_key)
);
alter table public.lifecycle_mail enable row level security;
revoke all on public.lifecycle_mail from public, anon, authenticated;
grant select, update on public.lifecycle_mail to service_role;
create index lifecycle_pending on public.lifecycle_mail(available_at) where state = 'pending';

create function public.queue_store_notice() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  kind_name text;
begin
  if tg_table_schema = 'auth' then
    if new.email_confirmed_at is null or new.email is null then return new; end if;
    if tg_op = 'UPDATE' and old.email_confirmed_at is not null then return new; end if;
    kind_name := 'welcome';
  elsif new.order_status::text in ('cancelled','canceled') or new.status::text in ('cancelled','canceled') then
    kind_name := 'cancelled';
  elsif new.order_status is distinct from old.order_status and new.order_status::text in ('shipped','delivered') then
    kind_name := new.order_status;
  else
    return new;
  end if;
  insert into public.lifecycle_mail(kind, source_id, event_key)
    values (kind_name, new.id, new.id::text) on conflict do nothing;
  return new;
exception when others then
  raise warning 'Could not queue store notice (%)', sqlstate;
  return new;
end $$;
revoke all on function public.queue_store_notice() from public, anon, authenticated;
create trigger welcome_on_verification after insert or update of email_confirmed_at on auth.users
  for each row execute function public.queue_store_notice();
create trigger order_email_on_change after update of order_status, status on public.orders
  for each row when (old.order_status is distinct from new.order_status or old.status is distinct from new.status)
  execute function public.queue_store_notice();

-- Set a lower bound so installation never sends historical refunds.
create table public.lifecycle_mail_start (
  singleton boolean primary key default true check (singleton),
  installed_at timestamptz not null default now()
);
alter table public.lifecycle_mail_start enable row level security;
revoke all on public.lifecycle_mail_start from public, anon, authenticated;
insert into public.lifecycle_mail_start default values;

create function public.claim_store_mail() returns table(
  id uuid, kind text, recipient text, order_number text, tracking_number text, carrier_name text, attempts int
) language plpgsql security definer set search_path = '' as $$
begin
  -- Read only the existing signed webhook log. One notice per refund, including partial refunds.
  insert into public.lifecycle_mail(kind, source_id, event_key)
  select 'refunded', o.id, r.entity->>'id'
  from public.webhook_events w
  cross join lateral (select w.payload #> '{payload,refund,entity}' as entity) r
  join public.orders o on o.razorpay_payment_id = r.entity->>'payment_id'
  where w.provider = 'razorpay' and w.event_type = 'refund.processed' and w.status = 'processed'
    and w.processed_at >= (select installed_at from public.lifecycle_mail_start)
    and w.processed_at > now() - interval '7 days'
    and r.entity->>'status' = 'processed' and r.entity->>'id' like 'rfnd_%'
    and r.entity->>'payment_id' like 'pay_%'
  on conflict do nothing;

  -- An expired lease can be retried with the same Resend key.
  update public.lifecycle_mail m set state = 'failed'
    where m.state = 'pending' and m.available_at <= now() and m.attempts >= 6;
  return query
  with batch as (
    select m.id from public.lifecycle_mail m
    where m.state = 'pending' and m.available_at <= now()
    order by m.available_at, m.created_at limit 5 for update skip locked
  ), claimed as (
    update public.lifecycle_mail m set available_at = now() + interval '5 minutes',
      attempts = m.attempts + 1 from batch b where m.id = b.id returning m.*
  )
  select c.id, c.kind,
    case
      when c.kind = 'welcome' and u.email_confirmed_at is not null and u.deleted_at is null then u.email::text
      when c.kind in ('shipped','delivered') and
        (o.order_status::text is distinct from c.kind or o.status::text in ('cancelled','canceled')) then null
      when c.kind = 'cancelled' and coalesce(o.order_status::text,'') not in ('cancelled','canceled')
        and coalesce(o.status::text,'') not in ('cancelled','canceled') then null
      else coalesce(nullif(trim(o.customer_email),''), nullif(trim(o.shipping_email),''),to_jsonb(o)->>'email')
    end,
    o.order_number::text, to_jsonb(o)->>'tracking_number', to_jsonb(o)->>'carrier_name', c.attempts
  from claimed c
  left join public.orders o on c.kind <> 'welcome' and o.id = c.source_id
  left join auth.users u on c.kind = 'welcome' and u.id = c.source_id;
end $$;
revoke all on function public.claim_store_mail() from public, anon, authenticated;
grant execute on function public.claim_store_mail() to service_role;
commit;
