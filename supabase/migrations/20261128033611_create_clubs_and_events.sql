-- Replace the test events table with the real structure
drop table if exists events;

-- Clubs
create table clubs (
  id bigint generated always as identity primary key,
  name text not null unique,
  description text,
  category text,          -- academic, social, cultural, etc
  sector text,            -- STEM, finance, arts, etc
  email text,
  instagram text,
  created_at timestamptz not null default now()
);

-- Events
create table events (
  id bigint generated always as identity primary key,
  club_id bigint references clubs(id) on delete set null,  -- which club runs it
  title text not null,
  description text,
  category text,          -- social, study, careers, etc
  location text,          -- optional: some sources leave it out
  start_time timestamptz not null,
  end_time timestamptz,
  is_free_food boolean not null default false,
  id_needed boolean not null default false,
  source text not null default 'manual'
    check (source in ('manual', 'ausa', 'ai')),          -- where the event came from
  source_url text unique,                                -- stops the same event being saved twice
  created_at timestamptz not null default now()
);

-- Makes sorting events by date fast
create index events_start_time_idx on events (start_time);

-- Security: anyone can read, nobody can write from the website yet
alter table clubs enable row level security;
alter table events enable row level security;
create policy "Anyone can view clubs" on clubs for select using (true);
create policy "Anyone can view events" on events for select using (true);