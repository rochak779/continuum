// src/integrations/document-extraction/extract-document-fields-fn.ts
//
// TanStack Start server function wrapper around extractDocumentFields.
// Client code calls this instead of importing the .server.ts module
// directly, keeping the AI call server-only. Auth is enforced by
// requireSupabaseAuth, and the file is downloaded with the caller's own
// client, so the bucket's storage policies limit them to their own folder.

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export interface ExtractDocumentFieldsFnInput {
  storagePath: string;
  contentType: string;
}

function validateInput(input: ExtractDocumentFieldsFnInput): ExtractDocumentFieldsFnInput {
  if (!input || typeof input.storagePath !== "string" || !input.storagePath) {
    throw new Error("storagePath is required");
  }
  if (typeof input.contentType !== "string" || !input.contentType) {
    throw new Error("contentType is required");
  }
  return { storagePath: input.storagePath, contentType: input.contentType };
}

export const extractDocumentFieldsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(validateInput)
  .handler(async ({ data, context }) => {
    const { extractDocumentFields } = await import("./extract-document-fields.server");
    return extractDocumentFields(context.supabase, data);
  });
