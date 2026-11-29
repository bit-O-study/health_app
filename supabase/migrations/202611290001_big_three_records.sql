-- Personal 1RM entries are separate because profiles can be read by group mates.
create table if not exists public.big_three_records (
  user_id uuid primary key references auth.users(id) on delete cascade,
  squat_1rm_kg numeric(5, 2),
  bench_press_1rm_kg numeric(5, 2),
  deadlift_1rm_kg numeric(5, 2)
);

alter table public.big_three_records drop constraint if exists big_three_records_values_check;
alter table public.big_three_records add constraint big_three_records_values_check check (
  squat_1rm_kg between 0.01 and 999.99
  and bench_press_1rm_kg between 0.01 and 999.99
  and deadlift_1rm_kg between 0.01 and 999.99
);

alter table public.big_three_records enable row level security;
revoke all on public.big_three_records from public, anon, authenticated;
grant select, insert, update on public.big_three_records to authenticated;

drop policy if exists "Users can read own big three records" on public.big_three_records;
create policy "Users can read own big three records"
  on public.big_three_records for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own big three records" on public.big_three_records;
create policy "Users can insert own big three records"
  on public.big_three_records for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own big three records" on public.big_three_records;
create policy "Users can update own big three records"
  on public.big_three_records for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';
