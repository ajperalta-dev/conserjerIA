export const categories = {
  arquitectura: "Planos arquitectónicos",
  mensura: "Planos de mensura",
  electricidad: "Planos eléctricos",
  sanitarias: "Instalaciones sanitarias",
  gas: "Instalaciones de gas",
  catastro: "Documentación catastral",
  escrituras: "Escrituras",
  reglamento: "Reglamento de propiedad horizontal",
  actas: "Actas",
  contratos: "Contratos",
  polizas: "Pólizas",
  certificados: "Certificados",
  facturas: "Facturas",
  comprobantes: "Comprobantes",
  habilitaciones: "Habilitaciones",
  manuales: "Manuales técnicos",
  presupuestos: "Presupuestos",
};
export const markerKinds = {
  departamento: "Departamento",
  cochera: "Cochera",
  medidor: "Medidor",
  valvula: "Válvula de agua",
  tablero: "Tablero eléctrico",
  extintor: "Extintor",
  gas: "Instalación de gas",
  acceso: "Acceso",
  equipamiento: "Equipamiento común",
};
export const bookPath = "/dashboard/libro";
export const bucket = "building-book";
export const fileTypes = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};
export function rotatePoint(x: number, y: number, rotation: number) {
  switch (rotation) {
    case 90:
      return { x: 1 - y, y: x };
    case 180:
      return { x: 1 - x, y: 1 - y };
    case 270:
      return { x: y, y: 1 - x };
    default:
      return { x, y };
  }
}
