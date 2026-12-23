import { expect, test } from "@playwright/test";

// The HTTP contract does not depend on the viewport.
test.skip(({ isMobile }) => isMobile, "API checks run once");

const ask = (text: string) => ({
  messages: [{ id: "1", role: "user", parts: [{ type: "text", text }] }],
});

test.describe("API", () => {
  test("health reports offline mode and the knowledge base", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.ok()).toBe(true);
    const body = await res.json();
    expect(body).toMatchObject({ status: "ok", mode: "offline", knowledgeBase: { company: "Nilora Technologies" } });
  });

  test("streams a cited answer", async ({ request }) => {
    const res = await request.post("/api/chat", { data: ask("Do you offer a free trial?") });
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/event-stream");
    expect(await res.text()).toContain("[faq.trial]");
  });

  test("rejects a malformed request", async ({ request }) => {
    const res = await request.post("/api/chat", { data: { messages: [{ role: "system", content: "x" }] } });
    expect(res.status()).toBe(400);
    expect(await res.json()).toMatchObject({ error: "invalid_request" });
  });

  test("rejects an over-long question", async ({ request }) => {
    const res = await request.post("/api/chat", { data: ask("a".repeat(2_001)) });
    expect(res.status()).toBe(413);
  });

  test("rejects a cross-site request", async ({ request }) => {
    const res = await request.post("/api/chat", {
      data: ask("hello"),
      headers: { origin: "https://evil.example" },
    });
    expect(res.status()).toBe(403);
  });
});

test.describe("security headers", () => {
  test("the app cannot be framed", async ({ request }) => {
    const res = await request.get("/");
    expect(res.headers()["x-frame-options"]).toBe("DENY");
    expect(res.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  });

  test("the embed can be framed by any site", async ({ request }) => {
    const res = await request.get("/embed?lang=en");
    expect(res.headers()["x-frame-options"]).toBeUndefined();
    expect(res.headers()["content-security-policy"]).toContain("frame-ancestors *");
  });
});
