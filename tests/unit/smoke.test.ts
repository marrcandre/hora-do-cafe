import { describe, expect, it } from "vitest";
import packageJson from "../../package.json";
import { appConfig } from "../../src/config/app";

describe("appConfig", () => {
  it("uses package.json as the single version source", () => {
    expect(appConfig.name).toBe("Hora do Café");
    expect(appConfig.version).toBe(packageJson.version);
  });

  it("uses the confirmed public repository and production URL", () => {
    expect(appConfig.repositoryUrl).toBe("https://github.com/marrcandre/hora-do-cafe");
    expect(appConfig.productionUrl).toBe("https://hora-do-cafe-app.vercel.app");
  });
});
