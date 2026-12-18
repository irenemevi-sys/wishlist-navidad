create table if not exists admin_settings (
  id text primary key,
  session_key text not null
);
