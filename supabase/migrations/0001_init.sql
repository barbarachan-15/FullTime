-- =============================================================================
-- FullTime · Esquema inicial
-- Convocatorias de fútbol femenino en Panamá.
--
-- Modelo mental:
--   auth.users (Supabase Auth)  ->  coaches (perfil del Profe)
--   coaches   1─┐
--               └─* teams        (un Profe tiene varios equipos)
--   teams     1─┐
--               ├─* players      (jugadoras del equipo)
--               └─* callups      (convocatorias: partido o entreno)
--   callups   1─* callup_responses  (una fila por jugadora convocada)
--
-- Diseñado para que MÁS ADELANTE se pueda migrar a app nativa (Expo/RN):
--   - push_subscriptions es genérica (sirve para Profe hoy, jugadora luego).
--   - players.user_id permite vincular una jugadora a una cuenta en el futuro.
-- =============================================================================

-- gen_random_uuid() vive en la extensión pgcrypto (ya viene en Supabase).
create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Tipos enumerados
-- -----------------------------------------------------------------------------
do $$ begin
  create type callup_type as enum ('match', 'training');
exception when duplicate_object then null; end $$;

do $$ begin
  -- Flujo de estado de una jugadora frente a una convocatoria:
  --   sent      -> se le envió, aún no abre el link
  --   read      -> abrió el link pero no respondió
  --   confirmed -> confirmó asistencia
  --   declined  -> avisó que no puede
  create type response_status as enum ('sent', 'read', 'confirmed', 'declined');
exception when duplicate_object then null; end $$;

-- -----------------------------------------------------------------------------
-- Utilidad: mantener updated_at al día
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =============================================================================
-- Tabla: coaches (perfil del Profe)
-- Se enlaza 1:1 con auth.users. La cuenta y contraseña las maneja Supabase Auth;
-- aquí solo guardamos datos del perfil.
-- =============================================================================
create table if not exists public.coaches (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  email       text,
  phone       text,
  created_at  timestamptz not null default now()
);

-- Cuando alguien se registra en Auth, creamos su perfil de Profe automáticamente.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.coaches (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- Tabla: teams (equipos)
-- =============================================================================
create table if not exists public.teams (
  id          uuid primary key default gen_random_uuid(),
  coach_id    uuid not null references public.coaches (id) on delete cascade,
  name        text not null,
  category    text,                       -- ej: "Mayor", "Sub-17"
  color       text default '#C6FF00',     -- color del club para la UI
  created_at  timestamptz not null default now()
);
create index if not exists teams_coach_id_idx on public.teams (coach_id);

-- =============================================================================
-- Tabla: players (jugadoras)
-- =============================================================================
create table if not exists public.players (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references public.teams (id) on delete cascade,
  -- user_id se deja preparado para el futuro: cuando la jugadora tenga cuenta
  -- propia (app nativa), aquí se guarda su auth.users.id.
  user_id     uuid references auth.users (id) on delete set null,
  name        text not null,
  phone       text,
  position    text,                       -- opcional: "Portera", "Delantera"...
  jersey      integer,                    -- opcional: número de camiseta
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists players_team_id_idx on public.players (team_id);

-- =============================================================================
-- Tabla: callups (convocatorias)
-- =============================================================================
create table if not exists public.callups (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references public.teams (id) on delete cascade,
  created_by  uuid references public.coaches (id) on delete set null,
  type        callup_type not null,
  title       text,                       -- opcional: "vs Chorrillo FC"
  opponent    text,                       -- rival (si es partido)
  location    text not null,              -- lugar/cancha
  event_at    timestamptz not null,       -- fecha y hora del evento
  notes       text,                       -- indicaciones extra
  status      text not null default 'sent', -- 'draft' | 'sent' | 'closed'
  created_at  timestamptz not null default now()
);
create index if not exists callups_team_id_idx on public.callups (team_id);
create index if not exists callups_event_at_idx on public.callups (event_at desc);

-- =============================================================================
-- Tabla: callup_responses (una por jugadora convocada)
-- El response_token es la "llave mágica": va en el link que recibe la jugadora
-- y le permite responder SIN cuenta. Es un uuid imposible de adivinar.
-- =============================================================================
create table if not exists public.callup_responses (
  id             uuid primary key default gen_random_uuid(),
  callup_id      uuid not null references public.callups (id) on delete cascade,
  player_id      uuid not null references public.players (id) on delete cascade,
  status         response_status not null default 'sent',
  response_token uuid not null default gen_random_uuid(),
  note           text,                    -- nota opcional de la jugadora
  read_at        timestamptz,
  responded_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (callup_id, player_id),
  unique (response_token)
);
create index if not exists callup_responses_callup_id_idx on public.callup_responses (callup_id);
create index if not exists callup_responses_player_id_idx on public.callup_responses (player_id);
-- Nota: la restricción unique(response_token) ya crea su propio índice único,
-- así que no hace falta un índice extra sobre response_token.

drop trigger if exists callup_responses_set_updated_at on public.callup_responses;
create trigger callup_responses_set_updated_at
  before update on public.callup_responses
  for each row execute function public.set_updated_at();

-- =============================================================================
-- Tabla: push_subscriptions (suscripciones Web Push)
-- Genérica: hoy la usa el Profe (recibe aviso cuando alguien responde);
-- mañana la puede usar la jugadora. Por eso player_id y coach_id son opcionales.
-- =============================================================================
create table if not exists public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  coach_id    uuid references public.coaches (id) on delete cascade,
  player_id   uuid references public.players (id) on delete cascade,
  user_agent  text,
  created_at  timestamptz not null default now()
);
create index if not exists push_subs_coach_idx on public.push_subscriptions (coach_id);
create index if not exists push_subs_player_idx on public.push_subscriptions (player_id);

-- =============================================================================
-- FUNCIONES DE AYUDA para las políticas de seguridad (RLS).
-- Son SECURITY DEFINER: corren con permisos elevados y así evitan recursión
-- entre políticas. Solo responden "¿este Profe es dueño de X?".
-- =============================================================================
create or replace function public.is_team_owner(_team_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.teams t
    where t.id = _team_id and t.coach_id = auth.uid()
  );
$$;

create or replace function public.is_callup_owner(_callup_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1
    from public.callups c
    join public.teams t on t.id = c.team_id
    where c.id = _callup_id and t.coach_id = auth.uid()
  );
$$;

-- Valida (para INSERT) que la jugadora pertenezca al MISMO equipo de la
-- convocatoria y que el Profe sea dueño de ese equipo. Evita que un Profe
-- cree respuestas mezclando jugadoras de otro equipo.
create or replace function public.can_add_response(_callup_id uuid, _player_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1
    from public.callups c
    join public.teams t on t.id = c.team_id
    join public.players p on p.team_id = c.team_id
    where c.id = _callup_id and p.id = _player_id and t.coach_id = auth.uid()
  );
$$;

-- =============================================================================
-- SEGURIDAD A NIVEL DE FILA (RLS)
-- Regla de oro: cada Profe SOLO ve y toca lo suyo. Las respuestas de las
-- jugadoras (sin cuenta) NO pasan por aquí: van por el servidor con la
-- "llave de servicio" (service role), que valida el token de forma segura.
-- =============================================================================
alter table public.coaches            enable row level security;
alter table public.teams              enable row level security;
alter table public.players            enable row level security;
alter table public.callups            enable row level security;
alter table public.callup_responses   enable row level security;
alter table public.push_subscriptions enable row level security;

-- ---- coaches -----------------------------------------------------------------
drop policy if exists "coach reads own profile" on public.coaches;
create policy "coach reads own profile" on public.coaches
  for select using (id = auth.uid());

drop policy if exists "coach updates own profile" on public.coaches;
create policy "coach updates own profile" on public.coaches
  for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "coach inserts own profile" on public.coaches;
create policy "coach inserts own profile" on public.coaches
  for insert with check (id = auth.uid());

-- ---- teams -------------------------------------------------------------------
drop policy if exists "coach manages own teams" on public.teams;
create policy "coach manages own teams" on public.teams
  for all using (coach_id = auth.uid()) with check (coach_id = auth.uid());

-- ---- players -----------------------------------------------------------------
drop policy if exists "coach manages players of own teams" on public.players;
create policy "coach manages players of own teams" on public.players
  for all using (public.is_team_owner(team_id)) with check (public.is_team_owner(team_id));

-- ---- callups -----------------------------------------------------------------
drop policy if exists "coach manages callups of own teams" on public.callups;
create policy "coach manages callups of own teams" on public.callups
  for all using (public.is_team_owner(team_id)) with check (public.is_team_owner(team_id));

-- ---- callup_responses --------------------------------------------------------
-- Lectura/edición/borrado: el Profe dueño de la convocatoria.
drop policy if exists "coach manages responses of own callups" on public.callup_responses;
drop policy if exists "coach reads responses of own callups" on public.callup_responses;
create policy "coach reads responses of own callups" on public.callup_responses
  for select using (public.is_callup_owner(callup_id));

drop policy if exists "coach updates responses of own callups" on public.callup_responses;
create policy "coach updates responses of own callups" on public.callup_responses
  for update using (public.is_callup_owner(callup_id)) with check (public.is_callup_owner(callup_id));

drop policy if exists "coach deletes responses of own callups" on public.callup_responses;
create policy "coach deletes responses of own callups" on public.callup_responses
  for delete using (public.is_callup_owner(callup_id));

-- Inserción: además de ser dueño, la jugadora debe pertenecer al equipo.
drop policy if exists "coach adds valid responses" on public.callup_responses;
create policy "coach adds valid responses" on public.callup_responses
  for insert with check (public.can_add_response(callup_id, player_id));

-- ---- push_subscriptions ------------------------------------------------------
drop policy if exists "coach manages own push subs" on public.push_subscriptions;
create policy "coach manages own push subs" on public.push_subscriptions
  for all using (coach_id = auth.uid()) with check (coach_id = auth.uid());

-- =============================================================================
-- REALTIME
-- La vista de estado en vivo del Profe escucha cambios en callup_responses.
-- =============================================================================
alter table public.callup_responses replica identity full;

do $$ begin
  alter publication supabase_realtime add table public.callup_responses;
exception when duplicate_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.callups;
exception when duplicate_object then null; end $$;
