# Etapa 1 · 25 de noviembre de 2026
**Completada en local.** Landing comercial, cinco variantes SVG, iconos PNG, ilustración residencial, manifest, shell responsive, navegación de 17 secciones, buscador, preferencias de tema, alertas y estados vacíos. Los módulos de negocio muestran su estado pendiente.

## Decisiones
El proyecto ocupa una carpeta independiente. El panel público usa /vista-previa y comparte componentes con /dashboard, que exige una sesión verificada en servidor. Se dejan el alta, el ingreso, la renovación de sesión y la selección por membresía para la etapa 2. El directorio de módulos usa HTML semántico y las tarjetas muestran indicadores sin valor hasta incorporar fuentes reales.

## Verificación
- ESLint y TypeScript estricto completados.
- Vitest pasó 5 pruebas de catálogo, búsqueda, formato monetario y contrato de tenant.
- Next.js generó el build de producción.
- Playwright con Edge pasó 2 recorridos de escritorio y móvil sobre ese build. Cubren búsqueda, tema persistente, navegación, estado pendiente y rechazo de acceso anónimo.
- No se verificó una sesión real contra un proyecto Supabase ni se desplegó en Vercel.

## Errores resueltos
El primer build detectó un conflicto entre CommonJS y los imports ESM, además de una ruta de fuente inexistente. Se corrigieron el tipo de paquete y la importación de Inter. El primer recorrido de teclado enviaba el atajo antes de terminar la navegación. Ahora espera el montaje del panel antes de interactuar.

## Próxima etapa
Implementar el flujo de identidad y la selección autorizada de tenant y consorcio. Crear migraciones y políticas RLS con pruebas entre usuarios de dos administraciones antes de conectar datos de negocio.

# Etapa 2 · 25 de noviembre de 2026
Implementación preparada y verificada en local con PostgreSQL embebido. Queda pendiente la integración de extremo a extremo con el stack Supabase real porque Docker no está iniciado y no se configuraron credenciales.

## Completado
- Migración versionada con identidad, organizaciones, consorcios, membresías, roles, permisos, invitaciones y auditoría.
- RLS en todas las tablas públicas y catálogo de permisos protegido contra modificaciones.
- Login, recuperación, magic link, confirmación por token o PKCE, perfiles, invitaciones, cierre de sesiones, selección de alcance y TOTP.
- Rutas privadas y verificación de membresía. OWNER y TENANT ingresan a comunicaciones.
- Bucket privado cerrado hasta incorporar permisos de documentos.
- Modelo futuro completo en DATABASE.md, configuración local y script de cuentas ficticias sin datos financieros.
- Tipos generados desde information_schema de PostgreSQL y usados por el cliente servidor.

## Verificación y límites
17 comprobaciones PostgreSQL verificaron aislamiento, permisos, rechazo de escalamiento, MFA para cambios, auditoría, aceptación y reutilización de invitaciones. Vitest conserva las 5 pruebas de la etapa 1. Lint, typecheck y build pasaron. El entorno embebido emula funciones de Auth y no verifica entrega de email, revocación real, API Storage ni TOTP con Supabase Auth.

## Decisiones y errores
Se mantiene la vista previa y el branding de la etapa 1. ADMIN de una organización necesita membresía explícita en cada consorcio. La provisión inicial de organizaciones y administradores queda a cargo del operador SQL. El registro público está deshabilitado. Las invitaciones requieren MFA y no permiten asignar ADMIN o SUPER_ADMIN.

Se corrigieron una referencia de columna ambigua en la política de organizaciones y la consulta de factores TOTP no verificados. Las pruebas incorporan lectura de organización para cubrir esa regresión.

## Pendientes para validar en Supabase
Iniciar Docker, ejecutar el stack y las migraciones, configurar variables y plantillas de correo, crear las cuentas demo y probar login, invitación, recuperación, renovación, MFA y revocación con los servicios reales. Implementar edificios, pisos, unidades y autorización por unidad en la etapa 3 antes de exponer esos datos.

Cierre de comprobaciones: ESLint sin advertencias, typecheck, 5 pruebas Vitest, build de producción y 2 recorridos Playwright con Edge completados correctamente. Las páginas de cuenta y selección se marcaron dinámicas para verificar la sesión en cada solicitud.

## Vinculación de infraestructura
Repositorio Git independiente vinculado a https://github.com/ajperalta-dev/conserjerIA. Proyecto Supabase indicado por el usuario: nqtweswtbwaxziballum. La conexión MCP devuelve falta de permisos para este proyecto. Las migraciones alojadas y la validación de Auth continúan pendientes de ese acceso.

## Conexión alojada y verificación · 25 de noviembre de 2026
La autorización de la organización alpha quedó verificada. ConserjerIA (nqtweswtbwaxziballum) está ACTIVE_HEALTHY. Se aplicaron identity_security e identity_indexes, con versiones locales alineadas con el historial remoto.

Las ocho tablas públicas tienen RLS y consortium-private es privado. Las pruebas SQL en supabase/tests/hosted_security.sql pasaron contra PostgreSQL alojado, cubriendo ADMIN, OWNER, TENANT, MFA, escalamiento y rechazo sin cambios. Los fixtures se revirtieron y se verificaron cero usuarios de prueba remanentes.

Se revocaron permisos predeterminados de anon/authenticated y se concedieron privilegios mínimos por columna. La aceptación privilegiada quedó en private, detrás de una función pública invoker. Se agregaron índices para FK y se optimizaron las consultas JWT en políticas. El asesor de seguridad quedó sin alertas. El asesor de rendimiento solo conserva avisos informativos de índices aún sin uso en la base nueva.

La aplicación local utiliza la URL y clave publicable reales en .env.local, excluido de Git. Los tipos oficiales se generaron desde Supabase. test:db conserva las 17 comprobaciones locales y ya no sobrescribe esos tipos.

Configuración alojada de Auth verificada en dashboard: registro público deshabilitado, confirmación de email habilitada, TOTP habilitado y callback exacto http://localhost:3000/auth/callback agregado. Las plantillas predeterminadas también son compatibles mediante /auth/complete, que verifica la sesión y elimina los tokens del fragmento de URL.

Pendientes concretos: cuenta inicial de administración, clave secreta de servidor para enviar invitaciones desde la app, proveedor SMTP propio para personalizar plantillas y pruebas con correo recibido y autenticador real. No se provisionaron usuarios permanentes ni se enviaron emails en esta verificación.

Verificación final de esta integración: 17 pruebas PostgreSQL locales, pruebas SQL alojadas con rollback, 5 pruebas Vitest y 3 recorridos Playwright con Edge aprobados. ESLint, TypeScript y build de producción aprobados. El tercer recorrido comprueba rechazo de tokens inválidos, eliminación del fragmento y protección posterior de /dashboard.

## Etapa 3 · 27 de noviembre de 2026

- Se conectaron Consorcios, Unidades y Residentes al panel autenticado. El consorcio activo se valida en el servidor. Las escrituras administrativas requieren MFA en PostgreSQL.
- Se agregaron fichas y formularios para consorcios, edificios, bloques, pisos, unidades, residentes, contratos, grupos de cobranza, vínculos y períodos de pago. Los registros principales se archivan para conservar su trazabilidad.
- Los coeficientes se registran como versiones inmutables con fecha de vigencia. La titularidad admite múltiples residentes y valida que la suma simultánea no supere 100 %. El historial registra autor, fecha, operación y campos modificados.
- Los archivos usan Storage privado y URLs firmadas. La aceptación de una invitación puede vincular la cuenta confirmada a su ficha de residente.
- CSV y Excel tienen vista previa, mapeo y detección de duplicados. La escritura se confirma como lote atómico.
- Supabase alojado recibió la migración property_administration y los datos ficticios de Pellegrini 802. Ocho unidades conservan sus porcentajes individuales y forman seis grupos de cobranza. Dominio y expensas suman 100 %.
- El saldo de cuenta se integrará en Expensas y Cobranzas. La responsabilidad registrada en esta etapa conserva la unidad y el período y no genera movimientos.

### Demostración y seguridad

El conjunto de demostración en Supabase incluye tres cuentas Auth ficticias, una administradora, una propietaria y una inquilina. Sus contraseñas se generaron de forma aleatoria y se guardaron en .env.pellegrini-demo.local, excluido de Git. No se enviaron correos a estas cuentas.

Los coeficientes informados se usaron para dominio y expensas desde el 1 de enero de 2026 como valores de demostración. Los grupos de los dúplex totalizan 20,23 % y 20,38 % respectivamente. No se inventaron CUIT, CBU, superficies o datos de contacto reales para el inmueble.

Las 23 tablas públicas tienen RLS. El asesor de seguridad informó que Auth tiene deshabilitada la detección de contraseñas filtradas. Supabase ofrece esa función a partir del plan Pro. Se verificó en PostgreSQL alojado que la cuenta autenticada no puede reemplazar un vínculo de residencia ni editar coeficientes previos. Un inicio de sesión de administración confirmó que Supabase emite AAL2 tras verificar un TOTP. El factor temporal de prueba se retiró al terminar.

Durante las pruebas se corrigió un formateador compartido que se exportaba desde un componente de cliente, y se explicitó la lectura del CSV como texto UTF-8 para evitar que SheetJS lo interpretara como Base64.

El envío de invitaciones a cuentas nuevas requiere configurar la clave de servidor y el correo de Supabase. El flujo de código y vinculación con una cuenta confirmada está implementado.

Cierre de la etapa: lint, TypeScript, build de producción, 7 pruebas Vitest, 33 comprobaciones PostgreSQL y 6 recorridos Playwright aprobados. Los recorridos autenticados verifican la importación de CSV y Excel, la detección de duplicados y la visibilidad por cuenta residente. Las migraciones alojadas también permiten vincular una ficha a un miembro existente y evitan que el CUIT revele registros de otro tenant por un error de unicidad.

## Dashboard, portal y Libro Digital · 29 de noviembre de 2026

Implementación solicitada como ampliación de la etapa 3. Se conservó la arquitectura modular y el acceso autenticado por consorcio.

### Implementado

- Dashboard con 14 indicadores. Consorcios, unidades, ocupación y vencimientos documentales consultan Supabase. Expensas, cobranzas, caja, deuda, reserva, servicios e incidencias muestran estado pendiente. Las seis visualizaciones financieras tienen estados vacíos desplegables. La actividad reciente consulta historial de propiedades y eventos documentales.
- Portal por rol con unidad, documentación autorizada y contacto de administración. Expensas, pago, historial de pagos, avisos, incidencias y reservas se identifican como pendientes de sus módulos.
- Libro Digital con 17 categorías, carpetas, etiquetas, búsqueda, tarjetas/lista, vencimientos y asociaciones con consorcio, unidad, ficha de proveedor y ficha de activo.
- Carga por arrastre o selección, firmas de archivo, hasta 10 MB, estructura Office validada y límite de descompresión. Versiones inmutables, permisos por cuenta y auditoría de cambios y accesos.
- Visor PDF e imagen con páginas, zoom, desplazamiento, rotación, pantalla completa, etiquetas de planta y marcadores con coordenadas normalizadas. DOCX presenta texto y XLSX una muestra de la primera hoja.
- Migraciones building_book y portal_contact aplicadas en Supabase. Tipos oficiales regenerados. Las fichas piloto de mensura y presupuesto quedaron sin archivos hasta recibir los originales.

### Verificaciones

Typecheck, lint y build completados. Pasaron nueve pruebas unitarias y 44 comprobaciones PostgreSQL. La base alojada confirmó aislamiento del documento, permiso explícito, versión inmutable y auditoría de lectura. Se retiraron los registros de prueba temporales de la base.

### Limitación de verificación

Playwright se ejecutó, pero los recorridos autenticados no pudieron completarse. Edge cerró al iniciar dentro del sandbox. Chrome inició, pero el servidor local tiene bloqueada la salida hacia Supabase. Una llamada directa de login confirmó fetch failed. La revisión automática de escalación rechazó la inspección de procesos por límite de uso de la cuenta, sin determinación de inseguridad. El responsive y la interacción del visor quedan pendientes de comprobación en navegador con conectividad al proyecto.

El PDF usado para la prueba del visor se genera como fixture técnico y se intercepta en la prueba. BOOK_VIEWER_FIXTURE=1 requiere preparar los registros de prueba indicados en el test en un entorno descartable. La prueba está deshabilitada por defecto. Los originales del inmueble siguen pendientes de carga.

La alerta de Auth sobre detección de contraseñas filtradas continúa en el proyecto. Las URLs de lectura duran 60 segundos. Las referencias documentales de proveedores y activos se integrarán con los módulos correspondientes cuando se implementen.

## Etapa 5 solicitada · Motor de expensas y presupuestos · 29 de noviembre de 2026

Se implementaron presupuestos de 1, 3, 6 y 12 meses con interpretación UNCONFIRMED, MONTHLY o PERIOD_TOTAL. El presupuesto de referencia de Pellegrini permanece DRAFT y UNCONFIRMED, por ARS 613.206,00, desde diciembre de 2026 y durante tres meses. Confirmar la interpretación es obligatorio para calcular una liquidación.

El motor conserva centavos enteros, usa NUMERIC para ponderar en PostgreSQL y aplica mayor resto con desempate estable. Primero determina la cuota del grupo de cobranza y luego la cuota de sus unidades. Los conceptos con la misma regla se consolidan y se detallan sin alterar los totales de los grupos ni de los conceptos. Las versiones de coeficientes se toman al inicio del período.

Se incorporaron categorías, gastos clasificados, proveedor y respaldo documental, simulador de importes y reglas, comparación de escenarios y cuotas, aprobación, publicación, cuenta corriente por unidad, pagos parciales manuales, créditos, intereses simples configurables y planes de pago informativos. El fundamento de responsabilidad es explícito y se conservan las responsabilidades vigentes en el snapshot.

Publicar genera obligaciones y movimientos en una única transacción, además de avisos privados por unidad en el portal. No se duplica el saldo anterior como débito. Las liquidaciones publicadas son inmutables y los cambios posteriores se registran como movimientos documentados. No hay dos liquidaciones activas del mismo consorcio y mes. Los pagos tienen clave idempotente y los intereses rechazan períodos superpuestos.

Se agregaron PDF, XLSX y CSV generales e individuales, con importes, conceptos, coeficientes, saldo anterior, vencimiento e instrucciones bancarias. Los residentes solo pueden exportar sus obligaciones autorizadas. El dashboard consulta importes publicados y pagos manuales registrados, sin presumir conciliación bancaria.

Pasaron 14 pruebas unitarias y 61 comprobaciones PostgreSQL, incluidos los seis resultados exactos exigidos de Pellegrini, la ausencia de deuda antes de publicar, la inmutabilidad, los pagos parciales, los gastos particulares y los intereses. Las migraciones y el presupuesto borrador se instalaron en Supabase.

Los avisos externos por email y WhatsApp y los cobros de Mercado Pago corresponden a las integraciones posteriores. El cálculo de intereses es diario simple sobre capital vencido neto de créditos, sin capitalizar intereses previos. Los planes de pago no agregan deuda nueva. La comparación del simulador utiliza un escenario guardado en memoria y las liquidaciones incluyen comparación con el período publicado anterior.

Verificación final: lint sin errores, typecheck y build de producción completados. Vitest aprobó 14 pruebas y PostgreSQL 61 comprobaciones. Playwright se inició con Chrome en el puerto 3497. Su finalización autenticada queda pendiente de la conectividad y ejecución del servidor local, que ya presentaban restricciones en la etapa anterior. No se registran esos recorridos como aprobados.

Las obligaciones del ejemplo se generaron solamente en la base embebida descartable durante las pruebas. En Supabase el presupuesto de referencia conserva DRAFT / UNCONFIRMED y no se publicó una liquidación del piloto.

## Etapa 6 solicitada · Cobranzas · 29 de noviembre de 2026

Estado: módulo de cobranzas incorporado; la activación financiera y el circuito recurrente todavía no están cerrados. No se realizaron cobros ni se publicaron obligaciones del piloto.

### Implementado

- PaymentProvider y adaptador Mercado Pago Checkout Pro con verificación de cuenta argentina, enlaces individuales, pagos parciales y vencimiento de preferencias. Configuración exclusiva de servidor por consorcio; collectors compartidos entre consorcios se rechazan. Cobros reales deshabilitados por defecto.
- Webhook HMAC con control temporal, consulta canónica a la API, validación de cuenta, ARS, importe, referencia y entorno. Aplicación reservada al servidor, bloqueo por consorcio, eventos idempotentes, registro de excepciones y reversiones inmutables. El retorno del checkout no acredita pagos.
- Tablero y portal en /dashboard/cobranzas, filtros por unidad, responsable registrado, período y estados; indicadores de emisión, aplicación, pendiente, vencido, morosidad, rechazos y revisión. Historial y recibos PDF de pagos verificados, incluidos los externos. El dashboard general descuenta las reversiones del importe cobrado.
- Transferencias con instrucciones bancarias existentes, comprobantes privados PDF/PNG/JPG de hasta 5 MB, descarga firmada de 60 segundos con auditoría y ticket, revisión o rechazo por ADMIN con MFA.
- Imputación de pagos manuales anteriores sin duplicar el crédito. Un pago previo sin imputar bloquea otro checkout hasta su conciliación. El resumen autorizado por obligación permite que titular e inquilino vean el importe aplicado sin revelar los datos privados del pagador.
- Solicitud expresa y cancelable de pago automático con importe fijo, límite y condiciones versionadas. Sigue en requested: no se presenta como mandato activo ni programa débitos.
- Sandbox sin efecto en cuenta corriente real y demostración mock explícita sin persistencia financiera. Migraciones instaladas en Supabase y tipos regenerados desde PostgreSQL.

### Verificaciones y errores corregidos

Lint, typecheck y build de producción aprobados. Vitest: 30 pruebas aprobadas. PostgreSQL descartable: 91 comprobaciones aprobadas, incluidos pago aprobado, pendiente, rechazado, parcial, evento duplicado, cuenta/moneda/importe incorrectos, otro consorcio, orden de eventos, cancelación de solicitud, devolución, sandbox, doble cobranza, aislamiento y descarga auditada.

Se corrigieron una referencia SQL ambigua en las sumas y la asignación del estado del proveedor antes de activar su aplicación. Las devoluciones conservan el vencimiento original al restaurar deuda. Se corrigió la consulta del saldo compartido por unidad para evitar mostrar como pendiente un pago efectuado por otra cuenta autorizada.

La consulta al proyecto alojado confirmó cero tablas públicas sin RLS, que authenticated no puede ejecutar collection_verified y que service_role sí puede. El piloto mantiene cero liquidaciones publicadas. El asesor informó la advertencia previa de contraseñas filtradas y un aviso informativo de RLS sin políticas en la tabla privada de tickets: su denegación directa es deliberada y solo las funciones acotadas acceden a ella.

Playwright ejecutó la suite: el primer recorrido autenticado falló al permanecer en acceso y detuvo los demás con max-failures=1. Dos pruebas públicas específicas pasaron: protección de cobranzas/recibos y rechazo de una notificación inventada. El recorrido móvil autenticado y el checkout integral no se registran como aprobados. Hubo un EPERM al limpiar resultados anteriores; se utilizó una carpeta de resultados nueva. El primer build requirió limpiar la caché .next con verificación de ruta; el build final pasó.

### Pendientes para cerrar la etapa

No existen MP_ACCOUNTS_JSON ni SUPABASE_SECRET_KEY en el entorno local. Configurar la cuenta autorizada de cada consorcio y probar el webhook HTTPS en sandbox antes de habilitar producción. Nunca enviar las credenciales por formularios públicos ni almacenarlas en Git.

Completar la confirmación de mandatos con el proveedor, la imputación de cada ciclo, avisos previos, cancelación remota confirmada y reintentos recurrentes antes de activar débitos. La interfaz ofrece enlaces individuales como alternativa y no autoriza cambios variables de importe.

Quedan pendientes descubrimiento programado de webhooks perdidos, conciliación bancaria, integración de doble partida y avisos externos. QR, DEBIN recurrente, SIRO y bancos requieren sus adaptadores y habilitaciones específicas. PAYMENTS.md documenta capacidades, configuración, referencias oficiales y límites actuales. La etapa no se declara completamente terminada mientras esos circuitos requeridos sigan pendientes.

## Revisión de pendientes y etapa 7 · 30 de noviembre de 2026

## Fase 08 · Contabilidad · 30 de noviembre de 2026

Implementado el núcleo transaccional: plan de cuentas, diario/mayor, centavos enteros, asientos balanceados e inmutables para clientes, referencias idempotentes, reversiones y auditoría. Finanzas permite incorporar movimientos de cuenta corriente y proveedores mediante referencias únicas, y exportar sumas y saldos en CSV, XLSX y PDF. Los períodos aprobados bloquean nuevos asientos; cerrar requiere otra administración con MFA y reabrir requiere fundamento. Migración accounting_ledger instalada y tipos regenerados.

Validación: dos pruebas unitarias específicas y 130 comprobaciones PostgreSQL, incluidas idempotencia, rechazo atómico de desbalances, bloqueo de períodos, reversión y aislamiento. Typecheck, lint focalizado y compilación de producción aprobados. El primer build tuvo EPERM en caché; la limpieza verificada de .next permitió completar el build.

Fase aún incompleta: faltan cuentas bancarias y fondos como entidades de tesorería, importación y conciliación persistente de extractos, flujo real/proyectado, reportes patrimoniales y de gestión completos, revisión automática de todas las fuentes antes del cierre, bloqueo de origen de operaciones en períodos cerrados, KPI contables y publicación de rendiciones autorizadas. El helper de matching es preparatorio: no concilia ni modifica datos. La contabilización de origen requiere seleccionar cuentas y confirmación administrativa; no existe sincronización automática ni integración ARCA activa.

Las menciones antiguas a que aún faltaban acceso a Supabase, migraciones de propiedades, tipos y cuentas ficticias quedaron superadas: el proyecto conectado ya tiene las etapas posteriores instaladas; Pellegrini conserva tres cuentas ficticias y un presupuesto sin publicar. Se mantienen las limitaciones reales de pruebas E2E autenticadas de las etapas 4 y 5: el navegador local no puede conectar con el Auth remoto. No se inventaron planos originales ni credenciales de correo/proveedor; tampoco se enviaron mensajes ni se creó una cuenta permanente de administrador sin datos autorizados.

Proveedores, servicios y cuentas por pagar quedaron conectados en `/dashboard/servicios-y-pagos`, con fichas, vencimientos, facturas, documentos privados, cotizaciones y órdenes de trabajo. Los cambios bancarios, facturas sobre el límite y su modificación requieren aprobadores distintos. La factura genera un devengamiento una sola vez; su pago no vuelve a registrar el gasto. El dashboard usa los servicios pendientes, pagos verificados y obligaciones. En la implementación de esta etapa pasaron 121 comprobaciones PostgreSQL descartables y 38 pruebas unitarias. En la revisión se aprobaron lint y TypeScript; no se repitieron build ni pruebas globales.

Pendientes que dependen de configuración o datos externos: configurar SMTP y la clave de servidor para completar la entrega de invitaciones; suministrar el plano de Pellegrini y ejecutar E2E autenticado desde un entorno con salida a Supabase; configurar cuentas Mercado Pago por consorcio y probar sandbox; habilitar proveedor autorizado de pago de servicios antes de ofrecer pago directo o programado; completar mandato recurrente y conciliación/contabilidad bancaria. Esas acciones siguen marcadas o deshabilitadas en la interfaz.

## Fase 09 · Operaciones del edificio · 30 de noviembre de 2026

Implementados inventario de once categorías de activos, datos de ciclo de vida y proveedor, documentos/fotografías privados, vínculo con referencias y marcadores del Libro Digital y QR local con acceso autenticado. Incidencias con seis estados, prioridad, responsable, comentarios, resolución y confirmación del reportante; vistas de tabla, Kanban y calendario mensual responsive. Residentes solo consultan sus reportes; el personal operativo gestiona su consorcio con MFA.

Planes preventivos con procedimiento, checklist, certificado obligatorio configurable, estimación separada del costo real, próxima ejecución, pausa/reactivación y recordatorios internos. Supabase Cron instalado y job horario activo, con ejecuciones/notificaciones idempotentes. Órdenes existentes vinculadas a incidencias, materiales, horas, fechas, fotos antes/después y factura; el vínculo no crea asientos, gastos ni deuda adicional. Los KPI operativos y el portal consultan datos reales. Auditoría con snapshots anteriores/posteriores y descargas mediante tickets de 60 segundos.

Validaciones: 43 pruebas unitarias, 156 comprobaciones PostgreSQL, typecheck, lint focalizado y build aprobados. Dos recorridos Playwright aprobados con Chrome, incluida creación/comentario móvil y aislamiento entre residentes. Se verificó también lectura y asignación por MAINTENANCE con MFA. Se creó un reporte ficticio E2E identificado como prueba en el consorcio demo, sin efectos financieros. Se agregó únicamente qrcode-generator 2.0.4 para generar QR locales. La descarga inicial desde npm dentro del sandbox falló por DNS; la instalación autorizada fuera del sandbox funcionó.

Los avisos son internos. No se ampliaron las integraciones externas ni la fase contable pendiente. Para QR de producción se requiere APP_URL público; certificados y planos deben cargarse y autorizarse por administración. Se mantienen las advertencias previas de Auth; las tablas privadas de tickets de descarga deniegan acceso directo deliberadamente.

## Fase 10 · Comunidad · 30 de noviembre de 2026

Implementados avisos/plantillas segmentados, adjuntos privados, programación por cron, preferencias y lectura; cola exclusiva para Resend, Web Push y WhatsApp con consentimiento y estados reales. Asambleas con padrón de voto independiente de expensas, titularidad y poderes versionados, asistencia, quórum/mayorías exactas, votos únicos, resultados congelados, acta PDF en borrador y seguimiento. Reservas con exclusión transaccional, condiciones versionadas, aprobación/cancelación y débitos/créditos únicos en la cuenta de la unidad. Calendario por categoría y consorcio autorizado; navegación móvil Inicio, Expensas, Documentos, Comunidad y Perfil.

Validación: 45 pruebas unitarias, 202 comprobaciones PostgreSQL, lint focalizado, TypeScript y build aprobados. Playwright aprobó tres recorridos, incluido móvil y cambio de consorcio. Los fixtures de asambleas y reservas se ejecutaron solo en PostgreSQL descartable; no hubo envíos externos. Se reubicó btree_gist en extensions. Un EPERM de caché exigió limpiar únicamente .next antes del build correcto.

Pendientes de activación: credenciales/dominio Resend, VAPID y permisos del navegador, WhatsApp/plantilla y teléfono Auth verificado, clave de servidor y scheduler externo autorizado. COMMUNITY_EXTERNAL_ENABLED permanece deshabilitado por defecto. El cron de publicación interna ya está activo. COMMUNITY.md documenta límites de entrega, poderes, horarios, depósito y cancelación; no se afirma validez jurídica automática ni devolución bancaria de depósitos. Se conservaron los pendientes de fases anteriores.

## Fase 11.1 — avance parcial — 1 de diciembre de 2026
Motor acotado de automatizaciones con reglas desactivadas por defecto, horario/zona explícitos, frecuencia diaria configurable, anticipación, ejecución manual encolada, historial y métricas en Configuración/Automatizaciones. Cron nativo activo cada minuto. Resúmenes internos para administradores sobre facturas pendientes, incidencias y mantenimiento. RLS, MFA para configurar/encolar, autorización revalidada, auditoría, claves únicas, bloqueo global y de filas, lotes limitados, timeout de 20 segundos, tres intentos con backoff y aviso persistente al fallar. Los cambios de configuración quedan auditados. Sin cobros ni envíos externos durante pruebas.
Validación: 218 comprobaciones PostgreSQL descartables; lint focalizado y typecheck. Migración aplicada y tipos regenerados desde Supabase. Concurrencia mediante advisory lock/SKIP LOCKED implementada; aún falta prueba con conexiones independientes. Cron de mantenimiento y comunicaciones conservados.
Pendiente para completar 11.1: adaptadores de eventos y servicios financieros (borradores mensuales, recurrentes, enlaces, intereses, recibos, conciliación y rendiciones), recordatorios individuales y de contratos/pólizas/asambleas/reservas, canales/destinatarios configurables, recuperación manual de fallidos, KPI integrados en Inicio y zona horaria central por consorcio (actualmente explícita por regla). No se declara finalizada la fase. No se ejecutó build ni Playwright en este avance focalizado.

## Fase 11.2 — inteligencia documental — 1 de diciembre de 2026
Integración OpenAI Responses detrás de AIProvider, modelos de texto/visión configurables, salida estructurada Zod, extracción directa PDF y visión para escaneos/imágenes/planos. Límite 5 MB/cinco páginas/30.000 caracteres/3.000 tokens de salida, timeout 45 segundos, sin reintentos externos automáticos. Hash SHA-256 y caché por consorcio/esquema/tipo; reprocesamiento explícito separado. Campos de nueve tipos documentales, nulos para ausentes, advertencias deterministas de CUIT, fechas/importes y sumas exactas en centavos; evidencias del modelo sin confianza calibrada. Formulario de campos con original privado, aprobación/rechazo, borrador documental persistente, auditoría, RLS administrativa/MFA y autorización explícita de envío externo. Consumo/modelo/latencia/costo estimado según tarifas configuradas, costo desconocido si faltan. Migración aplicada y tipos regenerados.
Validación: nueve pruebas unitarias focalizadas, 226 comprobaciones PostgreSQL, typecheck/lint focalizado/build y un recorrido Playwright sin sesión. Pruebas exclusivamente ficticias; no se enviaron documentos a OpenAI. Fallo inicial de caché EPERM resuelto limpiando únicamente .next; prueba PDF detectó Buffer incompatible, corregido con Uint8Array.
Pendientes: configurar modelos/credenciales y tarifas vigentes, prueba real autorizada de visión y formulario autenticado; convertir borradores documentales aprobados a formularios de facturas/proveedores/contratos. La IA admite PDF/PNG/JPG; DOCX/XLSX conservan carga manual. Un proceso interrumpido queda PROCESSING y exige reprocesamiento explícito. No se declaran completadas estas integraciones pendientes. Sin RAG ni embeddings.

## Fase 11.3 — avance parcial — 1 de diciembre de 2026
Vista Finanzas/Inteligencia con filtros de período/proveedor/categoría y contexto de consorcio existente. Facturas nominales (incluidas pendientes, claramente identificadas), variaciones mensuales/interanuales, gráfico histórico, agregados por categoría/proveedor y concentración. Alertas por mediana, media/desviación, z-score e IQR sobre mismo proveedor/categoría/concepto, con umbral porcentual configurable, evidencia del registro y explicación sin atribución causal. Proyecciones interpretables (base, media móvil, tendencia, suavizado y estacional con 24 meses de entrenamiento), selección por MAE en ventana temporal común, RMSE/WAPE y comparación con base. Mínimo nueve meses consecutivos cerrados; no se rellenan ausencias con ceros. Escenario agregado de gastos/cobranza/reserva y antigüedad FIFO por unidad sin mezclar créditos; estimaciones separadas de obligaciones y liquidez. Solo ADMIN/ACCOUNTANT, lecturas con RLS existentes, sin escrituras ni LLM. No se creó infraestructura financiera paralela.
Validaciones: ocho pruebas focalizadas (centavos, anomalías, escenarios, regresión, ausencia de fuga temporal, comparación con base, meses faltantes y deuda por unidad), TypeScript, lint focalizado y build aprobados. Prueba Playwright de acceso sin sesión añadida. No se ejecutó auditoría global.
Pendientes reales de 11.3: SQL agregado/caché, IPC oficial versionado, ingresos/egresos y morosidad históricos completos, presupuesto vs ejecución, costos por superficie/unidad, evolución de reserva/liquidez conciliada, métricas de calidad/plazos y presupuestos equivalentes de proveedores, duplicados potenciales, escenarios por unidad y tarifas diferenciadas, backtesting y permisos con datos autenticados. Las dependencias contables incompletas de fase 8 permanecen señaladas. Esta fase no está finalizada.

## Fase 11.4 — infraestructura RAG — 1 de diciembre de 2026
Base de conocimiento explícita por consorcio, selección ADMIN/MFA, clasificación, cola con token/lease y publicación transaccional, fragmentación configurable conservando bloques y referencias, hashes y reutilización de embeddings por consorcio/modelo. pgvector 1536 instalado y migraciones aplicadas, tipos regenerados. Búsqueda exacta coseno y FTS español con RLS antes del ranking, umbral/top-k/filtro documental, presupuesto de contexto y deduplicación. Fuente privada consultable con ruta segura original. Revocaciones inmediatas, nueva versión STALE, retiro y reindexación explícitos. Panel de fuentes/historial/consumo y buscador; sin chatbot. Worker autenticado preparado en scheduler Vercel, desactivado por defecto.
Validación: siete pruebas unitarias, ocho aserciones PostgreSQL/pgvector con rollback, TypeScript, lint focalizado y build. Recorrido Playwright comprobó sesión y worker privado. No se enviaron documentos ni consultas reales a OpenAI. Fixtures SQL corrigieron id de versión y conversión vectorial de prueba. PGlite no incorpora pgvector; el harness excluye explícitamente las tres migraciones RAG y estas se verificaron en PostgreSQL real.
Activación pendiente: modelos/credenciales de servidor, despliegue del scheduler y evaluación semántica con embeddings reales/corpus autorizado. Scans/planos usan evidencia previamente aprobada, no transcripción completa; se conservan límites de extracción de 11.2. KNOWLEDGE.md documenta privilegios del worker, retención, dimensiones, reindexación y límites de la evaluación sintética. Búsqueda híbrida/reranking condicionados a evidencia de mejora; no incorporados.

## Fase 11.5 — Copilot — 1 de diciembre de 2026
Chat en dashboard/panel lateral y página completa, historial privado por usuario/consorcio/rol, nuevas conversaciones, cancelación, referencias, tablas/gráfico de series deterministas y vista editable de borradores con copia al módulo de alta/aprobación. OpenAI Responses con tool calling/Structured Outputs, herramientas tipadas de finanzas/documentos/operaciones, sin SQL arbitrario ni escrituras financieras. Lecturas con sesión/RLS y alcance revalidado, consentimiento explícito, límites de contexto/pasos/herramientas/tokens/tiempo, reutilización en solicitud, consumo/latencia/costo estimado y estados de error/cancelación. Historial con procedencia de todos los documentos usados: revocaciones y cambios de rol impiden su lectura. Sugerencias deterministas sobre incidencias, vencimientos documentales y facturas sin llamadas periódicas al modelo. Migración aplicada y tipos regenerados.
Validación: diez pruebas unitarias focalizadas (incluidas suma/simulación exactas, uso tipado, referencias, prompt injection, API y límites), 232 comprobaciones PostgreSQL con seis nuevas de privacidad/rol/tenant/revocación. TypeScript y build aprobados. Playwright verificó sesión y rechazo de otro origen; el runner requirió cierre manual después de la aserción. Un EPERM de caché se corrigió limpiando únicamente .next. Lint detectó reloj durante render y se trasladó al límite de contexto de servidor.
Pendientes reales: configurar/activar COPILOT_MODEL y credenciales, evaluación con modelo real y corpus autorizado; no hubo llamadas externas reales. Streaming de tokens, prellenado transaccional/aprobación directa de borradores, calendario unificado en herramienta y cobertura financiera avanzada (anomalías completas, fondos reales, liquidez conciliada) pendientes; dependen parcialmente de fases 8/11.3. Historial limitado a últimas 50 intervenciones, contexto a seis; datos operativos son muestras limitadas. COPILOT.md documenta estos límites y la estimación de costo solo del chat, con tokens de embeddings separados. No se declara resuelto lo pendiente de subfases anteriores.

### Continuación 11.5 — 2 de diciembre de 2026
Añadida herramienta tipada de calendario: eventos comunitarios, asambleas y reservas con RLS, límites explícitos y referencia al calendario existente. No expone disponibilidad privada ajena ni simula un calendario completo. Diez pruebas unitarias aprobadas; comprobaciones TypeScript y lint focalizadas. Continúan pendientes streaming/prellenado de borradores y capacidades financieras ausentes de fases anteriores. La evaluación real requiere configurar proveedor/modelos y autorización del corpus; no se enviaron datos externos.

## Fase 11.6 — avance parcial — 2 de diciembre de 2026
Transporte gobernado compartido por extracción/Copilot/embeddings, deshabilitado globalmente por defecto, configuración validada de timeout/cap de salida, políticas y feature flags por consorcio. Reservas transaccionales con advisory lock, cuota mensual, presupuesto de capacidad, rate limit por usuario y concurrencia; llamadas inciertas conservan reserva. Registro sin prompts/documentos: organización/tenant/usuario/feature/modelo/traza/tokens cacheados/latencia/código de transporte. Panel ADMIN de políticas y últimas 100 operaciones, sin secretos ni métricas de ahorro inventadas. Fallos de embeddings degradan a FTS autorizado. Migración aplicada y tipos regenerados.
Validación conjunta focalizada: 37 pruebas unitarias relacionadas y 240 comprobaciones PostgreSQL aprobadas; TypeScript y lint focalizado. Prueba E2E de acceso al panel añadida. Build requirió limpiar únicamente .next por EPERM. Sin credenciales/modelos configurados ni envíos reales. Tests de proveedores simulan transporte; controles reales de gobernanza se verifican separadamente. No se habilitaron políticas reales.
Pendientes: presupuestos compartidos por organización/funcionalidad, pruebas concurrentes con conexiones independientes, cuotas blandas/alertas/circuit breaker, derechos comerciales por plan/entorno, UI de configuración organizacional, enrutamiento/escalamiento medido, retención/purga y dashboard mensual agregado/evaluaciones persistidas. Reservas de capacidad no equivalen a precio estimado del modelo ni a límite garantizado de factura externa. AI_GOVERNANCE.md documenta controles, activación y revisión jurídica especializada pendiente. No se declara finalizada la fase 11.6 ni se realizó auditoría global de producción.
Despliegue Vercel Hobby: cron externos cada quince minutos retirados de vercel.json por incompatibilidad del plan. Endpoints conservados; requieren scheduler externo autorizado. Cron SQL nativos de Supabase no cambian.

## Fase 12 · SaaS y preparación de producción · 2 de diciembre de 2026

Catálogo de planes configurable (Starter/Professional/Enterprise), precios ARS/periodicidad opcionales, prueba inicial, solicitudes de cambio/cancelación separadas de fondos del consorcio, límites y gates servidor/PostgreSQL. Métricas agregadas/auditadas sin PII, onboarding reanudable, landing honesta y PWA sin caché sensible. Añadidos borradores legales no vigentes, CI y guías de seguridad, despliegue y API. Cinco migraciones SaaS aplicadas en Supabase; tipos regenerados. Verificación SQL del proyecto confirma RLS habilitado en ocho tablas SaaS/cobranza. El advisor ya no reporta advertencias RLS initplan ni políticas duplicadas del catálogo.

Validación de release: lint (0 errores, una advertencia no relacionada de `verify-accounting.mjs`), typecheck, 85 pruebas unitarias, 252 comprobaciones PostgreSQL y build aprobados. E2E: 14 pasaron y 1 se omitió; nueve recorridos ADMIN/OWNER/TENANT no pudieron iniciar sesión con las cuentas configuradas en `.env.pellegrini-demo.local` y fallaron antes de navegar. El décimo fallo fue el selector de un texto anterior de landing; se actualizó, pero queda repetir esa prueba. Las pruebas nuevas de landing/legal y manifest/offline sí pasaron. `npm audit` no pudo acceder a registry.npmjs.org por DNS restringido; CI incluye el chequeo en runner con red.

El advisor aún muestra defensa de contraseñas filtradas deshabilitada, tres RPC SECURITY DEFINER intencionales ya descritos, 129 FKs sin índice y 77 índices sin uso observado; no se amplió la revisión a tablas ajenas. Producción no está certificada: faltan activar Auth seguro, verificar entornos/respaldos/restauración y alertas, revisión jurídica/fiscal, tarifas y facturación SaaS e integraciones autorizadas. Persisten pendientes de fases 8 y 11.1–11.6 registrados arriba.

## Reconciliación de historial Supabase · 11 de diciembre de 2026

Se alinearon los cinco prefijos de migraciones SaaS con los timestamps remotos. Las 40 versiones/nombres locales coinciden con las 40 entradas remotas según Supabase MCP; los cinco SQL no cambiaron y no se ejecutó DDL. Supabase CLI 3.6.0 confirma que compara timestamps, pero el listado remoto falla por IPv6 no disponible; requiere conexión pooler IPv4. La comprobación remota se completó con el historial oficial del proyecto.
- Acceso: habilitado signup en Supabase alojado; Site URL y callback de Vercel corregidos (antes localhost). Rediseño responsive de acceso. Entrega de correo y registro completo pendientes de prueba con email autorizado.

- Acceso rediseñado: formularios separados, Magic Link retirado, recuperación y reenvío de confirmación, errores claros y sesión verificada. Se admiten contraseñas existentes sin imponer el mínimo de registro. Pruebas focalizadas: 7/7; lint y typecheck aprobados. Build aprobado en carpeta temporal por bloqueo EPERM de .next. Entrega real de correo y acceso con credenciales del usuario aún requieren verificación.

- Cuenta simplificada: perfil y espacio de trabajo primero; contraseña y MFA en secciones desplegables. Eliminados formulario de invitación administrativa y pedido de UUID de la cuenta personal; las invitaciones reales pendientes se aceptan con un botón. Se preserva la invitación contextual desde residentes y RLS.

- Bloqueo de ingreso identificado en producción: sesión válida, cuenta del solicitante sin membresía. Nueva entrada /entrar selecciona automáticamente un único consorcio autorizado o conserva selección válida; no concede permisos. 11 pruebas focalizadas aprobadas. Asignación ADMIN al piloto pendiente de autorización explícita tras rechazo de revisión automática.

- Fase 1 del piloto. Demo ficticia en los 16 módulos y nueva portada pública. Evidencia y pendientes en ESTADO.md y PENDIENTES.md.

- Fase 2 del piloto en validación. Conciliación CSV persistente y rendición preliminar implementadas localmente. Estado detallado y validaciones en ESTADO.md.

- Rendiciones de Fase 2 completadas localmente con aprobación, publicación, instantáneas, exportación y permisos. 104 pruebas unitarias, 279 controles PostgreSQL y build aprobados. Staging diferido por indicación del usuario. Ver ESTADO.md.

- Fase 3. Portal residente móvil integrado y reporte con foto privada en dos etapas. Resultados locales y límites de aceptación registrados en ESTADO.md.

## Fase 4 · Reportes (primer módulo)
Informes del libro diario con filtros de período de hasta 60 meses, sumas y saldos, resultados mensuales y exportación privada CSV/XLSX/PDF. Solo ADMIN/ACCOUNTANT con función de plan habilitada; membresía verificada, RLS, centavos exactos y exportación de planillas protegida contra fórmulas. 113 pruebas unitarias, 279 comprobaciones PostgreSQL/RLS, ESLint sin errores (una advertencia previa), TypeScript y build aprobados. Playwright quedó incompleto por falta de Chromium y bloqueo del runner/limpieza de OneDrive; se corrigió un selector ambiguo y la aceptación E2E queda pendiente. Implementación local sin despliegue ni staging. El siguiente módulo es Proveedores.

## Correccion de acceso por perfil - 17/12/2026
Pantalla de inicio explicita con perfiles Administrador, Propietario, Inquilino y Colaborador. Las sesiones existentes muestran solo perfiles autorizados y ofrecen cambiar de cuenta localmente. La seleccion se verifica en autenticacion, continuacion, entrada y seleccion de consorcio. Se admite el alta de consorcio para administradores de organizacion y la ruta protegida de plataforma. El dashboard filtra navegacion segun el rol real. Pruebas focalizadas 25/25, typecheck y ESLint focalizado aprobados. E2E alojado no ejecutado. Commit 914be31 subido a GitHub main. Despliegue Vercel no verificado.

Rediseño público y recorridos de ingreso verificados en Chrome local. Ver ESTADO.md.

Simplificación del panel y navegación. Vencimientos documentales históricos corregidos. Validaciones en ESTADO.md.

Selector de consorcio rediseñado con navegación por perfil y validación de membresía y vigencia. Evidencia en ESTADO.md.
Inicio administrativo y menú simplificados. Validaciones en ESTADO.md.
