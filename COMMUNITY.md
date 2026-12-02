# Comunidad · operación y configuración

La entrada es `/dashboard/comunidad`. Comunicaciones, Asambleas y Reservas redirigen a sus secciones; el portal móvil ofrece Inicio, Expensas, Documentos, Comunidad y Perfil. El calendario combina solo fuentes que RLS permite consultar y cambia el consorcio mediante una membresía propia verificada.

## Avisos y canales

ADMIN con MFA crea plantillas y avisos generales, individuales, emergencias, cortes, mantenimientos, recordatorios y convocatorias. Puede combinar destinatario, edificio, unidad y rol. Una comunicación individual requiere destinatario explícito. Los adjuntos privados admiten PDF, PNG y JPG de hasta 10 MB y se descargan con acceso auditado y URL de 60 segundos.

Supabase Cron publica los mensajes vencidos cada minuto. El destinatario puede confirmar lectura interna y modificar sus preferencias por consorcio. La segmentación y el consentimiento se verifican nuevamente al enviar al proveedor. Los avisos siguen disponibles para el segmento autorizado aunque el usuario desactive sus alertas.

| Canal | Estado verificable |
| --- | --- |
| Interno | Publicación disponible y confirmación de lectura del usuario, por separado. |
| Resend | ACCEPTED cuando devuelve ID; DELIVERED solo si su API confirma entrega. |
| Web Push | ACCEPTED por el servicio push; no se afirma entrega o lectura del dispositivo. |
| WhatsApp | ACCEPTED al obtener ID; DELIVERED tras webhook con firma válida. |

Los canales externos están deshabilitados por defecto. Configurar exclusivamente en servidor las variables de `.env.example`: `SUPABASE_SECRET_KEY`, `APP_URL` HTTPS, `CRON_SECRET` y `COMMUNITY_EXTERNAL_ENABLED=true`, además de las credenciales del canal que corresponda. No poner claves privadas en variables NEXT_PUBLIC.

- Resend necesita `RESEND_API_KEY`, `RESEND_FROM` de un dominio verificado y email confirmado en Supabase Auth.
- Push necesita las claves VAPID y su subject. Solo `NEXT_PUBLIC_COMMUNITY_VAPID_KEY` es pública. El usuario concede permiso en un navegador compatible con HTTPS y guarda su consentimiento. La suscripción se limita a servicios push admitidos para impedir solicitudes a destinos internos.
- WhatsApp necesita token, phone-number ID, versión Graph autorizada y plantilla aprobada con dos parámetros de cuerpo: título y URL. Configurar idioma, app secret y token de verificación. Usar `/api/community/whatsapp` como webhook. El destinatario necesita teléfono confirmado en Auth; un teléfono editable del perfil no acredita consentimiento ni titularidad.

`/api/community/dispatch` exige `Authorization: Bearer CRON_SECRET`. El cron declarado en `vercel.json` tiene frecuencia de 15 minutos y requiere un plan o scheduler que la admita; no se contrató ni desplegó infraestructura. También puede ejecutarse desde un scheduler autorizado o desde el botón administrativo con MFA. [Límites de programación de Vercel](https://vercel.com/docs/cron-jobs/usage-and-pricing).

La cola reclama cada trabajo de forma exclusiva, limita intentos y conserva errores reales. Un envío interrumpido queda UNKNOWN para revisión, sin reenvío automático a ciegas. Los reintentos de email respetan la ventana de idempotencia; una aceptación del proveedor nunca se presenta como lectura humana. Las pruebas no enviaron mensajes externos.

## Asambleas

Registrar convocatoria, agenda, lugar y reglas fundamentadas en reglamento y normativa aplicable. Cargar un padrón por derecho/unidad con coeficientes de VOTO explícitos que totalicen 100, con hasta seis decimales exactos. No se copian coeficientes de expensas. La titularidad se verifica para la fecha de la asamblea; representar a otra persona exige un poder cargado y verificado por administración, cuya versión queda fijada.

La asistencia se congela al abrir la primera votación. Cada votación conserva padrón, pesos, quórum y mayoría. TOTAL usa todo el padrón; PRESENT, los asistentes acreditados; CAST, todos los votos emitidos, incluidas abstenciones. La regla indica si debe superarse el porcentaje o alcanza igualarlo. Cada derecho/unidad vota una sola vez; solo su titular o representante acreditado puede ejercerlo. Cerrar conserva resultados y permite seguir decisiones con evidencia.

El PDF es un borrador interno de acta sujeto a revisión, documentación y firmas. Los cálculos no garantizan validez jurídica automática. El acceso a los poderes del Libro Digital sigue sus permisos documentales.

## Reservas y finanzas

Los espacios configuran capacidad, horario de Mendoza, días, duración, reglamento, restricciones, precio, depósito y aprobación. Las solicitudes pendientes y aprobadas bloquean horarios mediante una exclusión PostgreSQL, incluso con solicitudes concurrentes. Se admite finalización a medianoche cuando el cierre es a las 24.

Las condiciones tienen versión. Si cambian entre la consulta y la solicitud, el usuario debe revisar y aceptar las nuevas. Las reservas existentes conservan su snapshot. Al aprobar se generan débitos separados de uso y depósito en la cuenta corriente de la unidad, una sola vez. Las cancelaciones autorizadas generan créditos compensatorios; no realizan una devolución bancaria automática. El depósito está identificado separadamente para su tratamiento contable; no se presume ingreso. La contabilización y la cobranza conservan los circuitos ya implementados.

## Referencias técnicas

[Resend e idempotencia](https://resend.com/docs/dashboard/emails/idempotency-keys) · [Web Push](https://github.com/web-push-libs/web-push) · [Meta: plantillas](https://developers.facebook.com/docs/graph-api/reference/whats-app-business-account/message_templates/) · [Supabase Cron](https://supabase.com/docs/guides/cron).
