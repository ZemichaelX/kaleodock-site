-- Licenses and activations (checkout round).
-- A license stores only a hash of its key, never the key itself, plus what Paddle
-- tells us about the purchase. An activation stores only a hash of the app's
-- anonymous device ID.

create table if not exists licenses (
  id                    uuid primary key default gen_random_uuid(),
  key_hash              text not null unique,        -- sha256 of the key, hex
  env                   text not null check (env in ('live', 'sandbox')),
  paddle_transaction_id text not null unique,        -- one key per purchase (makes the webhook idempotent)
  paddle_customer_id    text not null,
  email                 text,
  price_id              text not null,
  created_at            timestamptz not null default now(),
  emailed_at            timestamptz,                 -- set once the key email has gone out
  revoked_at            timestamptz                  -- full refund or chargeback
);

create table if not exists activations (
  id           uuid primary key default gen_random_uuid(),
  license_id   uuid not null references licenses (id) on delete cascade,
  device_hash  text not null,                        -- sha256 of the app's anonymous device ID, hex
  activated_at timestamptz not null default now(),
  released_at  timestamptz                           -- set when the device is deactivated
);

-- One live slot per device and license; released rows stay as history.
create unique index if not exists activations_one_live_slot on activations (license_id, device_hash) where released_at is null;
