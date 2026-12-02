"use client";
import { useState } from "react";
import { money } from "@/modules/finance/engine";
export function PaymentDemo() {
  const [state, setState] = useState("pending");
  return (
    <section className="property-section" id="demostracion">
      <h2>Proveedor mock · demostración local</h2>
      <p>
        No crea pagos ni modifica la deuda. Importe ficticio: {money(10000n)}.
      </p>
      <label>
        Escenario
        <select value={state} onChange={(e) => setState(e.target.value)}>
          <option value="pending">Pendiente</option>
          <option value="approved">Aprobado</option>
          <option value="rejected">Rechazado</option>
          <option value="refunded">Devuelto</option>
        </select>
      </label>
      <p role="status">Demostración: {state}. Sin movimiento financiero.</p>
    </section>
  );
}
