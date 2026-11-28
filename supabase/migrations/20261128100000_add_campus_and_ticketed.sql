-- Which campus an event is at (City East, Magill, Online...) and whether it needs a ticket
alter table events add column if not exists campus text;
alter table events add column if not exists is_ticketed boolean not null default false;
