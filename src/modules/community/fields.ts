export type Field = {
  key: string;
  label: string;
  type?: string;
  source?: string;
  choices?: string[];
  required?: boolean;
  value?: string;
};
export const communityFields: Record<string, Field[]> = {
  announcement: [
    { key: "title", label: "Título", required: true },
    { key: "body", label: "Mensaje", type: "textarea", required: true },
    {
      key: "kind",
      label: "Tipo",
      choices: [
        "GENERAL",
        "INDIVIDUAL",
        "EMERGENCY",
        "SERVICE_CUT",
        "MAINTENANCE",
        "EXPENSE_REMINDER",
        "ASSEMBLY",
      ],
    },
    {
      key: "publish_at",
      label: "Publicar en Mendoza",
      type: "datetime-local",
      required: true,
    },
    {
      key: "building_id",
      label: "Edificio (vacío: todos)",
      source: "buildings",
    },
    { key: "unit_id", label: "Unidad (vacío: todas)", source: "units" },
    {
      key: "recipient_id",
      label: "Destinatario individual (vacío: todo el segmento)",
      source: "members",
    },
  ],
  template: [
    { key: "name", label: "Nombre de plantilla", required: true },
    { key: "title", label: "Título", required: true },
    { key: "body", label: "Contenido", type: "textarea", required: true },
    {
      key: "kind",
      label: "Tipo",
      choices: [
        "GENERAL",
        "INDIVIDUAL",
        "EMERGENCY",
        "SERVICE_CUT",
        "MAINTENANCE",
        "EXPENSE_REMINDER",
        "ASSEMBLY",
      ],
    },
  ],
  assembly: [
    { key: "title", label: "Convocatoria", required: true },
    { key: "kind", label: "Tipo", choices: ["ORDINARY", "EXTRAORDINARY"] },
    {
      key: "starts_at",
      label: "Fecha y hora de Mendoza",
      type: "datetime-local",
      required: true,
    },
    { key: "location", label: "Lugar / modalidad", required: true },
    { key: "agenda", label: "Orden del día", type: "textarea", required: true },
    {
      key: "rules_basis",
      label: "Reglamento, normativa y fundamento de las reglas",
      type: "textarea",
      required: true,
    },
    { key: "quorum_percent", label: "Quórum mínimo (%)", required: true },
    { key: "majority_percent", label: "Mayoría requerida (%)", required: true },
    {
      key: "majority_basis",
      label: "Base de la mayoría",
      choices: ["TOTAL", "PRESENT", "CAST"],
    },
    {
      key: "strict_majority",
      label: "Exigir superar el porcentaje (si no, alcanza igualarlo)",
      type: "checkbox",
    },
  ],
  elector: [
    {
      key: "unit_id",
      label: "Unidad / derecho de voto",
      source: "units",
      required: true,
    },
    {
      key: "owner_id",
      label: "Titular acreditado",
      source: "members",
      required: true,
    },
    {
      key: "voter_id",
      label: "Titular o representante que votará",
      source: "members",
      required: true,
    },
    {
      key: "weight",
      label: "Coeficiente de VOTO (%) documentado",
      required: true,
    },
    {
      key: "evidence",
      label: "Fundamento y verificación de representación/cotitulares",
      type: "textarea",
      required: true,
    },
    {
      key: "power_document_id",
      label: "Poder cargado en el Libro Digital (obligatorio si representa)",
      source: "documents",
    },
  ],
  decision: [
    {
      key: "description",
      label: "Decisión / tarea acordada",
      type: "textarea",
      required: true,
    },
    { key: "assignee_id", label: "Responsable", source: "members" },
    { key: "due_on", label: "Fecha comprometida", type: "date" },
  ],
  area: [
    { key: "name", label: "Nombre del espacio", required: true },
    {
      key: "category",
      label: "Categoría",
      choices: ["SUM", "GRILL", "POOL", "GYM", "TERRACE", "PARKING", "ROOM"],
    },
    {
      key: "description",
      label: "Descripción",
      type: "textarea",
      required: true,
    },
    { key: "capacity", label: "Capacidad", type: "number", required: true },
    {
      key: "open_hour",
      label: "Apertura (hora 0 a 23)",
      type: "number",
      required: true,
    },
    {
      key: "close_hour",
      label: "Cierre (hora 1 a 24)",
      type: "number",
      required: true,
    },
    {
      key: "max_minutes",
      label: "Duración máxima en minutos",
      type: "number",
      required: true,
    },
    {
      key: "weekdays",
      label: "Días habilitados, separados por coma: lunes=1, domingo=7",
      value: "1,2,3,4,5,6,7",
      required: true,
    },
    { key: "rules", label: "Reglamento", type: "textarea", required: true },
    {
      key: "restrictions",
      label: "Restricciones de uso",
      type: "textarea",
      required: true,
    },
    { key: "price", label: "Precio de uso ARS", required: true },
    { key: "deposit", label: "Depósito en garantía ARS", required: true },
    {
      key: "cancellation_hours",
      label: "Anticipación mínima para cancelar (horas)",
      type: "number",
      required: true,
    },
    {
      key: "approval_required",
      label: "Requiere aprobación administrativa",
      type: "checkbox",
    },
  ],
  reserve: [
    {
      key: "unit_id",
      label: "Unidad responsable del cargo",
      source: "units",
      required: true,
    },
    {
      key: "starts_at",
      label: "Desde (hora de Mendoza)",
      type: "datetime-local",
      required: true,
    },
    {
      key: "ends_at",
      label: "Hasta (hora de Mendoza)",
      type: "datetime-local",
      required: true,
    },
    {
      key: "people",
      label: "Cantidad de personas",
      type: "number",
      required: true,
    },
    {
      key: "accept_rules",
      label: "Acepto reglamento, restricciones, precio y depósito publicados",
      type: "checkbox",
      required: true,
    },
  ],
  event: [
    { key: "title", label: "Evento", required: true },
    {
      key: "starts_at",
      label: "Inicio en Mendoza",
      type: "datetime-local",
      required: true,
    },
    {
      key: "ends_at",
      label: "Finalización en Mendoza",
      type: "datetime-local",
    },
    {
      key: "description",
      label: "Descripción",
      type: "textarea",
      required: true,
    },
  ],
};
