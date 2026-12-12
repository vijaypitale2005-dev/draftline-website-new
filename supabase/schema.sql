-- Run this in your Supabase SQL Editor (Project: qbhmwrductpgmarrmect)
-- Safe for both fresh setups and upgrading an existing enquiries table.

create extension if not exists pgcrypto;

create table if not exists public.enquiries (
  reference_id text primary key,
  name text not null,
  email text not null,
  phone text not null,
  whatsapp text not null,
  city text not null,
  address text not null,
  pincode text not null default '',
  qualification text not null,
  qualification_stream text not null,
  organization_name text not null,
  service text not null,
  message text not null,
  call_date text,
  call_slot text,
  project_type text,
  selected_project_id text,
  selected_project_title text,
  fee_inr integer,
  payment_method text,
  details jsonb not null default '{}'::jsonb,
  is_quotation_request boolean not null default false,
  quotation_status text not null default 'none',
  quoted_cost_inr integer,
  delivery_date text,
  approved_at timestamptz,
  paid_at timestamptz,
  confirmation_email_sent boolean not null default false,
  confirmation_email_sent_at timestamptz,
  submitted_at timestamptz not null default now()
);

-- Upgrade existing enquiries table cleanly without dropping data
alter table public.enquiries
  add column if not exists pincode text not null default '',
  add column if not exists is_quotation_request boolean not null default false,
  add column if not exists quotation_status text not null default 'none',
  add column if not exists quoted_cost_inr integer,
  add column if not exists delivery_date text,
  add column if not exists approved_at timestamptz,
  add column if not exists paid_at timestamptz,
  add column if not exists confirmation_email_sent boolean not null default false,
  add column if not exists confirmation_email_sent_at timestamptz;

update public.enquiries
set pincode = coalesce(nullif(trim(details->>'pincode'), ''), pincode)
where (pincode is null or trim(pincode) = '')
  and details ? 'pincode';

create or replace function public.sync_enquiry_pincode()
returns trigger
language plpgsql
as $$
begin
  if (new.pincode is null or trim(new.pincode) = '') and new.details ? 'pincode' then
    new.pincode := coalesce(nullif(trim(new.details->>'pincode'), ''), '');
  elsif new.pincode is not null and trim(new.pincode) <> '' then
    new.details := coalesce(new.details, '{}'::jsonb) || jsonb_build_object('pincode', trim(new.pincode));
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_enquiry_pincode on public.enquiries;
create trigger trg_sync_enquiry_pincode
  before insert or update on public.enquiries
  for each row
  execute function public.sync_enquiry_pincode();

alter table public.enquiries
  drop constraint if exists enquiries_quotation_status_check;

alter table public.enquiries
  add constraint enquiries_quotation_status_check
  check (quotation_status in ('none', 'pending', 'approved', 'rejected', 'paid'));

create index if not exists enquiries_call_date_idx
  on public.enquiries (call_date)
  where call_date is not null;

create index if not exists enquiries_user_quotations_idx
  on public.enquiries (lower(email), phone, quotation_status);

alter table public.enquiries enable row level security;

drop policy if exists "Allow public enquiry inserts" on public.enquiries;
create policy "Allow public enquiry inserts"
  on public.enquiries
  for insert
  to anon, authenticated
  with check (
    quotation_status in ('none', 'pending')
    and quoted_cost_inr is null
    and approved_at is null
    and paid_at is null
    and confirmation_email_sent = false
  );

create table if not exists public.logins (
  login_id text primary key,
  name text not null,
  phone text not null,
  email text not null,
  logged_in_at timestamptz not null default now()
);

alter table public.logins enable row level security;

drop policy if exists "Allow public login inserts" on public.logins;
create policy "Allow public login inserts"
  on public.logins
  for insert
  to anon, authenticated
  with check (true);

-- Server-only admin config table (locked down by RLS; accessed via service_role when present)
create table if not exists public.admin_config (
  id text primary key,
  passcode_hash text not null,
  updated_at timestamptz not null default now()
);

alter table public.admin_config enable row level security;

-- Non-PII helper for checking booked call slots without opening table SELECT
create or replace function public.get_booked_slots(p_date text)
returns table (call_slot text)
language sql
security definer
set search_path = public
as $$
  select distinct e.call_slot
  from public.enquiries e
  where e.call_date = p_date
    and e.call_slot is not null;
$$;

grant execute on function public.get_booked_slots(text) to anon, authenticated;

-- Fetch quotations & orders belonging to the logged-in user (matched by verified email + phone)
drop function if exists public.get_user_quotations(text, text);
create or replace function public.get_user_quotations(p_email text, p_phone text)
returns table (
  reference_id text,
  name text,
  email text,
  phone text,
  service text,
  project_type text,
  selected_project_title text,
  message text,
  is_quotation_request boolean,
  quotation_status text,
  quoted_cost_inr integer,
  delivery_date text,
  fee_inr integer,
  payment_method text,
  approved_at timestamptz,
  paid_at timestamptz,
  confirmation_email_sent boolean,
  submitted_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    e.reference_id,
    e.name,
    e.email,
    e.phone,
    e.service,
    coalesce(e.project_type, '') as project_type,
    coalesce(e.selected_project_title, '') as selected_project_title,
    e.message,
    e.is_quotation_request,
    e.quotation_status,
    coalesce(e.quoted_cost_inr, nullif(trim(to_jsonb(e)->>'quotation_cost'), '')::integer) as quoted_cost_inr,
    e.delivery_date,
    e.fee_inr,
    e.payment_method,
    e.approved_at,
    e.paid_at,
    e.confirmation_email_sent,
    e.submitted_at
  from public.enquiries e
  where (
    lower(e.email) = lower(trim(p_email))
    and e.phone = trim(p_phone)
  )
  and (
    e.is_quotation_request = true
    or e.quotation_status <> 'none'
    or e.service in (
      'Projects & Prototyping',
      'Intellectual Property Support',
      'Website Development',
      'Social Media & Digital Marketing'
    )
  )
  order by e.submitted_at desc;
$$;

grant execute on function public.get_user_quotations(text, text) to anon, authenticated;

-- Confirm quotation payment only when approved and owned by the logged-in user
drop function if exists public.confirm_quotation_payment(text, text, text, text, text);
create or replace function public.confirm_quotation_payment(
  p_ref text,
  p_email text,
  p_phone text,
  p_payment_method text,
  p_upi_id text default null
)
returns table (
  reference_id text,
  name text,
  email text,
  phone text,
  service text,
  project_type text,
  quoted_cost_inr integer,
  delivery_date text,
  quotation_status text,
  payment_method text,
  paid_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  update public.enquiries e
  set
    quotation_status = 'paid',
    quoted_cost_inr = coalesce(e.quoted_cost_inr, nullif(trim(to_jsonb(e)->>'quotation_cost'), '')::integer),
    fee_inr = coalesce(e.quoted_cost_inr, nullif(trim(to_jsonb(e)->>'quotation_cost'), '')::integer),
    payment_method = p_payment_method,
    paid_at = now(),
    details = coalesce(e.details, '{}'::jsonb) || jsonb_strip_nulls(
      jsonb_build_object(
        'paymentMethod', p_payment_method,
        'upiId', case when p_payment_method = 'UPI' then nullif(trim(p_upi_id), '') else null end,
        'orderStatus', 'confirmed'
      )
    )
  where upper(e.reference_id) = upper(trim(p_ref))
    and lower(e.email) = lower(trim(p_email))
    and e.phone = trim(p_phone)
    and e.quotation_status = 'approved'
    and coalesce(e.quoted_cost_inr, nullif(trim(to_jsonb(e)->>'quotation_cost'), '')::integer) is not null
    and coalesce(e.quoted_cost_inr, nullif(trim(to_jsonb(e)->>'quotation_cost'), '')::integer) > 0
    and e.delivery_date is not null
    and trim(e.delivery_date) <> ''
  returning
    e.reference_id,
    e.name,
    e.email,
    e.phone,
    e.service,
    coalesce(e.project_type, ''),
    e.quoted_cost_inr,
    e.delivery_date,
    e.quotation_status,
    e.payment_method,
    e.paid_at;
end;
$$;

grant execute on function public.confirm_quotation_payment(text, text, text, text, text) to anon, authenticated;

-- Mark confirmation email dispatch status for an already-paid reference ID
drop function if exists public.mark_confirmation_email_sent(text);
create or replace function public.mark_confirmation_email_sent(p_ref text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.enquiries
  set
    confirmation_email_sent = true,
    confirmation_email_sent_at = now()
  where upper(reference_id) = upper(trim(p_ref))
    and quotation_status = 'paid';
$$;

grant execute on function public.mark_confirmation_email_sent(text) to anon, authenticated;

-- Admin SQL helpers (run directly in Supabase SQL Editor or via service_role backend only)
drop function if exists public.approve_quotation(text, integer, text);
create or replace function public.approve_quotation(
  p_ref text,
  p_cost_inr integer,
  p_delivery_date text
)
returns table (
  reference_id text,
  quotation_status text,
  quoted_cost_inr integer,
  delivery_date text,
  approved_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_cost_inr is null or p_cost_inr <= 0 then
    raise exception 'Cost must be greater than zero.';
  end if;
  if p_delivery_date is null or p_delivery_date !~ '^\d{4}-\d{2}-\d{2}$' then
    raise exception 'Delivery date must use YYYY-MM-DD format.';
  end if;

  return query
  update public.enquiries e
  set
    is_quotation_request = true,
    quotation_status = 'approved',
    quoted_cost_inr = p_cost_inr,
    delivery_date = p_delivery_date,
    approved_at = now()
  where upper(e.reference_id) = upper(trim(p_ref))
    and e.quotation_status in ('none', 'pending', 'approved')
  returning
    e.reference_id,
    e.quotation_status,
    e.quoted_cost_inr,
    e.delivery_date,
    e.approved_at;
end;
$$;

revoke all on function public.approve_quotation(text, integer, text) from public, anon, authenticated;

drop function if exists public.reject_quotation(text);
create or replace function public.reject_quotation(p_ref text)
returns table (
  reference_id text,
  quotation_status text
)
language sql
security definer
set search_path = public
as $$
  update public.enquiries e
  set
    is_quotation_request = true,
    quotation_status = 'rejected'
  where upper(e.reference_id) = upper(trim(p_ref))
    and e.quotation_status in ('none', 'pending', 'approved')
  returning e.reference_id, e.quotation_status;
$$;

revoke all on function public.reject_quotation(text) from public, anon, authenticated;

-- Non-PII helper for tracking an order (Ready-Made or Paid Quotation) by reference ID
drop function if exists public.track_order(text);
create or replace function public.track_order(p_ref text)
returns table (
  reference_id text,
  service text,
  project_level text,
  project_domain text,
  project_timeline text,
  selected_project_title text,
  quotation_status text,
  quoted_cost_inr integer,
  delivery_date text,
  fee_inr integer,
  paid_at timestamptz,
  submitted_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    e.reference_id,
    e.service,
    coalesce(e.details->>'projectLevel', '') as project_level,
    coalesce(e.details->>'projectDomain', '') as project_domain,
    coalesce(e.details->>'projectTimeline', '') as project_timeline,
    coalesce(e.selected_project_title, '') as selected_project_title,
    e.quotation_status,
    coalesce(e.quoted_cost_inr, nullif(trim(to_jsonb(e)->>'quotation_cost'), '')::integer) as quoted_cost_inr,
    e.delivery_date,
    e.fee_inr,
    e.paid_at,
    e.submitted_at
  from public.enquiries e
  where upper(e.reference_id) = upper(trim(p_ref))
  limit 1;
$$;

grant execute on function public.track_order(text) to anon, authenticated;

-- ============================================================================
-- Admin Panel Database Management Helpers (Protected by admin_config passcode)
-- ============================================================================

create or replace function public.admin_has_passcode()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists(select 1 from public.admin_config where id = 'primary');
$$;

grant execute on function public.admin_has_passcode() to anon, authenticated;

create or replace function public.admin_bootstrap_passcode(p_passcode text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_passcode is null or length(trim(p_passcode)) < 8 or length(trim(p_passcode)) > 128 then
    raise exception 'Passcode must be between 8 and 128 characters.';
  end if;
  if exists(select 1 from public.admin_config where id = 'primary') then
    raise exception 'Admin passcode is already configured.';
  end if;

  insert into public.admin_config (id, passcode_hash, updated_at)
  values ('primary', extensions.crypt(trim(p_passcode), extensions.gen_salt('bf', 10)), now());
  return true;
end;
$$;

grant execute on function public.admin_bootstrap_passcode(text) to anon, authenticated;

create or replace function public.admin_verify_passcode(p_passcode text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
begin
  if p_passcode is null or length(trim(p_passcode)) = 0 then
    return false;
  end if;
  select passcode_hash into v_hash from public.admin_config where id = 'primary';
  if v_hash is null then
    return false;
  end if;
  return extensions.crypt(trim(p_passcode), v_hash) = v_hash;
end;
$$;

grant execute on function public.admin_verify_passcode(text) to anon, authenticated;

create or replace function public._assert_admin_passcode(p_passcode text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
begin
  select passcode_hash into v_hash from public.admin_config where id = 'primary';
  if v_hash is null or p_passcode is null or extensions.crypt(trim(p_passcode), v_hash) <> v_hash then
    raise exception 'Unauthorized admin access.';
  end if;
end;
$$;

revoke all on function public._assert_admin_passcode(text) from public, anon, authenticated;

create or replace function public.admin_change_passcode(p_old_passcode text, p_new_passcode text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public._assert_admin_passcode(p_old_passcode);
  if p_new_passcode is null or length(trim(p_new_passcode)) < 8 or length(trim(p_new_passcode)) > 128 then
    raise exception 'New passcode must be between 8 and 128 characters.';
  end if;
  update public.admin_config
  set
    passcode_hash = extensions.crypt(trim(p_new_passcode), extensions.gen_salt('bf', 10)),
    updated_at = now()
  where id = 'primary';
  return true;
end;
$$;

grant execute on function public.admin_change_passcode(text, text) to anon, authenticated;

drop function if exists public.admin_list_enquiries(text);
create or replace function public.admin_list_enquiries(p_passcode text)
returns table (
  reference_id text,
  name text,
  email text,
  phone text,
  whatsapp text,
  city text,
  address text,
  pincode text,
  qualification text,
  qualification_stream text,
  organization_name text,
  service text,
  message text,
  call_date text,
  call_slot text,
  project_type text,
  selected_project_id text,
  selected_project_title text,
  fee_inr integer,
  payment_method text,
  details jsonb,
  is_quotation_request boolean,
  quotation_status text,
  quoted_cost_inr integer,
  delivery_date text,
  approved_at timestamptz,
  paid_at timestamptz,
  confirmation_email_sent boolean,
  confirmation_email_sent_at timestamptz,
  submitted_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._assert_admin_passcode(p_passcode);
  return query
  select
    e.reference_id,
    e.name,
    e.email,
    e.phone,
    e.whatsapp,
    e.city,
    e.address,
    coalesce(nullif(trim(e.pincode), ''), coalesce(e.details->>'pincode', '')) as pincode,
    e.qualification,
    e.qualification_stream,
    e.organization_name,
    e.service,
    e.message,
    e.call_date,
    e.call_slot,
    e.project_type,
    e.selected_project_id,
    e.selected_project_title,
    e.fee_inr,
    e.payment_method,
    e.details,
    e.is_quotation_request,
    e.quotation_status,
    coalesce(e.quoted_cost_inr, nullif(trim(to_jsonb(e)->>'quotation_cost'), '')::integer) as quoted_cost_inr,
    e.delivery_date,
    e.approved_at,
    e.paid_at,
    e.confirmation_email_sent,
    e.confirmation_email_sent_at,
    e.submitted_at
  from public.enquiries e
  order by e.submitted_at desc
  limit 500;
end;
$$;

grant execute on function public.admin_list_enquiries(text) to anon, authenticated;

drop function if exists public.admin_approve_quotation(text, text, integer, text);
create or replace function public.admin_approve_quotation(
  p_passcode text,
  p_ref text,
  p_cost_inr integer,
  p_delivery_date text
)
returns table (
  reference_id text,
  quotation_status text,
  quoted_cost_inr integer,
  delivery_date text,
  approved_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._assert_admin_passcode(p_passcode);
  return query
  select * from public.approve_quotation(p_ref, p_cost_inr, p_delivery_date);
end;
$$;

grant execute on function public.admin_approve_quotation(text, text, integer, text) to anon, authenticated;

drop function if exists public.admin_reject_quotation(text, text);
create or replace function public.admin_reject_quotation(p_passcode text, p_ref text)
returns table (
  reference_id text,
  quotation_status text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._assert_admin_passcode(p_passcode);
  return query
  select * from public.reject_quotation(p_ref);
end;
$$;

grant execute on function public.admin_reject_quotation(text, text) to anon, authenticated;

drop function if exists public.admin_update_enquiry(text, text, jsonb);
create or replace function public.admin_update_enquiry(
  p_passcode text,
  p_ref text,
  p_patch jsonb
)
returns table (
  reference_id text,
  quotation_status text,
  quoted_cost_inr integer,
  delivery_date text,
  fee_inr integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  perform public._assert_admin_passcode(p_passcode);
  v_status := p_patch->>'quotationStatus';
  if v_status is not null and v_status not in ('none', 'pending', 'approved', 'rejected', 'paid') then
    raise exception 'Invalid quotation status.';
  end if;

  return query
  update public.enquiries e
  set
    name = coalesce(nullif(trim(p_patch->>'name'), ''), e.name),
    email = coalesce(nullif(trim(p_patch->>'email'), ''), e.email),
    phone = coalesce(nullif(trim(p_patch->>'phone'), ''), e.phone),
    whatsapp = case when p_patch ? 'whatsapp' then coalesce(trim(p_patch->>'whatsapp'), '') else e.whatsapp end,
    city = coalesce(nullif(trim(p_patch->>'city'), ''), e.city),
    address = case when p_patch ? 'address' then coalesce(p_patch->>'address', '') else e.address end,
    pincode = case
      when p_patch ? 'pincode' then coalesce(trim(p_patch->>'pincode'), '')
      when p_patch ? 'details' and (p_patch->'details') ? 'pincode' then coalesce(trim((p_patch->'details')->>'pincode'), e.pincode)
      else e.pincode
    end,
    qualification = case when p_patch ? 'qualification' then coalesce(trim(p_patch->>'qualification'), '') else e.qualification end,
    qualification_stream = case when p_patch ? 'qualificationStream' then coalesce(trim(p_patch->>'qualificationStream'), '') else e.qualification_stream end,
    organization_name = case when p_patch ? 'organizationName' then coalesce(trim(p_patch->>'organizationName'), '') else e.organization_name end,
    service = coalesce(nullif(trim(p_patch->>'service'), ''), e.service),
    message = coalesce(nullif(trim(p_patch->>'message'), ''), e.message),
    call_date = case when p_patch ? 'callDate' then nullif(trim(p_patch->>'callDate'), '') else e.call_date end,
    call_slot = case when p_patch ? 'callSlot' then nullif(trim(p_patch->>'callSlot'), '') else e.call_slot end,
    details = case
      when p_patch ? 'details' and jsonb_typeof(p_patch->'details') = 'object'
        then coalesce(e.details, '{}'::jsonb) || (p_patch->'details')
      when p_patch ? 'pincode'
        then coalesce(e.details, '{}'::jsonb) || jsonb_build_object('pincode', coalesce(trim(p_patch->>'pincode'), ''))
      else e.details
    end,
    quotation_status = coalesce(v_status, e.quotation_status),
    is_quotation_request = case
      when p_patch ? 'isQuotationRequest' then (p_patch->>'isQuotationRequest')::boolean
      when v_status in ('pending', 'approved', 'rejected', 'paid') then true
      else e.is_quotation_request
    end,
    quoted_cost_inr = case
      when p_patch ? 'quotedCostInr' then nullif(trim(p_patch->>'quotedCostInr'), '')::integer
      else e.quoted_cost_inr
    end,
    delivery_date = case
      when p_patch ? 'deliveryDate' then nullif(trim(p_patch->>'deliveryDate'), '')
      else e.delivery_date
    end,
    fee_inr = case
      when p_patch ? 'feeInr' then nullif(trim(p_patch->>'feeInr'), '')::integer
      else e.fee_inr
    end,
    payment_method = case
      when p_patch ? 'paymentMethod' then nullif(trim(p_patch->>'paymentMethod'), '')
      else e.payment_method
    end,
    approved_at = case
      when v_status = 'approved' and e.approved_at is null then now()
      else e.approved_at
    end,
    paid_at = case
      when v_status = 'paid' and e.paid_at is null then now()
      else e.paid_at
    end
  where upper(e.reference_id) = upper(trim(p_ref))
  returning e.reference_id, e.quotation_status, e.quoted_cost_inr, e.delivery_date, e.fee_inr;
end;
$$;

grant execute on function public.admin_update_enquiry(text, text, jsonb) to anon, authenticated;

drop function if exists public.admin_delete_enquiry(text, text);
create or replace function public.admin_delete_enquiry(p_passcode text, p_ref text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer;
begin
  perform public._assert_admin_passcode(p_passcode);
  delete from public.enquiries where upper(reference_id) = upper(trim(p_ref));
  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

grant execute on function public.admin_delete_enquiry(text, text) to anon, authenticated;

drop function if exists public.admin_list_logins(text);
create or replace function public.admin_list_logins(p_passcode text)
returns table (
  login_id text,
  name text,
  phone text,
  email text,
  logged_in_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._assert_admin_passcode(p_passcode);
  return query
  select l.login_id, l.name, l.phone, l.email, l.logged_in_at
  from public.logins l
  order by l.logged_in_at desc
  limit 500;
end;
$$;

grant execute on function public.admin_list_logins(text) to anon, authenticated;

drop function if exists public.admin_delete_login(text, text);
create or replace function public.admin_delete_login(p_passcode text, p_login_id text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer;
begin
  perform public._assert_admin_passcode(p_passcode);
  delete from public.logins where login_id = trim(p_login_id);
  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

grant execute on function public.admin_delete_login(text, text) to anon, authenticated;

-- ============================================================================
-- Enterprise Admin Panel Extensions (Additive, Non-Breaking)
-- ============================================================================

alter table public.enquiries
  add column if not exists enquiry_stage text not null default 'New',
  add column if not exists quotation_stage text not null default 'Draft',
  add column if not exists quotation_valid_until text,
  add column if not exists quotation_description text,
  add column if not exists razorpay_payment_link_id text,
  add column if not exists razorpay_payment_link_url text;

create table if not exists public.projects (
  project_ref text primary key,
  enquiry_reference_id text references public.enquiries(reference_id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null default '',
  service text not null,
  title text not null,
  start_date text not null,
  expected_completion_date text not null,
  assigned_to text not null default 'Unassigned',
  status text not null default 'Planning',
  progress_percent integer not null default 0 check (progress_percent >= 0 and progress_percent <= 100),
  updates jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_enquiry_ref_idx on public.projects (enquiry_reference_id);
create index if not exists projects_customer_email_idx on public.projects (lower(customer_email));
create index if not exists projects_status_idx on public.projects (status);
alter table public.projects enable row level security;

create table if not exists public.notifications (
  id text primary key,
  type text not null,
  title text not null,
  message text not null,
  reference_id text,
  customer_email text,
  channel text not null default 'system',
  email_sent boolean not null default false,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_created_at_idx on public.notifications (created_at desc);
create index if not exists notifications_is_read_idx on public.notifications (is_read);
alter table public.notifications enable row level security;

create table if not exists public.admin_team_members (
  id text primary key,
  name text not null,
  email text not null unique,
  role text not null default 'Operations Manager',
  status text not null default 'active',
  passcode_hash text,
  created_at timestamptz not null default now(),
  last_active_at timestamptz
);

alter table public.admin_team_members enable row level security;

