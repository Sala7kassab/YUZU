-- NULL preserves shared inventory. When configured, the map is authoritative.
alter table public.products add column if not exists size_stock jsonb;

create or replace function public.sync_variant_stock() returns trigger
language plpgsql set search_path = public as $$
declare
  total bigint := 0;
  pair record;
begin
  if new.size_stock is null then return new; end if;
  if jsonb_typeof(new.size_stock) <> 'object' or cardinality(new.sizes) = 0
     or cardinality(new.sizes) <> (select count(*) from jsonb_object_keys(new.size_stock))
     or not (new.size_stock ?& new.sizes)
     or cardinality(new.sizes) <> (select count(distinct s) from unnest(new.sizes) s) then
    raise exception 'Stock must match the size list';
  end if;
  for pair in select * from jsonb_each(new.size_stock) loop
    if length(pair.key) not between 1 and 16 or btrim(pair.key) <> pair.key
       or jsonb_typeof(pair.value) <> 'number' or pair.value::text !~ '^[0-9]+$' then
      raise exception 'Invalid size or quantity';
    end if;
    total := total + pair.value::text::integer;
  end loop;
  new.stock := total;
  return new;
end;
$$;
drop trigger if exists sync_variant_stock on public.products;
create trigger sync_variant_stock before insert or update on public.products
for each row execute function public.sync_variant_stock();

-- Keep the existing RPC signature and grants. Validate sizes before writing an order.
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
  v_sizes     text[];
  v_qty       int;
  v_price     int;
  v_stock     int;
  v_map       jsonb;
  variant     record;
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

  -- Acquire locks in the same order even for carts with reversed line order.
  perform p.id from public.products p
    where p.id in (select btrim(i ->> 'id') from jsonb_array_elements(items) i)
    order by p.id for update;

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

    select p.price, p.stock, p.name, p.sizes
      into v_price, v_stock, v_name, v_sizes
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

    if (cardinality(v_sizes) > 0 and
        (v_size is null or not exists (select 1 from unnest(v_sizes) as s where btrim(s) = v_size)))
       or (cardinality(v_sizes) = 0 and v_size is not null) then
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
    select p.stock, p.size_stock into v_stock, v_map
      from public.products p
     where p.id = r.pid
       for update;

    if v_map is not null then
      for variant in
        select l ->> 'size' as label, sum((l ->> 'qty')::int) as qty
          from jsonb_array_elements(v_lines) l where l ->> 'id' = r.pid group by 1
      loop
        if coalesce((v_map ->> variant.label)::int, 0) < variant.qty then
          return jsonb_build_object('ok', false, 'error', 'insufficient_stock',
                                    'product_id', r.pid, 'size', variant.label);
        end if;
      end loop;
    end if;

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
     set size_stock = case when p.size_stock is null then null else (
           select jsonb_object_agg(e.key, e.value::int - coalesce((
             select sum((l ->> 'qty')::int) from jsonb_array_elements(v_lines) l
             where l ->> 'id' = p.id and l ->> 'size' = e.key
           ), 0)) from jsonb_each_text(p.size_stock) e
         ) end,
         stock = p.stock - t.qty,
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
