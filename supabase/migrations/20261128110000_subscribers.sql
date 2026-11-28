-- People who signed up for the weekly free food email
create table if not exists subscribers (
  id bigint generated always as identity primary key,
  email text not null unique,
  token uuid not null default gen_random_uuid() unique,  -- secret used in each person's unsubscribe link
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);

-- Row level security ON with no policies = the website can't read or change this table directly.
-- Only the two functions below (and the secret key in the email script) can touch it.
alter table subscribers enable row level security;

-- Sign up (or re-subscribe). Checks the email looks valid; signing up twice is fine.
create or replace function subscribe(p_email text) returns void
language plpgsql security definer set search_path = public as $$
declare
  clean text := lower(trim(p_email));
begin
  if clean is null or length(clean) > 254 or clean !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid email';
  end if;
  insert into subscribers (email) values (clean)
  on conflict (email) do update set unsubscribed_at = null;
end;
$$;

-- Unsubscribe using the secret token from the email link
create or replace function unsubscribe(p_token uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update subscribers set unsubscribed_at = now() where token = p_token and unsubscribed_at is null;
end;
$$;

revoke all on function subscribe(text) from public;
revoke all on function unsubscribe(uuid) from public;
grant execute on function subscribe(text) to anon, authenticated;
grant execute on function unsubscribe(uuid) to anon, authenticated;
