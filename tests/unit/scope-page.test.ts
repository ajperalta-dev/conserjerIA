import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  orgs: [] as { id: string; name: string }[],
  fail: false,
  signedIn: true,
}));

vi.mock("@/integrations/supabase/server", () => ({
  serverClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.signedIn ? { id: "user" } : null } }) },
    from: (table: string) => {
      let allowedRoles: readonly string[] = [];
      let allowedIds: readonly string[] = [];
      const query = {
        select: () => query,
        eq: () => query,
        order: () => query,
        is: () => query,
        in: (key: string, values: string[]) => {
          if (key === "role") allowedRoles = values;
          if (key === "id") allowedIds = values;
          return query;
        },
        then: (resolve: (value: unknown) => void) => {
          const data = table === "organizations" ? state.orgs
            : table === "consortium_members"
              ? [{ consortium_id: "one", role: "OWNER" }, { consortium_id: "two", role: "TENANT" }]
                .filter(({ role }) => !allowedRoles.length || allowedRoles.includes(role))
              : table === "consortiums"
                ? [{ id: "one", organization_id: "org", name: "Los Álamos" },
                   { id: "two", organization_id: "org", name: "Los Olivos" }]
                  .filter(({ id }) => allowedIds.includes(id))
                : [];
          return Promise.resolve({ data, error: state.fail ? {} : null }).then(resolve);
        },
      };
      return query;
    },
  }),
}));
vi.mock("@/app/cuenta/actions", () => ({ selectScope: vi.fn() }));
vi.mock("@/modules/properties/forms", () => ({ OperationForm: () => null }));
vi.mock("@/components/brand", () => ({ Brand: () => null }));
vi.mock("@/modules/identity/portal-profile", () => import("../../src/modules/identity/portal-profile"));
vi.mock("@/modules/properties/properties.css", () => ({}));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error("REDIRECT:" + path); } }));

import Select from "../../src/app/seleccionar/page";

beforeEach(() => {
  state.orgs = [];
  state.fail = false;
  state.signedIn = true;
});

it("redirects visitors without a session to the sign-in page", async () => {
  state.signedIn = false;
  await expect(Select({ searchParams: Promise.resolve({ perfil: "OWNER" }) })).rejects.toThrow("REDIRECT:/acceso");
});

it("renders a resident's authorized consortium even without organization metadata", async () => {
  const html = renderToStaticMarkup(await Select({ searchParams: Promise.resolve({ perfil: "OWNER" }) }));
  expect(html).toContain("Los Álamos");
  expect(html).toContain("Propietario");
  expect(html).not.toContain("Los Olivos");
  expect(html).not.toContain('type="radio"');
});

it("renders explicit radio choices for multiple authorized consortia", async () => {
  const html = renderToStaticMarkup(await Select({ searchParams: Promise.resolve({}) }));
  expect(html).toContain("Los Álamos");
  expect(html).toContain("Los Olivos");
  expect(html.match(/type="radio"/g)).toHaveLength(2);
});

it("offers a retry when the membership query fails", async () => {
  state.fail = true;
  const html = renderToStaticMarkup(await Select({ searchParams: Promise.resolve({ perfil: "OWNER" }) }));
  expect(html).toContain("No pudimos cargar tus consorcios");
  expect(html).toContain("Volver a intentar");
  expect(html).not.toContain("Ingresar al consorcio");
});
