"use client";

import { useEffect, useState } from "react";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function PwaRuntime() {
  const [online, setOnline] = useState(true);
  const [install, setInstall] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(false);
  const [iosInstallHelp, setIosInstallHelp] = useState(false);

  useEffect(() => {
    const initialState = requestAnimationFrame(() => {
      const standalone = window.matchMedia("(display-mode: standalone)").matches;
      setOnline(navigator.onLine);
      setInstalled(standalone);
      setIosInstallHelp(/iPad|iPhone|iPod/.test(navigator.userAgent) && !standalone);
    });
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      void navigator.serviceWorker.register("/community-sw.js", { scope: "/" }).catch(() => undefined);
    }
    const onlineChange = () => setOnline(navigator.onLine);
    const beforeInstall = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallPrompt);
    };
    const installedEvent = () => { setInstalled(true); setInstall(null); };
    window.addEventListener("online", onlineChange);
    window.addEventListener("offline", onlineChange);
    window.addEventListener("beforeinstallprompt", beforeInstall);
    window.addEventListener("appinstalled", installedEvent);
    return () => {
      window.removeEventListener("online", onlineChange);
      window.removeEventListener("offline", onlineChange);
      window.removeEventListener("beforeinstallprompt", beforeInstall);
      window.removeEventListener("appinstalled", installedEvent);
      cancelAnimationFrame(initialState);
    };
  }, []);

  async function promptInstall() {
    if (!install) return;
    await install.prompt();
    const result = await install.userChoice;
    if (result.outcome === "accepted") setInstalled(true);
    setInstall(null);
  }

  return <>
    {!online && <div role="status" aria-live="polite" className="network-status">Sin conexión. No se guardan datos ni se confirman operaciones financieras sin respuesta del servidor.</div>}
    {install && !installed && <button className="pwa-install" type="button" onClick={promptInstall}>Instalar ConserjerIA</button>}
    {iosInstallHelp && !installed && <p className="pwa-install-help">Para instalar en iPhone o iPad: abrí este sitio en Safari, tocá Compartir y elegí “Añadir a pantalla de inicio”.</p>}
  </>;
}
