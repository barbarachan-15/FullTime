-- =============================================================================
-- FullTime · Recordatorios automáticos
-- Agrega el rastreo de "ya le recordé" a cada respuesta, para que un trabajo
-- programado (cron) pueda reenviar el aviso a quien no responde.
-- =============================================================================

alter table public.callup_responses
  add column if not exists last_reminded_at timestamptz,
  add column if not exists reminder_count integer not null default 0;

-- Índice para encontrar rápido a quién falta recordar.
create index if not exists callup_responses_reminder_idx
  on public.callup_responses (status, last_reminded_at);
