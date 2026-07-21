-- =============================================================================
-- FullTime · Datos de DEMO (opcional)
--
-- Corré esto en el SQL Editor de Supabase DESPUÉS de registrarte en la app
-- (así ya existe tu perfil de Profe). Crea un equipo de ejemplo con jugadoras
-- y una convocatoria con respuestas variadas, para que veas la app "con vida".
--
-- Es seguro: solo agrega un equipo "(demo)" a TU cuenta (la más reciente).
-- Para borrarlo después, entrá al equipo → Ajustes → Borrar equipo.
-- =============================================================================

with
c as (
  select id as coach_id from public.coaches order by created_at desc limit 1
),
roster(name, position, jersey, phone, rstatus) as (
  values
    ('Ana Gómez',        'Portera',   1,  '61110001', 'confirmed'),
    ('María Pérez',      'Defensa',   4,  '61110002', 'confirmed'),
    ('Luisa Him',        'Defensa',   5,  '61110003', 'declined'),
    ('Katherine Ortega', 'Mediocampo',8,  '61110004', 'confirmed'),
    ('Yohana Castillo',  'Mediocampo',10, '61110005', 'read'),
    ('Riley Tanner',     'Delantera', 9,  '61110006', 'confirmed'),
    ('Deysiré Salazar',  'Delantera', 11, '61110007', 'sent'),
    ('Marta Cox',        'Defensa',   3,  '61110008', 'confirmed'),
    ('Erika Hernández',  'Mediocampo',6,  '61110009', 'declined'),
    ('Sasha Fábrega',    'Delantera', 7,  '61110010', 'read')
),
t as (
  insert into public.teams (coach_id, name, category)
  select coach_id, 'Panteras FC (demo)', 'Mayor' from c
  returning id as team_id
),
ins_p as (
  insert into public.players (team_id, name, position, jersey, phone)
  select t.team_id, r.name, r.position, r.jersey, r.phone
  from t cross join roster r
  returning id, name
),
cu as (
  insert into public.callups (team_id, created_by, type, title, opponent, location, event_at, notes)
  select t.team_id, c.coach_id, 'match', 'vs Chorrillo FC', 'Chorrillo FC',
         'Estadio Maracaná, Cancha 2', now() + interval '3 days',
         'Llegar 45 min antes. Uniforme oscuro.'
  from t cross join c
  returning id as callup_id
)
insert into public.callup_responses (callup_id, player_id, status, read_at, responded_at)
select
  cu.callup_id,
  ip.id,
  r.rstatus::response_status,
  case when r.rstatus in ('read', 'confirmed', 'declined')
       then now() - interval '3 hours' else null end,
  case when r.rstatus in ('confirmed', 'declined')
       then now() - interval '2 hours' else null end
from cu
cross join ins_p ip
join roster r on r.name = ip.name;
