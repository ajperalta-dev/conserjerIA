"use client";
import Link from "next/link";
export default function ErrorPage({reset}:{reset:()=>void}) {
 return <section><h1>No pudimos cargar esta pantalla</h1><p>Verificá tu conexión y volvé a intentar.</p><button className="primary" onClick={reset}>Reintentar</button><Link className="outline" href="/dashboard">Volver al inicio</Link></section>;
}
