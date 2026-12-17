import Link from "next/link";
import { demoMetrics, demoName } from "@/modules/demo/public-demo";
import { modules, modulePath } from "@/modules/navigation/catalog";

export const metadata = { title: "Inicio" };

export default function Page() {
  return <>
    <h1>Inicio</h1>
    <p className="muted">Marzo 2027 · {demoName} · 12 unidades</p>
    <div className="demo-kpis">
      {demoMetrics.map(metric => <article key={metric.label}>
        <h2>{metric.label}</h2><strong>{metric.value}</strong><p>{metric.detail}</p>
      </article>)}
    </div>
    <h2>Explorá el consorcio</h2>
    <nav className="demo-directory" aria-label="Directorio de la demo">
      {modules.slice(1).map(([id, label]) => <Link key={id} href={modulePath(id)}>{label} <span aria-hidden="true">→</span></Link>)}
    </nav>
  </>;
}
