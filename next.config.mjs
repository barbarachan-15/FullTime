/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // La API de Web Push (paquete "web-push") usa APIs de Node; nos aseguramos
  // de que Next no intente empaquetarlo para el navegador.
  serverExternalPackages: ["web-push"],
};

export default nextConfig;
