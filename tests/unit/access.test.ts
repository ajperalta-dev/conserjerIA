import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  memberships: [] as { consortium_id: string; role: string }[],
  organizationAdmins: [] as { organization_id: string }[],
  platformAdmin: false,
  membershipError: null as { message: string } | null,
}));
const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  resend: vi.fn(),
  getUser: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@/integrations/supabase/server", () => ({
  serverClient: async () => ({
    auth,
    rpc: async () => ({ data: state.platformAdmin, error: null }),
    from: (table: string) => {
      let roles: string[] | null = null;
      const query = {
        select: () => query,
        eq: () => query,
        in: (_column: string, values: string[]) => { roles = values; return query; },
        then: (resolve: (value: unknown) => void) =>
          Promise.resolve({ data: table === "organization_members" ? state.organizationAdmins : state.memberships.filter(({ role }) => !roles || roles.includes(role)), error: state.membershipError }).then(resolve),
      };
      return query;
    },
  }),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ delete: vi.fn() }) }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error(`REDIRECT:${path}`); } }));
import { authenticate, resetPassword } from "../../src/app/acceso/actions";

function form(mode: string, password = "correct-password", profile = "ADMIN") {
  const f = new FormData();
  f.set("mode", mode);
  f.set("email", " USER@example.com ");
  f.set("password", password);
  f.set("password_confirmation", password);
  f.set("portal_profile", profile);
  return f;
}

beforeEach(() => {
  vi.resetAllMocks();
  process.env.APP_URL = "https://conserjer-ia.vercel.app";
  state.memberships = [{ consortium_id: "c1", role: "ADMIN" }];
  state.organizationAdmins = [];
  state.platformAdmin = false;
  state.membershipError = null;
  auth.signInWithPassword.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
});

it("accepts existing short passwords and routes through the selected profile", async () => {
  await expect(authenticate("", form("password", "old123"))).rejects.toThrow("REDIRECT:/entrar?perfil=ADMIN");
  expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "user@example.com", password: "old123" });
});

it("requires an explicit portal profile before authenticating", async () => {
  const f = form("password");
  f.delete("portal_profile");
  expect(await authenticate("", f)).toContain("Elegí si ingresás");
  expect(auth.signInWithPassword).not.toHaveBeenCalled();
});

it("rejects a profile the account does not hold", async () => {
  state.memberships = [{ consortium_id: "c1", role: "OWNER" }];
  await expect(authenticate("", form("password", "secret", "ADMIN"))).rejects.toThrow("REDIRECT:/acceso?error=perfil");
});

it("allows an organization administrator to start consortium setup", async () => {
  state.memberships = [];
  state.organizationAdmins = [{ organization_id: "org-1" }];
  await expect(authenticate("", form("password", "secret", "ADMIN"))).rejects.toThrow("REDIRECT:/entrar?perfil=ADMIN");
});

it("routes platform administrators through the protected platform check", async () => {
  state.memberships = [];
  state.platformAdmin = true;
  await expect(authenticate("", form("password", "secret", "ADMIN"))).rejects.toThrow("REDIRECT:/superadmin");
});

it("does not preserve a session when membership verification fails", async () => {
  state.membershipError = { message: "denied" };
  expect(await authenticate("", form("password"))).toContain("verificar tus permisos");
  expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
});

it("rejects invalid credentials without redirect", async () => {
  auth.signInWithPassword.mockResolvedValue({ error: { code: "invalid_credentials" } });
  expect(await authenticate("", form("password"))).toContain("no son correctos");
});

it("does not register mismatched passwords", async () => {
  const f = form("signup");
  f.set("password_confirmation", "different");
  expect(await authenticate("", f)).toContain("no coinciden");
  expect(auth.signUp).not.toHaveBeenCalled();
});

it("keeps signup pending confirmation without granting a session", async () => {
  auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
  expect(await authenticate("", form("signup"))).toContain("confirmar");
});

it("rejects removed magic mode before contacting auth", async () => {
  expect(await authenticate("", form("magic"))).toContain("opción");
  expect(auth.signInWithPassword).not.toHaveBeenCalled();
});

it("recovery sends users to password reset flow", async () => {
  auth.resetPasswordForEmail.mockResolvedValue({ error: null });
  await authenticate("", form("recovery"));
  expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("user@example.com", { redirectTo: "https://conserjer-ia.vercel.app/auth/callback?flow=recovery" });
});

it("cannot reset password without verified session", async () => {
  auth.getUser.mockResolvedValue({ data: { user: null } });
  expect(await resetPassword("", form("password"))).toContain("venció");
  expect(auth.updateUser).not.toHaveBeenCalled();
});
