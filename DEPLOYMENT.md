# Entornos y despliegue

## Entornos

Mantener proyectos Supabase y variables independientes para local, staging y producción. No copiar datos personales reales a staging. `npm run test:db` usa PGlite y no requiere Docker ni credenciales; Docker solo es necesario si se elige ejecutar Supabase local completo mediante la CLI.

## Configuración

1. Usar Node.js 24 y `npm ci`.
2. Completar `.env.local` a partir de `.env.example`. URL y publishable key de Supabase pueden ser públicas; `SUPABASE_SECRET_KEY`, Mercado Pago, OpenAI, Resend, WhatsApp, VAPID privado y `CRON_SECRET` son solo de servidor.
3. Configurar `APP_URL` exacta para callback/Auth, enlaces de invitación y QR. Confirmar dominios permitidos, confirmación de email, MFA, SMTP y plantillas.
4. Aplicar migraciones versionadas primero en staging. Ejecutar `npm run test:db`, smoke tests autenticados y de separación de tenants. Promover el mismo commit/migraciones luego de aprobación.
5. Seeds `supabase/seeds/` y scripts `demo.mjs` solo en proyecto local descartable. El expediente Pellegrini no contiene documentos privados incluidos en el repositorio.
6. Configurar en Vercel las variables para Preview/Staging y Production por separado. Confirmar build command, Node 24, dominios y el commit servido. No usar secretos en variables `NEXT_PUBLIC_*`.

## Integraciones y cargos

- `PAYMENTS_LIVE_ENABLED=false` debe mantenerse hasta verificar credenciales, cuenta de cobro propia por consorcio, firmas webhook, reembolsos, idempotencia, conciliación y autorización escrita. Las pruebas usan sandbox/mocks y no realizan transferencias reales.
- La facturación SaaS es independiente. El catálogo inicia con precios vacíos; activar precios y cobros de plataforma requiere contrato, proveedor, comprobantes e impuestos revisados.
- Resend, WhatsApp, Push, OpenAI y workers externos se habilitan por feature flag y credenciales aprobadas. La presencia de una variable no prueba entrega o funcionamiento.
- El cron de base de datos de Supabase permanece en Supabase. Los endpoints de worker usan `Authorization: Bearer <CRON_SECRET>`. El cron Vercel de más de una ejecución diaria no se configura en el plan Hobby actual; usar Supabase Cron o un scheduler autorizado.

## Validación de release

En un release, con cambios consolidados, ejecutar una vez:

```sh
npm run lint
npm run typecheck
npm test
npm run test:db
npm run build
npx playwright install chromium
npm run e2e
```

Playwright inicia el servidor del build en el puerto 3485. E2E que dependen de Auth necesitan cuentas demo aisladas; nunca usar usuarios de producción. Registrar resultado, commit, ambiente y migraciones.

## Backups, observabilidad y recuperación

La disponibilidad de backups automáticos/PITR depende del proyecto y plan Supabase y no se presume aquí. Antes de lanzamiento, confirmar retención/cifrado/acceso, restaurar una copia en un proyecto aislado y medir RPO/RTO. Configurar alertas para errores de despliegue, webhooks, workers y límites de IA; revisar logs para asegurar que no incluyan tokens, contenido documental, prompts o datos bancarios.

## Estado actual

Esta guía no certifica el estado de Vercel ni Supabase. Confirmar en sus paneles el commit de producción, variables, Auth, Storage, Cron, respaldos, dominio, certificados, límites y canales. No declarar producción lista mientras existan errores críticos, la alerta de contraseñas filtradas siga abierta o falten autorizaciones/integraciones financieras.
