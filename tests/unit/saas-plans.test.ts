import { describe, expect, it } from "vitest";
import { canAddConsortium, firstIncompleteStep, hasPlanFeature, onboardingSteps, planFeatures } from "../../src/modules/saas/plans";

describe("planes SaaS y onboarding", () => {
  it("mantiene las capacidades base y limita Starter a un consorcio", () => {
    expect(planFeatures.STARTER).toContain("expenses.manage");
    expect(planFeatures.STARTER).toContain("collections.basic");
    expect(hasPlanFeature("STARTER", "accounting.manage")).toBe(false);
    expect(canAddConsortium("STARTER", 0)).toBe(true);
    expect(canAddConsortium("STARTER", 1)).toBe(false);
    expect(canAddConsortium("PROFESSIONAL", 3)).toBe(true);
  });

  it("requiere Enterprise para IA, API y branding personalizado", () => {
    for (const feature of ["ai.manage", "integrations.api", "branding.custom"]) {
      expect(hasPlanFeature("ENTERPRISE", feature)).toBe(true);
      expect(hasPlanFeature("PROFESSIONAL", feature)).toBe(false);
    }
    expect(hasPlanFeature("UNKNOWN", "ai.manage")).toBe(false);
  });

  it("recupera el primer paso y representa onboarding completo sin un paso fantasma", () => {
    expect(onboardingSteps).toHaveLength(12);
    expect(firstIncompleteStep([true, false, false], [])).toBe(2);
    expect(firstIncompleteStep([true, false, false], [2])).toBe(3);
    expect(firstIncompleteStep(Array(12).fill(true), [])).toBe(13);
  });
});
