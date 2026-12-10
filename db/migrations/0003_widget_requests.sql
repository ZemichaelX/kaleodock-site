-- Widget requests (round 25): what someone asked for from "Request a widget" on /widgets.
-- Read by us only. There is no public list and no counts anywhere on the site.
-- The email is optional (for a reply) and is never shown or shared.

create table if not exists widget_requests (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  widget     text not null,                          -- "What should it show?"
  service    text,                                   -- "Which service or app?" (optional)
  why        text,                                   -- "Why does it help you?" (optional)
  email      text                                    -- "Email for a reply" (optional)
);

create index if not exists widget_requests_created_at on widget_requests (created_at desc);
