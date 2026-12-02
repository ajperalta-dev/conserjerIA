# Inteligencia documental

Desde Libro Digital → versión → Procesar con IA. Solo ADMIN con MFA puede enviar, revisar y aprobar. La autorización del envío se exige por solicitud. La carga manual permanece disponible sin credenciales.

Configurar OPENAI_API_KEY y DOCUMENT_AI_TEXT_MODEL / DOCUMENT_AI_VISION_MODEL en el servidor. Seleccionar modelos vigentes con Responses y Structured Outputs; el de visión debe admitir imágenes y PDF. No hay modelo predeterminado ni escalamiento automático costoso. Tarifas por millón separadas para texto y visión en .env.example; deben corresponder al modelo configurado. Costos son estimaciones, no facturación real.

PDF con texto usa extracción local; escaneos, PNG/JPG y planos usan visión del proveedor. Hasta cinco páginas, 5 MB y 30.000 caracteres. Para documentos extensos se carga una versión independiente con páginas pertinentes; revisar datos personales antes de autorizar envío. DOCX/XLSX requieren carga manual por ahora. No se crean archivos persistentes en OpenAI; Responses usa store:false.

Caché por SHA-256, consorcio y esquema v1/tipo; las versiones duplicadas redirigen al historial existente. Reprocesar genera una nueva extracción auditada. No se reintentan automáticamente llamadas inciertas; los procesos interrumpidos requieren revisión y reprocesamiento explícito. La aprobación guarda un borrador documental editable antes de confirmar, sin crear obligaciones. Conversión a facturas/proveedores/contratos todavía pendiente.

Advertencias matemáticas y de formato son comprobaciones del código. Páginas y fragmentos son evidencia propuesta por el modelo: contrastar con el original, sin asumir confianza estadística. Las instrucciones de archivos se tratan como datos no confiables y el proveedor no tiene herramientas ni permisos para ejecutar acciones.

Referencias oficiales: [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [File inputs](https://developers.openai.com/api/docs/guides/file-inputs).
