import type { NextConfig } from "next";
const config: NextConfig = {
  turbopack: { root: process.cwd() },
  async headers() {
    return ["/vista-previa", "/dashboard", "/cuenta", "/acceso", "/auth", "/superadmin", "/entrar", "/seleccionar"].map(
      (path) => ({ source: path + "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }),
    );
  },
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
};
export default config;
