import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, Building2, Wallet, UsersRound, Files, Wrench, Sparkles, ShieldCheck, MapPin } from "lucide-react";
import { DemoRequest } from "@/components/demo-request";
import "./landing.css";
import { Brand } from "@/components/brand";

export const metadata: Metadata = {
  title: "ConserjerIA | Administración inteligente de edificios",
  description: "Administración de consorcios, expensas, documentos y comunidad en Mendoza, Argentina.",
  openGraph: { title: "ConserjerIA", description: "Administración inteligente de edificios.", type: "website", locale: "es_AR" },
};

const features = [
  { icon: Building2, title: "Propiedades y residentes", body: "Organizá consorcios, edificios, unidades, propietarios e inquilinos." },
  { icon: Wallet, title: "Expensas y finanzas", body: "Prepará presupuestos, simulá distribuciones y seguí las obligaciones." },
  { icon: Files, title: "Libro Digital", body: "Centralizá documentos privados, versiones y referencias a planos." },
  { icon: Wrench, title: "Operaciones", body: "Registrá activos, incidencias, proveedores y trabajos del edificio." },
  { icon: UsersRound, title: "Comunidad", body: "Avisos, asambleas y reservas con acceso según cada rol." },
  { icon: Sparkles, title: "Inteligencia artificial", body: "Herramientas opcionales, sujetas a configuración, autorización y controles de uso." },
];
const plans = [
  { name: "Starter", detail: "Un consorcio · Unidades y residentes · Expensas · Documentación · Cobranzas básicas" },
  { name: "Professional", detail: "Multi-consorcio · Recurrencia · Automatizaciones · Contabilidad · Conciliación · Proveedores · Mantenimiento · Reportes" },
  { name: "Enterprise", detail: "Roles personalizados · Integraciones API · IA · Branding · Auditoría avanzada · Configuración empresarial" },
];
const questions = [
  ["¿Cómo se confirma el ingreso?", "Podés crear una cuenta y confirmar tu email. Para entrar a un consorcio necesitás aceptar una invitación vigente."],
  ["¿ConserjerIA cobra fondos de los consorcios?", "No. Cada consorcio mantiene sus propios medios de cobro."],
  ["¿Los pagos y débitos son automáticos?", "Un pago solo se confirma con verificación del proveedor. Los cobros recurrentes requieren autorización, cuenta configurada y pruebas específicas; hoy no se ejecutan débitos recurrentes."],
  ["¿La inteligencia artificial está activada?", "No por defecto. Requiere credenciales, política habilitada por consorcio, autorización documental cuando aplica y límites de consumo."],
  ["¿Puedo usarlo desde el celular?", "Sí. La interfaz es responsive y puede instalarse como aplicación web progresiva en navegadores compatibles."],
];

export default function Landing() {
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return <div className="landing commercial" id="inicio">
    <header className="sitehead"><Brand /><nav aria-label="Navegación comercial">
      <a href="#plataforma">Plataforma</a><a href="#planes">Planes</a>
      <a href="#preguntas">Preguntas</a><a href="#contacto">Contacto</a><Link className="access" href="/acceso">Ingresar</Link>
      <Link className="outline" href="/vista-previa">Ver demo <ArrowUpRight size={16} /></Link>
    </nav></header>
    <main>
      <section className="hero"><div className="heroCopy">
        <span className="location"><MapPin size={15} /> Mendoza · Argentina</span>
        <h1>Expensas claras.<br /><em>Cuentas al día.</em></h1>
        <p>Prepará expensas, seguí los cobros y resolvé reclamos con toda la información del edificio a mano.</p>
        <div className="landing-cta"><Link className="primary" href="/vista-previa">Recorrer la demo <ArrowRight size={18} /></Link><a className="outline" href="#contacto">Pedir una demo</a></div>
        <p className="muted">Demo con datos ficticios. Sin registro.</p>
      </div><figure><Image priority src="/brand/mendoza.svg" width={900} height={640} alt="Ilustración arquitectónica de un complejo residencial mendocino" /><figcaption><span><i /> Administración residencial</span><span>Mendoza, AR</span></figcaption></figure></section>
      <section id="plataforma" className="areas" aria-labelledby="capturas-demo">
        <div className="sectionHead"><h2 id="capturas-demo">Así se ve la administración</h2></div>
        <div className="landing-captures">
          <figure><Link href="/vista-previa"><Image src="/demo/inicio.png" width={1036} height={886} alt="Inicio de la demo con recaudación, mora, vencimiento e incidencias" /></Link><figcaption>Estado del consorcio en una pantalla.</figcaption></figure>
          <figure><Link href="/vista-previa/expensas"><Image src="/demo/expensas.png" width={1036} height={820} alt="Liquidación de muestra con gastos ordinarios, extraordinarios y reserva" /></Link><figcaption>Detalle de la liquidación mensual.</figcaption></figure>
        </div>
      </section>
      <section className="areas"><div className="sectionHead"><div><small>PLATAFORMA</small><h2>Todo el edificio, en contexto</h2></div><span className="muted">Información y permisos por consorcio</span></div>
        <div className="grid3">{features.map(({icon: Icon,title,body})=><article className="area" key={title}><span className="iconBox"><Icon /></span><h3>{title}</h3><p>{body}</p></article>)}</div>
      </section>
      <section className="landing-band"><div><small>GESTIÓN FINANCIERA</small><h2>Decisiones claras, movimientos verificables</h2><p>Simulá expensas antes de aprobarlas. Las obligaciones y cobranzas conservan su historial, importes exactos e identificación del consorcio.</p><p>Los pagos online dependen de la cuenta autorizada de cada consorcio. La facturación de la plataforma permanece separada de esos fondos.</p></div><Link className="outline" href="/vista-previa/finanzas">Ver la experiencia <ArrowUpRight size={16}/></Link></section>
      <section className="landing-band landing-resident"><div><small>PORTAL RESIDENTE</small><h2>Una experiencia simple para propietarios e inquilinos</h2><p>Consultá expensas, avisos y documentación autorizada desde el celular. Reportá una incidencia y seguí su estado.</p></div><Link className="outline" href="/vista-previa/comunicaciones">Ver avisos <ArrowUpRight size={16}/></Link></section>
      <section className="landing-band"><div><small>INTELIGENCIA ARTIFICIAL</small><h2>IA con revisión humana</h2><p>La IA está deshabilitada por defecto. Los documentos se procesan solo con autorización y sus resultados necesitan revisión humana; la IA no aprueba pagos ni crea obligaciones.</p></div><ShieldCheck size={30} aria-hidden="true" /></section>
      <section id="planes" className="areas"><div className="sectionHead"><div><small>PLANES</small><h2>Elegí según la escala de tu administración</h2></div></div>
        <div className="grid3">{plans.map((plan)=><article className="area" key={plan.name}><h3>{plan.name}</h3><ul>{plan.detail.split(" · ").map(item => <li key={item}>{item}</li>)}</ul><a className="outline" href="#contacto">Consultar {plan.name} <ArrowRight size={16}/></a></article>)}</div>
      </section>
      <section id="preguntas" className="areas"><div className="sectionHead"><div><small>PREGUNTAS FRECUENTES</small><h2>Antes de empezar</h2></div></div>{questions.map(([question,answer])=><details className="landing-faq" key={question}><summary>{question}</summary><p>{answer}</p></details>)}</section>
      <section id="contacto" className="landing-contact demo-contact">
        <div><h2>Pedí una demo</h2><p>Contanos cuántos consorcios administrás para recorrer juntos los flujos que más usás.</p><Link href="/vista-previa">Explorar por mi cuenta <ArrowUpRight size={16} /></Link></div>
        <DemoRequest contact={contact && /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(contact) ? contact : ""} />
      </section>
    </main>
    <footer><Brand /><a href="#inicio">Volver arriba ↑</a><span>Mendoza · Argentina</span><nav aria-label="Documentos legales"><Link href="/legal/privacidad">Privacidad</Link><Link href="/legal/terminos">Términos</Link></nav></footer>
  </div>;
}
