import { describe, expect, it } from "vitest";
import { appConfig } from "../../src/config/app";

describe("appConfig", () => {
  it("exposes version and identity", () => {
    expect(appConfig.name).toBe("Hora do Café");
    expect(appConfig.version).toBe("0.1.0");
  });
});
