import { test, expect } from "@playwright/test";
import contact from "../netlify/functions/contact.mjs";

const valid = {
  name: "Visitante",
  email: "visitor@example.com",
  message: "Prueba del adaptador, sin entrega real.",
};
const key = "12345678-1234-1234-1234-123456789abc";
function request(
  data: unknown = valid,
  options: { origin?: string; key?: string } = {},
) {
  return new Request("https://portfolio.example/api/contact", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": options.key ?? key,
      ...(options.origin ? { Origin: options.origin } : {}),
    },
    body: JSON.stringify(data),
  });
}

test("server rejects invalid contact, cross-origin requests and unconfigured delivery without contacting a provider", async () => {
  const original = { ...process.env };
  const originalFetch = globalThis.fetch;
  let calls = 0;
  try {
    for (const variable of ["RESEND_API_KEY", "CONTACT_TO", "CONTACT_FROM"])
      delete process.env[variable];
    globalThis.fetch = async () => {
      calls++;
      throw new Error("Provider must not be called");
    };
    expect(
      (await contact(new Request("https://portfolio.example/api/contact")))
        .status,
    ).toBe(405);
    expect(
      (await contact(request({ ...valid, email: "invalid" }))).status,
    ).toBe(400);
    expect(
      (await contact(request({ ...valid, message: "short" }))).status,
    ).toBe(400);
    expect(
      (await contact(request(valid, { origin: "https://other.example" })))
        .status,
    ).toBe(403);
    expect((await contact(request(valid, { key: "invalid" }))).status).toBe(
      400,
    );
    const unavailable = await contact(request());
    expect(unavailable.status).toBe(503);
    expect(await unavailable.json()).toEqual({
      accepted: false,
      code: "contact_not_configured",
    });
    expect(calls).toBe(0);
  } finally {
    process.env = original;
    globalThis.fetch = originalFetch;
  }
});

test("server forwards idempotency and reply-to; only provider acceptance produces success (mock evidence)", async () => {
  const original = { ...process.env };
  const originalFetch = globalThis.fetch;
  let outcome = "error";
  const calls: {
    url: string;
    headers: Headers;
    body: Record<string, unknown>;
  }[] = [];
  try {
    process.env.RESEND_API_KEY = "test-only-placeholder";
    process.env.CONTACT_TO = "recipient@example.com";
    process.env.CONTACT_FROM = "sender@example.com";
    globalThis.fetch = async (url, options) => {
      calls.push({
        url: String(url),
        headers: new Headers(options?.headers),
        body: JSON.parse(String(options?.body)),
      });
      if (outcome === "network") throw new Error("offline");
      return Response.json(outcome === "accepted" ? { id: "mock-id" } : {}, {
        status: outcome === "error" ? 422 : 200,
      });
    };
    expect((await contact(request())).status).toBe(502);
    outcome = "unconfirmed";
    expect((await contact(request())).status).toBe(502);
    outcome = "network";
    expect((await contact(request())).status).toBe(502);
    outcome = "accepted";
    const accepted = await contact(request());
    expect(accepted.status).toBe(200);
    expect(await accepted.json()).toEqual({ accepted: true, id: "mock-id" });
    expect(calls[0].url).toBe("https://api.resend.com/emails");
    expect(calls[0].headers.get("Idempotency-Key")).toBe(key);
    expect(calls[0].body.reply_to).toBe(valid.email);
    expect(calls[0].body.to).toEqual(["recipient@example.com"]);
    expect(calls[0].body).not.toHaveProperty("html");
  } finally {
    process.env = original;
    globalThis.fetch = originalFetch;
  }
});
