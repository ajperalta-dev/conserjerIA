import { z } from "zod";

export const portalProfiles = ["ADMIN", "OWNER", "TENANT", "COLLABORATOR"] as const;
export const portalProfileSchema = z.enum(portalProfiles);
export type PortalProfile = (typeof portalProfiles)[number];
export type ConsortiumRole =
  | "ADMIN"
  | "ACCOUNTANT"
  | "BOARD_MEMBER"
  | "OWNER"
  | "TENANT"
  | "MAINTENANCE";

export const portalProfileRoles = {
  ADMIN: ["ADMIN"],
  OWNER: ["OWNER"],
  TENANT: ["TENANT"],
  COLLABORATOR: ["ACCOUNTANT", "BOARD_MEMBER", "MAINTENANCE"],
} as const satisfies Record<PortalProfile, readonly ConsortiumRole[]>;

export const portalProfileLabels: Record<PortalProfile, string> = {
  ADMIN: "Administrador",
  OWNER: "Propietario",
  TENANT: "Inquilino",
  COLLABORATOR: "Colaborador",
};

export const portalProfileDescriptions: Record<PortalProfile, string> = {
  ADMIN: "Administración de consorcios y edificios",
  OWNER: "Tu unidad, expensas y vida del consorcio",
  TENANT: "Avisos, reservas e incidencias de tu hogar",
  COLLABORATOR: "Contabilidad, consejo o mantenimiento",
};

export function roleMatchesPortalProfile(profile: PortalProfile, role: string) {
  return (portalProfileRoles[profile] as readonly string[]).includes(role);
}

export function profilesForRoles(roles: readonly string[]): PortalProfile[] {
  return portalProfiles.filter((profile) =>
    roles.some((role) => roleMatchesPortalProfile(profile, role)),
  );
}
