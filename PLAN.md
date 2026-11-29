# Plan de ConserjerIA
1. **Fundación.** Marca, landing, shell responsive, catálogo y contratos. Cierre con pruebas y compilación.
2. **Identidad y aislamiento.** Supabase Auth, invitaciones, administración como tenant, membresías, roles y RLS. Probar aislamiento entre dos administraciones.
3. **Patrimonio y personas.** Consorcios, unidades, titulares, inquilinos y relaciones históricas. Validar coeficientes.
4. **Expensas.** Gastos, períodos, prorrateo, redondeos y liquidaciones reproducibles.
5. **Cobranzas.** Mercado Pago Argentina, recurrencia autorizada, webhooks autenticados e idempotentes y conciliación.
6. **Proveedores y pagos.** Contratos, facturas, servicios y autorizaciones con trazabilidad.
7. **Finanzas y reportes.** Tesorería, movimientos, cierres e indicadores con Recharts y tablas TanStack.
8. **Documentación.** Storage privado, planos, versiones y permisos por consorcio.
9. **Operaciones.** Incidencias, mantenimiento preventivo y reservas con control de superposición.
10. **Comunidad.** Asambleas, votación, avisos por Resend y WhatsApp Business API con consentimiento.
11. **Inteligencia y automatización.** OpenAI API, Edge Functions, Realtime y Cron. Revisar permisos, reintentos y aprobación de operaciones sensibles.
12. **Producción.** Accesibilidad, PWA, recuperación, observabilidad, pruebas de carga y despliegue en Vercel.

## Ampliación solicitada después de la etapa 3

Se anticiparon el dashboard administrativo, el portal de residentes y el Libro Digital del Edificio. Los indicadores financieros y las visualizaciones asociadas quedan en estado pendiente hasta disponer de las fuentes de Expensas, Cobranzas y Finanzas. Las asociaciones documentales con proveedores y activos usan fichas de referencia del expediente, que se integrarán con los dominios operativos en sus etapas correspondientes.

## Etapa 5 solicitada por el usuario

Se anticipó el motor de presupuestos, gastos, distribución, liquidación y cuenta corriente. Mercado Pago y la conciliación bancaria permanecen como integraciones posteriores. El presupuesto piloto conserva su periodicidad sin confirmar.
