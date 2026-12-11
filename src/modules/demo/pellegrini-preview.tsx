import { Building2, Layers3, Users } from "lucide-react";

const units = [
  ["1", "Planta baja 0-1 con cochera 06", "Planta baja", "12,14%", "PB 1"],
  ["2", "Planta baja 0-2", "Planta baja", "22,52%", "PB 2"],
  ["3", "Primer piso 1-1", "Primer piso", "10,61%", "Primer piso"],
  ["4", "Segundo piso 2-1 con cochera 05", "Segundo piso", "14,12%", "Segundo piso"],
  ["5", "Dúplex 1-2 / 2-2", "Primer y segundo piso", "17,01%", "Dúplex 1"],
  ["6", "Dúplex 1-3 / 2-3", "Primer y segundo piso", "17,05%", "Dúplex 2"],
  ["7", "Cochera 03", "Planta baja", "3,22%", "Dúplex 1"],
  ["8", "Cochera 04", "Planta baja", "3,33%", "Dúplex 2"],
];

const billingGroups = [
  ["PB 1", "12,14%", "ARS 74.443,21"],
  ["PB 2", "22,52%", "ARS 138.093,99"],
  ["Primer piso", "10,61%", "ARS 65.061,16"],
  ["Segundo piso", "14,12%", "ARS 86.584,69"],
  ["Dúplex 1 + cochera 03", "20,23%", "ARS 124.051,57"],
  ["Dúplex 2 + cochera 04", "20,38%", "ARS 124.971,38"],
];

const budget = [
  ["Cooperativa eléctrica", "ARS 120.000,00"],
  ["Limpieza", "ARS 130.000,00"],
  ["Monotributo noviembre", "ARS 19.813,00"],
  ["Seguro integral", "ARS 33.393,00"],
  ["Mantenimiento", "ARS 40.000,00"],
  ["Honorarios administración", "ARS 270.000,00"],
];

export function PellegriniPreview() {
  return (
    <section className="demo-sample" aria-labelledby="pellegrini-demo-title">
      <div className="demo-note" role="note">
        <strong>Datos de demostración.</strong> Los residentes son ficticios. El
        presupuesto y la distribución son referencias simuladas: no crean una
        deuda ni representan movimientos reales.
      </div>

      <div className="area">
        <small>CONSORCIO PILOTO · GODOY CRUZ, MENDOZA</small>
        <h2 id="pellegrini-demo-title">Consorcio Pellegrini 802</h2>
        <p>Edificio principal · 3 pisos · 6 grupos de cobranza · 7 residentes ficticios.</p>
        <div className="grid3 kpis">
          <article className="metric">
            <Building2 size={21} aria-hidden="true" />
            <h3>Edificios</h3>
            <strong>1</strong>
          </article>
          <article className="metric">
            <Layers3 size={21} aria-hidden="true" />
            <h3>Unidades registrales</h3>
            <strong>8</strong>
          </article>
          <article className="metric">
            <Users size={21} aria-hidden="true" />
            <h3>Residentes ficticios</h3>
            <strong>7</strong>
          </article>
        </div>
      </div>

      <div className="area">
        <h3>Unidades y coeficientes registrales</h3>
        <div className="demo-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Unidad</th>
                <th>Descripción</th>
                <th>Piso</th>
                <th>Coeficiente</th>
                <th>Grupo de cobranza</th>
              </tr>
            </thead>
            <tbody>
              {units.map(([number, description, floor, coefficient, group]) => (
                <tr key={number}>
                  <td>{number}</td>
                  <td>{description}</td>
                  <td>{floor}</td>
                  <td>{coefficient}</td>
                  <td>{group}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="area">
        <h3>Distribución simulada · ARS 613.206,00</h3>
        <p className="muted">
          Los grupos suman 100%. Las cocheras 03 y 04 se agrupan con sus dúplex;
          los coeficientes jurídicos individuales se mantienen separados.
        </p>
        <div className="demo-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Grupo</th>
                <th>Coeficiente</th>
                <th>Importe ilustrativo</th>
              </tr>
            </thead>
            <tbody>
              {billingGroups.map(([group, coefficient, amount]) => (
                <tr key={group}>
                  <td>{group}</td>
                  <td>{coefficient}</td>
                  <td>{amount}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">Total</th>
                <th>100,00%</th>
                <th>ARS 613.206,00</th>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="area">
        <h3>Presupuesto de referencia · borrador</h3>
        <p className="muted">
          Período indicado: diciembre 2026 a febrero 2027. La periodicidad está
          pendiente de confirmación.
        </p>
        <div className="demo-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Importe</th>
              </tr>
            </thead>
            <tbody>
              {budget.map(([concept, amount]) => (
                <tr key={concept}>
                  <td>{concept}</td>
                  <td>{amount}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">Total del presupuesto</th>
                <th>ARS 613.206,00</th>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
