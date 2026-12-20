import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ role: "ADMIN" }));
const cookieSet = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/server", () => ({
  serverClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "user-1" } } }) },
    from: () => {
      let roles: string[] | null = null;
      const query = {
        select: () => query,
        eq: () => query,
        in: (_column: string, values: string[]) => { roles = values; return query; },
        single: async () => roles && !roles.includes(state.role)
          ? { data: null, error: { message: "role mismatch" } }
          : { data: { organization_id: "org", consortium_id: "00000000-0000-4000-8000-000000000001", role: state.role }, error: null },
      };
      return query;
    },
  }),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ set: cookieSet }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error(`REDIRECT:${path}`); } }));

import { selectScope } from "../../src/app/cuenta/actions";

function selection(profile: string) {
  const form = new FormData();
  form.set("consortium", "00000000-0000-4000-8000-000000000001");
  form.set("portal_profile", profile);
  return form;
}

beforeEach(() => {
  vi.clearAllMocks();
  state.role = "ADMIN";
});

it("checks the selected profile again when a consortium is chosen", async () => {
  await expect(selectScope(selection("OWNER"))).rejects.toThrow("REDIRECT:/acceso?error=perfil");
  expect(cookieSet).not.toHaveBeenCalled();
});

it("sets the consortium only after matching the selected profile", async () => {
  await expect(selectScope(selection("ADMIN"))).rejects.toThrow("REDIRECT:/dashboard");
  expect(cookieSet).toHaveBeenCalledWith("consortium", "00000000-0000-4000-8000-000000000001", expect.any(Object));
});
