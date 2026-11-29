alter table public.big_three_records add column if not exists ohp_1rm_kg numeric(5, 2);
alter table public.big_three_records add column if not exists pull_up_reps integer;

alter table public.big_three_records drop constraint if exists big_three_records_ohp_and_pull_up_check;
alter table public.big_three_records add constraint big_three_records_ohp_and_pull_up_check check (
  ohp_1rm_kg between 0.01 and 999.99
  and pull_up_reps between 0 and 999
);

notify pgrst, 'reload schema';
