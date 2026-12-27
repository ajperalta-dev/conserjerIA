export const modules = [
  ["inicio", "Inicio", "General"],
  ["consorcios", "Consorcios", "Administración"],
  ["unidades", "Unidades", "Administración"],
  ["residentes", "Residentes", "Administración"],
  ["expensas", "Expensas", "Economía"],
  ["cobranzas", "Cobranzas", "Economía"],
  ["servicios-y-pagos", "Servicios y pagos", "Economía"],
  ["finanzas", "Finanzas", "Economía"],
  ["proveedores", "Proveedores", "Operaciones"],
  ["documentacion", "Documentación", "Operaciones"],
  ["mantenimiento", "Mantenimiento", "Operaciones"],
  ["asambleas", "Asambleas", "Comunidad"],
  ["reservas", "Reservas", "Comunidad"],
  ["comunicaciones", "Comunicaciones", "Comunidad"],
  ["inteligencia-artificial", "Inteligencia artificial", "Herramientas"],
  ["reportes", "Reportes", "Herramientas"],
  ["configuracion", "Configuración", "Herramientas"],
] as const;
export type ModuleId = (typeof modules)[number][0];
export function modulePath(id: ModuleId, base = "/vista-previa") {
  if (base === "/dashboard") {
    if (id === "proveedores") return base + "/servicios-y-pagos/proveedores";
    if (id === "comunicaciones") return base + "/comunidad/avisos";
    if (id === "asambleas") return base + "/comunidad/asambleas";
    if (id === "reservas") return base + "/comunidad/reservas";
    if (id === "expensas") return base + "/expensas";
    if (id === "documentacion") return base + "/libro";
    if (id === "consorcios") return base + "/propiedades";
    if (id === "unidades" || id === "residentes")
      return base + "/propiedades/" + id;
  }
  return id === "inicio" ? base : base + "/" + id;
}
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export function searchModules(query: string) {
  return modules.filter(([, name]) =>
    normalize(name).includes(normalize(query)),
  );
}

export function activeModule(path: string, base: string) {
  return modules.filter(([id]) => {
    const target = modulePath(id, base);
    return path === target || (id !== "inicio" && path.startsWith(target + "/"));
  }).sort(([a],[b]) => modulePath(b,base).length - modulePath(a,base).length)[0];
}
