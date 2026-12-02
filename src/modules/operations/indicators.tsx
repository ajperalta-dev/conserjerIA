import Link from "next/link";
import { propertyWorkspace } from "@/modules/properties/repository";
import { currentDate } from "@/modules/properties/fields";
export async function OperationsSummary() {
  const { read, scope } = await propertyWorkspace();
  const [tickets, notices, plans] = await Promise.all([
    read("maintenance_tickets"),
    read("operation_notifications"),
    read("maintenance_plans"),
  ]);
  const active = tickets.filter(
    (t) => !["RESOLVED", "CLOSED"].includes(String(t.state)),
  );
  return (
    <section className="property-section dashboard-kpi">
      <h2>
        {["ADMIN", "MAINTENANCE"].includes(scope.role)
          ? "Incidencias abiertas"
          : "Incidencias propias"}
      </h2>
      <p>
        {active.length} abiertas ·{" "}
        {active.filter((t) => t.priority === "CRITICAL").length} críticas ·{" "}
        {notices.length} notificaciones
      </p>
      {["ADMIN", "MAINTENANCE"].includes(scope.role) && (
        <p>
          {
            plans.filter(
              (p) => p.active && String(p.next_due_on) < currentDate(),
            ).length
          }{" "}
          preventivos vencidos
        </p>
      )}
      <Link className="outline" href="/dashboard/mantenimiento">
        Reportar y consultar evolución
      </Link>
    </section>
  );
}
