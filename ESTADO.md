# Fase 0 · Diagnóstico para el piloto

Revisión dirigida del catálogo, rutas, componentes, migraciones y pruebas. El catálogo tiene 16 módulos además de Inicio. “Implementado” indica que existe un flujo en el repositorio. La aceptación con usuarios y datos de un entorno de pruebas queda por verificar.

| Módulo | Estado y brecha para el piloto |
| --- | --- |
| Consorcios | Gestión y selección implementadas. Probar alta guiada y acceso de cuentas nuevas con membresía autorizada. |
| Unidades | Fichas, coeficientes e importación. Probar errores de mapeo, duplicados y navegación móvil. |
| Residentes | Fichas y vínculos con unidades. Verificar invitaciones por correo y visibilidad por relación. |
| Expensas | Presupuesto, simulación y liquidación. Falta validar el recorrido completo con PDF, envío y ajustes auditados. |
| Cobranzas | Portal, comprobantes, recibos e integración. Probar pagos parciales, rechazos y devoluciones en sandbox antes de habilitar cobros. |
| Servicios y pagos | Facturas y registro externo. Verificar aprobaciones, conciliación y estados sin proveedor directo. |
| Finanzas | Contabilidad y conciliación implementadas. Validar importación, cierre y rendición con datos de prueba. |
| Proveedores | Acceso redirigido a Servicios y pagos. Revisar descubrimiento y verificar la gestión de datos bancarios. |
| Documentación | Libro Digital, versiones y visor. Probar permisos y enlaces firmados con archivos sintéticos. |
| Mantenimiento | Activos, incidencias y órdenes. Validar evidencia fotográfica y seguimiento desde móvil. |
| Asambleas | Ruta de Comunidad. Probar quórum, coeficientes de voto y permisos antes de aceptar resultados. |
| Reservas | Ruta de Comunidad. Probar calendario y conflictos para dos usuarios simultáneos. |
| Comunicaciones | Avisos internos y despacho externo condicionado a configuración. Verificar estados reales de entrega y consentimientos. |
| Inteligencia artificial | Herramientas documentales, Copilot y conocimiento. El interruptor global opta por habilitación explícita. Verificar límites y revisión humana antes de activar. |
| Reportes | Informes contables básicos del libro diario completados localmente en Fase 4. Rendiciones e inteligencia financiera reutilizan sus rutas existentes. |
| Configuración | Ajustes y automatizaciones. Verificar funciones por rol y plan, y estado de tareas programadas. |

Inicio ya separa vistas administrativa y residente. Mantiene indicadores financieros pendientes y combina consultas de varias áreas. La demo muestra el piloto por nombre y deja los 16 módulos en una plantilla vacía. El FAQ contradice el texto de registro de la portada. Los layouts revisados de demo y dashboard carecen de metadatos locales de noindex y la raíz tiene un título común sin imagen OG.

La navegación móvil privada ya ofrece cinco destinos. Hay pruebas a 375 px y tablas con desplazamiento horizontal en Propiedades. Queda por comprobar teclado, regreso del foco en diálogos, contraste, ampliación, anuncio de errores y flujo móvil con sesión. Solo se encontró un loading segmentado y ningún error.tsx en el árbol de rutas. Para rendimiento, medir primero navegación y consultas del dashboard con datos representativos. El repositorio compartido de propiedades lee todas las filas en lotes de 250 y selecciona todas las columnas. Priorizar paginación visible y proyecciones en pantallas con más datos. El build generó archivos de JavaScript de hasta 480 kB sin comprimir. Falta medir cuánto descarga cada ruta y separar cargas pesadas solo donde se confirme el costo. No se midieron Core Web Vitals.

## Prioridades por impacto y esfuerzo

| Paso | Impacto | Esfuerzo | Trabajo |
| --- | --- | --- | --- |
| 1 | Crítico | Medio | Centralizar credenciales ficticias y poner a punto Playwright para el ingreso directo actual. Probar ADMIN, OWNER y TENANT con dos consorcios en PostgreSQL real de staging, incluyendo Storage y la base de conocimiento. |
| 2 | Alto | Medio | Completar demo ficticia, anonimización, registro, contacto y metadatos. Etiquetar honorarios y reemplazar o justificar el concepto fuera del período de muestra. |
| 3 | Crítico | Alto | Ensayar un ciclo completo de expensas y rendición con pagos de prueba, importación bancaria y correcciones auditadas. El caso monetario solicitado ya tiene cobertura exacta en pruebas unitarias. |
| 4 | Alto | Medio | Validar experiencia móvil de residentes, permisos de comprobantes y estados de carga y error. |
| 5 | Alto | Medio | Incorporar un ensayo de restauración y alertas de correo, tareas y pagos en staging. Medir tiempo de respuesta antes de optimizar. |
| 6 | Medio | Medio | Activar Reportes con las exportaciones existentes y cerrar brechas por módulo. |
| 7 | Medio | Medio | Habilitar IA únicamente tras validar evidencia, cuotas, revisión humana y aislamiento. |

## Evidencia del cierre

- Vitest. 96 de 96 en 21 archivos. TypeScript aprobado. ESLint sin errores, con una advertencia por argumento sin uso en verify-accounting.mjs.
- Base local. 252 comprobaciones aprobadas en PGlite, incluyendo aislamiento y operaciones rechazadas. La suite excluye las migraciones de conocimiento que requieren PostgreSQL con pgvector. Falta ejecutar esa cobertura en staging.
- Build aprobado con carpeta temporal. La carpeta .next de OneDrive devuelve EPERM al intentar eliminar un subdirectorio. El fallo de la carpeta habitual queda como problema de reproducibilidad local.
- Playwright. Se detectaron 25 casos. Chromium no estaba instalado y el intento con Chrome no llegó a iniciar el servidor temporal. El caso móvil todavía referencia el texto anterior del enlace a la demo y varios casos privados esperan el selector incluso con un único consorcio. Queda pendiente la validación de navegador con cuentas ficticias en un entorno aislado.

## Fase 1 · Demo y sitio público

- Demo estática de solo lectura con el Consorcio Jacarandá y 16 módulos con datos ficticios. Inicio muestra recaudación, mora, vencimiento e incidencias. La muestra usa un mes y honorarios del 18%. El caso exacto de expensas permanece en su prueba privada.
- La portada explica problemas concretos, incluye capturas del build, unifica el registro y ofrece una solicitud de demo. El formulario prepara un correo para enviar cuando existe un destinatario configurado y permite copiar el borrador en caso contrario. No almacena los datos.
- Títulos de las páginas principales, imagen Open Graph, noindex de demo y cabecera de exclusión para las rutas privadas. Los avisos legales conservan la marca de borrador.
- Verificación de cierre. Build con TypeScript aprobado en carpeta temporal, 98 pruebas unitarias, 252 comprobaciones locales de seguridad y lint sin errores, con la advertencia previa de contabilidad. Chrome verificó el contenido compilado de las 16 rutas, ancho móvil y flujo del formulario. Se comprobó el noindex en los encabezados compilados. Suite Playwright integrada pendiente porque el servidor local no respondió dentro del entorno de ejecución.

## Fase 2 · Implementación local completada

- Se reutilizan gastos ordinarios y extraordinarios, reserva, prorrateo exacto, aprobación de expensas, instantánea publicada, mora, comprobantes y PDF. El caso de 613.206,00 y los seis resultados exigidos pasan en finance.test.ts.
- La conciliación CSV tiene vista previa, cuenta de origen, referencias, fechas e importes exactos. Permite asociar pagos existentes y conserva pendientes. RLS, MFA, plan, bloqueo transaccional, deduplicación, inmutabilidad y auditoría protegen la importación.
- La rendición tiene versiones y estados DRAFT, APPROVED y PUBLISHED. Preparar guarda un resumen agregado de cuenta corriente y asientos. Aprobar y publicar exigen ADMIN, MFA y plan habilitado. Un cambio posterior en los datos exige crear otra revisión. Se conservan fundamento, autor, fechas y auditoría.
- La publicación genera avisos internos deduplicados. Propietarios y consejo autorizados consultan las versiones publicadas y descargan PDF o CSV de la misma instantánea. Los borradores quedan restringidos. Los datos por residente se excluyen del resumen publicado.
- Cierre local del 17/12/2026. 104 pruebas unitarias y 279 comprobaciones PostgreSQL aprobadas, incluyendo aislamiento, permisos, reintentos, CSV seguro, exactitud, rechazo sin modificar datos y rendiciones inmutables. TypeScript y build aprobados. Lint sin errores, con la advertencia previa de verify-accounting.mjs.
- Staging omitido por indicación explícita del usuario. Se consultaron proyectos y ramas. Existe solo el proyecto ConserjerIA de producción, sin ramas. Supabase rechazó crear staging porque requiere plan Pro. No se verificaron credenciales, Storage, correo ni el recorrido autenticado completo en un entorno alojado.
- Las migraciones 20261217193754_pilot_bank_reconciliation.sql y 20261217221106_pilot_published_statements.sql están preparadas localmente. Falta aplicarlas en un entorno autorizado y regenerar los tipos PostgreSQL de ese entorno. Los adaptadores de las nuevas consultas validan las respuestas con Zod mientras tanto.
- Los cambios de esta fase y de la fase 1 siguen en el árbol local. Esta implementación aún no fue desplegada.

## Fase 3 · Portal del residente móvil

- Inicio propio para OWNER y TENANT, con saldo por unidad, deudas y saldos a favor separados, próximo vencimiento pendiente, comprobantes propios, avisos autorizados, próximas reservas e incidencias del reportante.
- Acciones directas a pagar o cargar comprobante, revisar recibos, abrir documentación, reservar espacios y reportar incidencias. Se reutilizan los servicios y políticas de cada módulo.
- Reporte móvil en dos etapas. Primero se crea la incidencia, luego se adjunta PNG o JPG a Storage privado mediante el servicio existente. Si falla la foto, se conserva la incidencia para continuar. La evolución y confirmación de resolución se consultan desde su ficha.
- Se agregan estados de carga del dashboard, error con reintento y fallos por sección. Se conserva la navegación inferior Inicio, Expensas, Documentos, Comunidad y Perfil.
- Validación local de cierre. 109 pruebas unitarias y 279 comprobaciones PostgreSQL aprobadas. Se cubren privacidad de fotos, incidencias ajenas, aislamiento de cuenta corriente y exactitud del saldo. TypeScript y build aprobados. Lint sin errores con una advertencia previa.
- La prueba completa en un celular con sesión, cámara y Storage alojado sigue diferida junto con staging por la decisión anterior del usuario. No se ejecutaron pagos reales. Implementación local aún sin desplegar.

## Fase 4 · Reportes (primer módulo)

- Reemplazada la ruta privada pendiente por informes del libro diario del consorcio seleccionado. Filtros mensuales de hasta 60 meses, con sumas y saldos por cuenta, ingresos y egresos netos, resultado y evolución mensual.
- Lecturas limitadas al período y al consorcio de la membresía verificada. RLS existente protege cuentas y asientos. La interfaz y las exportaciones requieren ADMIN o ACCOUNTANT y la función Professional habilitada. Descargas disponibles en CSV, XLSX y PDF, privadas y sin caché; CSV/XLSX neutralizan fórmulas.
- Los importes se calculan en centavos enteros. El informe representa movimientos contabilizados, no sustituye el registro de facturas, el flujo de caja conciliado ni los comprobantes fiscales.
- Validación local previa a publicación: 113 pruebas unitarias, 279 comprobaciones PostgreSQL/RLS, ESLint sin errores (una advertencia previa en verify-accounting.mjs), TypeScript y build aprobados. Playwright no se completó: faltaba Chromium y los intentos con Chrome quedaron bloqueados en el runner/limpieza de OneDrive. Se corrigió un selector ambiguo del test móvil; la aceptación E2E sigue pendiente.
- Fase 4 sigue en curso. Próximo módulo pendiente con brecha de producto identificada: gestión de proveedores; acceso actual deriva a Servicios y pagos. No desplegado ni validado en staging, conforme a la decisión previa.

## Acceso por perfil - 17/12/2026
- /acceso ya no redirige una sesion valida de forma automatica. La persona elige Administrador, Propietario, Inquilino o Colaborador. Si ya hay sesion, solo aparecen perfiles respaldados por membresias verificadas.
- authenticate, continueWithProfile, /entrar y /seleccionar validan nuevamente el rol en servidor. Administradores de organizacion y plataforma conservan su ruta autorizada. La seleccion nunca concede permisos.
- El menu del dashboard se adapta al rol real de la membresia. Pruebas focalizadas: 25 aprobadas. TypeScript y ESLint focalizado aprobados. Commit 914be31 subido a GitHub main. Despliegue Vercel y prueba alojada no verificados.

## Navegación pública
Portada, acceso, recuperación, demo y legales conectados. Chrome local a 390 y 1366 px, 23 pruebas de acceso, TypeScript y lint focalizado aprobados. Sin cambios al panel privado.

## Navegación y panel
Selector único en la cabecera, filtros restablecibles, vencimientos históricos y pendientes agrupados. Menú móvil de gestión y búsqueda con Enter. 13 pruebas focalizadas, TypeScript, lint y demo local en Chrome a 375 y 1366 px aprobados. Panel autenticado sin prueba alojada.

## Selector de consorcio
- Se reemplazaron los formularios por organización por una lista accesible de consorcios, con estados de carga, error y cuenta sin acceso.
- El servidor revalida perfil, membresía y vigencia antes de cambiar el consorcio. Se conserva el acceso al calendario y el alta autorizada.
- Build, TypeScript, ESLint focalizado y 33 pruebas aprobados. Verificación autenticada en Vercel pendiente.

## Inicio administrativo
Resumen mensual, tres tareas frecuentes y detalles desplegables. Menú reducido con catálogo completo y búsqueda. 41 pruebas, TypeScript y lint focalizado aprobados. Chrome local a 375 y 1366 px verificó navegación de demo y redirección sin sesión. Falta el recorrido autenticado.
