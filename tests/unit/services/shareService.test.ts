import { describe, expect, it, vi } from "vitest";
import { resolveShareUrl, shareOrCopy } from "../../../src/services/shareService";

describe("shareService", () => {
  it("uses the production address from local development and the current address in production", () => {
    expect(
      resolveShareUrl("http://localhost:4173/?mode=coffee#timer", "https://app.example"),
    ).toBe("https://app.example/");
    expect(resolveShareUrl("http://192.168.1.12:4173/", "https://app.example")).toBe(
      "https://app.example/",
    );
    expect(
      resolveShareUrl("https://app.example/?mode=coffee#timer", "https://other.example"),
    ).toBe("https://app.example/");
    expect(resolveShareUrl("http://localhost:4173/", "")).toBeNull();
    expect(resolveShareUrl("https://app.example/?mode=coffee", "")).toBe(
      "https://app.example/",
    );
  });

  it("falls back to copying when Web Share is unavailable or fails", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const data = {
      title: "Hora do Café",
      text: "Seu café, na medida certa.",
      url: "https://example.com",
    };

    await expect(shareOrCopy({ clipboard: { writeText } }, data)).resolves.toBe("copied");
    await expect(
      shareOrCopy(
        {
          share: vi.fn().mockRejectedValue(new Error("share failed")),
          clipboard: { writeText },
        },
        data,
      ),
    ).resolves.toBe("copied");
    expect(writeText).toHaveBeenCalledWith(data.url);
  });

  it("treats user cancellation as silent and exposes when copying is unavailable", async () => {
    const writeText = vi.fn();
    const abort = Object.assign(new Error("cancelled"), { name: "AbortError" });
    await expect(
      shareOrCopy(
        { share: vi.fn().mockRejectedValue(abort), clipboard: { writeText } },
        { url: "x" },
      ),
    ).resolves.toBe("cancelled");
    expect(writeText).not.toHaveBeenCalled();
    await expect(shareOrCopy({}, { url: "x" })).resolves.toBe("copy-unavailable");
  });

  it("tolerates clipboard API getters that throw", async () => {
    const target = Object.defineProperty({}, "clipboard", {
      get() {
        throw new DOMException("Clipboard denied", "SecurityError");
      },
    });
    await expect(shareOrCopy(target, { url: "https://example.com" })).resolves.toBe(
      "copy-unavailable",
    );
  });
});
