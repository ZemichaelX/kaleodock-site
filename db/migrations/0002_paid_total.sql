-- What the buyer paid (Paddle's transaction total, in the smallest unit, and its currency),
-- so a refund can be recognised as full by its amount (checkout review, refund fix).
alter table licenses add column if not exists paid_total bigint;
alter table licenses add column if not exists currency_code text;
