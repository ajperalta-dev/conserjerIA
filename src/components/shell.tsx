"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MoreHorizontal,
  LayoutDashboard,
  Building2,
  House,
  Users,
  Receipt,
  Wallet,
  CreditCard,
  ChartColumn,
  Truck,
  Files,
  Wrench,
  Vote,
  CalendarDays,
  MessagesSquare,
  Sparkles,
  FileChartColumn,
  Settings,
  Search,
  Bell,
  Sun,
  Moon,
  PanelLeft,
  UserRound,
  ChevronDown,
  ChevronRight,
  X,
} from "lucide-react";
import { Brand } from "./brand";
import {CopilotPanel} from '@/modules/copilot/panel';
import {
  modules,
  modulePath,
  searchModules, activeModule,
} from "@/modules/navigation/catalog";
import type { PlanFeature } from "@/modules/saas/plans";
import { modulesForRole, type WorkspaceRole } from "@/modules/navigation/role-access";
const icons = [
  LayoutDashboard,
  Building2,
  House,
  Users,
  Receipt,
  Wallet,
  CreditCard,
  ChartColumn,
  Truck,
  Files,
  Wrench,
  Vote,
  CalendarDays,
  MessagesSquare,
  Sparkles,
  FileChartColumn,
  Settings,
];
type Panel = "Buscar módulos" | "Navegación";
export function Shell({
  children,
  base = "/vista-previa",
  consortiumName,
  features,
  role,
}: {
  children: React.ReactNode;
  base?: string;
  consortiumName?: string;
  features?: readonly PlanFeature[];
  role?: WorkspaceRole;
}) {
  const path = usePathname();
  const current = activeModule(path, base)?.[1] ??
    (path.startsWith("/dashboard/comunidad") ? "Comunidad" :
    path.startsWith("/dashboard/suscripcion") ? "Plan y facturación" :
    path.startsWith("/dashboard/onboarding") ? "Configuración inicial" : "Inicio");
  const [collapsed, collapse] = useState(false),
    [panel, setPanel] = useState<Panel>("Buscar módulos"),
    [query, search] = useState(""),
    [theme, setTheme] = useState("light"),
    [toast, notify] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const moduleFeature: Partial<Record<(typeof modules)[number][0], PlanFeature>> = {
    finanzas: "accounting.manage",
    proveedores: "suppliers.manage",
    mantenimiento: "maintenance.manage",
    "inteligencia-artificial": "ai.manage",
  };
  const allowedForRole = role ? modulesForRole(role) : null;
  const visibleModules = modules.filter(([id]) =>
    (!allowedForRole || allowedForRole.includes(id)) &&
    (!features || !moduleFeature[id] || features.includes(moduleFeature[id]!)),
  );
  const frequent = ["inicio", "unidades", "residentes", "expensas", "cobranzas", "servicios-y-pagos", "mantenimiento"];
  const simplify = visibleModules.length > 10;
  const shortcuts = visibleModules.filter(([id, name]) =>
    !simplify || frequent.includes(id) || name === current,
  );
  const results = searchModules(query).filter(([id]) => visibleModules.some(item => item[0] === id));
  const isDemo = base === "/vista-previa";
  function open(name: Panel) {
    setPanel(name);
    search("");
    dialog.current?.showModal();
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open("Buscar módulos");
      }
    }
    const saved =
      localStorage.getItem("conserjeria-theme") ??
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.dataset.theme = saved;
    const frame = requestAnimationFrame(() => setTheme(saved));
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      cancelAnimationFrame(frame);
      clearTimeout(timer.current);
      delete document.documentElement.dataset.theme;
    };
  }, []);
  function toggle() {
    const value = theme === "dark" ? "light" : "dark";
    setTheme(value);
    localStorage.setItem("conserjeria-theme", value);
    document.documentElement.dataset.theme = value;
    notify(value === "dark" ? "Modo oscuro activado" : "Modo claro activado");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => notify(""), 2400);
  }
  return (
    <div className={"workspace " + (collapsed ? "compact" : "")}>
      <aside>
        <Brand />
        <nav aria-label="Módulos">
          {shortcuts.map(([id, name]) => {
            const Icon = icons[modules.findIndex((item) => item[0] === id)];
            return (
              <div key={id}>
                <Link
                  title={name}
                  aria-label={name}
                  aria-current={name === current ? "page" : undefined}
                  href={modulePath(id, base)}
                >
                  <Icon size={18} />
                  <span>{name}</span>
                </Link>
              </div>
            );
          })}
          {simplify && (
            <button className="all-modules" aria-label="Todos los módulos" title="Todos los módulos"
              onClick={() => open("Navegación")}>
              <MoreHorizontal size={18} /><span>Todos los módulos</span>
            </button>
          )}
        </nav>
      </aside>
      <div className="workbody">
        <header className="toolbar">
          <button
            className="collapse"
            aria-label="Alternar barra lateral"
            onClick={() => collapse(!collapsed)}
          >
            <PanelLeft />
          </button>
          {isDemo ? <span className="workspace-name"><Building2/><span>{consortiumName}</span></span> :
            <Link className="workspace-name" aria-label={`Cambiar consorcio. Actual: ${consortiumName}`} href="/seleccionar">
              <Building2/><span>{consortiumName}</span><ChevronDown size={14}/>
            </Link>}
          <div className="grow" />
          <button
            aria-label="Buscar módulos"
            onClick={() => open("Buscar módulos")}
          >
            <Search />
            <kbd>Ctrl K</kbd>
          </button>
          <button aria-label="Cambiar tema" onClick={toggle}>
            {theme === "dark" ? <Sun /> : <Moon />}
          </button>
          {!isDemo && <>
            <Link aria-label="Avisos" href="/dashboard/comunidad/avisos"><Bell /></Link>
            <Link aria-label="Perfil" href="/cuenta"><UserRound /></Link>
            {features?.includes("ai.manage") && <CopilotPanel/>}
          </>}
        </header>
        <main className="workmain">
          {path !== base && <nav className="crumb" aria-label="Ruta">
            <Link href={base}>Panel</Link>
            <ChevronRight size={13} />
            {current}
          </nav>}
          {children}
        </main>
      </div>
      <nav className="mobile" aria-label="Navegación móvil">
        <Link href={base}>
          <House />
          Inicio
        </Link>
        {base === "/dashboard" ? (
          <>
            {visibleModules.some(([id]) => id === "expensas") ?
              <Link href="/dashboard/expensas"><Receipt />Expensas</Link> :
              <Link href="/dashboard/libro"><Files/>Documentos</Link>}
            {role === "OWNER" || role === "TENANT" ?
              <Link href="/dashboard/libro"><Files />Documentos</Link> :
              <button onClick={() => open("Navegación")}><PanelLeft/>Módulos</button>}
            <Link href="/dashboard/comunidad">
              <MessagesSquare />
              Comunidad
            </Link>
            <Link href="/cuenta">
              <UserRound />
              Perfil
            </Link>
          </>
        ) : (
          <>
            <button onClick={() => open("Buscar módulos")}>
              <Search />
              Buscar
            </button>
            <button onClick={() => open("Navegación")}>
              <PanelLeft />
              Módulos
            </button>
          </>
        )}
      </nav>
      <dialog ref={dialog} aria-labelledby="dialog-title">
        <div className="spread">
          <h2 id="dialog-title">{panel}</h2>
          <button aria-label="Cerrar" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>

          <input aria-label="Nombre del módulo" autoFocus={panel === "Buscar módulos"} placeholder="Buscar por nombre…"
            value={query} onChange={(e) => search(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing)
                dialog.current?.querySelector<HTMLAnchorElement>(".results a")?.click();
            }} />
        <nav className="results">
          {results.map(([id,name,group], index) => (
            <div key={id}>
              {!query && results[index - 1]?.[2] !== group && <small>{group}</small>}
            <Link aria-current={name === current ? "page" : undefined} href={modulePath(id,base)} onClick={() => dialog.current?.close()}>
              {name}<ChevronRight size={15}/>
            </Link>
            </div>
          ))}
          {!results.length && <p role="status">Sin resultados. Probá con otro nombre.</p>}
        </nav>
      </dialog>
      <div role="status" className={toast ? "toast" : ""}>
        {toast}
      </div>
    </div>
  );
}
