-- =====================================================================
-- MeuIAgro — banco no Supabase
-- Cole tudo no Supabase: SQL Editor → New query → Run.
-- Pode rodar de novo sem problema (não apaga dados).
--
-- Como funciona:
--   empresas   uma por cliente (quem contratou o MeuIAgro), com um código
--              de convite para os técnicos entrarem
--   membros    quem faz parte de cada empresa (dono ou membro)
--   registros  todos os dados do app, um registro por linha
--              (coleção + id + dados em JSON); "apagado" marca exclusões
-- Segurança (RLS): cada pessoa só lê e grava os registros das empresas de
-- que é membro. Ninguém entra numa empresa sem o código de convite.
-- =====================================================================

create extension if not exists pgcrypto;

create table if not exists public.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) between 2 and 120),
  codigo_convite text not null unique default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8)),
  criado_por uuid not null default auth.uid() references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now()
);

create table if not exists public.membros (
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  papel text not null default 'membro' check (papel in ('dono','membro')),
  nome text,
  criado_em timestamptz not null default now(),
  primary key (empresa_id, user_id)
);

create table if not exists public.registros (
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  colecao text not null,
  id text not null,
  dados jsonb,
  apagado boolean not null default false,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid(),
  primary key (empresa_id, colecao, id)
);
create index if not exists registros_empresa_data on public.registros (empresa_id, atualizado_em);

-- Carimbo de data/hora e autor em toda gravação (o servidor decide, não o celular)
create or replace function public.registros_carimbo() returns trigger
language plpgsql as $$
begin
  new.atualizado_em := clock_timestamp();
  new.atualizado_por := auth.uid();
  return new;
end $$;
drop trigger if exists registros_carimbo on public.registros;
create trigger registros_carimbo before insert or update on public.registros
  for each row execute function public.registros_carimbo();

-- É membro desta empresa?
create or replace function public.eh_membro(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.membros m where m.empresa_id = e and m.user_id = auth.uid());
$$;
create or replace function public.eh_dono(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.membros m where m.empresa_id = e and m.user_id = auth.uid() and m.papel = 'dono');
$$;

alter table public.empresas  enable row level security;
alter table public.membros   enable row level security;
alter table public.registros enable row level security;

drop policy if exists empresas_ler on public.empresas;
create policy empresas_ler on public.empresas for select to authenticated using (public.eh_membro(id));
drop policy if exists empresas_dono_altera on public.empresas;
create policy empresas_dono_altera on public.empresas for update to authenticated using (public.eh_dono(id)) with check (public.eh_dono(id));

drop policy if exists membros_ler on public.membros;
create policy membros_ler on public.membros for select to authenticated using (public.eh_membro(empresa_id));
drop policy if exists membros_dono_remove on public.membros;
create policy membros_dono_remove on public.membros for delete to authenticated using (public.eh_dono(empresa_id) or user_id = auth.uid());

drop policy if exists registros_membros on public.registros;
create policy registros_membros on public.registros for all to authenticated
  using (public.eh_membro(empresa_id)) with check (public.eh_membro(empresa_id));

-- Criar a empresa (quem cria vira dono)
create or replace function public.criar_empresa(p_nome text, p_meu_nome text default null)
returns public.empresas language plpgsql security definer set search_path = public as $$
declare e public.empresas;
begin
  if auth.uid() is null then raise exception 'Faça login primeiro'; end if;
  insert into public.empresas (nome, criado_por) values (trim(p_nome), auth.uid()) returning * into e;
  insert into public.membros (empresa_id, user_id, papel, nome) values (e.id, auth.uid(), 'dono', p_meu_nome);
  return e;
end $$;

-- Entrar numa empresa com o código de convite
create or replace function public.entrar_empresa(p_codigo text, p_meu_nome text default null)
returns public.empresas language plpgsql security definer set search_path = public as $$
declare e public.empresas;
begin
  if auth.uid() is null then raise exception 'Faça login primeiro'; end if;
  select * into e from public.empresas where codigo_convite = upper(trim(p_codigo));
  if e.id is null then raise exception 'Código de convite não encontrado'; end if;
  insert into public.membros (empresa_id, user_id, papel, nome) values (e.id, auth.uid(), 'membro', p_meu_nome)
    on conflict (empresa_id, user_id) do nothing;
  return e;
end $$;

-- Dono gera um código de convite novo (o antigo deixa de valer)
create or replace function public.novo_codigo_convite(p_empresa uuid)
returns text language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not public.eh_dono(p_empresa) then raise exception 'Só o dono pode trocar o código'; end if;
  c := upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8));
  update public.empresas set codigo_convite = c where id = p_empresa;
  return c;
end $$;

revoke all on function public.criar_empresa(text, text) from public, anon;
revoke all on function public.entrar_empresa(text, text) from public, anon;
revoke all on function public.novo_codigo_convite(uuid) from public, anon;
grant execute on function public.criar_empresa(text, text) to authenticated;
grant execute on function public.entrar_empresa(text, text) to authenticated;
grant execute on function public.novo_codigo_convite(uuid) to authenticated;
grant select, update on public.empresas to authenticated;
grant select, delete on public.membros to authenticated;
grant select, insert, update, delete on public.registros to authenticated;

-- Atualização ao vivo: quando um técnico lança, os outros celulares recebem
do $$ begin
  alter publication supabase_realtime add table public.registros;
exception when duplicate_object then null; end $$;
