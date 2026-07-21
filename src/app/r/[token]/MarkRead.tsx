"use client";

import { useEffect, useRef } from "react";
import { markRead } from "./actions";

// Al abrir el link (desde un navegador real), avisamos que fue leído.
// Lo hacemos en el cliente para que las previsualizaciones de WhatsApp no
// cuenten como "leído".
export function MarkRead({ token }: { token: string }) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    void markRead(token);
  }, [token]);
  return null;
}
