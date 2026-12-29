-- =====================================================================
-- MeuIAgro — banco no Supabase
-- Cole tudo no Supabase: SQL Editor → New query → Run.
-- Pode rodar de novo sem problema (não apaga dados).
--
--   empresas   uma por cliente, com código de convite e o que cada perfil abre
--   membros    quem faz parte de cada empresa: papel (dono/membro), perfil
--              (gestor/agronomo/tecnico) e se está liberado (ativo)
--   regras     de qual gestão é cada coleção e o que precisa para ler e gravar
--   registros  todos os dados do app, um registro por linha
--              (coleção + id + dados em JSON); "apagado" marca exclusões
--
-- Segurança (RLS): quem decide o acesso é o banco, não o aparelho.
--   * quem entra com o código fica esperando: só vê dados depois que o gestor libera
--   * cada pessoa só lê e grava as coleções que o perfil dela permite
-- Coleção nova no app precisa de uma linha em `regras`; sem ela, só o gestor vê.
-- =====================================================================

create table if not exists public.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) between 2 and 120),
  codigo_convite text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  acessos jsonb not null default '{"agronomo":{"4":"nao"},"tecnico":{"4":"nao","7":"lancar"}}',
  criado_por uuid default auth.uid() references auth.users(id) on delete set null,
  criado_em timestamptz not null default now()
);

create table if not exists public.membros (
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  papel text not null default 'membro' check (papel in ('dono','membro')),
  perfil text not null default 'tecnico' check (perfil in ('gestor','agronomo','tecnico')),
  ativo boolean not null default false,
  nome text check (length(nome) <= 120),
  criado_em timestamptz not null default now(),
  primary key (empresa_id, user_id)
);
create index if not exists membros_user on public.membros (user_id);

-- ler/gravar: todos = qualquer pessoa liberada · lancar = gestão "Só lançar" ou
-- "Tudo" · tudo = gestão "Tudo" · gestor = só gestor
create table if not exists public.regras (
  colecao text primary key,
  gestao text not null,
  ler text not null check (ler in ('todos','lancar','tudo','gestor')),
  gravar text not null check (gravar in ('todos','lancar','tudo','gestor'))
);
insert into public.regras (colecao, gestao, ler, gravar) values
  ('safras','1','todos','tudo'), ('culturas','1','todos','tudo'), ('variedades','1','todos','tudo'),
  ('propriedades','1','todos','tudo'), ('talhoes','1','todos','lancar'), ('pragas','1','todos','tudo'),
  ('agronomos','1','todos','tudo'), ('tiposServico','1','todos','tudo'), ('recs','1','todos','tudo'),
  ('equipes','1','todos','tudo'), ('qualParams','1','todos','tudo'), ('laboratorios','1','todos','tudo'),
  ('faixasSolo','1','todos','tudo'), ('faixasFoliar','1','todos','tudo'), ('recSolo','1','todos','tudo'),
  ('postos','1','todos','tudo'), ('sync','1','todos','tudo'),
  ('analises','1','lancar','lancar'), ('os','1','lancar','lancar'), ('plantios','1','lancar','lancar'),
  ('qualidades','1','lancar','lancar'), ('transportes','1','lancar','lancar'), ('amSolo','1','lancar','lancar'),
  ('amFoliar','1','lancar','lancar'), ('chuvas','1','lancar','lancar'), ('usos','1','lancar','lancar'),
  ('colheitas','1','lancar','lancar'),
  ('maquinas','2','todos','lancar'), ('abast','2','lancar','lancar'), ('revisoes','2','lancar','lancar'), ('quebras','2','lancar','lancar'),
  ('familias','3','todos','tudo'), ('grupos','3','todos','tudo'),
  -- saldo e movimento mudam por lançamentos de várias gestões
  ('produtos','3','todos','todos'), ('movs','3','todos','todos'),
  ('fornecedores','3','todos','lancar'), ('ocs','3','lancar','lancar'), ('nfs','3','lancar','lancar'), ('cotas','3','lancar','lancar'),
  ('cfg','3','todos','gestor'),
  ('categorias','4','todos','tudo'), ('clientes','4','lancar','lancar'), ('contas','4','lancar','tudo'), ('titulos','4','lancar','lancar'),
  ('cotacoes','5','todos','tudo'), ('cotAuto','5','todos','tudo'),
  ('colaboradores','6','lancar','tudo'),
  ('gastosTal','7','lancar','lancar'), ('precosVenda','7','tudo','tudo'), ('custosMat','7','tudo','tudo')
on conflict (colecao) do update set gestao = excluded.gestao, ler = excluded.ler, gravar = excluded.gravar;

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
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := clock_timestamp();
  new.atualizado_por := auth.uid();
  return new;
end $$;
drop trigger if exists registros_carimbo on public.registros;
create trigger registros_carimbo before insert or update on public.registros
  for each row execute function public.registros_carimbo();

-- ================= Quem é quem =================
create or replace function public.minhas_empresas(p_so_liberadas boolean default true) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.empresa_id from public.membros m where m.user_id = auth.uid() and (m.ativo or not p_so_liberadas);
$$;
create or replace function public.empresas_que_gerencio() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.empresa_id from public.membros m where m.user_id = auth.uid() and m.ativo and (m.papel = 'dono' or m.perfil = 'gestor');
$$;
-- O que eu posso ler e gravar em cada empresa (o app usa a mesma lista para saber o que enviar)
create or replace function public.minhas_regras() returns table (empresa_id uuid, colecao text, ler boolean, gravar boolean)
language sql stable security definer set search_path = '' as $$
  with eu as (
    select m.empresa_id, m.papel = 'dono' or m.perfil = 'gestor' as gestor, e.acessos -> m.perfil as acesso
    from public.membros m join public.empresas e on e.id = m.empresa_id
    where m.user_id = auth.uid() and m.ativo
  ), n as (
    select eu.empresa_id, eu.gestor, r.*, case when eu.gestor then 'tudo' else coalesce(eu.acesso ->> r.gestao, 'tudo') end as nivel
    from eu cross join public.regras r
  )
  select n.empresa_id, n.colecao,
    n.gestor or n.ler = 'todos' or (n.ler = 'lancar' and n.nivel in ('lancar','tudo')) or (n.ler = 'tudo' and n.nivel = 'tudo'),
    n.gestor or n.gravar = 'todos' or (n.gravar = 'lancar' and n.nivel in ('lancar','tudo')) or (n.gravar = 'tudo' and n.nivel = 'tudo')
  from n;
$$;

-- ================= Regras de acesso (RLS) =================
alter table public.empresas  enable row level security;
alter table public.membros   enable row level security;
alter table public.regras    enable row level security;
alter table public.registros enable row level security;

drop policy if exists empresas_ler on public.empresas;
create policy empresas_ler on public.empresas for select to authenticated using (id in (select public.minhas_empresas(false)));

drop policy if exists membros_ler on public.membros;
create policy membros_ler on public.membros for select to authenticated
  using (user_id = (select auth.uid()) or empresa_id in (select public.minhas_empresas()));

drop policy if exists regras_ler on public.regras;
create policy regras_ler on public.regras for select to authenticated using (true);

-- `_meta` guarda valores soltos: a regra é a do nome do valor (id)
drop policy if exists registros_ler on public.registros;
create policy registros_ler on public.registros for select to authenticated using (
  empresa_id in (select public.empresas_que_gerencio())
  or (empresa_id, case when colecao = '_meta' then id else colecao end) in (select r.empresa_id, r.colecao from public.minhas_regras() r where r.ler));
drop policy if exists registros_criar on public.registros;
create policy registros_criar on public.registros for insert to authenticated with check (
  empresa_id in (select public.empresas_que_gerencio())
  or (empresa_id, case when colecao = '_meta' then id else colecao end) in (select r.empresa_id, r.colecao from public.minhas_regras() r where r.gravar));
drop policy if exists registros_mudar on public.registros;
create policy registros_mudar on public.registros for update to authenticated using (
  empresa_id in (select public.empresas_que_gerencio())
  or (empresa_id, case when colecao = '_meta' then id else colecao end) in (select r.empresa_id, r.colecao from public.minhas_regras() r where r.gravar))
with check (
  empresa_id in (select public.empresas_que_gerencio())
  or (empresa_id, case when colecao = '_meta' then id else colecao end) in (select r.empresa_id, r.colecao from public.minhas_regras() r where r.gravar));

-- ================= Ações =================
-- Criar a empresa (quem cria vira dono e gestor)
create or replace function public.criar_empresa(p_nome text, p_meu_nome text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare e uuid;
begin
  if auth.uid() is null then raise exception 'Faça login primeiro'; end if;
  insert into public.empresas (nome, criado_por) values (trim(p_nome), auth.uid()) returning id into e;
  insert into public.membros (empresa_id, user_id, papel, perfil, ativo, nome) values (e, auth.uid(), 'dono', 'gestor', true, left(trim(p_meu_nome), 120));
  return e;
end $$;

-- Pedir para entrar com o código: fica esperando o gestor liberar
create or replace function public.entrar_empresa(p_codigo text, p_meu_nome text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare e uuid;
begin
  if auth.uid() is null then raise exception 'Faça login primeiro'; end if;
  select id into e from public.empresas where codigo_convite = upper(trim(p_codigo));
  if e is null then raise exception 'Código de convite não encontrado'; end if;
  insert into public.membros (empresa_id, user_id, nome) values (e, auth.uid(), left(trim(p_meu_nome), 120))
    on conflict (empresa_id, user_id) do nothing;
  return e;
end $$;

create or replace function public.exigir_gestor(p_empresa uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.empresas_que_gerencio() g where g = p_empresa) then raise exception 'Só o gestor pode fazer isso'; end if;
end $$;

create or replace function public.codigo_convite(p_empresa uuid)
returns text language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.exigir_gestor(p_empresa);
  return (select e.codigo_convite from public.empresas e where e.id = p_empresa);
end $$;
create or replace function public.novo_codigo_convite(p_empresa uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare c text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
begin
  perform public.exigir_gestor(p_empresa);
  update public.empresas set codigo_convite = c where id = p_empresa;
  return c;
end $$;

-- Gestor libera, desativa, troca o perfil ou o nome. O dono não perde o acesso.
create or replace function public.definir_membro(p_empresa uuid, p_user uuid, p_nome text, p_perfil text, p_ativo boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.exigir_gestor(p_empresa);
  update public.membros set nome = left(trim(p_nome), 120),
    perfil = case when papel = 'dono' then 'gestor' else p_perfil end,
    ativo = papel = 'dono' or p_ativo
  where empresa_id = p_empresa and user_id = p_user;
  if not found then raise exception 'Usuário não encontrado'; end if;
end $$;

create or replace function public.definir_acesso(p_empresa uuid, p_perfil text, p_gestao text, p_nivel text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.exigir_gestor(p_empresa);
  if p_perfil not in ('agronomo','tecnico') or p_gestao !~ '^[1-7]$' or p_nivel not in ('tudo','lancar','nao') then raise exception 'Acesso inválido'; end if;
  update public.empresas set acessos = jsonb_set(acessos, array[p_perfil],
    coalesce(acessos -> p_perfil, '{}'::jsonb) || jsonb_build_object(p_gestao, p_nivel)) where id = p_empresa;
end $$;

-- ================= Permissões =================
revoke all on public.empresas, public.membros, public.regras, public.registros from anon, authenticated;
grant select (id, nome, acessos, criado_em) on public.empresas to authenticated;   -- o código de convite só pela função
grant select on public.membros, public.regras to authenticated;
grant select, insert, update on public.registros to authenticated;

do $$ declare f text; begin
  foreach f in array array['minhas_empresas(boolean)','empresas_que_gerencio()','minhas_regras()','criar_empresa(text,text)','entrar_empresa(text,text)',
    'exigir_gestor(uuid)','codigo_convite(uuid)','novo_codigo_convite(uuid)','definir_membro(uuid,uuid,text,text,boolean)','definir_acesso(uuid,text,text,text)'] loop
    execute 'revoke all on function public.'||f||' from public, anon';
    execute 'grant execute on function public.'||f||' to authenticated';
  end loop;
  execute 'revoke all on function public.registros_carimbo() from public, anon, authenticated';
end $$;

-- Atualização ao vivo: quando um técnico lança, os outros celulares recebem
do $$ begin
  alter publication supabase_realtime add table public.registros;
exception when duplicate_object then null; end $$;
