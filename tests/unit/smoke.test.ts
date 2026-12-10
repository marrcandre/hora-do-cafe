import { describe, expect, it } from "vitest";
import packageJson from "../../package.json";
import { appConfig } from "../../src/config/app";

describe("appConfig", () => {
  it("uses package.json as the single version source", () => {
    expect(appConfig.name).toBe("Hora do Café");
    expect(appConfig.version).toBe(packageJson.version);
  });
});
