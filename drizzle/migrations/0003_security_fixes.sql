-- Correções de segurança: remover senha em texto puro e parar de vazá-la no login
update public.barber_accounts set fb_pass = null where fb_pass is not null;

create or replace function public.ne_login(_name text, _pin text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare a public.barber_accounts; t text;
begin
  select * into a from barber_accounts where lower(name) = lower(trim(_name));
  if a.id is null or a.pin_hash <> crypt(_pin, a.pin_hash) then return null; end if;
  delete from barber_sessions where expires_at < now();
  t := encode(gen_random_bytes(32), 'hex');
  insert into barber_sessions(token, account_id) values (t, a.id);
  return json_build_object('token', t, 'name', a.name, 'b', a.barber_id, 'master', a.is_master, 'email', a.fb_email);
end $$;

-- Funções administrativas só via service_role (o app chama pelo servidor)
revoke all on function public.ne_list(text) from public, anon, authenticated;
revoke all on function public.ne_set_pin(text, uuid, text) from public, anon, authenticated;
revoke all on function public.ne_delete(text, uuid) from public, anon, authenticated;
revoke all on function public.ne_master(text) from public, anon, authenticated;
grant execute on function public.ne_list(text) to service_role;
grant execute on function public.ne_set_pin(text, uuid, text) to service_role;
grant execute on function public.ne_delete(text, uuid) to service_role;
grant execute on function public.ne_master(text) to service_role;

-- Garantir RLS ligado em todas as tabelas públicas
alter table public.barber_accounts enable row level security;
alter table public.barber_sessions enable row level security;
alter table public.site_content enable row level security;
alter table public.bookings enable row level security;
alter table public.reviews enable row level security;
