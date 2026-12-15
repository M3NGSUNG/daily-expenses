create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  amount numeric(14,2) not null check (amount > 0),
  currency text not null check (currency in ('USD','KHR')),
  category int not null check (category between 0 and 9),
  method text not null,
  notes text not null default '',
  spent_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.expenses enable row level security;
create policy "own rows" on public.expenses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.expenses to authenticated;
create index on public.expenses (user_id, spent_at desc);
