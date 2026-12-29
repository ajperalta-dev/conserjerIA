import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const state = vi.hoisted(() => ({
  user: { id: "user" } as { id: string } | null,
  members: [] as { consortium_id: string; role: string }[],
  consortiums: [] as { id: string; archived_at?: string | null }[],
  organizationAdmins: [] as { organization_id: string }[],
  platformAdmin: false,
}));

vi.mock("@/integrations/supabase/server", () => ({
  serverClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.user } }) },
    rpc: async () => ({ data: state.platformAdmin, error: null }),
    from: (table: string) => {
      let roleFilter: string[] | null = null;
      let idFilter: string[] | null = null;
      const query = {
        select: () => query,
        eq: () => query,
        in: (column: string, values: string[]) => {
          if (column === "role") roleFilter = values;
          if (column === "id") idFilter = values;
          return query;
        },
        is: () => query,
        then: (resolve: (value: unknown) => void) => {
          const rows = table === "consortium_members"
            ? state.members.filter(({ role }) => !roleFilter || roleFilter.includes(role))
            : table === "organization_members"
              ? state.organizationAdmins
            : state.consortiums.filter(({ id, archived_at }) =>
                (!idFilter || idFilter.includes(id)) && archived_at == null,
              );
          return Promise.resolve({ data: rows, error: null }).then(resolve);
        },
      };
      return query;
    },
  }),
}));

import { GET } from "../../src/app/entrar/route";

beforeEach(() => {
  state.user = { id: "user" };
  state.members = [];
  state.consortiums = [];
  state.organizationAdmins = [];
  state.platformAdmin = false;
});

it("requires login", async () => {
  state.user = null;
  const response = await GET(new NextRequest("https://app.test/entrar?perfil=ADMIN"));
  expect(response.headers.get("location")).toBe("https://app.test/acceso");
});

it("requires an explicit profile choice", async () => {
  const response = await GET(new NextRequest("https://app.test/entrar"));
  expect(response.headers.get("location")).toBe("https://app.test/acceso");
});

it("enters the one consortium authorized for the selected role", async () => {
  state.members = [{ consortium_id: "allowed", role: "OWNER" }];
  state.consortiums = [{ id: "allowed" }];
  const response = await GET(new NextRequest("https://app.test/entrar?perfil=OWNER"));
  expect(response.headers.get("location")).toBe("https://app.test/dashboard");
  expect(response.cookies.get("consortium")?.value).toBe("allowed");
});

it("does not let the selected profile elevate membership privileges", async () => {
  state.members = [{ consortium_id: "admin-only", role: "ADMIN" }];
  state.consortiums = [{ id: "admin-only" }];
  const response = await GET(new NextRequest("https://app.test/entrar?perfil=OWNER"));
  expect(response.headers.get("location")).toBe("https://app.test/acceso?error=perfil");
  expect(response.cookies.get("consortium")).toBeUndefined();
});

it("ignores a forged consortium cookie and asks for a scoped choice", async () => {
  state.members = [
    { consortium_id: "a", role: "OWNER" },
    { consortium_id: "b", role: "OWNER" },
  ];
  state.consortiums = [{ id: "a" }, { id: "b" }];
  const response = await GET(new NextRequest("https://app.test/entrar?perfil=OWNER", { headers: { cookie: "consortium=unauthorized" } }));
  expect(response.headers.get("location")).toBe("https://app.test/seleccionar?perfil=OWNER");
  expect(response.cookies.get("consortium")).toBeUndefined();
});

it("does not enter archived consortia", async () => {
  state.members = [{ consortium_id: "old", role: "TENANT" }];
  state.consortiums = [{ id: "old", archived_at: "2026-01-01" }];
  const response = await GET(new NextRequest("https://app.test/entrar?perfil=TENANT"));
  expect(response.headers.get("location")).toBe("https://app.test/seleccionar?perfil=TENANT");
});

it("lets an organization administrator continue to consortium setup", async () => {
  state.organizationAdmins = [{ organization_id: "org-1" }];
  const response = await GET(new NextRequest("https://app.test/entrar?perfil=ADMIN"));
  expect(response.headers.get("location")).toBe("https://app.test/seleccionar?perfil=ADMIN");
});

it("routes a platform administrator to the platform console", async () => {
  state.platformAdmin = true;
  const response = await GET(new NextRequest("https://app.test/entrar?perfil=ADMIN"));
  expect(response.headers.get("location")).toBe("https://app.test/superadmin");
});
