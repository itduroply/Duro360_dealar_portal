-- duro_certificate_requests: one row per "Submit for approval".
-- duro_certificate_items:    one row per brand, added when the certificate is
--                            generated.
--
-- Both are filled by triggers on the existing warranty tables. The submit,
-- approve and reject functions are not changed, so the serial number is made
-- exactly as before: empty until the certificate is generated.
--
-- Status: PENDING, HOLD, GENERATED, DISAPPROVED.
--   warranty_certificates ISSUED   -> GENERATED
--   warranty_certificates REJECTED -> DISAPPROVED
--   HOLD exists only here. It stays until the request is approved or rejected.

begin;

create table public.duro_certificate_requests (
  id uuid primary key references public.warranty_certificates (id) on delete cascade,
  serial_no text,                       -- empty until generated

  dealer_code text not null,
  dealer_name text,
  branch_name text,                     -- dealer_directory.selling_branch at submit

  certificate_type text not null,       -- DURO_GUARANTEE or TOWER_WARRANTY
  brand_ids text[] not null default '{}', -- warranty_products.id of each brand picked

  customer_type text,
  type_name text, type_address1 text, type_address2 text, type_address3 text,
  type_city text, type_state text, type_pin text, type_mobile text, type_email text,

  customer_name text, address1 text, address2 text, address3 text,
  city text, state text, pin text, mobile text, email text,

  invoice_no text,
  invoice_date date,
  invoice_value numeric,                -- rupees, not Rs Lacs
  invoice_path text,
  id_proof_path text,

  status text not null default 'PENDING'
    check (status in ('PENDING', 'HOLD', 'GENERATED', 'DISAPPROVED')),
  status_reason text,                   -- why it is on hold or disapproved
  reviewed_by uuid,
  reviewed_at timestamptz,
  generated_at timestamptz,
  created_at timestamptz not null default now()
);

create index duro_certificate_requests_dealer_idx on public.duro_certificate_requests (dealer_code, created_at desc);
create index duro_certificate_requests_status_idx on public.duro_certificate_requests (status);

create table public.duro_certificate_items (
  id bigint generated always as identity primary key,
  request_id uuid not null references public.duro_certificate_requests (id) on delete cascade,
  dealer_code text not null,
  certificate_no text not null,         -- same number as duro_certificate_requests.serial_no
  brand_id text not null,
  brand_name text not null,
  w_g text not null check (w_g in ('Warranty', 'Guarantee')),
  term_years text not null,             -- 'Lifetime', or the years: '25', '21', ...
  money_back text not null,             -- '3X Money Back Policy', '1X Money Back' or 'NA'
  created_at timestamptz not null default now(),
  unique (request_id, brand_id)
);

create index duro_certificate_items_certificate_idx on public.duro_certificate_items (certificate_no);
create index duro_certificate_items_dealer_idx on public.duro_certificate_items (dealer_code);

-- Copies one certificate into the two tables. p_fk is the column of
-- warranty_certificate_items that points to warranty_certificates.
create function public.sync_duro_certificate_request(p_id uuid, p_fk text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  c public.warranty_certificates%rowtype;
  v_status text;
  v_brand_ids text[];
begin
  select * into c from public.warranty_certificates where id = p_id;
  if not found then
    return;
  end if;

  v_status := case c.status::text when 'ISSUED' then 'GENERATED' when 'REJECTED' then 'DISAPPROVED' else 'PENDING' end;

  execute format(
    'select coalesce(array_agg(product_id::text order by product_id::text), ''{}'') from public.warranty_certificate_items where %I = $1', p_fk)
    into v_brand_ids using p_id;

  insert into public.duro_certificate_requests as r (
    id, serial_no, dealer_code, dealer_name, branch_name, certificate_type, brand_ids,
    customer_type, type_name, type_address1, type_address2, type_address3, type_city, type_state, type_pin, type_mobile, type_email,
    customer_name, address1, address2, address3, city, state, pin, mobile, email,
    invoice_no, invoice_date, invoice_value, invoice_path, id_proof_path,
    status, status_reason, reviewed_by, reviewed_at, generated_at, created_at
  ) values (
    c.id, c.serial_no, c.dealer_code, c.dealer_name,
    (select d.selling_branch::text from public.dealer_directory d where d.customer_code = c.dealer_code limit 1),
    c.program::text, v_brand_ids,
    c.customer_type::text, c.type_name, c.type_address1, c.type_address2, c.type_address3, c.type_city, c.type_state, c.type_pin, c.type_mobile, c.type_email,
    c.customer_name, c.address1, c.address2, c.address3, c.city, c.state, c.pin, c.mobile, c.email,
    c.invoice_no, c.invoice_date, c.invoice_value, c.invoice_path, c.id_proof_path,
    v_status, c.reject_reason,
    case when v_status <> 'PENDING' then auth.uid() end,
    c.reviewed_at,
    case when v_status = 'GENERATED' then c.reviewed_at end,
    c.created_at
  )
  -- The branch stays as it was at submit, even if the dealer moves later.
  on conflict (id) do update set
    serial_no = excluded.serial_no,
    dealer_code = excluded.dealer_code,
    dealer_name = excluded.dealer_name,
    certificate_type = excluded.certificate_type,
    brand_ids = excluded.brand_ids,
    customer_type = excluded.customer_type,
    type_name = excluded.type_name,
    type_address1 = excluded.type_address1,
    type_address2 = excluded.type_address2,
    type_address3 = excluded.type_address3,
    type_city = excluded.type_city,
    type_state = excluded.type_state,
    type_pin = excluded.type_pin,
    type_mobile = excluded.type_mobile,
    type_email = excluded.type_email,
    customer_name = excluded.customer_name,
    address1 = excluded.address1,
    address2 = excluded.address2,
    address3 = excluded.address3,
    city = excluded.city,
    state = excluded.state,
    pin = excluded.pin,
    mobile = excluded.mobile,
    email = excluded.email,
    invoice_no = excluded.invoice_no,
    invoice_date = excluded.invoice_date,
    invoice_value = excluded.invoice_value,
    invoice_path = excluded.invoice_path,
    id_proof_path = excluded.id_proof_path,
    status = case when excluded.status = 'PENDING' and r.status = 'HOLD' then 'HOLD' else excluded.status end,
    status_reason = case when excluded.status = 'PENDING' and r.status = 'HOLD' then r.status_reason else excluded.status_reason end,
    reviewed_by = coalesce(r.reviewed_by, excluded.reviewed_by),
    reviewed_at = excluded.reviewed_at,
    generated_at = excluded.generated_at;

  -- Warranty / money back follow Annexure A (src/utils/certificateContent.js).
  -- Tower is always Warranty with no money back.
  if v_status = 'GENERATED' and c.serial_no is not null then
    execute format($q$
      insert into public.duro_certificate_items
        (request_id, dealer_code, certificate_no, brand_id, brand_name, w_g, term_years, money_back)
      select $1, $2, $3, i.product_id::text, i.brand,
        case when b.is_tower then 'Warranty' else 'Guarantee' end,
        coalesce(i.term_years::text, 'Lifetime'),
        case
          when b.is_tower then 'NA'
          when b.squashed = 'durohdmmr' then '1X Money Back'
          else '3X Money Back Policy'
        end
      from public.warranty_certificate_items i
      cross join lateral (
        select regexp_replace(lower(i.brand), '[^a-z0-9]', '', 'g') as squashed,
               $4 = 'TOWER_WARRANTY' or lower(i.brand) like 'tower%%' as is_tower
      ) b
      where i.%I = $1
      on conflict (request_id, brand_id) do nothing
    $q$, p_fk) using c.id, c.dealer_code, c.serial_no, c.program::text;
  end if;
end;
$$;

-- TG_ARGV[0]: column holding the certificate id in the table that fired.
-- TG_ARGV[1]: that column in warranty_certificate_items.
create function public.duro_certificate_sync_trigger()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.sync_duro_certificate_request((to_jsonb(new) ->> tg_argv[0])::uuid, tg_argv[1]);
  return null;
end;
$$;

revoke all on function public.sync_duro_certificate_request(uuid, text) from public, anon, authenticated;
revoke all on function public.duro_certificate_sync_trigger() from public, anon, authenticated;

-- Add the triggers, then copy the certificates that already exist.
do $$
declare
  v_fk text;
begin
  select a.attname into v_fk
  from pg_constraint k
  join pg_attribute a on a.attrelid = k.conrelid and a.attnum = k.conkey[1]
  where k.contype = 'f'
    and k.conrelid = 'public.warranty_certificate_items'::regclass
    and k.confrelid = 'public.warranty_certificates'::regclass
  limit 1;

  if v_fk is null then
    raise exception 'warranty_certificate_items has no foreign key to warranty_certificates';
  end if;

  execute format(
    'create trigger duro_certificate_sync after insert or update on public.warranty_certificates
       for each row execute function public.duro_certificate_sync_trigger(%L, %L)', 'id', v_fk);
  execute format(
    'create trigger duro_certificate_items_sync after insert on public.warranty_certificate_items
       for each row execute function public.duro_certificate_sync_trigger(%L, %L)', v_fk, v_fk);

  perform public.sync_duro_certificate_request(id, v_fk) from public.warranty_certificates;
end;
$$;

-- Read only for signed-in users. A user sees a request only if the existing
-- rules on warranty_certificates let them see that certificate.
alter table public.duro_certificate_requests enable row level security;
alter table public.duro_certificate_items enable row level security;

revoke all on public.duro_certificate_requests, public.duro_certificate_items from anon, authenticated;
grant select on public.duro_certificate_requests, public.duro_certificate_items to authenticated;

create policy duro_certificate_requests_read on public.duro_certificate_requests
  for select to authenticated
  using (exists (select 1 from public.warranty_certificates w where w.id = duro_certificate_requests.id));

create policy duro_certificate_items_read on public.duro_certificate_items
  for select to authenticated
  using (exists (select 1 from public.warranty_certificates w where w.id = duro_certificate_items.request_id));

commit;
