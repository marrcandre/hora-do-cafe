import packageJson from "../../package.json";

export const appConfig = {
  name: "Hora do Café",
  slug: "hora-do-cafe",
  slogan: "Seu café, na medida certa.",
  version: import.meta.env.VITE_APP_VERSION ?? packageJson.version,
  repositoryUrl: null,
  productionUrl: null,
} as const;
