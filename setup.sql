-- Run once in the Supabase SQL editor.
create table public.kout_rooms (
 code text primary key, revision integer not null default 0,
 state jsonb not null, updated_at timestamptz not null default now()
);
alter table public.kout_rooms enable row level security;
revoke all on public.kout_rooms from anon, authenticated;
create table public.kout_signals (
 code text primary key references public.kout_rooms(code) on delete cascade,
 revision integer not null, members uuid[] not null
);
alter table public.kout_signals enable row level security;
revoke all on public.kout_signals from anon, authenticated;
grant select on public.kout_signals to authenticated;
create policy "Members see room updates" on public.kout_signals for select to authenticated using (auth.uid() = any(members));
create function public.kout_signal() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into public.kout_signals(code,revision,members)
 values(new.code,new.revision,array(select jsonb_array_elements_text(new.state->'members')::uuid))
 on conflict(code) do update set revision=excluded.revision,members=excluded.members;
 return new;
end; $$;
create trigger kout_signal after insert or update on public.kout_rooms for each row execute function public.kout_signal();
alter publication supabase_realtime add table public.kout_signals;
grant all on public.kout_rooms, public.kout_signals to service_role;
