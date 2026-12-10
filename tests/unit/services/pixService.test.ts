import { describe, expect, it } from "vitest";
import {
  buildPixPayload,
  crc16,
  generatePixQrDataUrl,
  PIX_CITY,
  PIX_KEY,
  PIX_MERCHANT_NAME,
} from "../../../src/services/pixService";

describe("pixService", () => {
  it("builds a valid Pix BR Code payload with the confirmed recipient", () => {
    expect(crc16("123456789")).toBe("29B1");
    expect(PIX_KEY).toBe("marcoandre@gmail.com");
    expect(PIX_MERCHANT_NAME).toBe("MARCO ANDRE MENDES");
    expect(PIX_CITY).toBe("JOINVILLE");

    const payload = buildPixPayload();
    expect(payload).toContain("BR.GOV.BCB.PIX");
    expect(payload).toContain(PIX_KEY);
    expect(payload.endsWith(crc16(payload.slice(0, -4)))).toBe(true);
  });

  it("generates the QR as a local PNG data URL", async () => {
    await expect(generatePixQrDataUrl()).resolves.toMatch(/^data:image\/png;base64,/);
  });
});
