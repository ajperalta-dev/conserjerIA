# Superficies API

Los contratos de datos se derivan de `src/types/database.ts` y las migraciones de `supabase/migrations/`. La aplicación prioriza Server Actions y RPC PostgreSQL con sesión/RLS; no hay una API CRUD pública genérica. Los endpoints sensibles no son un bypass de autorización.

| Ruta | Método | Acceso y propósito |
| --- | --- | --- |
| `/api/payments/mercadopago/{consortium}` | POST | Webhook por cuenta del consorcio. Verifica firma y recurso canónico en Mercado Pago; el redirect de navegador no acredita pagos. |
| `/api/community/whatsapp` | GET / POST | GET valida el token de suscripción. POST valida HMAC de Meta y actualiza estados reportados. |
| `/api/community/dispatch` | GET | Worker programado, exige `Authorization: Bearer <CRON_SECRET>`. Solo procesa la cola configurada y consentimiento vigente. |
| `/api/knowledge/index` | GET | Worker de indexación, exige el mismo secreto de cron; flags de indexación continúan desactivadas salvo habilitación explícita. |
| `/api/copilot` | POST | Sesión Auth, origen same-origin, plan IA habilitado, consentimiento explícito, esquema estricto, contexto acotado y respuesta `private, no-store`. |
| `/dashboard/finanzas/exportar` | GET | ADMIN/ACCOUNTANT autorizado y plan profesional; exportación de datos del consorcio actual. |
| `/dashboard/expensas/exportar/{id}` | GET | Liquidación solo con acceso al consorcio/unidad autorizada; PDF/CSV según formato solicitado. |
| `/dashboard/{libro,comunidad,mantenimiento}/archivo/{id}` | GET | Descarga privada tras comprobar permisos actuales y auditar acceso. |
| `/dashboard/cobranzas/{comprobante,recibo}/{id}` | GET | Comprobante/recibo restringido a unidad, responsable o administrador autorizado. |

Los webhooks responden error/reintento si no se puede verificar o persistir el evento. Mantener idempotency keys, no registrar secretos ni cuerpos completos y respetar `Retry-After`/políticas del proveedor cuando apliquen. Para rutas nuevas: validar Zod server-side, tamaño y Content-Type, origen/CSRF en operaciones autenticadas, tenant/RLS, MFA sensible, no-store para datos privados y auditoría de mutaciones.
