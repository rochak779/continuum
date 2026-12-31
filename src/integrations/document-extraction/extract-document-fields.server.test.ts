import { afterEach, describe, expect, it, vi } from "vitest";

import { extractDocumentFields } from "./extract-document-fields.server";

afterEach(() => vi.restoreAllMocks());

describe("extractDocumentFields", () => {
  it("downloads with the caller's own client, so storage rules decide what they can read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const download = vi.fn(async () => ({ data: null, error: new Error("Object not found") }));
    const from = vi.fn(() => ({ download }));

    const result = await extractDocumentFields({ storage: { from } } as never, {
      storagePath: "another-user/vendor/file.pdf",
      contentType: "application/pdf",
    });

    expect(from).toHaveBeenCalledWith("continuum-vendor-documents");
    expect(download).toHaveBeenCalledWith("another-user/vendor/file.pdf");
    expect(result).toEqual({ itemLabel: null, expiryDate: null, extractedText: null });
  });
});
