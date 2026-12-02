import Link from "next/link";
export function OperationsCalendar({
  month,
  events,
}: {
  month: string;
  events: { id: string; date: string; title: string; href: string }[];
}) {
  const valid = /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
  if (!valid) return <p>Seleccioná un mes válido.</p>;
  const [year, m] = month.split("-").map(Number),
    count = new Date(Date.UTC(year, m, 0)).getUTCDate(),
    offset = (new Date(Date.UTC(year, m - 1, 1)).getUTCDay() + 6) % 7;
  return (
    <section className="property-section">
      <h3>Calendario {month}</h3>
      <div className="ops-calendar">
        {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
          <strong key={d}>{d}</strong>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <div key={"blank" + i} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const date = month + "-" + String(i + 1).padStart(2, "0");
          return (
            <article key={date}>
              <time dateTime={date}>{i + 1}</time>
              {events
                .filter((e) => e.date === date)
                .map((e) => (
                  <p key={e.id}>
                    <Link href={e.href}>{e.title}</Link>
                  </p>
                ))}
            </article>
          );
        })}
      </div>
      <p>Las incidencias sin fecha se muestran en tabla y Kanban.</p>
    </section>
  );
}
