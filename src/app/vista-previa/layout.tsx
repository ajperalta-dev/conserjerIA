import Link from "next/link";
import { Shell } from "@/components/shell";
import { demoName } from "@/modules/demo/public-demo";
import "./demo.css";

export const metadata = {
  title: { default: "Demo · ConserjerIA", template: "%s · Demo de ConserjerIA" },
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell consortiumName={demoName}>
    <p className="demo-banner">Demo de solo lectura · Todos los datos son ficticios. <Link href="/">Volver al inicio</Link> · <Link href="/acceso">Ingresar</Link></p>
    {children}
  </Shell>;
}
