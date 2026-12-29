import { beforeEach, expect, it, vi } from "vitest";

const consortiumId = "00000000-0000-4000-8000-000000000001";
const state = vi.hoisted(() => ({ role: "ADMIN", active: true, failure: false }));
const cookieSet = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/server", () => ({
  serverClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
    from: (table: string) => {
      const filters = new Map<string, string>();
      let roles: string[] | undefined;
      const query = {
        select: () => query,
        eq: (key: string, value: string) => { filters.set(key, value); return query; },
        in: (_key: string, values: string[]) => { roles = values; return query; },
        is: () => query,
        maybeSingle: async () => {
          if (state.failure) return { data: null, error: { message: "unavailable" } };
          if (table === "consortiums") return { data: state.active ? { id: consortiumId } : null };
          const authorized = filters.get("consortium_id") === consortiumId
            && filters.get("user_id") === "user-1" && (!roles || roles.includes(state.role));
          return { data: authorized ? { organization_id: "org", consortium_id: consortiumId } : null };
        },
      };
      return query;
    },
  }),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ set: cookieSet }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error("REDIRECT:" + path); } }));

import { selectScope } from "../../src/app/cuenta/actions";

function selection(profile: string, id = consortiumId) {
  const form = new FormData();
  form.set("consortium", id);
  form.set("portal_profile", profile);
  return form;
}

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(state, { role: "ADMIN", active: true, failure: false });
});

it("checks the role again without changing the active consortium on failure", async () => {
  await expect(selectScope(selection("OWNER"))).rejects.toThrow("REDIRECT:/seleccionar?error=seleccion&perfil=OWNER");
  expect(cookieSet).not.toHaveBeenCalled();
});

it.each(["invalid", "00000000-0000-4000-8000-000000000002"])("rejects an unavailable consortium (%s)", async (id) => {
  await expect(selectScope(selection("ADMIN", id))).rejects.toThrow("REDIRECT:/seleccionar?error=seleccion&perfil=ADMIN");
  expect(cookieSet).not.toHaveBeenCalled();
});

it("rejects an archived consortium even with a valid membership", async () => {
  state.active = false;
  await expect(selectScope(selection("ADMIN"))).rejects.toThrow("REDIRECT:/seleccionar?error=seleccion&perfil=ADMIN");
  expect(cookieSet).not.toHaveBeenCalled();
});

it("distinguishes a retryable query error and preserves the calendar destination", async () => {
  state.failure = true;
  const form = selection("ADMIN");
  form.set("community_calendar", "1");
  await expect(selectScope(form)).rejects.toThrow("REDIRECT:/seleccionar?error=consulta&perfil=ADMIN&calendario=1");
  expect(cookieSet).not.toHaveBeenCalled();
});

it("sets the consortium only after verifying its active status and membership", async () => {
  await expect(selectScope(selection("ADMIN"))).rejects.toThrow("REDIRECT:/dashboard");
  expect(cookieSet).toHaveBeenCalledWith("consortium", consortiumId, expect.any(Object));
});
