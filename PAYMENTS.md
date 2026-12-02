# Cobranzas: configuración y estado

## Cuenta por consorcio

Configurar MP_ACCOUNTS_JSON exclusivamente en servidor como objeto indexado por UUID de consorcio. Cada entrada necesita accessToken, webhookSecret, collectorId y mode (sandbox o live). Nunca usar una cuenta recaudadora de ConserjerIA. La configuración rechaza un mismo collector en dos consorcios. El adaptador verifica /users/me antes de crear preferencias y exige sitio MLA.

APP_URL debe ser una URL HTTPS pública con el endpoint POST /api/payments/mercadopago/{consortium}. Configurar notificaciones de pagos en la aplicación Mercado Pago de esa cuenta. SUPABASE_SECRET_KEY se utiliza solo en servidor para persistir los resultados ya verificados. No copiarla al navegador ni a variables NEXT_PUBLIC.

PAYMENTS_LIVE_ENABLED=false es el valor predeterminado. Cambiarlo no certifica una cuenta: se requieren credenciales autorizadas, compradores/vendedores de prueba, notificaciones HTTPS y las pruebas integrales indicadas abajo.

## Implementado

Checkout Pro alojado con tarjetas y medios disponibles en esa cuenta, enlaces individuales por obligación, vencimiento de 30 minutos y pagos parciales. No se obtiene un QR desde Checkout Pro: el producto QR requiere otra integración. CBU y alias provienen de la ficha del consorcio.

Los comprobantes PDF/PNG/JPG de hasta 5 MB no cancelan deuda automáticamente. ADMIN con MFA registra o rechaza la verificación. La referencia del pago externo es única por consorcio. Se puede imputar un movimiento manual anterior seleccionándolo en el formulario: debe coincidir exactamente con unidad e importe y solo puede imputarse una vez. No se habilita checkout con pagos manuales sin imputar.

Los webhooks verifican la firma x-signature con x-request-id y data.id de la URL, con tolerancia de cinco minutos. Consultan /v1/payments/{id}; nunca confían en el estado enviado por el navegador. Se validan ARS, importe, collector, entorno y referencia de la obligación. Las observaciones canónicas se deduplican con SHA-256 y el RPC serializa por consorcio. Un fallo devuelve 503 para permitir reintentos del proveedor. Los rechazos de autenticidad no escriben datos financieros.

Eventos antiguos no sobrescriben uno nuevo. Rechazos tardíos después de un aprobado y otros cobros para el mismo intento quedan en revisión; no borran ni duplican créditos. Las devoluciones verificadas, incluso parciales, agregan movimientos de reversión. Un exceso sobre el pendiente de la obligación queda en revisión. El botón de verificación vuelve a consultar pagos previamente notificados; no descubre pagos cuyo webhook nunca llegó.

Los recibos PDF muestran el neto verificado actual y no constituyen factura fiscal. El sandbox no genera recibos reales ni aplica movimientos en cuenta corriente. La demostración mock solo cambia una vista local con importes ficticios.

## Recurrencia y conectores pendientes de activación

La interfaz registra una solicitud expresa con importe fijo, límite y versión de condiciones, y permite cancelarla. No almacena medios de pago ni programa débitos. El adaptador contiene alta/cancelación de suscripción fija, aisladas y sin exposición a la interfaz hasta completar el ciclo de verificación.

Una suscripción fija no autoriza importes variables. La alternativa implementada es generar un enlace individual. Para activar recurrencia faltan: asociación verificada del mandato con el proveedor, confirmación canónica de suscripción, mapeo de cobros de cada ciclo a la obligación publicada, avisos previos, cambios con nuevo consentimiento, cancelación remota confirmada y reintentos controlados. No activar la creación remota aislada de mandatos.

DEBIN, SIRO y bancos requieren adaptadores y autorización específicos. No se simulan sus capacidades. La conciliación bancaria, el asiento contable de doble partida, los avisos externos y el descubrimiento programado de webhooks perdidos corresponden a integraciones pendientes. Las operaciones actuales actualizan la cuenta corriente y los indicadores que la consultan.

## Verificación antes de producción

Probar en sandbox con una cuenta autorizada por consorcio: pago aprobado, pendiente, rechazado, parcial, firma incorrecta, notificación duplicada, otra cuenta, moneda e importe incorrectos, reversión y timeout de API. Confirmar en Mercado Pago la recepción del fondo por el collector correcto. No usar el presupuesto piloto como obligación real: sigue en borrador.

La prueba PostgreSQL de eventos reales se ejecuta únicamente en PGlite descartable con observaciones ficticias. No se publican liquidaciones ni se crean pagos en el proyecto alojado para demostrar el circuito.

## Referencias oficiales consultadas el 29/11/2026

- [Notificaciones y firma](https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-preferences/payment-notifications).
- [Preferencias](https://www.mercadopago.com.ar/developers/es/reference/preferences/_checkout_preferences/post).
- [Consulta canónica de pago](https://www.mercadopago.com.ar/developers/es/reference/payments/_payments_id/get).
- [Gestión de suscripciones](https://www.mercadopago.com.ar/developers/es/docs/subscriptions/subscription-management).
- [Producto QR](https://www.mercadopago.com.ar/developers/es/docs/qr-code/landing).
- [Storage y RLS](https://supabase.com/docs/guides/storage/security/access-control).
