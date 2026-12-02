# Modelo relacional

## Cobranzas incorporadas en la etapa 6 solicitada

payment_intents referencia la obligación unit_charges, su unidad y la cuenta Auth que inicia el checkout. payments conserva identificador externo, estado, fecha canónica e importe aplicado. payment_allocations enlaza cada crédito o reversión con el movimiento inmutable de account_entries. payment_events deduplica las observaciones del proveedor y guarda su resultado. Todas estas referencias conservan el consorcio mediante claves compuestas.

external_payments enlaza un cobro verificado con su obligación y su movimiento; la referencia es única por consorcio. Puede reutilizar un pago manual anterior. payment_proofs conserva referencia, archivo privado y estado de revisión, separado del crédito financiero. payment_mandates registra solicitudes de autorización fija y su cancelación; no representa una suscripción activa. Los tickets privados de descarga no tienen acceso directo de clientes.

collection_charge_balances devuelve exclusivamente los importes aplicados a obligaciones de unidades autorizadas. Permite que titular e inquilino vean una misma deuda actualizada sin revelar los datos privados de quien efectuó el pago. Los comprobantes e intentos siguen restringidos a su iniciador y al personal con permiso financiero.

El detalle de activación y de las integraciones todavía pendientes está en PAYMENTS.md. Las secciones siguientes conservan el diseño y evolución de las etapas anteriores.

## Proveedores y obligaciones

supplier_categories, suppliers, supplier_bank_versions, supplier_contracts y service_accounts relacionan proveedores, servicios y documentos con el mismo consorcio. supplier_bills deduplica el número normalizado por proveedor y calcula el total desde neto e impuestos. bill_approvals conserva aprobadores distintos; el límite y su cambio también tienen doble control.

supplier_payments y payable_movements separan obligación y pago. supplier_bill_exports permite incorporar cada factura aprobada una sola vez a expenses o budget_items sin volver a devengar al pagar. supplier_requests y supplier_quotes comparan ofertas; work_orders conserva aprobación, cierre y evaluación. Todas las tablas públicas tienen RLS y las escrituras pasan por payable_command.
El esquema instalado contiene organizations, profiles, organization_members, consortiums, consortium_members, role_permissions, invitations y audit_logs. Todas usan UUID y timestamps. Las membresías son únicas por usuario y alcance. Las claves compuestas atan la membresía del consorcio a la organización correcta. El catálogo de permisos es solo lectura para clientes. SUPER_ADMIN se asigna mediante private.platform_admins por un operador SQL autorizado.

## Jerarquía y etapas
Cada tabla de negocio futura llevará organization_id y consortium_id y referencias compuestas que preservan ambos alcances. Los recursos por unidad llevarán unit_id. La autorización de una unidad deberá comprobar su relación vigente con el usuario, además del consorcio. Ninguna tabla de unidad está expuesta en esta etapa.

| Etapa | Tablas y relaciones previstas |
| --- | --- |
| 3 | buildings → consortiums, floors → buildings, units → floors. unit_relationships enlaza unidades relacionadas. unit_coefficients vincula unidad, vigencia y coeficiente NUMERIC. unit_ownerships referencia unidad y perfil con porcentaje y vigencia. occupancies vincula residente y unidad con fechas. lease_contracts enlaza ocupación, propietario e inquilino. |
| 4 | expense_categories por consorcio. expenses referencia categoría y proveedor. budgets → budget_items. allocation_rules define bases y vigencias. settlements → settlement_items → unit_charges, con referencias al período, regla y unidad. |
| 5 | bank_accounts por consorcio. payment_mandates referencia responsable y proveedor externo. payments → payment_allocations → unit_charges. payment_events conserva eventos externos únicos e inmutables. |
| 6 | suppliers por organización con asignaciones por consorcio mediante supplier_contracts. service_accounts referencia consorcio y proveedor. supplier_bills → supplier_payments enlaza factura, cuenta y pago. |
| 7 | bank_transactions → reconciliations referencia cuenta, pago y conciliación. chart_of_accounts → journal_entries → journal_lines con asientos balanceados. reserve_funds referencia cuenta y consorcio. |
| 8 | documents → document_versions. document_permissions asigna acceso por perfil, rol, unidad o consorcio. Objetos privados con rutas de organización y consorcio. |
| 9 | assets por edificio o unidad. maintenance_tasks y maintenance_tickets → work_orders enlazan activo, proveedor y responsable. common_areas → reservations con residente y rango horario excluyente. |
| 10 | assemblies → assembly_attendees y votes. votes referencia moción, unidad, participante y regla de ponderación. announcements → notifications con destinatario y estado de entrega. |
| 11 | automation_rules → automation_runs con alcance, resultado y clave idempotente. |
| 12 | subscription_plans → organization_subscriptions. Historial de plan, vigencia y proveedor de cobro. |

Los movimientos financieros usarán NUMERIC(20,2) o centavos BIGINT, moneda explícita y restricciones de no negatividad según dominio. Los asientos confirmados y eventos externos serán inmutables. Las correcciones se harán por reversión con referencia al registro original. Los catálogos y propiedades podrán archivarse cuando existan dependencias históricas. Membresías y contratos usarán vigencias explícitas al ampliar el modelo.

## Seguridad efectiva
Un rol de organización no concede acceso automático a sus consorcios. Cada consulta verifica membresía explícita del consorcio. ADMIN puede leer y modificar nombre con AAL2 e invitar roles subordinados. ACCOUNTANT tiene permiso financiero reservado para futuras tablas. OWNER, TENANT, BOARD_MEMBER y MAINTENANCE leen la identidad de su consorcio. La visibilidad de cada futuro módulo requiere sus propias políticas antes de exponerlo.

profiles es privado por usuario. organization_members y consortium_members son visibles únicamente para su titular y no admiten modificaciones directas. Las invitaciones no pueden otorgar ADMIN o SUPER_ADMIN. Su aceptación bloquea la fila, verifica email confirmado en auth.users, vigencia y permiso actual del emisor, y escribe ambas membresías atómicamente.

Las funciones con SECURITY DEFINER se limitan a aceptación atómica y auditoría por trigger, con search_path vacío, argumentos sin identidad o rol y permisos EXECUTE restringidos. No existe RPC genérica de SQL o modificación de roles. Los logs no admiten escrituras del cliente. La provisión inicial y cambios de administrador requieren operador de plataforma y deberán auditarse por el proceso operativo.

Storage crea consortium-private como bucket privado y deniega objetos hasta implementar document_permissions. Las URLs firmadas requieren primero permiso SELECT sobre el objeto. No se generan URLs que omitan esta autorización.

## Tipos y pruebas
npm run test:db ejecuta la migración en PostgreSQL embebido PGlite, crea roles y funciones Auth equivalentes para evaluar RLS sin sobrescribir src/types/database.ts. Los tipos actuales se generaron con la herramienta oficial sobre el proyecto alojado. Auth, correo, Storage y revocación real de sesiones requieren pruebas adicionales con usuarios habilitados. La generación oficial posterior se hace con supabase gen types typescript --local siguiendo su ayuda actual.

## Etapa 3 instalada

La organización se deriva del consorcio en todo el dominio. Los edificios y los bloques comparten tabla con un tipo explícito. Los pisos, unidades, grupos y vínculos usan claves foráneas compuestas para impedir referencias a otro consorcio. La superficie total se calcula a partir de las cuatro superficies declaradas.

La titularidad y la ocupación se guardan por períodos con final excluido. La versión vigente del coeficiente es la última cuya fecha de inicio es anterior o igual a la fecha de consulta. Los grupos reúnen unidades para la cobranza. La suma del grupo se calcula con las versiones vigentes y nunca sobrescribe los coeficientes de las unidades.

Las fichas personales se limitan al residente vinculado o al administrador. Propietarios e inquilinos leen exclusivamente unidades con titularidad u ocupación vigente. La carga documental se registra en property_files y usa el bucket privado consortium-private. Los datos bancarios quedan restringidos a administración. property_history registra los campos cambiados y preserva el historial sin duplicar datos personales o bancarios.
