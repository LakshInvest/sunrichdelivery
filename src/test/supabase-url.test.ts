import { describe, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { BROWSER_SUPABASE_URL, browserStorageUrl } from "@/lib/supabase-url";
import { cleanLook } from "@/lib/delivery-look";

const legacyOrigin = `https://nxlmiovntfdsunqydrqd.${["supabase", "co"].join(".")}`;

describe("Sunrich public Supabase endpoint", () => {
  it("keeps the app client on the custom host even with regenerated legacy environment values", () => {
    vi.stubEnv("VITE_SUPABASE_URL", legacyOrigin);
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "test-publishable-key");
    try {
      expect(supabase.storage.from("operations").getPublicUrl("team/test.jpg").data.publicUrl)
        .toBe("https://api.sunrich.in/storage/v1/object/public/operations/team/test.jpg");
      expect(supabase.realtime.endPoint).toBe("wss://api.sunrich.in/realtime/v1/websocket");
    } finally { vi.unstubAllEnvs(); }
  });
  it("uses the custom endpoint for public storage and realtime", () => {
    expect(BROWSER_SUPABASE_URL).toBe("https://api.sunrich.in");
    const client = createClient(BROWSER_SUPABASE_URL, "test-publishable-key", { auth: { persistSession: false } });
    expect(client.storage.from("operations").getPublicUrl("team/test.jpg").data.publicUrl)
      .toBe("https://api.sunrich.in/storage/v1/object/public/operations/team/test.jpg");
    expect(client.realtime.endPoint).toBe("wss://api.sunrich.in/realtime/v1/websocket");
  });
  it("repairs existing signed storage URLs and preserves the token", () => {
    expect(browserStorageUrl(`${legacyOrigin}/storage/v1/object/sign/operations/a.jpg?token=sample`))
      .toBe("https://api.sunrich.in/storage/v1/object/sign/operations/a.jpg?token=sample");
  });
  it("repairs persisted login and launch branding without changing text", () => {
    expect(cleanLook({ logo_url: `${legacyOrigin}/storage/v1/object/public/catalogue/logo.png`, launch_text: "Sunrich" }))
      .toEqual({ logo_url: "https://api.sunrich.in/storage/v1/object/public/catalogue/logo.png", launch_text: "Sunrich" });
  });
  it("converts server-generated download links to the public endpoint", () => {
    expect(browserStorageUrl("http://internal:8000/storage/v1/object/sign/photo-backups/a.zip?token=sample", "http://internal:8000"))
      .toBe("https://api.sunrich.in/storage/v1/object/sign/photo-backups/a.zip?token=sample");
  });
  it("leaves unrelated URLs and local photo previews alone", () => {
    for (const value of ["https://example.com/photo.jpg", "data:image/png;base64,test", "blob:https://delivery.sunrich.in/test", "team/test.jpg"])
      expect(browserStorageUrl(value)).toBe(value);
  });
});