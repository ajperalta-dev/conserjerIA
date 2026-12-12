import { beforeEach, expect, it, vi } from "vitest";
const auth = vi.hoisted(() => ({ signInWithPassword: vi.fn(), signUp: vi.fn(), resetPasswordForEmail: vi.fn(), resend: vi.fn(), getUser: vi.fn(), updateUser: vi.fn() }));
vi.mock("@/integrations/supabase/server", () => ({ serverClient: async () => ({ auth }) }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error(`REDIRECT:${path}`); } }));
import { authenticate, resetPassword } from "../../src/app/acceso/actions";
function form(mode: string, password = "correct-password") { const f = new FormData(); f.set("mode", mode); f.set("email", " USER@example.com "); f.set("password", password); f.set("password_confirmation", password); return f; }
beforeEach(() => { vi.resetAllMocks(); process.env.APP_URL = "https://conserjer-ia.vercel.app"; });
it("accepts existing short passwords and redirects after successful session", async () => { auth.signInWithPassword.mockResolvedValue({ error: null }); await expect(authenticate("", form("password", "old123"))).rejects.toThrow("REDIRECT:/seleccionar"); expect(auth.signInWithPassword).toHaveBeenCalledWith({email:"user@example.com",password:"old123"}); });
it("rejects invalid credentials without redirect", async () => { auth.signInWithPassword.mockResolvedValue({error:{code:"invalid_credentials"}}); expect(await authenticate("",form("password"))).toContain("no son correctos"); });
it("does not register mismatched passwords", async () => { const f=form("signup"); f.set("password_confirmation","different"); expect(await authenticate("",f)).toContain("no coinciden"); expect(auth.signUp).not.toHaveBeenCalled(); });
it("keeps signup pending confirmation without granting a session", async () => { auth.signUp.mockResolvedValue({data:{session:null},error:null}); expect(await authenticate("",form("signup"))).toContain("confirmar"); });
it("rejects removed magic mode before contacting auth", async () => { expect(await authenticate("",form("magic"))).toContain("opción"); expect(auth.signInWithPassword).not.toHaveBeenCalled(); });
it("recovery sends users to password reset flow", async () => { auth.resetPasswordForEmail.mockResolvedValue({error:null}); await authenticate("",form("recovery")); expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("user@example.com",{redirectTo:"https://conserjer-ia.vercel.app/auth/callback?flow=recovery"}); });
it("cannot reset password without verified session", async () => { auth.getUser.mockResolvedValue({data:{user:null}}); expect(await resetPassword("",form("password"))).toContain("venció"); expect(auth.updateUser).not.toHaveBeenCalled(); });
