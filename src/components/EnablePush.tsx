"use client";

import { useEffect, useState } from "react";

// Botón/tarjeta para activar avisos push. Se degrada solo:
// si no hay llaves VAPID configuradas o el navegador no soporta push,
// simplemente no se muestra.

type State = "checking" | "unsupported" | "idle" | "working" | "done" | "error";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

export function EnablePush({
  role,
  token,
}: {
  role: "coach" | "player";
  token?: string; // token de respuesta (identifica a la jugadora de forma segura)
}) {
  const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const [state, setState] = useState<State>("checking");

  useEffect(() => {
    if (!vapidKey) return setState("unsupported");
    if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      return setState("unsupported");
    }
    // ¿Ya está suscrito?
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => reg?.pushManager.getSubscription())
      .then((existing) => setState(existing ? "done" : "idle"))
      .catch(() => setState("idle"));
  }, [vapidKey]);

  async function enable() {
    try {
      setState("working");
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return setState("idle");

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey!),
      });

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON(), role, token }),
      });
      if (!res.ok) throw new Error("save failed");
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "checking" || state === "unsupported") return null;

  if (state === "done") {
    return (
      <p className="flex items-center justify-center gap-1.5 text-sm text-status-confirmed">
        <span>🔔</span> Avisos activados
      </p>
    );
  }

  const label =
    role === "coach"
      ? "🔔 Activá los avisos cuando respondan"
      : "🔔 Avisame de próximas convocatorias";

  return (
    <button
      onClick={enable}
      disabled={state === "working"}
      className="btn-ghost btn-sm w-full"
    >
      {state === "working" ? "Activando…" : state === "error" ? "Reintentar avisos" : label}
    </button>
  );
}
