// Tipos que describen nuestra base de datos para tener autocompletado y
// seguridad de tipos en todo el proyecto. Reflejan supabase/migrations/0001_init.sql.
//
// Nota técnica: usamos `type` (no `interface`) porque Supabase exige que las
// filas sean asignables a Record<string, unknown>, y las interfaces no lo son.

export type CallupType = "match" | "training";
export type ResponseStatus = "sent" | "read" | "confirmed" | "declined";

export type Coach = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
};

export type Team = {
  id: string;
  coach_id: string;
  name: string;
  category: string | null;
  color: string | null;
  created_at: string;
};

export type Player = {
  id: string;
  team_id: string;
  user_id: string | null;
  name: string;
  phone: string | null;
  position: string | null;
  jersey: number | null;
  is_active: boolean;
  created_at: string;
};

export type Callup = {
  id: string;
  team_id: string;
  created_by: string | null;
  type: CallupType;
  title: string | null;
  opponent: string | null;
  location: string;
  event_at: string;
  notes: string | null;
  status: string;
  created_at: string;
};

export type CallupResponse = {
  id: string;
  callup_id: string;
  player_id: string;
  status: ResponseStatus;
  response_token: string;
  note: string | null;
  read_at: string | null;
  responded_at: string | null;
  last_reminded_at: string | null;
  reminder_count: number;
  created_at: string;
  updated_at: string;
};

export type PushSubscriptionRow = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  coach_id: string | null;
  player_id: string | null;
  user_agent: string | null;
  created_at: string;
};

// Fila de respuesta + datos de la jugadora (para la vista de estado).
export type ResponseWithPlayer = CallupResponse & { player: Player | null };

// Tipado del cliente de Supabase (Database generic).
type TableDef<R extends Record<string, unknown>> = {
  Row: R;
  Insert: Partial<R>;
  Update: Partial<R>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      coaches: TableDef<Coach>;
      teams: TableDef<Team>;
      players: TableDef<Player>;
      callups: TableDef<Callup>;
      callup_responses: TableDef<CallupResponse>;
      push_subscriptions: TableDef<PushSubscriptionRow>;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      callup_type: CallupType;
      response_status: ResponseStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
