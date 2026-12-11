import packageJson from "../../package.json";

export const appConfig = {
  name: "Hora do Café",
  slug: "hora-do-cafe",
  slogan: "Seu café, na medida certa.",
  version: packageJson.version,
  repositoryUrl: "https://github.com/marrcandre/hora-do-cafe",
  productionUrl: "https://hora-do-cafe-app.vercel.app",
} as const;
