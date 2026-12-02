"use client";
import { useState } from "react";
export function PushSetup() {
  const [value, setValue] = useState(""),
    [message, setMessage] = useState("");
  async function activate() {
    try {
      const key = process.env.NEXT_PUBLIC_COMMUNITY_VAPID_KEY;
      if (!key) throw Error("Push pendiente de claves VAPID.");
      if (!("serviceWorker" in navigator) || !("PushManager" in window))
        throw Error("Este navegador no admite Web Push.");
      if ((await Notification.requestPermission()) !== "granted")
        throw Error("Permiso de notificaciones no otorgado.");
      const registration = await navigator.serviceWorker.register(
        "/community-sw.js",
        { scope: "/" },
      );
      await navigator.serviceWorker.ready;
      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: key,
      });
      setValue(JSON.stringify(sub.toJSON()));
      setMessage(
        "Suscripción preparada. Marcá Push y guardá tus preferencias.",
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "No se pudo activar");
    }
  }
  return (
    <>
      <button className="outline" type="button" onClick={activate}>
        Preparar notificaciones push
      </button>
      <input name="subscription" type="hidden" value={value} />
      <p role="status">{message}</p>
    </>
  );
}
