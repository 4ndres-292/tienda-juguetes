begin;

create table public.business_settings (
  id smallint primary key default 1,
  business_name text not null default 'Beetho',
  whatsapp_number text not null default '59176454746',
  gift_wrap_price numeric(12, 2) not null default 7.00,
  deposit_percentage numeric(5, 2) not null default 50.00,
  reservation_expiration_hours integer not null default 24,
  bank_qr_storage_path text,
  bank_qr_public_url text,
  home_delivery_enabled boolean not null default true,
  payment_instructions text,
  delivery_instructions text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_settings_singleton_check check (id = 1),
  constraint business_settings_name_length_check
    check (char_length(trim(business_name)) between 2 and 100),
  constraint business_settings_whatsapp_format_check
    check (whatsapp_number ~ '^[1-9][0-9]{7,14}$'),
  constraint business_settings_gift_wrap_price_check
    check (gift_wrap_price between 0 and 10000),
  constraint business_settings_deposit_percentage_check
    check (deposit_percentage > 0 and deposit_percentage <= 100),
  constraint business_settings_expiration_hours_check
    check (reservation_expiration_hours between 1 and 720),
  constraint business_settings_qr_path_check
    check (bank_qr_storage_path is null or char_length(trim(bank_qr_storage_path)) between 1 and 500),
  constraint business_settings_qr_url_check
    check (bank_qr_public_url is null or bank_qr_public_url ~ '^https://'),
  constraint business_settings_payment_instructions_check
    check (payment_instructions is null or char_length(payment_instructions) <= 2000),
  constraint business_settings_delivery_instructions_check
    check (delivery_instructions is null or char_length(delivery_instructions) <= 2000)
);

insert into public.business_settings (id)
values (1);

create or replace function public.set_business_settings_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.set_business_settings_updated_at() from public;

create trigger business_settings_set_updated_at_before_update
before update on public.business_settings
for each row
execute function public.set_business_settings_updated_at();

alter table public.business_settings enable row level security;

revoke all on table public.business_settings from public, anon, authenticated;
revoke insert, delete, truncate, references, trigger on table public.business_settings from service_role;
grant select, update on table public.business_settings to service_role;

commit;
