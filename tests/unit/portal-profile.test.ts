import { expect, it } from "vitest";
import {
  portalProfileRoles,
  profilesForRoles,
  roleMatchesPortalProfile,
} from "../../src/modules/identity/portal-profile";
import { modulesForRole } from "../../src/modules/navigation/role-access";

it("maps each resident and administration profile to its real consortium role", () => {
  expect(portalProfileRoles.ADMIN).toEqual(["ADMIN"]);
  expect(portalProfileRoles.OWNER).toEqual(["OWNER"]);
  expect(portalProfileRoles.TENANT).toEqual(["TENANT"]);
  expect(profilesForRoles(["OWNER", "TENANT"])).toEqual(["OWNER", "TENANT"]);
});

it("keeps staff roles separate and never infers superadmin from a portal choice", () => {
  expect(profilesForRoles(["ACCOUNTANT", "BOARD_MEMBER", "MAINTENANCE"])).toEqual(["COLLABORATOR"]);
  expect(roleMatchesPortalProfile("ADMIN", "SUPER_ADMIN")).toBe(false);
});

it("shows role-appropriate workspace navigation", () => {
  expect(modulesForRole("OWNER")).toContain("expensas");
  expect(modulesForRole("OWNER")).not.toContain("finanzas");
  expect(modulesForRole("MAINTENANCE")).toContain("mantenimiento");
  expect(modulesForRole("MAINTENANCE")).not.toContain("cobranzas");
});
