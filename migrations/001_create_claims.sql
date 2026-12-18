create table if not exists claims (
  product_id text primary key,
  claimer_name text not null,
  claimed_at timestamptz not null default now(),
  constraint claims_name_length check (char_length(claimer_name) between 1 and 40)
);
