# Arquitectura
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
