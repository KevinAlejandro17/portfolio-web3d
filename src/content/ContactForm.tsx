import { useId, useRef, useState, type FormEvent } from "react";
import {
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
  const form = useRef<HTMLFormElement>(null);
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
  function submit(event: FormEvent) {
    event.preventDefault();
    if (validate()) {
      setStatus("Demostración validada. No se ha enviado ningún mensaje.");
    }
  }
  return (
    <form
      className="contact-form"
      ref={form}
      onSubmit={submit}
      noValidate
      aria-label="Formulario de contacto"
    >
      <p>Este formulario es de demostración. Puedes comprobar la validación de los campos.</p>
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
        <button type="submit">Probar validación (sin enviar)</button>
      </div>
      <p role="status" aria-live="polite">
        {status}
      </p>
    </form>
  );
}
