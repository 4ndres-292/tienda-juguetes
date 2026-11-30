begin;

alter table public.categories
  add column description text,
  add column is_active boolean not null default true,
  add column display_order integer,
  add column created_at timestamptz not null default now(),
  add column updated_at timestamptz not null default now();

with ordered_categories as (
  select id, row_number() over (order by id) - 1 as position
  from public.categories
)
update public.categories as category
set display_order = ordered.position
from ordered_categories as ordered
where ordered.id = category.id;

alter table public.categories
  alter column display_order set not null,
  alter column display_order set default 0,
  add constraint categories_name_length_check
    check (char_length(trim(name)) between 2 and 80),
  add constraint categories_slug_format_check
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  add constraint categories_description_length_check
    check (description is null or char_length(description) <= 500),
  add constraint categories_display_order_check
    check (display_order between 0 and 9999);

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_index as index_definition
    join pg_catalog.pg_attribute as attribute
      on attribute.attrelid = index_definition.indrelid
      and attribute.attnum = any(index_definition.indkey)
    where index_definition.indrelid = 'public.categories'::regclass
      and index_definition.indisunique
      and index_definition.indnkeyatts = 1
      and attribute.attname = 'slug'
  ) then
    create unique index categories_slug_key
      on public.categories (slug);
  end if;
end;
$$;

create index categories_active_display_order_idx
  on public.categories (is_active, display_order, name);

create or replace function public.set_category_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.set_category_updated_at() from public;

create trigger categories_set_updated_at_before_update
before update on public.categories
for each row
execute function public.set_category_updated_at();

create or replace function public.protect_category_code_prefix()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.code_prefix is distinct from old.code_prefix
    and (
      exists (
        select 1
        from public.products as product
        where product.category_id = old.id
      )
      or exists (
        select 1
        from public.product_code_counters as counter
        where counter.category_id = old.id
          and counter.last_value > 0
      )
    ) then
    raise exception using
      errcode = '23514',
      message = 'CATEGORY_PREFIX_IN_USE';
  end if;

  return new;
end;
$$;

revoke all on function public.protect_category_code_prefix() from public;

create trigger categories_protect_code_prefix_before_update
before update of code_prefix on public.categories
for each row
execute function public.protect_category_code_prefix();

create or replace function public.delete_unused_category(p_category_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_counter_value bigint;
begin
  perform category.id
  from public.categories as category
  where category.id = p_category_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'CATEGORY_NOT_FOUND';
  end if;

  if exists (
    select 1
    from public.products as product
    where product.category_id = p_category_id
  ) then
    raise exception using errcode = '23503', message = 'CATEGORY_HAS_PRODUCTS';
  end if;

  select counter.last_value
  into v_counter_value
  from public.product_code_counters as counter
  where counter.category_id = p_category_id
  for update;

  if coalesce(v_counter_value, 0) > 0 then
    raise exception using errcode = '23503', message = 'CATEGORY_HAS_CODE_HISTORY';
  end if;

  delete from public.product_code_counters
  where category_id = p_category_id;

  delete from public.categories
  where id = p_category_id;
end;
$$;

revoke all on function public.delete_unused_category(bigint)
  from public, anon, authenticated;
grant execute on function public.delete_unused_category(bigint)
  to service_role;

create or replace function public.generate_product_code()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  category_prefix text;
  next_value bigint;
begin
  select category.code_prefix
  into category_prefix
  from public.categories as category
  where category.id = new.category_id
    and category.is_active = true;

  if category_prefix is null then
    raise exception 'La categoría no existe, está inactiva o no tiene un prefijo configurado'
      using errcode = '23514';
  end if;

  insert into public.product_code_counters (category_id, last_value)
  values (new.category_id, 1)
  on conflict (category_id)
  do update
    set last_value = public.product_code_counters.last_value + 1
  returning last_value into next_value;

  new.code := category_prefix || '-' || lpad(next_value::text, 4, '0');
  return new;
end;
$$;

revoke all on function public.generate_product_code() from public;

commit;
