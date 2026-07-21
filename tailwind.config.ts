import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Base oscura con un tinte frío/verde muy sutil
        ink: {
          DEFAULT: "#07090A",
          900: "#07090A",
          800: "#0F1214",
          700: "#171B1E",
          600: "#1F252A",
          500: "#2A3138",
        },
        line: "#252B31",
        // Acento principal: "volt" (verde neón deportivo)
        volt: {
          DEFAULT: "#C6FF00",
          bright: "#D7FF3E",
          dim: "#A6D400",
        },
        // Colores de estado de convocatoria
        status: {
          sent: "#8A94A6", // enviado / sin respuesta
          read: "#4DA3FF", // leído
          confirmed: "#2BE86B", // confirmado
          declined: "#FF4D5E", // declinado
        },
        content: {
          DEFAULT: "#F4F6F5",
          muted: "#9AA4AF",
          faint: "#838D99", // aclarado para cumplir contraste AA sobre el fondo oscuro
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "sans-serif"],
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
        "3xl": "1.75rem",
      },
      boxShadow: {
        volt: "0 0 0 1px rgba(198,255,0,0.25), 0 8px 30px -8px rgba(198,255,0,0.45)",
        card: "0 1px 0 0 rgba(255,255,255,0.03) inset, 0 20px 40px -24px rgba(0,0,0,0.9)",
      },
      backgroundImage: {
        "volt-grad": "linear-gradient(135deg, #D7FF3E 0%, #C6FF00 55%, #A6D400 100%)",
        "field-grid":
          "radial-gradient(circle at 50% 0%, rgba(198,255,0,0.08), transparent 60%)",
      },
      keyframes: {
        "pulse-ring": {
          "0%": { boxShadow: "0 0 0 0 rgba(198,255,0,0.45)" },
          "70%": { boxShadow: "0 0 0 12px rgba(198,255,0,0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(198,255,0,0)" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "pulse-ring": "pulse-ring 2s infinite",
        "fade-up": "fade-up 0.35s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
