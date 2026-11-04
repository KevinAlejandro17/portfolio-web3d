import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  sendContact,
  validateContact,
  type ContactData,
  type ContactErrors,
} from "./contact";

export default function ContactForm() {
  const id = useId();
  const [data, setData] = useState<ContactData>({
    name: "",
    email: "",
    message: "",
  });
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const pending = useRef(false);
  const abort = useRef<AbortController | null>(null);
  const attempt = useRef({ payload: "", key: "" });
  useEffect(() => () => abort.current?.abort(), []);
  function validate() {
    const next = validateContact(data);
    setErrors(next);
    const field = Object.keys(next)[0];
    if (field) {
      setStatus("Revisa los campos indicados.");
      form.current?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
      return false;
    }
    return true;
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending.current || !validate()) return;
    pending.current = true;
    setSending(true);
    setStatus("Enviando mensaje…");
    const clean = {
      name: data.name.trim(),
      email: data.email.trim(),
      message: data.message.trim(),
    };
    const payload = JSON.stringify(clean);
    if (attempt.current.payload !== payload)
      attempt.current = { payload, key: crypto.randomUUID() };
    const controller = new AbortController();
    abort.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      await sendContact(clean, attempt.current.key, controller.signal);
      setStatus(
        "El servicio aceptó tu mensaje. La entrega al destinatario aún no está verificada.",
      );
    } catch (error) {
      if (controller.signal.aborted)
        setStatus(
          "El envío se interrumpió. No se ha confirmado la aceptación. Puedes reintentar.",
        );
      else
        setStatus(
          error instanceof Error
            ? error.message
            : "No se pudo confirmar el envío.",
        );
    } finally {
      clearTimeout(timeout);
      pending.current = false;
      setSending(false);
    }
  }
  return (
    <form
      className="contact-form"
      ref={form}
      onSubmit={submit}
      noValidate
      aria-label="Formulario de contacto"
      aria-busy={sending}
    >
      <p>
        Envío real pendiente de configurar: faltan proveedor, remitente y
        destinatario confirmados. La demostración solo comprueba la validación.
      </p>
      {(["name", "email", "message"] as const).map((field) => (
        <div key={field}>
          <label htmlFor={`${id}-${field}`}>
            {
              {
                name: "Nombre",
                email: "Correo electrónico",
                message: "Mensaje",
              }[field]
            }
          </label>
          {field === "message" ? (
            <textarea
              id={`${id}-${field}`}
              name={field}
              value={data[field]}
              onChange={(e) => setData({ ...data, [field]: e.target.value })}
              required
              minLength={10}
              maxLength={4000}
              disabled={sending}
              aria-invalid={!!errors[field]}
              aria-describedby={
                errors[field] ? `${id}-${field}-error` : undefined
              }
              rows={6}
            />
          ) : (
            <input
              id={`${id}-${field}`}
              name={field}
              type={field === "email" ? "email" : "text"}
              autoComplete={field === "email" ? "email" : "name"}
              value={data[field]}
              onChange={(e) => setData({ ...data, [field]: e.target.value })}
              required
              maxLength={field === "email" ? 254 : 80}
              disabled={sending}
              aria-invalid={!!errors[field]}
              aria-describedby={
                errors[field] ? `${id}-${field}-error` : undefined
              }
            />
          )}
          {errors[field] && (
            <p className="field-error" id={`${id}-${field}-error`}>
              {errors[field]}
            </p>
          )}
        </div>
      ))}
      <div className="form-actions">
        <button type="submit" disabled={sending}>
          {sending ? "Enviando…" : "Enviar mensaje"}
        </button>
        <button
          type="button"
          disabled={sending}
          onClick={() => {
            if (validate())
              setStatus(
                "Demostración validada. No se ha enviado ningún mensaje.",
              );
          }}
        >
          Probar validación (sin enviar)
        </button>
      </div>
      <p role="status" aria-live="polite">
        {status}
      </p>
    </form>
  );
}
