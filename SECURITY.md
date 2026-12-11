# Seguridad y privacidad

Estado de revisión: 2 de diciembre de 2026. Esta revisión es técnica y acotada a los controles de identidad, SaaS, pagos, documentos, IA y despliegue. No constituye certificación ni reemplaza pruebas en producción.

## Controles comprobados

- PostgreSQL aplica RLS y alcance de organización/consorcio. El harness ejecuta las migraciones compatibles y prueba aislamiento, roles, MFA, documentos privados, cobros e integridad financiera. La última ejecución cubrió 251 comprobaciones.
- Las suscripciones y facturas de ConserjerIA pertenecen a la organización administradora; no se mezclan con saldos o cuentas bancarias de los consorcios. Las funciones de plan se verifican en servidor y en escrituras relevantes.
- El panel de plataforma autoriza mediante `private.platform_admins`, no mediante metadatos de perfil. Sus indicadores son agregados y la consulta se audita; catálogo y auditorías de plataforma son legibles solo por esa lista. No hay un endpoint de acceso general a datos de clientes.
- La clave `SUPABASE_SECRET_KEY`, credenciales de proveedores y claves de IA se leen solo desde el servidor. No guardar secretos en Git, variables `NEXT_PUBLIC_*`, logs o archivos de prueba.
- Storage de documentación, comprobantes y operaciones es privado; las descargas usan permisos actuales y URLs firmadas breves con auditoría previa.
- Webhooks financieros validan firma y consultan al proveedor antes de imputar; idempotencia, tenant, importe, moneda y cuenta se prueban. Los pagos reales permanecen deshabilitados por defecto.
- No se encontró uso de `dangerouslySetInnerHTML`, `eval` o `new Function` bajo `src/`. Los textos de usuarios/documentos se tratan como datos no confiables y la extracción de IA requiere revisión humana.
- Los service workers no almacenan datos autenticados ni financieros. Una operación financiera necesita respuesta del servidor.
- Las tablas privadas de tickets de descarga (`community_file_tickets`, `operation_file_tickets`, `payment_read_tickets`) aparecen como RLS sin policy en el asesor; la denegación directa es deliberada y el acceso se emite mediante funciones acotadas con ticket temporal.

## Pendientes y bloqueos

1. Supabase informó que la protección de contraseñas filtradas de Auth está deshabilitada. Habilitarla o adoptar el plan/configuración compatible antes de abrir el registro a usuarios reales. No se verificó un cambio en el Dashboard.
2. Las funciones `automation_command`, `document_ai_command` y `knowledge_enqueue` aparecen como SECURITY DEFINER expuestas a RPC autenticado. Su exposición es intencional y acotada: revocan `PUBLIC`/`anon`, validan membresía y autorización dentro de la función. Volver a revisar cada cambio de firma/permisos; no conceder acceso adicional.
3. La configuración de backups, retención/PITR y una restauración ensayada no se verificó. Definir RPO/RTO, realizar un restore aislado y conservar evidencia antes de operar producción.
4. No están confirmados rate limits globales para rutas web ni alertas/retención centralizada de logs. Los workers y proveedores tienen controles propios, pero falta monitorización de operación.
5. La auditoría financiera/documental no tiene una política de retención y purga aprobada. Definirla junto con acceso, exportación, rectificación/borrado y respaldos.
6. La revisión de dependencias (`npm audit`) y la lista de advisories del proveedor deben formar parte del release; un resultado sin vulnerabilidades no acredita seguridad integral.
7. El acceso de plataforma a expedientes de clientes permanece denegado. No habilitar “break glass” sin motivo obligatorio, alcance acotado, vencimiento, autorización independiente y registro inmutable.
8. El advisor de Supabase conserva 129 avisos informativos de FKs sin índice y 77 índices sin uso observado. No se extendió la optimización masiva; las FKs de las tablas SaaS nuevas se indexaron.

## Operación segura

- Activar MFA para administradores, confirmar email, configurar SMTP/plantillas Auth y revisar sesiones/dispositivos.
- Rotar secretos comprometidos; comprobar variables por entorno en Vercel/Supabase sin copiarlas a tickets o logs.
- Separar proyectos/credenciales de desarrollo, staging y producción. No ejecutar seeds de demostración en producción.
- Revisar alertas Supabase de RLS, índices, Auth y Storage después de cada migración.
- No procesar información personal con IA salvo autorización, minimización, finalidad y proveedor aprobados.

## Revisión normativa requerida

Solicitar revisión profesional argentina sobre Ley 25.326 y reglamentación de datos personales, roles de responsable/encargado, registro cuando corresponda, consentimiento, derechos, transferencias internacionales, retención y notificación de incidentes. Revisar propiedad horizontal del Código Civil y Comercial (Ley 26.994), reglamentos y formalidades de asambleas/actas, y reglas fiscales/ARCA para comprobantes. Validar además requisitos provinciales y municipales vigentes en Mendoza. Los textos de privacidad y términos publicados en esta etapa están marcados como borradores no vigentes.

Referencias oficiales: [Ley 25.326](https://www.argentina.gob.ar/normativa/nacional/ley-25326-64790/actualizacion), [obligaciones de responsables de datos — AAIP](https://www.argentina.gob.ar/aaip/datospersonales/responsables/obligaciones), [Código Civil y Comercial — Ley 26.994](https://www.argentina.gob.ar/normativa/nacional/ley-26994-235975/actualizacion), [lista de seguridad de producción de Supabase](https://supabase.com/docs/guides/security/production-checklist).
