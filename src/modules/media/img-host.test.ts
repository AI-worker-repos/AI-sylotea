import { afterEach, describe, expect, it, vi } from "vitest";
import { uploadPrivateFile, buildSignedDownloadUrl } from "@/modules/media/img-host";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("uploadPrivateFile", () => {
  it("rejects empty bytes before calling fetch", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      uploadPrivateFile(new Uint8Array(), "invoice.pdf", "application/pdf", "key"),
    ).rejects.toThrow(/empty file bytes/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns the file id on 201 JSON success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 201,
        json: async () => ({ id: "file-abc-123" }),
      }),
    );

    const id = await uploadPrivateFile(
      new Uint8Array([0x25, 0x50, 0x44, 0x46]),
      "invoice-SYL-1.pdf",
      "application/pdf",
      "test-api-key",
    );
    expect(id).toBe("file-abc-123");

    const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://img.sylotea.com/upload-file.php");
    expect((init.headers as Record<string, string>)["X-API-Key"]).toBe("test-api-key");
    expect(init.body).toBeInstanceOf(FormData);
    const form = init.body as FormData;
    expect(form.get("visibility")).toBe("private");
    expect(form.get("file")).toBeTruthy();
  });

  it("throws when status is not 201", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 401,
        json: async () => ({ error: "bad key" }),
      }),
    );

    await expect(
      uploadPrivateFile(
        new Uint8Array([0x25, 0x50, 0x44, 0x46]),
        "invoice.pdf",
        "application/pdf",
        "bad",
      ),
    ).rejects.toThrow(/401/);
  });

  it("throws when response has no id", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 201,
        json: async () => ({}),
      }),
    );

    await expect(
      uploadPrivateFile(
        new Uint8Array([0x25, 0x50, 0x44, 0x46]),
        "invoice.pdf",
        "application/pdf",
        "key",
      ),
    ).rejects.toThrow(/no id/i);
  });
});

describe("buildSignedDownloadUrl", () => {
  it("builds an HMAC download URL without exposing a long-lived path", () => {
    const url = buildSignedDownloadUrl("file-1", "secret-key", 300);
    expect(url.startsWith("https://img.sylotea.com/download.php?")).toBe(true);
    expect(url).toContain("f=file-1");
    expect(url).toContain("exp=");
    expect(url).toContain("sig=");
  });
});
