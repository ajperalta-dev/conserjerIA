import "server-only";
import webpush from "web-push";
import { paymentService } from "@/modules/payments/service";
import { pushEndpoint } from "./model";
export async function dispatchCommunity(cid?: string) {
  if (process.env.COMMUNITY_EXTERNAL_ENABLED !== "true")
    return { blocked: "Canales externos deshabilitados" };
  const db = paymentService();
  const result = await db.rpc(
    "claim_community_deliveries",
    cid ? { target_cid: cid } : {},
  );
  if (result.error) throw Error("No se pudo obtener la cola");
  let processed = 0;
  for (const job of result.data ?? []) {
    let state:
        | "BLOCKED"
        | "SKIPPED"
        | "ACCEPTED"
        | "DELIVERED"
        | "FAILED"
        | "UNKNOWN" = "BLOCKED",
      provider = job.provider_id,
      error: string | null = null;
    try {
      const [{ data: a }, { data: pref }, auth] = await Promise.all([
        db
          .from("announcements")
          .select("*")
          .eq("id", job.announcement_id)
          .single(),
        db
          .from("community_preferences")
          .select("*")
          .eq("consortium_id", job.consortium_id)
          .eq("user_id", job.user_id)
          .maybeSingle(),
        db.auth.admin.getUserById(job.user_id),
      ]);
      const user = auth.data.user;
      if (!a || a.state !== "PUBLISHED" || !user) {
        state = "SKIPPED";
        throw Error("Destinatario o mensaje no disponible");
      }
      // Ask the recipient helper through a server-only invoker wrapper before sending.
      const permission = await db.rpc("community_delivery_allowed", {
        mid: a.id,
        usr: job.user_id,
      });
      if (permission.error || !permission.data) {
        state = "SKIPPED";
        throw Error("Segmentación o membresía revocada");
      }
      const consent =
        job.channel === "EMAIL"
          ? pref?.email
          : job.channel === "PUSH"
            ? pref?.push
            : pref?.whatsapp;
      if (!consent) {
        state = "SKIPPED";
        throw Error("Consentimiento no otorgado o revocado");
      }
      const origin = new URL(process.env.APP_URL ?? "");
      if (origin.protocol !== "https:")
        throw Error("APP_URL requiere HTTPS público");
      const href = origin.origin + "/dashboard/comunidad/aviso/" + a.id;
      if (job.channel === "EMAIL") {
        if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM)
          throw Error("Resend no configurado");
        if (!user.email || !user.email_confirmed_at) {
          state = "SKIPPED";
          throw Error("Email no verificado");
        }
        if (provider) {
          const r = await fetch(
            "https://api.resend.com/emails/" + encodeURIComponent(provider),
            {
              headers: {
                Authorization: "Bearer " + process.env.RESEND_API_KEY,
              },
              signal: AbortSignal.timeout(15000),
              cache: "no-store",
            },
          );
          if (!r.ok) throw Error("Consulta Resend " + r.status);
          const v = await r.json();
          state =
            v.last_event === "delivered"
              ? "DELIVERED"
              : ["bounced", "failed", "complained"].includes(v.last_event)
                ? "FAILED"
                : "ACCEPTED";
        } else {
          if (Date.now() - Date.parse(job.created_at) > 23 * 3600000) {
            state = "UNKNOWN";
            throw Error(
              "Venció ventana segura de idempotencia; revisar proveedor",
            );
          }
          state = "UNKNOWN";
          const r = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: "Bearer " + process.env.RESEND_API_KEY,
              "Content-Type": "application/json",
              "Idempotency-Key": "community-" + job.id,
            },
            body: JSON.stringify({
              from: process.env.RESEND_FROM,
              to: [user.email],
              subject: a.title,
              text: a.body + "\n\n" + href,
            }),
            signal: AbortSignal.timeout(15000),
          });
          if (!r.ok) {
            state = "FAILED";
            throw Error("Resend " + r.status);
          }
          const v = await r.json();
          if (!v.id) throw Error("Resend no devolvió identificador");
          provider = v.id;
          state = "ACCEPTED";
        }
      } else if (job.channel === "PUSH") {
        const pub = process.env.NEXT_PUBLIC_COMMUNITY_VAPID_KEY,
          priv = process.env.COMMUNITY_VAPID_PRIVATE_KEY,
          subject = process.env.COMMUNITY_VAPID_SUBJECT;
        if (!pub || !priv || !subject) throw Error("VAPID no configurado");
        const sub = pref?.subscription as unknown as webpush.PushSubscription;
        if (!sub?.endpoint || !pushEndpoint(sub.endpoint))
          throw Error("Suscripción push no válida");
        await webpush.sendNotification(
          sub,
          JSON.stringify({
            title: a.title,
            body: "Tenés un aviso privado en ConserjerIA.",
            url: href,
            tag: job.id,
          }),
          {
            vapidDetails: { subject, publicKey: pub, privateKey: priv },
            TTL: 3600,
            timeout: 15000,
          },
        );
        state = "ACCEPTED";
      } else if (job.channel === "WHATSAPP") {
        const token = process.env.WHATSAPP_ACCESS_TOKEN,
          phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID,
          version = process.env.WHATSAPP_GRAPH_VERSION,
          template = process.env.WHATSAPP_COMMUNITY_TEMPLATE;
        if (
          !token ||
          !phoneId ||
          !version ||
          !/^v\d+\.\d+$/.test(version) ||
          !template
        )
          throw Error("WhatsApp o plantilla aprobada no configurados");
        if (!user.phone || !user.phone_confirmed_at) {
          state = "SKIPPED";
          throw Error("Teléfono de Auth sin verificar");
        }
        state = "UNKNOWN";
        const r = await fetch(
          "https://graph.facebook.com/" +
            version +
            "/" +
            encodeURIComponent(phoneId) +
            "/messages",
          {
            method: "POST",
            headers: {
              Authorization: "Bearer " + token,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: user.phone.replace(/\D/g, ""),
              type: "template",
              template: {
                name: template,
                language: {
                  code: process.env.WHATSAPP_TEMPLATE_LANGUAGE ?? "es_AR",
                },
                components: [
                  {
                    type: "body",
                    parameters: [
                      { type: "text", text: a.title },
                      { type: "text", text: href },
                    ],
                  },
                ],
              },
            }),
            signal: AbortSignal.timeout(15000),
          },
        );
        if (!r.ok) {
          state = "FAILED";
          throw Error("WhatsApp " + r.status);
        }
        const v = await r.json();
        provider = v.messages?.[0]?.id;
        if (!provider) throw Error("WhatsApp no devolvió identificador");
        state = "ACCEPTED";
      }
    } catch (e) {
      error =
        e instanceof Error ? e.message.slice(0, 200) : "Fallo de proveedor";
    }
    const saved = await db
      .from("community_deliveries")
      .update({
        state,
        provider_id: provider,
        last_error: error,
        updated_at: new Date().toISOString(),
        next_attempt_at: new Date(Date.now() + 900000).toISOString(),
      })
      .eq("id", job.id)
      .eq("claim_id", job.claim_id!)
      .eq("state", "PROCESSING");
    if (saved.error) throw Error("No se pudo registrar resultado de proveedor");
    processed++;
  }
  return { processed };
}
