# ⚡ FullTime

**Convocá a tu equipo de fútbol femenino con un clic. Se acabó el caos de WhatsApp.**

FullTime es una app web (mobile-first) para que las **Profes** (directoras técnicas) de
Panamá manejen las convocatorias de partidos y entrenamientos. La Profe crea la
convocatoria, cada jugadora recibe su link, responde con un toque, y la Profe ve **en vivo**
quién leyó, quién confirmó y quién no puede.

---

## 📱 ¿Qué hace?

1. **La Profe se registra** (correo + contraseña, o link mágico).
2. **Crea su equipo** y agrega a sus jugadoras (nombre, teléfono, posición, número).
3. **Crea una convocatoria**: partido o entreno, fecha, hora, cancha, y elige a quién convoca.
4. **Comparte el link** de cada jugadora por WhatsApp (un botón por jugadora).
5. **La jugadora abre su link y responde con un toque** — sin instalar nada, sin crear cuenta.
6. **La Profe ve el estado en tiempo real**: confirmadas / no pueden / sin responder.

---

## 🧠 Decisiones de arquitectura (en simple)

> Escrito para que se entienda sin ser ingeniero.

- **Next.js + Vercel**: el "esqueleto" de la app y dónde vive. Rápido y fácil de publicar.
- **Supabase**: es la base de datos + el sistema de cuentas + el "tiempo real", todo en uno.
- **La jugadora NO necesita cuenta.** Cada jugadora convocada recibe un **link con una llave
  secreta única** (un código imposible de adivinar). Ese link la identifica. Por eso responder
  es un solo toque. Esta es la decisión más importante del producto: la fricción cero para la
  jugadora es lo que hace que funcione.
- **Seguridad por filas (RLS)**: cada Profe **solo** puede ver y tocar lo suyo. Está garantizado
  en la base de datos misma, no solo en el código.
- **Tiempo real**: cuando una jugadora responde, la pantalla de la Profe se actualiza sola, sin
  recargar.
- **Hora de Panamá siempre**: todas las fechas se muestran en hora de Panamá, sin importar
  desde dónde se abra la app.
- **Pensado para crecer a app nativa**: la base de datos ya está lista para que, más adelante,
  las jugadoras tengan su propia cuenta y reciban notificaciones nativas (Expo/React Native).

### Modelo de datos

```
auth.users (cuentas de Supabase)
   └─ coaches      (perfil del Profe)
        └─ teams   (equipos)
             ├─ players            (jugadoras)
             └─ callups            (convocatorias: partido/entreno)
                  └─ callup_responses  (una fila por jugadora convocada,
                                        con su token único de respuesta)
push_subscriptions  (avisos push — hoy para la Profe, mañana para jugadoras)
```

---

## 🚀 Cómo publicarlo (paso a paso)

No necesitás saber programar. Seguí el orden.

### Paso 1 — Crear el proyecto en Supabase

1. Entrá a **[supabase.com](https://supabase.com)** y creá una cuenta (gratis).
2. Tocá **New Project**. Ponele nombre (ej: `fulltime`), elegí una contraseña de base de datos
   (guardala) y la región más cercana (**East US** funciona bien para Panamá).
3. Esperá ~2 minutos a que se cree.

### Paso 2 — Crear las tablas (la base de datos)

1. En Supabase, andá al menú lateral → **SQL Editor** → **New query**.
2. Abrí el archivo `supabase/migrations/0001_init.sql` de este proyecto, **copiá todo** su
   contenido y pegalo en el editor.
3. Tocá **Run** (abajo a la derecha). Debería decir *Success*. ¡Listo, ya tenés la base de datos!

### Paso 3 — Copiar las llaves de Supabase

1. En Supabase → **Project Settings** (el engranaje) → **API**.
2. Vas a necesitar 3 valores:
   - **Project URL** → será `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** (en "Project API keys") → será `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** (en "Project API keys", tocá "Reveal") → será `SUPABASE_SERVICE_ROLE_KEY`
     > ⚠️ La `service_role` es **secreta**. Nunca la pongas en el navegador ni la compartas.

### Paso 4 — Configurar el correo de acceso (Auth)

1. En Supabase → **Authentication** → **URL Configuration**.
2. En **Site URL** poné la dirección donde va a vivir la app (por ahora podés dejar
   `http://localhost:3000` y luego la cambiás por la de Vercel).
3. En **Redirect URLs**, agregá:
   - `http://localhost:3000/auth/callback`
   - `https://TU-APP.vercel.app/auth/callback` (lo agregás después de publicar en Vercel)
4. *(Opcional pero recomendado)* En **Authentication → Providers → Email**, dejá activado
   "Confirm email" si querés que confirmen el correo, o desactivalo para que entren al instante.

### Paso 5 — Publicar en Vercel

1. Subí este proyecto a un repositorio de **GitHub**.
2. Entrá a **[vercel.com](https://vercel.com)**, creá cuenta e **importá** ese repositorio.
3. Vercel detecta Next.js solo. Antes de tocar **Deploy**, abrí **Environment Variables** y
   cargá estas (los valores del Paso 3):

   | Variable | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | tu Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | tu llave anon |
   | `SUPABASE_SERVICE_ROLE_KEY` | tu llave service_role (secreta) |
   | `NEXT_PUBLIC_SITE_URL` | `https://TU-APP.vercel.app` |

4. Tocá **Deploy**. En ~1 minuto tu app está online. 🎉
5. Volvé a Supabase (Paso 4) y actualizá **Site URL** y **Redirect URLs** con tu dirección
   real de Vercel.

### Paso 6 — (Opcional) Activar notificaciones push

Las notificaciones push son opcionales: **la app funciona perfecto sin ellas**. Si las querés:

1. En tu compu, con el proyecto descargado, corré: `npm install` y luego `npm run gen:vapid`.
2. Copiá las 3 líneas que imprime y agregalas como variables de entorno en Vercel:
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY` (secreta)
   - `VAPID_SUBJECT` (tu correo, ej: `mailto:tu@correo.com`)
3. Volvé a hacer **Deploy** (Redeploy) en Vercel para que tome las nuevas variables.

### Paso 6b — (Opcional) Recordatorios automáticos

Reenvían solos el aviso a las jugadoras que todavía no respondieron (a las que tengan
avisos activados), unas horas antes del evento. Para activarlos:

1. En Vercel → **Settings → Environment Variables**, agregá `CRON_SECRET` con un texto
   largo y aleatorio (inventalo vos).
2. El archivo `vercel.json` ya deja programado el chequeo una vez al día (13:00 UTC ≈ 8:00 AM
   en Panamá) — Vercel lo activa solo al hacer deploy. No hay que tocar nada más. (En el plan
   gratuito de Vercel los cron corren una vez al día; en planes de pago podés ponerlo más
   seguido cambiando el `schedule` en `vercel.json`).

> Nota honesta: hoy el recordatorio automático llega por notificación push, así que solo
> les llega a quienes activaron los avisos. Al resto las seguís convocando compartiendo su
> link por WhatsApp (hay un botón "Copiar links de las que faltan" en la vista de estado).

### Paso 6c — (Opcional) Cargar el plantel desde una foto

En vez de escribir jugadora por jugadora, podés subir una foto de tu lista y la app la lee
sola. Para activarlo:

1. Sacá una llave de API en **[console.anthropic.com](https://console.anthropic.com)**.
2. En Vercel, agregá la variable `ANTHROPIC_API_KEY` con esa llave.
3. Redeploy. Listo: en la plantilla aparece el botón **📷 Foto**.

> Esta función usa la IA de Claude para leer la imagen, así que tiene un pequeño costo por
> uso (lo cobra Anthropic según tu llave). Si no la configurás, la app funciona igual y
> agregás jugadoras a mano.

### Paso 7 — (Opcional) Cargar datos de demo

¿Querés ver la app "con vida" para probarla o mostrarla? Después de registrarte:

1. Abrí Supabase → **SQL Editor** → **New query**.
2. Pegá el contenido de `supabase/seed.sql` y tocá **Run**.
3. Vas a tener un equipo de ejemplo ("Panteras FC (demo)") con 10 jugadoras y una
   convocatoria con respuestas variadas. Para borrarlo: entrá al equipo → Ajustes → Borrar.

---

## 💻 Correrlo en tu computadora (opcional)

```bash
npm install
cp .env.local.example .env.local   # y completá los valores
npm run dev                         # abre http://localhost:3000
```

Comandos útiles:

| Comando | Qué hace |
|---|---|
| `npm run dev` | Corre la app en tu compu para probar |
| `npm run build` | Construye la versión de producción |
| `npm run typecheck` | Revisa que no haya errores de tipos |
| `npm run gen:vapid` | Genera las llaves para notificaciones push |

---

## 🗂️ Estructura del proyecto

```
supabase/migrations/0001_init.sql   → base de datos (tablas + seguridad + tiempo real)
supabase/migrations/0002_reminders  → rastreo de recordatorios automáticos
supabase/seed.sql                   → datos de demo (opcional)
vercel.json                         → programación del cron de recordatorios
src/
  app/
    page.tsx                        → landing pública
    login/                          → registro e inicio de sesión
    auth/callback/                  → aterrizaje de los links de correo
    (app)/                          → área privada del Profe
      dashboard/                    → panel principal
      teams/                        → equipos, plantilla, ajustes
        [teamId]/players/import/    → cargar plantel desde una foto
        [teamId]/callups/           → crear convocatoria + estado en vivo + historial
    r/[token]/                      → la vista de la jugadora (responder con un toque)
    api/push/subscribe/             → guardar suscripción de avisos push
    api/roster/extract/             → leer la lista de jugadoras de una foto (IA)
    api/cron/reminders/             → trabajo programado de recordatorios
  components/                       → piezas de interfaz reutilizables
  lib/                              → clientes de Supabase, tipos, utilidades, push
public/                            → service worker, manifest e íconos (PWA)
```

---

Hecho para las Profes de Panamá 🇵🇦 con FullTime ⚡
