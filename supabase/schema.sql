-- =====================================================================
-- FinTrack – Supabase database schema
-- Run this whole file once in Supabase: SQL Editor -> New query -> Run.
--
-- Tables and relationships
--   auth.users (managed by Supabase Auth)
--     1 ──< categories        (a user's expense categories & income sources)
--     1 ──< recurring_rules   (templates for repeating income/expenses)
--     1 ──< transactions      (every income or expense record)
--     1 ──< budgets           (one row per user per month)
--   categories      1 ──< transactions     (transactions.category_id)
--   categories      1 ──< recurring_rules  (recurring_rules.category_id)
--   recurring_rules 1 ──< transactions     (transactions.recurring_id, optional)
--
-- Security: Row Level Security (RLS) is ON for every table. Each policy
-- only allows a signed-in user to see and change rows where
-- user_id = their own id. This is what keeps your data private, even
-- though the "anon" key is visible in the browser.
-- =====================================================================

create table if not exists public.categories (
  id          uuid primary key,
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name        text not null check (char_length(name) between 1 and 40),
  kind        text not null check (kind in ('income', 'expense')),
  color       text not null default '#64748b',
  is_default  boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.recurring_rules (
  id                uuid primary key,
  user_id           uuid not null references auth.users (id) on delete cascade default auth.uid(),
  type              text not null check (type in ('income', 'expense')),
  title             text not null check (char_length(title) between 1 and 100),
  amount            numeric(14, 2) not null check (amount > 0),
  category_id       uuid not null references public.categories (id) on delete restrict,
  payment_method    text not null,
  notes             text not null default '',
  day_of_month      int not null check (day_of_month between 1 and 31),
  start_month       text not null check (start_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  end_month         text check (end_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  active            boolean not null default true,
  generated_months  text[] not null default '{}',
  created_at        timestamptz not null default now()
);

create table if not exists public.transactions (
  id              uuid primary key,
  user_id         uuid not null references auth.users (id) on delete cascade default auth.uid(),
  type            text not null check (type in ('income', 'expense')),
  title           text not null check (char_length(title) between 1 and 100),
  amount          numeric(14, 2) not null check (amount > 0),
  category_id     uuid not null references public.categories (id) on delete restrict,
  date            date not null,
  payment_method  text not null,
  notes           text not null default '' check (char_length(notes) <= 500),
  recurring_id    uuid references public.recurring_rules (id) on delete set null,
  is_sample       boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.budgets (
  id               uuid primary key,
  user_id          uuid not null references auth.users (id) on delete cascade default auth.uid(),
  month            text not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  total            numeric(14, 2) not null default 0 check (total >= 0),
  -- { "<category uuid>": 10000, ... } – kept as JSON for simplicity
  category_limits  jsonb not null default '{}'::jsonb,
  updated_at       timestamptz not null default now(),
  unique (user_id, month)
);

create index if not exists transactions_user_date_idx on public.transactions (user_id, date);
create index if not exists categories_user_idx on public.categories (user_id);
-- No two categories of the same kind with the same name (case-insensitive) per user.
create unique index if not exists categories_user_kind_name_uq on public.categories (user_id, kind, lower(name));
create index if not exists recurring_user_idx on public.recurring_rules (user_id);

-- ---------- Row Level Security ----------
alter table public.categories      enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.transactions    enable row level security;
alter table public.budgets         enable row level security;

do $$
declare t text;
begin
  foreach t in array array['categories', 'recurring_rules', 'transactions', 'budgets'] loop
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- ---------- Budget vs income ----------
-- Each expense is paid either from the monthly BUDGET or directly from INCOME.
-- ("add column if not exists" so this also upgrades an existing database.)
alter table public.transactions    add column if not exists paid_from text check (paid_from in ('budget', 'income'));
alter table public.recurring_rules add column if not exists paid_from text check (paid_from in ('budget', 'income'));
update public.transactions    set paid_from = 'budget' where type = 'expense' and paid_from is null;
update public.recurring_rules set paid_from = 'budget' where type = 'expense' and paid_from is null;

-- ---------- API access ----------
-- Newer Supabase projects may not expose new tables to the API automatically.
-- Signed-in users may use these tables (RLS above still limits them to their
-- own rows). Signed-out visitors ("anon") get no access at all.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.categories, public.recurring_rules, public.transactions, public.budgets to authenticated;
revoke all on public.categories, public.recurring_rules, public.transactions, public.budgets from anon;
