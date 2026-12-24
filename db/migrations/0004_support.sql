-- Support (24 December): when each PC last checked its license, so the owner can tell which PC is
-- gone, and a log of every change made by hand with scripts/support/license.mjs (time, what, why).
alter table activations add column if not exists last_seen_at timestamptz;

create table if not exists support_log (
  id         uuid primary key default gen_random_uuid(),
  at         timestamptz not null default now(),
  license_id uuid references licenses (id) on delete set null,
  action     text not null,                          -- release, resend, refund
  detail     text,                                   -- what changed, in a few words
  reason     text not null                           -- why, as the owner typed it
);

create index if not exists support_log_at on support_log (at desc);
