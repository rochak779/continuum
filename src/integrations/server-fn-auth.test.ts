import { runWithStartContext } from "@tanstack/start-storage-context";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { resolveAlertFn } from "./alerts/resolve-alert-fn";
import { extractDocumentFieldsFn } from "./document-extraction/extract-document-fields-fn";

const request = new Request("https://continuum.test/_serverFn/x", { method: "POST" });

vi.mock("@tanstack/react-start/server", () => ({ getRequest: () => request }));

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "https://project.supabase.test");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
});

interface ServerFn {
  __executeServer(opts: { data: unknown }): Promise<{ error?: unknown }>;
}

// Server functions are public HTTP endpoints. attachSupabaseAuth in
// src/start.ts only adds the caller's token; it never turns anyone away.
function callWithoutSigningIn(fn: unknown, data: unknown) {
  const context = { request, contextAfterGlobalMiddlewares: {}, executedRequestMiddlewares: new Set() };
  return runWithStartContext(context as never, () =>
    (fn as ServerFn).__executeServer({ data }),
  );
}

describe("server functions that touch private data", () => {
  it.each([
    [
      "extractDocumentFieldsFn",
      extractDocumentFieldsFn,
      { storagePath: "user/vendor/file.pdf", contentType: "application/pdf" },
    ],
    [
      "resolveAlertFn",
      resolveAlertFn,
      { alertId: "a1", resolutionType: "false_positive", reason: "r" },
    ],
  ])("%s turns away a request that isn't signed in", async (_name, fn, data) => {
    const { error } = await callWithoutSigningIn(fn, data);
    expect(String(error)).toMatch(/Unauthorized/);
  });
});
