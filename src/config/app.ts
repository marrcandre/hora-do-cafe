import packageJson from "../../package.json";

export const appConfig = {
  name: "Hora do Café",
  slug: "hora-do-cafe",
  slogan: "Seu café, na medida certa.",
  version: packageJson.version,
  repositoryUrl: null,
  productionUrl: null,
} as const;
