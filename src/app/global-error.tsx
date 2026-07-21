"use client";

// Último recurso: captura errores hasta en el layout raíz.
// Debe renderizar su propio <html>/<body>.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="es">
      <body
        style={{
          background: "#07090A",
          color: "#F4F6F5",
          fontFamily: "system-ui, sans-serif",
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "2rem",
        }}
      >
        <div style={{ fontSize: "3rem" }}>😵‍💫</div>
        <h1 style={{ marginTop: "1rem", fontSize: "1.5rem", fontWeight: 700 }}>
          Algo salió mal
        </h1>
        <p style={{ marginTop: "0.5rem", color: "#9AA4AF" }}>
          Probá de nuevo en un momento.
        </p>
        <button
          onClick={reset}
          style={{
            marginTop: "1.5rem",
            background: "#C6FF00",
            color: "#07090A",
            border: "none",
            borderRadius: "1rem",
            padding: "0.9rem 1.5rem",
            fontWeight: 700,
            fontSize: "1rem",
          }}
        >
          Reintentar
        </button>
      </body>
    </html>
  );
}
