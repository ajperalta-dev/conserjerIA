import Link from "next/link";
import { Brand } from "@/components/brand";
import "./legal.css";

export default function Legal({children}:{children:React.ReactNode}) {
  return <div className="legal-public">
    <header><Brand/><Link className="primary" href="/acceso">Ingresar</Link></header>
    <nav aria-label="Información legal"><Link href="/">← Inicio</Link><Link href="/legal/privacidad">Privacidad</Link><Link href="/legal/terminos">Términos</Link></nav>
    {children}
    <Link href="/#contacto">Consultar sobre la plataforma →</Link>
  </div>;
}
