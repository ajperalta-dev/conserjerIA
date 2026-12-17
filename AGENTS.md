# Reglas permanentes
- Inspeccionar el repositorio, su estado y la etapa activa antes de editar. Preservar módulos existentes y justificar toda eliminación.
- Implementar solo la etapa solicitada. Etiquetar funciones pendientes y mantener cada acción habilitada operativa.
- Mantener TypeScript estricto, módulos por dominio y componentes de presentación independientes del proveedor de datos.
- Exigir contexto de membresía verificado y RLS para datos de negocio. Nunca confiar en un tenant enviado por el navegador.
- Mantener secretos en el servidor. Nunca registrar tokens o datos financieros personales. Identificar cualquier ejemplo como tal.
- Reutilizar componentes, tokens y convenciones es-AR, ARS y America/Argentina/Mendoza. Verificar teclado y móvil.
- Justificar las dependencias y fijar versiones compatibles en el lockfile.
- Ejecutar lint, typecheck, Vitest, build y Playwright al cerrar cada etapa. Actualizar PROGRESS.md con resultados, decisiones, errores y pendientes.

## Context & Token Efficiency

- Aplicar el principio de mínimo contexto necesario. No leer el repositorio completo.
- No releer archivos previamente comprendidos salvo que hayan cambiado o sea necesario para la tarea.
- No cargar documentación completa innecesariamente.
- Utilizar búsquedas dirigidas mediante rg, git status, git diff y búsquedas de símbolos.
- Excluir node_modules, .next, dist, build, coverage, archivos generados y binarios de las búsquedas ordinarias.
- Leer únicamente los archivos y fragmentos directamente relacionados con la tarea.
- Expandir el contexto solo cuando exista una dependencia concreta.
- Evitar exploraciones repetitivas del proyecto y reutilizar el conocimiento disponible en la sesión actual.
- Limitar la salida de las herramientas a los datos relevantes cuando devuelvan información extensa.
- No repetir información ya conocida.

## Implementation Efficiency

- Inspeccionar únicamente el módulo objetivo y sus dependencias directas.
- Reutilizar componentes, servicios, hooks, tipos, utilidades y patrones existentes.
- Aplicar cambios incrementales y localizados. No reescribir archivos completos si basta una modificación parcial.
- No refactorizar módulos ajenos a la tarea ni cambiar la arquitectura existente sin necesidad justificada.
- No reinstalar dependencias existentes ni agregar librerías si el stack actual permite resolver el problema.
- Evitar abstracciones prematuras y sobreingeniería.
- Implementar funcionalidades reales, no simulaciones innecesarias.
- Preservar los cambios del usuario.

## Testing Efficiency

- Ejecutar inicialmente pruebas específicas del módulo modificado.
- Ejecutar lint y validaciones focalizadas cuando sea posible.
- Evitar ejecutar repetidamente el build completo.
- Ampliar las pruebas cuando se modifiquen componentes compartidos, contratos, autenticación o lógica financiera crítica.
- Reservar la validación global para hitos relevantes y releases. El cierre de cada etapa es uno de estos hitos y mantiene las comprobaciones exigidas arriba.
- Investigar errores mediante diagnósticos específicos, sin reiniciar el análisis completo.

## Documentation Efficiency

- Mantener PROGRESS.md como un registro breve del estado actual.
- Registrar únicamente decisiones relevantes, funcionalidades completadas y bloqueos.
- Evitar documentación redundante.
- Actualizar documentación técnica solo cuando cambien contratos, arquitectura, configuración o comportamiento relevante.

## Communication Efficiency

- No explicar extensamente el código generado ni reproducir archivos completos en la respuesta.
- No describir cada comando ejecutado.
- Priorizar ejecución sobre explicación.
- No solicitar confirmaciones para decisiones técnicas menores y reversibles.
- Solicitar intervención únicamente ante bloqueos reales, decisiones irreversibles o cambios sensibles de producción.
- Al finalizar cada tarea, responder únicamente con: Implementado; Archivos relevantes modificados; Validaciones ejecutadas; Bloqueos o pendientes reales.

## Integridad y seguridad

- Mantener las reglas de seguridad, exactitud financiera, privacidad, RLS y aislamiento multi-tenant.
- La eficiencia de tokens nunca debe comprometer la integridad del sistema.

## Trabajo por fases del piloto

- Trabajar una fase o módulo por vez. Hacer búsquedas dirigidas antes de abrir archivos, leer solo lo necesario y releer únicamente si cambió o hay una razón concreta.
- Durante los cambios, correr solo las pruebas afectadas. Al cerrar la fase, ejecutar la suite completa y las validaciones de cierre.
- Guardar el avance y la evidencia en ESTADO.md. Registrar en PENDIENTES.md solamente lo que requiera una decisión, dato o acceso del usuario.
- No pegar código ni diffs en el chat. Limitar cada informe en chat a 15 líneas.
- Probar el aislamiento entre consorcios. Mantener autorización y validación en el servidor, auditoría y estados de carga y error.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
