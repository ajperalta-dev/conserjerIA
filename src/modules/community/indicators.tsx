import Link from "next/link";
import { propertyWorkspace } from "@/modules/properties/repository";
export async function CommunitySummary() {
  const { read, scope } = await propertyWorkspace();
  const [receipts, assemblies, reservations, messages] = await Promise.all([
    read("announcement_receipts"),
    read("assemblies"),
    read("reservations"),
    read("announcements"),
  ]);
  const unread = receipts.filter(
    (r) =>
      r.user_id === scope.userId &&
      r.notify &&
      !r.read_at &&
      messages.some((m) => m.id === r.announcement_id),
  ).length;
  return (
    <section className="property-section dashboard-kpi">
      <h2>Comunidad</h2>
      <p>
        {unread} avisos sin lectura ·{" "}
        {assemblies.filter((a) => a.state === "OPEN").length} asambleas abiertas
        ·{" "}
        {
          reservations.filter(
            (r) => r.user_id === scope.userId && r.state !== "CANCELLED",
          ).length
        }{" "}
        reservas propias activas
      </p>
      <Link className="outline" href="/dashboard/comunidad">
        Avisos, reservas y asambleas autorizadas
      </Link>
    </section>
  );
}
