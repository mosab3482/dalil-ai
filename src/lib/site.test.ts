import { describe, expect, it } from "vitest";
import { resolveSiteUrl } from "./site";

describe("resolveSiteUrl", () => {
  it("prefers an explicit NEXT_PUBLIC_SITE_URL", () => {
    expect(
      resolveSiteUrl({
        NEXT_PUBLIC_SITE_URL: "https://dalil.example.com",
        VERCEL_PROJECT_PRODUCTION_URL: "dalil-ai.vercel.app",
      }),
    ).toBe("https://dalil.example.com");
  });

  it("uses the Vercel production domain when no URL is configured", () => {
    expect(
      resolveSiteUrl({
        VERCEL_PROJECT_PRODUCTION_URL: "dalil-ai.vercel.app",
        VERCEL_URL: "dalil-ai-abc123.vercel.app",
      }),
    ).toBe("https://dalil-ai.vercel.app");
  });

  it("falls back to the deployment URL, then to localhost", () => {
    expect(resolveSiteUrl({ VERCEL_URL: "dalil-ai-abc123.vercel.app" })).toBe(
      "https://dalil-ai-abc123.vercel.app",
    );
    expect(resolveSiteUrl({})).toBe("http://localhost:3000");
  });

  it("treats empty values as unset", () => {
    expect(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "", VERCEL_PROJECT_PRODUCTION_URL: "" })).toBe(
      "http://localhost:3000",
    );
  });
});
