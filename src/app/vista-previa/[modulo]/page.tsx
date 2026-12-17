import Link from "next/link";
import { notFound } from "next/navigation";
import { modules } from "@/modules/navigation/catalog";
import { demoViews } from "@/modules/demo/public-demo";

type Props = { params: Promise<{ modulo: string }> };

export function generateStaticParams() {
  return modules.slice(1).map(([modulo]) => ({ modulo }));
}

export async function generateMetadata({ params }: Props) {
  const { modulo } = await params;
  return { title: modules.find(([id]) => id === modulo)?.[1] ?? "Demo" };
}

export default async function Page({ params }: Props) {
  const { modulo } = await params;
  const item = modules.find(([id]) => id === modulo);
  if (!item || item[0] === "inicio") notFound();
  const [title, columns, rows] = demoViews[item[0]];
  return <>
    <h1>{item[1]}</h1>
    <section className="demo-data" aria-label={title}>
      <h2>{title}</h2>
      <div className="demo-scroll" role="region" aria-label={title} tabIndex={0}>
        <table>
          <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{rows.map(row => <tr key={row[0]}>{row.map((value, index) => <td key={columns[index]}>{value}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </section>
    <Link className="outline" href="/vista-previa">Volver al inicio de la demo</Link>
  </>;
}
