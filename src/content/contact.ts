export interface ContactData {
  name: string;
  email: string;
  message: string;
}
export type ContactErrors = Partial<Record<keyof ContactData, string>>;
export function validateContact(data: ContactData): ContactErrors {
  const errors: ContactErrors = {};
  if (data.name.trim().length < 2 || data.name.trim().length > 80)
    errors.name = "Escribe tu nombre (entre 2 y 80 caracteres).";
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()) ||
    data.email.length > 254
  )
    errors.email = "Escribe un correo válido.";
  if (data.message.trim().length < 10 || data.message.trim().length > 4000)
    errors.message = "Escribe un mensaje de entre 10 y 4000 caracteres.";
  return errors;
}
export async function sendContact(
  data: ContactData,
  idempotencyKey: string,
  signal: AbortSignal,
) {
  const response = await fetch("/api/contact", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(data),
    signal,
  });
  const result = await response.json().catch(() => null);
  if (
    !response.ok ||
    result?.accepted !== true ||
    typeof result.id !== "string" ||
    !result.id
  ) {
    throw new Error(
      response.status === 503
        ? "El envío real está pendiente de configurar. No se ha confirmado ningún envío."
        : "No se pudo confirmar el envío. Conservamos tus datos para reintentar.",
    );
  }
}
