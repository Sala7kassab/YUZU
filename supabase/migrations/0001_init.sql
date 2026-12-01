-- ============================================================================
-- YUZU — 0001_init.sql
-- Storefront schema, row-level security, and the checkout RPC.
--
-- Apply with:  supabase link --project-ref <ref> && supabase db push
-- or paste into the Supabase SQL editor (Dashboard → SQL → New query).
-- Safe to re-run: every statement is idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- Products. `name` / `color` / `description` / `details` are jsonb {en, ar}.
create table if not exists public.products (
  id            text primary key,
  slug          text not null unique,
  name          jsonb not null,
  color         jsonb not null,
  color_hex     text not null,
  price         int not null check (price >= 0),          -- EGP, whole pounds
  image         text not null,
  look_image    text not null,
  float_image   text,
  spin          text[] not null default '{}',             -- 360° frame sequence
  description   jsonb not null,
  details       jsonb not null default '[]'::jsonb,
  sizes         text[] not null default '{}',
  stock         int not null default 0 check (stock >= 0),
  category      text not null check (category in ('tops', 'bottoms')),
  badge         text,                                     -- 'new' | 'drop' | null
  sort          int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Styled looks (the "try the look" shots).
create table if not exists public.looks (
  id               text primary key,
  image            text not null,
  title            jsonb not null,
  bundle_discount  int not null default 0 check (bundle_discount between 0 and 100)
);

-- Hotspots are % positions on a look image, one row per product per look.
create table if not exists public.look_hotspots (
  look_id     text not null references public.looks (id) on delete cascade,
  product_id  text not null references public.products (id) on delete cascade,
  x           numeric not null check (x >= 0 and x <= 100),
  y           numeric not null check (y >= 0 and y <= 100),
  primary key (look_id, product_id)
);

-- Home page sections. `data` is the section payload, keyed by `type`.
create table if not exists public.sections (
  id       text primary key,
  type     text not null,
  visible  boolean not null default true,
  data     jsonb not null default '{}'::jsonb,
  sort     int not null default 0
);

-- Single row of brand / social / footer / size-guide settings.
create table if not exists public.site_settings (
  id    int primary key default 1 check (id = 1),
  data  jsonb not null default '{}'::jsonb
);

-- Orders. Money is stored in EGP integers, copied from the server-side calc.
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  order_number  text not null unique,
  customer      jsonb not null,
  subtotal      int not null default 0,
  discount      int not null default 0,
  shipping      int not null default 0,
  total         int not null default 0,
  status        text not null default 'pending',
  created_at    timestamptz not null default now()
);

-- Order lines. `name` is snapshotted so a later product rename never rewrites history.
create table if not exists public.order_items (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders (id) on delete cascade,
  product_id  text not null,
  name        jsonb not null,
  size        text,
  qty         int not null check (qty > 0),
  unit_price  int not null check (unit_price >= 0)
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists products_slug_idx on public.products (slug);
create index if not exists orders_created_at_idx on public.orders (created_at desc);

create index if not exists products_sort_idx on public.products (sort, created_at desc);
create index if not exists sections_sort_idx on public.sections (sort);
create index if not exists look_hotspots_product_idx on public.look_hotspots (product_id);
create index if not exists order_items_order_id_idx on public.order_items (order_id);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
-- Pin the search path so a hostile schema cannot shadow these lookups.
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists products_touch_updated_at on public.products;
create trigger products_touch_updated_at
  before update on public.products
  for each row execute function public.touch_updated_at();

-- Same audit column + trigger on the other editable catalog tables.
alter table public.looks         add column if not exists updated_at timestamptz not null default now();
alter table public.sections      add column if not exists updated_at timestamptz not null default now();
alter table public.site_settings add column if not exists updated_at timestamptz not null default now();

drop trigger if exists looks_touch_updated_at on public.looks;
create trigger looks_touch_updated_at before update on public.looks
  for each row execute function public.touch_updated_at();
drop trigger if exists sections_touch_updated_at on public.sections;
create trigger sections_touch_updated_at before update on public.sections
  for each row execute function public.touch_updated_at();
drop trigger if exists site_settings_touch_updated_at on public.site_settings;
create trigger site_settings_touch_updated_at before update on public.site_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row level security
-- Public catalog: anon SELECT only. Orders: no public access at all.
-- The dashboard and the checkout RPC run as the table owner / service role,
-- both of which bypass RLS.
-- ---------------------------------------------------------------------------

alter table public.products      enable row level security;
alter table public.looks         enable row level security;
alter table public.look_hotspots enable row level security;
alter table public.sections      enable row level security;
alter table public.site_settings enable row level security;
alter table public.orders        enable row level security;
alter table public.order_items   enable row level security;

-- Catalog read policies (recreated so this file can be re-run).
drop policy if exists products_public_read      on public.products;
drop policy if exists looks_public_read         on public.looks;
drop policy if exists look_hotspots_public_read on public.look_hotspots;
drop policy if exists sections_public_read      on public.sections;
drop policy if exists site_settings_public_read on public.site_settings;

create policy products_public_read on public.products
  for select to anon, authenticated using (true);

create policy looks_public_read on public.looks
  for select to anon, authenticated using (true);

create policy look_hotspots_public_read on public.look_hotspots
  for select to anon, authenticated using (true);

create policy sections_public_read on public.sections
  for select to anon, authenticated using (true);

create policy site_settings_public_read on public.site_settings
  for select to anon, authenticated using (true);

-- No insert/update/delete policies exist on any table, so RLS already denies
-- writes. Revoking the grants as well means a stray `create policy ... for all`
-- or a Supabase default grant cannot turn the catalog writable from a browser.
-- The service role (dashboard) bypasses RLS and keeps its own grants.
revoke insert, update, delete, truncate on public.products      from anon, authenticated;
revoke insert, update, delete, truncate on public.looks         from anon, authenticated;
revoke insert, update, delete, truncate on public.look_hotspots from anon, authenticated;
revoke insert, update, delete, truncate on public.sections      from anon, authenticated;
revoke insert, update, delete, truncate on public.site_settings from anon, authenticated;

grant select on public.products, public.looks, public.look_hotspots,
               public.sections, public.site_settings to anon, authenticated;

-- Orders are private: nothing but the RPC (security definer) touches them.
revoke all on public.orders      from anon, authenticated;
revoke all on public.order_items from anon, authenticated;

-- ---------------------------------------------------------------------------
-- place_order(customer jsonb, items jsonb) -> jsonb
--
-- The only write path for a customer. Prices, stock, shipping and totals are
-- all recomputed here from the products table; the client payload supplies ids,
-- sizes and quantities only. Mirrors src/lib/pricing.ts exactly: 1..20 units
-- per line, at most 40 lines, shipping free at/above 2000 EGP otherwise 60 EGP
-- (0 for a zero subtotal), discount 0, every amount an integer EGP.
--
-- Success: {ok:true, order_number, total, subtotal, shipping}
-- Failure: {ok:false, error:'...', ...}
-- ---------------------------------------------------------------------------

create or replace function public.place_order(customer jsonb, items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item      jsonb;
  v_lines     jsonb := '[]'::jsonb;
  v_pid       text;
  v_size      text;
  v_qty       int;
  v_price     int;
  v_stock     int;
  v_name      jsonb;
  v_subtotal  int := 0;
  v_discount  int := 0;
  v_shipping  int := 0;
  v_total     int := 0;
  v_order_id  uuid;
  v_number    text;
  v_attempt   int;
  r           record;
begin
  -- ---- input shape -------------------------------------------------------
  if customer is null or jsonb_typeof(customer) <> 'object' then
    return jsonb_build_object('ok', false, 'error', 'invalid_customer');
  end if;
  if coalesce(btrim(customer ->> 'name'), '') = ''
     or coalesce(btrim(customer ->> 'phone'), '') = ''
     or coalesce(btrim(customer ->> 'address'), '') = '' then
    return jsonb_build_object('ok', false, 'error', 'invalid_customer');
  end if;

  -- This function is callable by anon. checkoutCustomerSchema caps every field
  -- (~900 chars for the longest legal payload), so anything past this bound is
  -- a payload-stuffing attempt, not a customer.
  if length(customer::text) > 4000 then
    return jsonb_build_object('ok', false, 'error', 'invalid_customer');
  end if;

  if items is null or jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then
    return jsonb_build_object('ok', false, 'error', 'empty_cart');
  end if;

  if jsonb_array_length(items) > 40 then
    return jsonb_build_object('ok', false, 'error', 'too_many_lines');
  end if;

  -- ---- resolve every line against the real catalog -----------------------
  for v_item in select value from jsonb_array_elements(items)
  loop
    if jsonb_typeof(v_item) <> 'object' then
      return jsonb_build_object('ok', false, 'error', 'invalid_item');
    end if;

    v_pid := nullif(btrim(v_item ->> 'id'), '');
    if v_pid is null then
      return jsonb_build_object('ok', false, 'error', 'invalid_item');
    end if;

    begin
      v_qty := (v_item ->> 'qty')::int;
    exception when others then
      return jsonb_build_object('ok', false, 'error', 'invalid_qty');
    end;

    if v_qty is null or v_qty < 1 then
      return jsonb_build_object('ok', false, 'error', 'invalid_qty');
    end if;

    -- Mirrors MAX_QTY_PER_LINE in src/lib/pricing.ts. Without this, an anon
    -- caller could bypass the bag UI (which clamps at 20) and ask for any
    -- quantity the stock allows.
    if v_qty > 20 then
      return jsonb_build_object('ok', false, 'error', 'invalid_qty');
    end if;

    select p.price, p.stock, p.name
      into v_price, v_stock, v_name
      from public.products p
     where p.id = v_pid;

    if not found then
      return jsonb_build_object('ok', false, 'error', 'unknown_product', 'product_id', v_pid);
    end if;

    v_size := nullif(btrim(v_item ->> 'size'), '');

    -- cartLineSchema caps a size at 16 chars; without this an anon caller could
    -- park a megabyte string in order_items.size on every line.
    if v_size is not null and length(v_size) > 16 then
      return jsonb_build_object('ok', false, 'error', 'invalid_item');
    end if;

    -- The stored line carries the server-resolved price and name; anything the
    -- client sent about money is dropped on the floor.
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'id',    v_pid,
      'size',  v_size,
      'qty',   v_qty,
      'price', v_price,
      'name',  v_name
    ));
  end loop;

  -- ---- stock check under row locks (summed per product) ------------------
  -- `order by 1` makes every checkout take its row locks in the same product
  -- order, so two carts sharing two products can't deadlock.
  for r in
    select l ->> 'id' as pid, sum((l ->> 'qty')::int) as qty
      from jsonb_array_elements(v_lines) as l
     group by 1
     order by 1
  loop
    select p.stock into v_stock
      from public.products p
     where p.id = r.pid
       for update;

    if v_stock is null or v_stock < r.qty then
      return jsonb_build_object(
        'ok', false,
        'error', 'insufficient_stock',
        'product_id', r.pid,
        'available', coalesce(v_stock, 0)
      );
    end if;
  end loop;

  -- ---- money -------------------------------------------------------------
  select coalesce(sum((l ->> 'qty')::int * (l ->> 'price')::int), 0)
    into v_subtotal
    from jsonb_array_elements(v_lines) as l;

  v_discount := 0;
  -- Identical to shippingFor() in src/lib/pricing.ts, including the zero
  -- subtotal case: pricing.price may be 0, and the checkout UI prints "free"
  -- whenever the shipping line is 0, so the RPC must not charge 60 there.
  v_shipping := case
                  when v_subtotal <= 0    then 0
                  when v_subtotal >= 2000 then 0
                  else 60
                end;
  v_total    := v_subtotal - v_discount + v_shipping;

  -- ---- write -------------------------------------------------------------
  for v_attempt in 1 .. 5
  loop
    v_number := 'YZ-' || to_char(now(), 'YYMMDD') || '-' ||
                upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    begin
      insert into public.orders (order_number, customer, subtotal, discount, shipping, total)
      values (v_number, customer, v_subtotal, v_discount, v_shipping, v_total)
      returning id into v_order_id;
      exit;
    exception when unique_violation then
      -- Order numbers collide roughly never; retry with a fresh suffix.
      if v_attempt = 5 then
        raise;
      end if;
    end;
  end loop;

  insert into public.order_items (order_id, product_id, name, size, qty, unit_price)
  select v_order_id,
         l ->> 'id',
         l -> 'name',
         nullif(l ->> 'size', ''),
         (l ->> 'qty')::int,
         (l ->> 'price')::int
    from jsonb_array_elements(v_lines) as l;

  update public.products p
     set stock = p.stock - t.qty,
         updated_at = now()
    from (
      select l ->> 'id' as pid, sum((l ->> 'qty')::int) as qty
        from jsonb_array_elements(v_lines) as l
       group by 1
    ) as t
   where p.id = t.pid;

  return jsonb_build_object(
    'ok', true,
    'order_number', v_number,
    'total', v_total,
    'subtotal', v_subtotal,
    'shipping', v_shipping
  );
exception when others then
  -- Any unexpected failure aborts the whole body (subtransaction rollback),
  -- so a partially written order can never survive.
  -- Do not echo sqlerrm to an anonymous caller: it leaks schema details.
  raise warning 'place_order failed: %', sqlerrm;
  return jsonb_build_object('ok', false, 'error', 'order_failed');
end;
$$;

revoke all on function public.place_order(jsonb, jsonb) from public;
grant execute on function public.place_order(jsonb, jsonb) to anon, authenticated;
