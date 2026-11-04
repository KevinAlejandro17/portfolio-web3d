// Server-only optional Resend adapter. Environment variables never enter the Vite bundle.
export default async function contact(request) {
  const json = (status, body) =>
    Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  if (request.method !== "POST") return json(405, { accepted: false });
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin)
    return json(403, { accepted: false });
  if (!request.headers.get("content-type")?.includes("application/json"))
    return json(415, { accepted: false });
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > 16384)
    return json(413, { accepted: false });
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return json(400, { accepted: false });
  }
  const { name, email, message } = data || {};
  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.length > 80 ||
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof message !== "string" ||
    message.trim().length < 10 ||
    message.length > 4000
  )
    return json(400, { accepted: false });
  const key = request.headers.get("idempotency-key");
  if (!key || !/^[a-f\d-]{36}$/i.test(key))
    return json(400, { accepted: false });
  const { RESEND_API_KEY, CONTACT_TO, CONTACT_FROM } = process.env;
  if (!RESEND_API_KEY || !CONTACT_TO || !CONTACT_FROM)
    return json(503, { accepted: false, code: "contact_not_configured" });
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify({
        from: CONTACT_FROM,
        to: [CONTACT_TO],
        reply_to: email.trim(),
        subject: "Contacto desde el portafolio",
        text: `Nombre: ${name.trim()}\nCorreo: ${email.trim()}\n\n${message.trim()}`,
      }),
    });
    const result = await response.json();
    if (!response.ok || typeof result?.id !== "string" || !result.id)
      return json(502, { accepted: false });
    return json(200, { accepted: true, id: result.id });
  } catch {
    return json(502, { accepted: false });
  }
}
