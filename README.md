# ConserjerIA

Comunidad está disponible en `/dashboard/comunidad`: avisos segmentados y programados, consentimientos, asambleas con votaciones auditables, espacios y reservas, y calendario central. Ver [configuración de canales y reglas](COMMUNITY.md). Los envíos externos están deshabilitados por defecto y requieren credenciales autorizadas.
Administración inteligente de edificios. Primera etapa de la plataforma SaaS para Mendoza, Argentina.

## Ejecutar
Usar Node.js 24 y npm. Desde la carpeta del proyecto:
```sh
npm ci
npm run dev
```
Abrir http://localhost:3000. La landing vive en `/`, el recorrido sin datos en `/vista-previa` y la entrada protegida en `/dashboard`. La vista previa funciona sin cuentas ni variables. Para configurar la verificación de sesión copiar .env.example a .env.local y completar los dos campos públicos de Supabase.

## Verificar
```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run e2e
```
Playwright inicia el servidor de producción en el puerto 3485. Para usar Edge instalado, definir PLAYWRIGHT_CHANNEL=msedge en el entorno.

## Guías
Consultar [arquitectura](ARCHITECTURE.md), [etapas](PLAN.md), [reglas de desarrollo](AGENTS.md), [avance](PROGRESS.md), [seguridad](SECURITY.md), [despliegue](DEPLOYMENT.md), [API](docs/API.md) y [revisión legal pendiente](docs/LEGAL_REVIEW.md). Los recursos de marca viven en public/brand. Las versiones exactas están en package.json y package-lock.json.

La plataforma SaaS tiene precios y facturación comercial pendientes de configurar; no se publican tarifas inventadas ni se usa el dinero de los consorcios para facturar el servicio. Ver `SECURITY.md` y `DEPLOYMENT.md` para los bloqueos que deben resolverse antes de producción.

## Referencias oficiales
[Instalación de Next.js](https://nextjs.org/docs/app/getting-started/installation) · [shadcn/ui con Next.js](https://ui.shadcn.com/docs/installation/next) · [RLS en Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Etapa 2
Autenticación por contraseña, magic link, recuperación y verificación de email, invitaciones, perfil, cierre global de sesiones, TOTP y selección de organización/consorcio. La renovación de cookies ocurre en src/proxy.ts. Las páginas privadas verifican usuario y membresía en servidor. El acceso sin configuración muestra el formulario y devuelve un mensaje al intentar ingresar.

Consultar [modelo completo](DATABASE.md) y [preparación local](supabase/README.md). Ejecutar npm run test:db para verificar la migración sin sobrescribir los tipos oficiales. El envío de invitaciones requiere SUPABASE_SECRET_KEY exclusivamente en servidor y APP_URL configurada. Las plantillas Auth deben usar el endpoint /auth/confirm documentado en la guía local.

## Administración de propiedades

En el panel privado, Consorcios permite administrar edificios, bloques y pisos. Unidades ofrece filtros, fichas, coeficientes, ocupación y grupos de cobranza. Residentes reúne los datos personales, historiales, contratos y responsabilidades. Activá MFA en Tu cuenta para guardar cambios.

Para importar, abrí Unidades o Residentes y elegí Importar. El archivo puede ser CSV, XLS o XLSX. Usá encabezados en la primera fila, asigná cada columna a un campo y corregí las filas marcadas antes de confirmar. Cada lote de unidades se asigna a un piso. El máximo es de 500 filas. Se conservan como texto los identificadores con ceros iniciales cuando la planilla los guarda o muestra así.

El seed de referencia está en supabase/seeds/pellegrini.sql. Las pruebas de navegador autenticadas se habilitan con .env.pellegrini-demo.local y las variables PELLEGRINI_ADMIN_EMAIL, PELLEGRINI_ADMIN_PASSWORD y sus equivalentes OWNER y TENANT. Guardá esas credenciales fuera de Git.

## Dashboard y Libro Digital del Edificio

Al entrar al panel, propietarios e inquilinos reciben el portal móvil con su unidad y documentos compartidos. Administración recibe el tablero con filtros de consorcio, período, categoría documental y tipo de actividad. El contacto de administración se carga en la ficha del consorcio.

Documentación abre /dashboard/libro. Creá la ficha documental y cargá el original o una nueva versión por selección o arrastre. Los formatos admitidos son PDF, PNG, JPG, DOCX y XLSX, hasta 10 MB. Las versiones anteriores se conservan. Podés asignar carpeta, categoría, etiquetas, vencimiento, unidad y proveedor o activo de referencia.

Para compartir un documento, otorgá acceso explícito a una cuenta residente. Si tiene una unidad asociada, esa cuenta debe conservar acceso vigente a la unidad. Los administradores necesitan MFA para modificar documentos y permisos.

Los planos arquitectónicos y de mensura ofrecen zoom, rotación, desplazamiento, páginas y marcadores. Elegí Agregar marcador y ubicá el punto sobre el original. La planta se identifica con una etiqueta del marcador. Los marcadores se conservan por versión y se cargan manualmente desde información comprobada.

Pellegrini 802 tiene preparadas las fichas privadas Plano original de mensura y Presupuesto de referencia. Los archivos originales todavía deben suministrarse mediante el gestor. Las claves y documentos privados se mantienen fuera de Git.

Para evitar la caché bloqueada de Vitest en Windows podés ejecutar npm test -- --no-fsModuleCache. Playwright permite PLAYWRIGHT_CHANNEL y PLAYWRIGHT_PORT para elegir navegador y puerto.

## Expensas y presupuestos

Abrí Expensas desde el panel. Administración con MFA puede crear categorías y presupuestos, cargar sus conceptos, simular reglas, guardar escenarios y crear liquidaciones. La base de reparto puede ser coeficiente, superficie total, partes iguales, consumo o ponderaciones personalizadas. Las exclusiones necesitan fundamento. Para un gasto individual, elegí ponderación personalizada y una sola unidad con peso positivo.

Confirmá si cada importe es mensual o total del período antes de calcular. El botón de simulación del importe completo permite revisar Pellegrini sin confirmar ni emitir deuda. Una liquidación pasa por borrador, revisión y aprobación antes de publicarse. La cuenta corriente es de la unidad y conserva débitos, créditos y pagos manuales con sus fundamentos.

Los avisos de publicación ya se muestran en el portal. La conciliación bancaria y la entrega externa de avisos siguen pendientes.

## Cobranzas

Abrí `/dashboard/cobranzas` para consultar obligaciones, pagos parciales, enlaces individuales, comprobantes privados y solicitudes de pago automático. Administración con MFA puede verificar cobros externos e imputar pagos previos sin volver a acreditarlos. La cuenta corriente se mantiene por unidad.

Checkout Pro requiere configurar la cuenta propia de cada consorcio exclusivamente en el servidor. Los cobros reales están deshabilitados por defecto. El sandbox y el proveedor mock no cancelan deuda real. Consultá [configuración y límites](PAYMENTS.md) antes de habilitar una cuenta. La recurrencia permanece en solicitud: no hay débitos programados hasta completar su circuito específico.

Proveedores, servicios, facturas y vencimientos están en `/dashboard/servicios-y-pagos`. Las facturas aprobadas requieren una aprobación, o dos por encima del límite configurado. El pago se registra tras verificar el canal externo y su comprobante. El pago directo y programado se muestran como pendientes de un proveedor con API autorizada; la API de cobranzas de Mercado Pago no se usa para pagar servicios.

## Operaciones del edificio

`/dashboard/mantenimiento` reúne incidencias, activos, planes preventivos y trabajos. Residentes reportan y consultan sus propias incidencias desde móvil, agregan imágenes/comentarios y confirman la resolución. ADMIN y MAINTENANCE gestionan estados y responsables con MFA. Los certificados privados deben compartirse explícitamente con el personal que los necesita mediante el Libro Digital.

ADMIN registra activos o completa referencias existentes del Libro. Los marcadores de planos enlazan con esa misma ficha; el QR se descarga localmente como SVG y requiere sesión y consorcio autorizado al abrirse. Configurá APP_URL con la dirección pública de despliegue antes de imprimir QR definitivos.

Los planes preventivos generan ejecuciones y recordatorios internos cada hora mediante Supabase Cron. Completá todos los controles y, si corresponde, adjuntá un certificado del activo para avanzar la próxima revisión. Las órdenes y presupuestos se administran en Proveedores y se vinculan a incidencias; su factura permanece en cuentas por pagar, conservando el circuito financiero existente sin nuevos cargos por el vínculo. Los avisos de esta fase son internos; no se envían emails, WhatsApp ni notificaciones push.
