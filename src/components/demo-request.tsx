"use client";
import { useState, type FormEvent } from "react";

export function DemoRequest({ contact }: { contact: string }) {
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);
  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const message = `Hola, me gustaría coordinar una demo de ConserjerIA.\n\nNombre: ${fields.get("name")}\nEmail: ${fields.get("email")}\nConsorcios que administro: ${fields.get("buildings")}`;
    setCopied(false);
    setDraft(message);
  }
  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return <form className="demo-request" onSubmit={prepare}>
    <label>Nombre y apellido<input name="name" autoComplete="name" required maxLength={100} /></label>
    <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
    <label>Consorcios que administrás<select name="buildings" required defaultValue=""><option value="" disabled>Elegí una opción</option><option>1</option><option>2 a 5</option><option>Más de 5</option><option>Todavía no administro consorcios</option></select></label>
    <button className="primary" type="submit">Preparar solicitud</button>
    {draft && <div className="demo-request-result">
      <p role="status">{contact ? "Tu solicitud está lista para enviar desde tu correo." : "Tu solicitud está lista para copiar. También podés recorrer la demo desde esta página."}</p>
      {contact ? <a className="outline" href={`mailto:${contact}?subject=${encodeURIComponent("Solicitud de demo de ConserjerIA")}&body=${encodeURIComponent(draft)}`}>Abrir mi correo</a> : <>
        <label>Solicitud<textarea value={draft} readOnly rows={6} /></label>
        <button type="button" className="outline" onClick={copyDraft}>Copiar solicitud</button>
        {copied && <p role="status">Solicitud copiada.</p>}
      </>}
    </div>}
  </form>;
}
