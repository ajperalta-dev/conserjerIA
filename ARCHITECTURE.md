# Arquitectura

## Comunidad · fase 10

community_command aplica membresía y MFA administrativo a avisos, asambleas y reservas. La publicación interna es un job de PostgreSQL; los canales externos usan una cola exclusiva con revalidación de audiencia/consentimiento y estados de aceptación separados de entrega. El worker de servidor usa Resend REST, Web Push cifrado y WhatsApp configurado. Los adjuntos tienen RLS y tickets de lectura auditados.

Las votaciones congelan un padrón de pesos explícitos y la versión de poderes; votos inmutables únicos por votación/unidad y reglas NUMERIC sin redondeos silenciosos. Las reservas usan exclusión GiST por espacio y rango horario, snapshot de condiciones versionadas y movimientos idempotentes por unidad para precio y depósito. La disponibilidad compartida no expone unidad, usuario ni cargos de otros residentes. El calendario reutiliza las fuentes autorizadas por RLS y la selección de consorcio valida explícitamente al usuario actual.

## Operaciones del edificio · fase 09

El dominio operations reutiliza book_references como identidad del activo y los marcadores del visor. Los tickets tienen alcance de reportante o personal operativo del consorcio; planes, ejecuciones y detalles de órdenes son de acceso operativo. Las mutaciones pasan por operations_command con contexto verificado, bloqueo por consorcio y MFA para gestión sensible. Los cambios conservan snapshots anteriores y posteriores en operation_events.

Storage operations es privado. La lectura exige autorización actual y un ticket de 60 segundos emitido tras auditar el acceso. qrcode-generator, fijado en el lockfile, genera SVG local sin enviar identificadores a terceros. El job privado operations_reminders corre cada hora con pg_cron, deduplica por plan/fecha y publica notificaciones internas. maintenance_work_details enlaza work_orders y supplier_bills existentes sin generar registros financieros adicionales.

## Cobranzas · etapa 6 solicitada

PaymentProvider define el contrato de checkout, verificación y capacidades. MercadoPagoProvider usa la API REST oficial desde servidor. La configuración vincula cada consorcio con su collector y rechaza collectors compartidos entre entradas de configuración. No se almacenan tarjetas ni tokens en tablas públicas.

payment_intents vincula obligación, unidad, importe, cuenta de cobro y entorno; payments conserva el estado verificado, payment_events la idempotencia y payment_allocations los movimientos inmutables de cuenta corriente. Los pagos externos tienen referencia única. La imputación de un pago manual existente reutiliza su movimiento y no crea crédito adicional.

El webhook valida HMAC y antigüedad, consulta la API con la credencial del consorcio y verifica referencia, collector, moneda, importe y live_mode. Un RPC reservado a service_role aplica el evento bajo bloqueo por consorcio. authenticated no puede invocarlo ni modificar las tablas. Los pagos sandbox no generan movimientos reales. Una devolución agrega un débito documentado; no elimina el pago original. Las discrepancias de orden y cobros repetidos se conservan para revisión.

payment_proofs usa Storage privado, archivos de hasta 5 MB y validación de firma PDF/PNG/JPG en servidor. Una descarga requiere un ticket de 60 segundos emitido después de verificar permisos y registrar auditoría. Los mandatos conservan autorización, importe fijo y límite, pero permanecen solicitados y cancelables; no representan un débito activo. Ver PAYMENTS.md para el trabajo de activación pendiente.

## Proveedores y cuentas por pagar · etapa 7 solicitada

El dominio payables separa proveedor, versiones de CBU, servicio, factura, aprobaciones, intento de pago y movimiento de obligación. payable_command valida la membresía con MFA, aplica bloqueo por consorcio y registra auditoría. La factura aprobada genera un devengamiento una sola vez. Su exportación a expenses o budget_items se vincula en supplier_bill_exports; el posterior pago solo cancela la cuenta por pagar. Cambios bancarios y facturas sobre el límite requieren personas distintas. El canal externo queda explícito; no hay adaptador directo o programado habilitado.
App Router separa la landing pública, la vista previa navegable sin datos y el punto de entrada privado. El servidor verifica las claims de Supabase antes de renderizar el área privada. Sin configuración o sesión válida redirige a acceso. La interfaz pública no consulta datos financieros ni proveedores.
 
## Capas
- src/app compone páginas y layouts. Los Server Components resuelven rutas y permisos de entrada.
- src/components contiene la presentación y la interacción de cliente. src/components/ui y components.json forman la base editable con convenciones de shadcn/ui.
- src/modules/navigation concentra identificadores, etiquetas, búsqueda y rutas. El shell y el directorio consumen el mismo catálogo.
- src/modules/consorcios/domain.ts define el contrato del repositorio con tenant explícito y un servicio que valida contexto y resultados. La etapa 2 resolverá la membresía en el servidor antes de construir ese contexto.
- src/integrations/supabase encapsula la lectura de sesión. Los adaptadores de datos se incorporan al implementar los dominios.
- src/lib contiene formatos regionales y utilidades compartidas.

## Modelo previsto
Una administración será un tenant con uno o más consorcios. Una persona podrá pertenecer a varias administraciones. Cada fila de negocio referenciará su tenant. Las claves compuestas impedirán vincular recursos de tenants distintos. Las políticas PostgreSQL comprobarán membresía, rol y alcance del consorcio para cada lectura y escritura. Storage seguirá los mismos permisos. La selección del navegador expresa una preferencia y debe revalidarse en servidor.

## Integraciones
Mercado Pago, Resend, WhatsApp y OpenAI usarán adaptadores de servidor por dominio. Los eventos financieros tendrán identificador externo único, auditoría y reintentos idempotentes. Edge Functions y Cron ejecutarán trabajos con contexto de tenant explícito. Realtime se habilitará después de probar las políticas. React Hook Form y Zod se incorporarán con el primer formulario transaccional, y TanStack Table y Recharts con consultas reales.

## Distribución
Vercel ejecutará Next.js con variables por entorno. El manifest e iconos preparan la instalación. La estrategia offline y el control de caché de información privada corresponden a la etapa 12.

## Implementación de la etapa 2
El aislamiento se aplica en PostgreSQL con membresías y permisos consultados en cada solicitud. Los roles no provienen de metadatos editables. La organización seleccionada se deriva de la membresía del consorcio y su FK compuesta. La cookie httpOnly guarda una preferencia que se revalida en servidor.

Las interfaces de datos usan src/types/database.ts generado desde PostgreSQL. Las operaciones sensibles exigen AAL2 en RLS. El contrato de unidades se documenta en DATABASE.md para la etapa 3. Las funciones privilegiadas se limitan a auditoría por trigger y aceptación atómica de invitación con email confirmado, rol predeterminado y validación actual del emisor. Su alcance y permisos están documentados en DATABASE.md.

La clave secreta solo se utiliza tras crear una invitación autorizada mediante RLS, para enviar la invitación de Auth. Las escrituras de negocio usan el cliente del usuario. El rol de plataforma se provisiona mediante SQL operativo y nunca mediante formularios de residentes.

## Dashboard, portal y Libro Digital

src/modules/book contiene el tablero por rol, la validación de archivos y las acciones del expediente. La ruta /dashboard resuelve ADMIN y residentes en servidor. Los datos reales disponibles son inmuebles, unidades, ocupación, actividad y vencimientos documentales. Los módulos financieros exponen estados pendientes.

Los documentos se separan de sus versiones inmutables. book_permissions asigna cuentas del mismo consorcio y complementa la autorización por unidad. Storage usa building-book privado. La descarga pasa por un endpoint servidor que consulta RLS, registra el acceso y solicita una URL firmada de 60 segundos. Una revocación impide emitir nuevas URLs. Una URL ya emitida conserva su vigencia hasta vencer.

Los marcadores pertenecen a una versión y página. Las coordenadas normalizadas corresponden al documento sin la rotación de pantalla. Se vinculan a una unidad o ficha de activo del consorcio. La rotación visual transforma su posición sin modificar las coordenadas almacenadas.

DOCX se previsualiza como texto y XLSX como una muestra de la primera hoja. PDF.js renderiza PDF dentro del navegador con un worker incluido en el build. Los datos del expediente se interpretan como texto, con validación de firma y estructura del archivo y límites de tamaño y descompresión.

## SaaS, planes y acceso de plataforma · fase 12

`saas_plans` es el catálogo editable solo por cuentas de plataforma; las tarifas pueden quedar nulas hasta su aprobación. `organization_subscriptions` y sus eventos/facturas pertenecen a la organización administradora, fuera de las cuentas bancarias de los consorcios. El alta inicia un período STARTER configurable; la administración solicita cambios, mientras que la activación, cobro o cancelación efectiva requiere integración de facturación y confirmación de servidor aún no configuradas. Gates de lectura, acciones y triggers PostgreSQL revalidan el plan. Organizaciones existentes sin suscripción explícita conservan modo LEGACY para evitar una pérdida de acceso retroactiva.

`platform_metrics()` es un RPC de servidor de solo métricas agregadas; requiere `private.platform_admins` y registra cada lectura. No permite consultar filas personales o financieras de clientes. Las credenciales de plataforma se asignan por procedimiento operativo fuera del panel. No existe acceso excepcional directo a expedientes de clientes; cualquier mecanismo futuro requiere alcance, vencimiento, justificación, aprobación y auditoría independientes.

El onboarding guarda el paso por organización, los saltos y actor de actualización; la finalización se deduce de registros de dominio existentes, sin duplicar formularios. En la PWA el service worker gestiona notificaciones y navegación, sin cachear HTML, respuestas autenticadas ni contenido financiero. La app muestra conectividad; pagos y mutaciones requieren confirmación del servidor.

```mermaid
flowchart LR
  Browser[Browser / PWA] --> Next[Next.js App Router]
  Next --> Auth[Supabase Auth]
  Next --> DB[PostgreSQL + RLS]
  Next --> Store[Private Storage]
  DB --> Audit[Audited domain events]
  Next --> Providers[Payment / email / WhatsApp / AI adapters]
  Providers --> DB
  Cron[Supabase Cron / authorized scheduler] --> Workers[Server workers]
  Workers --> DB
```
