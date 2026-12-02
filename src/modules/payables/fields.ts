export type InputSpec = {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  source?: string;
  choices?: string[];
  value?: string;
};
const f = (
  name: string,
  label: string,
  type = "text",
  required = false,
): InputSpec => ({ name, label, type, required });
const relation = (
  name: string,
  label: string,
  source: string,
  required = false,
): InputSpec => ({ name, label, source, required });
export const specs: Record<string, InputSpec[]> = {
  supplier: [
    f("name", "Razón social", "text", true),
    f("cuit", "CUIT"),
    relation("category_id", "Categoría", "categories", true),
    f("contact", "Contacto"),
    f("email", "Email", "email"),
    f("phone", "Teléfono"),
    f("address", "Dirección"),
    relation(
      "reference_id",
      "Vincular ficha del Libro Digital existente",
      "references",
    ),
  ],
  service: [
    f("name", "Servicio", "text", true),
    relation("supplier_id", "Proveedor", "suppliers", true),
    relation("category_id", "Categoría", "categories", true),
    f("customer_number", "Número de cliente"),
    f("supply_number", "Número de suministro"),
    f("electronic_code", "Código de pago electrónico"),
    {
      name: "period_months",
      label: "Periodicidad en meses",
      choices: ["1", "3", "6", "12"],
      value: "1",
    },
    f("next_due_on", "Próximo vencimiento", "date"),
    f("portal_url", "Portal oficial HTTPS", "url"),
    {
      name: "payment_mode",
      label: "Modalidad preferida",
      choices: ["EXTERNAL", "DIRECT", "SCHEDULED"],
      value: "EXTERNAL",
    },
    f("reminder_days", "Días de anticipación del recordatorio", "number"),
    relation("contract_id", "Contrato", "contracts"),
    relation("document_id", "Documento", "documents"),
  ],
  contract: [
    relation("supplier_id", "Proveedor", "suppliers", true),
    f("name", "Contrato / tarifa", "text", true),
    f("starts_on", "Inicio", "date", true),
    f("ends_on", "Finalización", "date"),
    f("tariff", "Tarifa ARS", "text", true),
    {
      name: "period_months",
      label: "Periodicidad en meses",
      choices: ["1", "3", "6", "12"],
      value: "1",
    },
    f("insurance_expires_on", "Vencimiento de póliza", "date"),
    f("certificate_expires_on", "Vencimiento de certificado", "date"),
    f("details", "Condiciones"),
    relation(
      "document_id",
      "Documento / póliza / certificado del Libro",
      "documents",
    ),
    f("file", "Adjuntar contrato PDF o imagen", "file"),
  ],
  bank: [
    relation("supplier_id", "Proveedor", "suppliers", true),
    f("holder", "Titular", "text", true),
    f("bank_name", "Banco"),
    f("cbu", "CBU verificado de 22 dígitos", "text", true),
    f("alias", "Alias"),
    f(
      "evidence",
      "Método de verificación independiente (mínimo 10 caracteres)",
      "text",
      true,
    ),
  ],
  bill: [
    relation("supplier_id", "Proveedor", "suppliers", true),
    relation("category_id", "Categoría", "categories", true),
    relation("service_id", "Servicio (opcional)", "services"),
    f("invoice_number", "Número completo de factura", "text", true),
    f("concept", "Concepto", "text", true),
    f("issued_on", "Emisión", "date", true),
    f("due_on", "Vencimiento", "date", true),
    f("period", "Período contable (primer día del mes)", "date", true),
    f("net", "Neto ARS", "text", true),
    f("tax", "Impuestos ARS", "text", true),
    f("recurring", "Gasto recurrente", "checkbox"),
    relation("document_id", "Factura del Libro Digital", "documents"),
    f("file", "Adjuntar factura PDF, PNG o JPG", "file"),
  ],
  request: [
    f("title", "Solicitud de cotización", "text", true),
    f("details", "Alcance, condiciones e impuestos requeridos", "text", true),
    f("due_on", "Fecha límite", "date", true),
  ],
  quote: [
    relation("supplier_id", "Proveedor", "suppliers", true),
    f("amount", "Total final ARS", "text", true),
    f("valid_until", "Vigente hasta", "date", true),
    f("notes", "Condiciones"),
    relation("document_id", "Documento", "documents"),
    f("file", "Cotización PDF o imagen", "file"),
  ],
  work: [
    relation("supplier_id", "Proveedor aprobado", "suppliers", true),
    f("title", "Trabajo", "text", true),
    f("details", "Alcance"),
    f("due_on", "Fecha comprometida", "date", true),
  ],
  review: [
    f("score", "Evaluación de 1 a 5", "number", true),
    f("comments", "Fundamento", "text", true),
  ],
};
