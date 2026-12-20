import type { ModuleId } from "./catalog";

export type WorkspaceRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "ACCOUNTANT"
  | "BOARD_MEMBER"
  | "OWNER"
  | "TENANT"
  | "MAINTENANCE";

const residentModules: readonly ModuleId[] = [
  "inicio",
  "unidades",
  "residentes",
  "expensas",
  "cobranzas",
  "documentacion",
  "mantenimiento",
  "asambleas",
  "reservas",
  "comunicaciones",
];

const roleModules: Record<WorkspaceRole, readonly ModuleId[]> = {
  SUPER_ADMIN: [
    "inicio", "consorcios", "unidades", "residentes", "expensas", "cobranzas",
    "servicios-y-pagos", "finanzas", "proveedores", "documentacion", "mantenimiento",
    "asambleas", "reservas", "comunicaciones", "inteligencia-artificial", "reportes", "configuracion",
  ],
  ADMIN: [
    "inicio", "consorcios", "unidades", "residentes", "expensas", "cobranzas",
    "servicios-y-pagos", "finanzas", "proveedores", "documentacion", "mantenimiento",
    "asambleas", "reservas", "comunicaciones", "inteligencia-artificial", "reportes", "configuracion",
  ],
  ACCOUNTANT: [
    "inicio", "consorcios", "unidades", "residentes", "expensas", "cobranzas",
    "servicios-y-pagos", "finanzas", "proveedores", "documentacion", "reportes",
  ],
  BOARD_MEMBER: [
    "inicio", "expensas", "cobranzas", "finanzas", "documentacion", "asambleas",
    "reservas", "comunicaciones", "reportes",
  ],
  OWNER: residentModules,
  TENANT: residentModules,
  MAINTENANCE: ["inicio", "documentacion", "mantenimiento", "comunicaciones"],
};

export function modulesForRole(role: WorkspaceRole): readonly ModuleId[] {
  return roleModules[role];
}
