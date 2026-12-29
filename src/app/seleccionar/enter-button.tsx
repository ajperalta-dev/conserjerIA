"use client";

import { useFormStatus } from "react-dom";
import { ArrowRight } from "lucide-react";

export function EnterButton() {
  const { pending } = useFormStatus();
  return (
    <button className="primary" disabled={pending}>
      {pending ? "Ingresando…" : "Ingresar al consorcio"}
      <ArrowRight size={18} aria-hidden="true" />
    </button>
  );
}
