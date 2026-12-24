-- KD-139 (24 December): the key email is marked sent only once Loops has taken it. While one
-- delivery of Paddle's webhook is sending, it holds a claim with a time; a claim older than five
-- minutes (the process ended, or the database went away before the email was confirmed) may be
-- taken again, and the send repeats with the purchase's own idempotency key, so nobody gets two.
alter table licenses add column if not exists email_claimed_at timestamptz;

-- KD-138: why a key was revoked ('refund' or 'chargeback'), so a won dispute undoes only a
-- chargeback, never a refund. Older rows keep null, which nothing undoes.
alter table licenses add column if not exists revoked_reason text check (revoked_reason in ('refund', 'chargeback'));

-- Every refund and chargeback adjustment Paddle has sent for a license, as last seen (Paddle sends
-- a chargeback again as "reversed" when it creates its chargeback_reverse). The license's state is
-- worked out from all of them together, so the events can arrive in any order.
create table if not exists license_adjustments (
  id          text primary key,                       -- Paddle's adj_ ID
  license_id  uuid not null references licenses (id) on delete cascade,
  action      text not null,                          -- refund, chargeback, chargeback_reverse, chargeback_warning, ...
  status      text,                                   -- pending_approval, approved, rejected, reversed
  full_refund boolean not null default false,         -- an approved refund of the whole purchase
  updated_at  timestamptz                             -- Paddle's updated_at, so an older copy never wins
);

create index if not exists license_adjustments_license on license_adjustments (license_id);
