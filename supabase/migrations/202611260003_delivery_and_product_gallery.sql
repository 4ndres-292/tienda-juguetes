begin;

alter table public.orders
  add column delivery_method text not null default 'pickup',
  add constraint orders_delivery_method_check
    check (delivery_method in ('pickup', 'delivery')),
  add constraint orders_delivery_address_check
    check (
      delivery_method = 'pickup'
      or nullif(trim(address), '') is not null
    );

-- La nueva firma conserva la función anterior para que un despliegue activo no se interrumpa
-- mientras la aplicación y la base de datos se actualizan.
create or replace function public.create_pending_order(
  p_items jsonb,
  p_idempotency_key uuid,
  p_customer_name text,
  p_customer_phone text,
  p_delivery_method text,
  p_delivery_address text,
  p_source text default 'web'
)
returns table (order_id bigint, public_code text, total numeric)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_distinct_products integer;
  v_existing public.orders%rowtype;
  v_order public.orders%rowtype;
  v_requested_products integer;
  v_selected_products integer;
  v_total numeric;
begin
  if p_idempotency_key is null then
    raise exception using errcode = '22023', message = 'Idempotency key is required';
  end if;

  if nullif(trim(p_customer_name), '') is null or char_length(trim(p_customer_name)) > 100 then
    raise exception using errcode = '22023', message = 'Customer name is required and must not exceed 100 characters';
  end if;

  if nullif(trim(p_customer_phone), '') is null
    or trim(p_customer_phone) !~ '^\+591[67][0-9]{7}$' then
    raise exception using errcode = '22023', message = 'Customer phone is invalid';
  end if;

  if p_delivery_method not in ('pickup', 'delivery') then
    raise exception using errcode = '22023', message = 'Delivery method is invalid';
  end if;

  if p_delivery_method = 'delivery'
    and (
      nullif(trim(p_delivery_address), '') is null
      or char_length(trim(p_delivery_address)) not between 5 and 250
    ) then
    raise exception using errcode = '22023', message = 'Delivery address is required';
  end if;

  if p_source not in ('web', 'manual') then
    raise exception using errcode = '22023', message = 'Invalid order source';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception using errcode = '22023', message = 'Order items must contain between 1 and 50 entries';
  end if;

  select *
  into v_existing
  from public.orders
  where idempotency_key = p_idempotency_key;

  if found then
    return query select v_existing.id, v_existing.public_code, v_existing.total;
    return;
  end if;

  with requested as (
    select product_id, quantity
    from jsonb_to_recordset(p_items) as item(product_id bigint, quantity integer)
  )
  select count(*), count(distinct product_id)
  into v_requested_products, v_distinct_products
  from requested
  where product_id is not null and quantity > 0;

  if v_requested_products <> jsonb_array_length(p_items)
    or v_distinct_products <> v_requested_products then
    raise exception using errcode = '22023', message = 'Products and quantities must be valid and unique';
  end if;

  perform product.id
  from public.products as product
  join jsonb_to_recordset(p_items) as item(product_id bigint, quantity integer)
    on item.product_id = product.id
  order by product.id
  for share of product;

  with requested as (
    select product_id, quantity
    from jsonb_to_recordset(p_items) as item(product_id bigint, quantity integer)
  )
  select count(*), sum(product.price * requested.quantity)
  into v_selected_products, v_total
  from requested
  join public.products as product on product.id = requested.product_id
  where product.is_active = true;

  if v_selected_products <> v_requested_products then
    raise exception using errcode = 'P0002', message = 'One or more products are unavailable';
  end if;

  begin
    insert into public.orders (
      customer_name,
      customer_phone,
      address,
      delivery_method,
      total,
      status,
      source,
      idempotency_key
    ) values (
      trim(p_customer_name),
      trim(p_customer_phone),
      case
        when p_delivery_method = 'delivery' then trim(p_delivery_address)
        else null
      end,
      p_delivery_method,
      v_total,
      'pending',
      p_source,
      p_idempotency_key
    )
    returning * into v_order;

    insert into public.order_items (
      order_id,
      product_id,
      product_code,
      quantity,
      unit_price,
      subtotal
    )
    select
      v_order.id,
      product.id,
      product.code,
      requested.quantity,
      product.price,
      product.price * requested.quantity
    from jsonb_to_recordset(p_items) as requested(product_id bigint, quantity integer)
    join public.products as product on product.id = requested.product_id;
  exception
    when unique_violation then
      select *
      into v_existing
      from public.orders
      where idempotency_key = p_idempotency_key;

      if not found then
        raise;
      end if;

      return query select v_existing.id, v_existing.public_code, v_existing.total;
      return;
  end;

  return query select v_order.id, v_order.public_code, v_order.total;
end;
$$;

create table public.product_images (
  id bigint generated by default as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  storage_path text not null unique,
  public_url text not null,
  sort_order smallint not null,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  constraint product_images_sort_order_check check (sort_order between 0 and 4),
  constraint product_images_public_url_check check (public_url ~ '^https://'),
  constraint product_images_product_sort_unique unique (product_id, sort_order)
);

create unique index product_images_one_primary_idx
  on public.product_images (product_id)
  where is_primary = true;

create index product_images_product_order_idx
  on public.product_images (product_id, sort_order);

alter table public.product_images enable row level security;

create policy product_images_public_read
on public.product_images
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.products as product
    where product.id = product_images.product_id
      and product.is_active = true
  )
);

create or replace function public.replace_product_images(
  p_product_id bigint,
  p_images jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_distinct_orders integer;
  v_primary_count integer;
begin
  if jsonb_typeof(p_images) <> 'array' or jsonb_array_length(p_images) > 5 then
    raise exception using errcode = '22023', message = 'Product images must be an array with at most five entries';
  end if;

  perform product.id
  from public.products as product
  where product.id = p_product_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Product not found';
  end if;

  with images as (
    select *
    from jsonb_to_recordset(p_images) as image(
      storage_path text,
      public_url text,
      sort_order smallint,
      is_primary boolean
    )
  )
  select
    count(*),
    count(distinct sort_order),
    count(*) filter (where is_primary = true)
  into v_count, v_distinct_orders, v_primary_count
  from images
  where nullif(trim(storage_path), '') is not null
    and public_url ~ '^https://'
    and sort_order between 0 and 4;

  if v_count <> jsonb_array_length(p_images)
    or v_distinct_orders <> v_count
    or (v_count > 0 and v_primary_count <> 1)
    or (v_count = 0 and v_primary_count <> 0) then
    raise exception using errcode = '22023', message = 'Product image metadata is invalid';
  end if;

  delete from public.product_images
  where product_id = p_product_id;

  insert into public.product_images (
    product_id,
    storage_path,
    public_url,
    sort_order,
    is_primary
  )
  select
    p_product_id,
    image.storage_path,
    image.public_url,
    image.sort_order,
    image.is_primary
  from jsonb_to_recordset(p_images) as image(
    storage_path text,
    public_url text,
    sort_order smallint,
    is_primary boolean
  );

  update public.products
  set image_url = (
    select product_image.public_url
    from public.product_images as product_image
    where product_image.product_id = p_product_id
      and product_image.is_primary = true
  )
  where id = p_product_id;
end;
$$;

revoke all on function public.create_pending_order(jsonb, uuid, text, text, text, text, text)
  from public, anon, authenticated;
revoke all on function public.replace_product_images(bigint, jsonb)
  from public, anon, authenticated;

grant execute on function public.create_pending_order(jsonb, uuid, text, text, text, text, text)
  to service_role;
grant execute on function public.replace_product_images(bigint, jsonb)
  to service_role;

commit;
