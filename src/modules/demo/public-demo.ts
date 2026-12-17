export const demoName = "Consorcio Jacarandá";
export const demoMetrics = [
  { label: "Recaudación del mes", value: "$ 780.000", detail: "78% de $ 1.000.000 emitidos" },
  { label: "Saldo en mora", value: "$ 120.000", detail: "3 unidades con saldo vencido" },
  { label: "Próximo vencimiento", value: "18 de marzo", detail: "Seguro del edificio" },
  { label: "Incidencias abiertas", value: "2", detail: "Una en seguimiento y una nueva" },
] as const;

export const demoViews = {
  consorcios: ["Ficha del consorcio", ["Edificio", "Ubicación", "Unidades"], [["Jacarandá", "Gran Mendoza (ubicación ficticia)", "12"]]],
  unidades: ["Unidades funcionales", ["Unidad", "Tipo", "Estado"], [["PB A", "Departamento", "Ocupada"], ["1 B", "Departamento", "Ocupada"], ["2 A", "Departamento", "Disponible"]]],
  residentes: ["Personas vinculadas", ["Residente ficticio", "Unidad", "Vínculo"], [["Residente A", "PB A", "Titular"], ["Residente B", "1 B", "Inquilina"]]],
  expensas: ["Liquidación · marzo 2027", ["Concepto", "ARS", "Clase"], [["Limpieza", "$ 250.000", "Ordinario"], ["Servicios comunes", "$ 220.000", "Ordinario"], ["Honorarios de administración", "$ 180.000", "Ordinario · 18% del total"], ["Seguro del edificio", "$ 150.000", "Ordinario"], ["Reparación de portón", "$ 120.000", "Extraordinario"], ["Fondo de reserva", "$ 80.000", "Reserva"], ["Total del mes", "$ 1.000.000", "Referencia simulada"]]],
  cobranzas: ["Estado de cobro · marzo 2027", ["Estado", "Importe", "Referencia"], [["Cobrado", "$ 780.000", "9 unidades al día"], ["Vencido", "$ 120.000", "3 unidades con saldo vencido"], ["Por vencer", "$ 100.000", "Cuotas con vencimiento futuro"]]],
  "servicios-y-pagos": ["Obligaciones del mes", ["Servicio", "Vencimiento", "Estado"], [["Seguro del edificio", "18/03/2027", "Por vencer"], ["Electricidad común", "23/03/2027", "Programado"]]],
  finanzas: ["Resumen de tesorería", ["Movimiento", "ARS", "Período"], [["Ingresos cobrados", "$ 780.000", "Marzo 2027"], ["Egresos pagados", "$ 590.000", "Marzo 2027"], ["Variación de caja", "$ 190.000", "Marzo 2027"]]],
  proveedores: ["Proveedores de ejemplo", ["Proveedor ficticio", "Rubro", "Estado"], [["Limpieza Jacarandá", "Limpieza", "Contrato activo"], ["Taller Andino Demo", "Portones", "Presupuesto recibido"]]],
  documentacion: ["Libro Digital", ["Documento ficticio", "Categoría", "Versión"], [["Plano ilustrativo de planta baja", "Planos arquitectónicos", "1"], ["Reglamento de muestra", "Reglamento", "2"]]],
  mantenimiento: ["Incidencias abiertas", ["Asunto", "Ubicación", "Estado"], [["Portón con cierre irregular", "Acceso vehicular", "En seguimiento"], ["Luz intermitente", "Palier 2", "Nueva"]]],
  asambleas: ["Agenda de asambleas", ["Fecha", "Tema", "Estado"], [["26/03/2027", "Fondo de reserva y reparaciones", "Convocatoria de muestra"]]],
  reservas: ["Agenda de espacios comunes", ["Espacio", "Horario", "Estado"], [["SUM", "20/03/2027 · 17 a 20 h", "Reservado"], ["Parrilla", "21/03/2027 · 12 a 15 h", "Disponible"]]],
  comunicaciones: ["Avisos recientes", ["Aviso", "Destinatarios", "Fecha"], [["Revisión del portón", "Todo el edificio", "12/03/2027"], ["Limpieza de tanque", "Todo el edificio", "10/03/2027"]]],
  "inteligencia-artificial": ["Ejemplo de revisión documental", ["Documento", "Campo sugerido", "Estado"], [["Factura ficticia de limpieza", "Total · $ 250.000", "Requiere revisión humana"]]],
  reportes: ["Rendición mensual de muestra", ["Indicador", "Valor", "Período"], [["Expensas emitidas", "$ 1.000.000", "Marzo 2027"], ["Cobranza", "78%", "Marzo 2027"], ["Saldo vencido", "$ 120.000", "Marzo 2027"]]],
  configuracion: ["Preferencias de ejemplo", ["Ajuste", "Valor", "Alcance"], [["Zona horaria", "Mendoza", "Consorcio"], ["Correo de recordatorio", "5 días antes", "Simulado"], ["IA", "Desactivada", "Consorcio"]]],
} satisfies Record<Exclude<import("@/modules/navigation/catalog").ModuleId, "inicio">, [string, string[], string[][]]>;
