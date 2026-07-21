// Genera un par de llaves VAPID para las notificaciones push.
// Uso:  npm run gen:vapid
// Luego copiá la salida en tu .env.local (y en Vercel).

import webpush from "web-push";

const keys = webpush.generateVAPIDKeys();

console.log("\n✅ Llaves VAPID generadas. Copiá esto en tus variables de entorno:\n");
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
console.log(`VAPID_SUBJECT=mailto:tu-correo@ejemplo.com\n`);
console.log("⚠️  La llave privada es secreta: nunca la subas al repositorio.\n");
