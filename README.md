# Hora do Café

> Seu café, na medida certa.

Aplicação web progressiva (PWA) mobile-first, offline-first e local-first para cálculo de proporções de café e água, acompanhada de timer regressivo e cronômetro independentes.

## Recursos previstos na v0.1.0

- **Calculadora de preparo:** modos Café, Água e Proporção com presets do protótipo e valores personalizados.
- **Timer e cronômetro independentes:** cálculo baseado em timestamps, preservação ao alternar abas, recuperação após recarregamento e alarme contínuo com respeito às preferências de som/vibração e Wake Lock.
- **Persistência local:** armazenamento versionado em `localStorage`, validação defensiva e migração da chave legada `horaCafe`.
- **Experiência offline e temas:** combinação visual C+B com temas claro, escuro e sistema.

## Stack

- Vue 3 (`<script setup lang="ts">`) + Pinia + Lucide
- Vite + TypeScript strict + vite-plugin-pwa (Workbox)
- Vitest (`@vitest/coverage-v8`) + Playwright
- ESLint + Prettier

## Desenvolvimento

Requer Node LTS (padronizado em `.nvmrc`: Node 24).

```bash
npm ci
npm run dev
```

### Scripts disponíveis

- `npm run dev` — servidor de desenvolvimento Vite
- `npm run build` — verificação de tipos + build de produção em `dist/`
- `npm run preview` — pré-visualização local do build de produção
- `npm run typecheck` — checagem estrita com `vue-tsc`
- `npm run lint` — ESLint
- `npm run format:check` — checagem de formatação Prettier
- `npm run test:run` — suíte unitária Vitest
- `npm run test:coverage` — suíte unitária com cobertura
- `npm run test:e2e` — build + suíte E2E Playwright
- `npm run check` — executa todas as verificações obrigatórias

## Documentação

- [Regras permanentes](AGENTS.md)
- [Arquitetura](docs/architecture.md)
- [Plano de implementação](docs/implementation-plan.md)
- [Registro de progresso](docs/progress.md)
- [Protótipo aprovado](docs/reference/hora-do-cafe-v9.html)

## Licença

Distribuído sob a [Licença MIT](LICENSE).
