import Link from "next/link";
import { requireScope } from "@/modules/identity/context";
import { ResidentTicket } from "@/modules/resident/ticket-form";
export const metadata={title:"Reportar incidencia · ConserjerIA"};
export default async function Page() {
 await requireScope();
 return <><h1>Reportar una incidencia</h1><Link href="/dashboard">Volver a mi edificio</Link><ResidentTicket/></>;
}
