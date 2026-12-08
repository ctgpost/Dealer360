-- Dealer360 Release 1 core schema
-- Money: numeric(18,2). No seed business data: real branches/brands/SRs
-- will be entered by the owner, never invented here.

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  currency text not null default 'BDT',
  created_at timestamptz not null default now()
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  name text not null,
  code text not null,
  address text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  unique (organization_id, code)
);

create table public.sales_channels (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  name text not null,
  code text not null,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  unique (organization_id, code)
);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  name text not null,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(),
  unique (organization_id, name)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id),
  model text not null,
  category text,
  suggested_retail_price numeric(18,2) check (suggested_retail_price >= 0),
  dealer_price numeric(18,2) check (dealer_price >= 0),
  status text not null default 'active' check (status in ('active','inactive','archived')),
  created_at timestamptz not null default now(),
  unique (brand_id, model)
);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  branch_id uuid not null references public.branches(id),
  product_id uuid not null references public.products(id),
  imei text not null,
  purchase_cost numeric(18,2) not null check (purchase_cost >= 0),
  purchase_invoice_ref text,
  purchased_at date,
  status text not null default 'in_stock'
    check (status in ('in_stock','sold','returned','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, imei)
);

create table public.commission_rules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  brand_id uuid not null references public.brands(id),
  product_id uuid references public.products(id),
  branch_id uuid references public.branches(id),
  channel_id uuid references public.sales_channels(id),
  rule_type text not null default 'imei'
    check (rule_type in ('imei','brand','special_dealer','partner_financing','festival','campaign','other')),
  payer text not null default 'brand',
  eligibility text not null default 'on_sale'
    check (eligibility in ('on_sale','on_activation','on_brand_approval')),
  status text not null default 'draft'
    check (status in ('draft','active','inactive','expired')),
  created_by uuid,
  approved_by uuid,
  created_at timestamptz not null default now()
);

create table public.commission_rule_versions (
  id uuid primary key default gen_random_uuid(),
  rule_id uuid not null references public.commission_rules(id),
  version integer not null check (version > 0),
  calculation_type text not null check (calculation_type in ('fixed','percentage')),
  fixed_amount numeric(18,2) check (fixed_amount >= 0),
  rate_percent numeric(9,4) check (rate_percent >= 0),
  effective_from date not null,
  effective_to date,
  circular_ref text,
  status text not null default 'active' check (status in ('active','superseded','inactive')),
  created_by uuid,
  created_at timestamptz not null default now(),
  unique (rule_id, version),
  check (effective_to is null or effective_to >= effective_from),
  check (
    (calculation_type = 'fixed' and fixed_amount is not null) or
    (calculation_type = 'percentage' and rate_percent is not null)
  ),
  -- Two active versions of the same rule may never overlap in time.
  exclude using gist (
    rule_id with =,
    daterange(effective_from, coalesce(effective_to, 'infinity'::date), '[]') with &&
  ) where (status = 'active')
);

create table public.promotional_offers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  brand_id uuid references public.brands(id),
  product_id uuid references public.products(id),
  branch_id uuid references public.branches(id),
  channel_id uuid references public.sales_channels(id),
  name text not null,
  offer_type text not null
    check (offer_type in ('customer_discount','brand_cashback','dealer_cashback','free_gift','exchange_bonus','bundle','festival_bonus')),
  starts_on date not null,
  ends_on date not null,
  stackable boolean not null default false,
  priority integer not null default 0,
  max_benefit numeric(18,2) check (max_benefit >= 0),
  brand_share_percent numeric(9,4) check (brand_share_percent between 0 and 100),
  status text not null default 'draft'
    check (status in ('draft','active','inactive','expired')),
  approved_by uuid,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  branch_id uuid not null references public.branches(id),
  channel_id uuid not null references public.sales_channels(id),
  invoice_number text not null,
  reference_id text not null,
  idempotency_key text not null,
  customer_ref text,
  retailer_ref text,
  sr_ref text,
  sold_at timestamptz not null default now(),
  status text not null default 'completed'
    check (status in ('draft','completed','returned','cancelled')),
  created_by uuid,
  created_at timestamptz not null default now(),
  unique (organization_id, invoice_number),
  unique (organization_id, reference_id),
  unique (organization_id, idempotency_key)
);

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id),
  inventory_item_id uuid not null references public.inventory_items(id),
  product_id uuid not null references public.products(id),
  imei text not null,
  net_customer_price numeric(18,2) not null check (net_customer_price >= 0),
  purchase_cost numeric(18,2) not null check (purchase_cost >= 0),
  total_discount numeric(18,2) not null default 0 check (total_discount >= 0),
  status text not null default 'active'
    check (status in ('active','returned','cancelled')),
  created_at timestamptz not null default now()
);

-- One IMEI can have only one active sale at a time (resale after return is a new row).
create unique index sale_items_one_active_sale_per_imei
  on public.sale_items (inventory_item_id)
  where (status = 'active');

create table public.sale_profit_snapshots (
  id uuid primary key default gen_random_uuid(),
  sale_item_id uuid not null unique references public.sale_items(id),
  calculation_version integer not null default 1,
  commission_rule_version_id uuid references public.commission_rule_versions(id),
  commission_status text not null
    check (commission_status in ('pending','expected','eligible','approved')),
  imei_commission numeric(18,2) check (imei_commission >= 0),
  brand_contribution numeric(18,2) not null default 0 check (brand_contribution >= 0),
  brand_contribution_approved boolean not null default false,
  partner_commission numeric(18,2) not null default 0 check (partner_commission >= 0),
  allocated_target_incentive numeric(18,2) not null default 0 check (allocated_target_incentive >= 0),
  sr_commission numeric(18,2) not null default 0 check (sr_commission >= 0),
  gift_cost numeric(18,2) not null default 0 check (gift_cost >= 0),
  other_direct_costs numeric(18,2) not null default 0 check (other_direct_costs >= 0),
  accrued_net_profit numeric(18,2) not null,
  breakdown jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  -- Pending commission must not be stored as an invented amount.
  check (commission_status <> 'pending' or imei_commission is null)
);

create table public.commission_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  brand_id uuid not null references public.brands(id),
  sale_item_id uuid references public.sale_items(id),
  commission_rule_version_id uuid references public.commission_rule_versions(id),
  entry_type text not null default 'imei',
  amount numeric(18,2) check (amount >= 0),
  status text not null default 'pending'
    check (status in ('pending','expected','eligible','claimed','approved','partially_received','received','rejected','clawback')),
  reference_id text not null,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, reference_id),
  unique (organization_id, idempotency_key),
  check (status <> 'pending' or amount is null)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id),
  actor_id uuid,
  action text not null,
  entity_type text not null,
  entity_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

-- Snapshots and audit logs are immutable: corrections use reversal entries.
create or replace function public.forbid_mutation()
returns trigger language plpgsql as $$
begin
  raise exception '% rows are immutable; post a reversal/adjustment instead', tg_table_name;
end;
$$;

create trigger sale_profit_snapshots_immutable
  before update or delete on public.sale_profit_snapshots
  for each row execute function public.forbid_mutation();

create trigger audit_logs_immutable
  before update or delete on public.audit_logs
  for each row execute function public.forbid_mutation();

create index inventory_items_branch_status_idx
  on public.inventory_items (branch_id, status);
create index sales_branch_sold_idx on public.sales (branch_id, sold_at);
create index commission_entries_brand_status_idx
  on public.commission_entries (brand_id, status);
create index commission_rule_versions_rule_idx
  on public.commission_rule_versions (rule_id, effective_from);

-- Row Level Security: authenticated-only foundation.
-- TODO(Release 1 hardening): replace the broad authenticated policies with
-- organization/branch-scoped policies once user profiles and roles exist.
-- Anonymous access is denied by default (no anon policies).
alter table public.organizations enable row level security;
alter table public.branches enable row level security;
alter table public.sales_channels enable row level security;
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.inventory_items enable row level security;
alter table public.commission_rules enable row level security;
alter table public.commission_rule_versions enable row level security;
alter table public.promotional_offers enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.sale_profit_snapshots enable row level security;
alter table public.commission_entries enable row level security;
alter table public.audit_logs enable row level security;

do $$
declare t text;
begin
  foreach t in array array[
    'organizations','branches','sales_channels','brands','products',
    'inventory_items','commission_rules','commission_rule_versions',
    'promotional_offers','sales','sale_items','sale_profit_snapshots',
    'commission_entries'
  ] loop
    execute format(
      'create policy %I on public.%I for all to authenticated using (true) with check (true)',
      t || '_authenticated', t
    );
  end loop;
end $$;

create policy audit_logs_authenticated_select
  on public.audit_logs for select to authenticated using (true);
create policy audit_logs_authenticated_insert
  on public.audit_logs for insert to authenticated with check (true);
