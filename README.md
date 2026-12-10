# Hora do Café

> Seu café, na medida certa.

Aplicação web mobile-first e local-first para cálculo de proporções de café e água, acompanhada de timer regressivo e cronômetro independentes.

## Recursos implementados

- **Calculadora de preparo:** modos Café, Água e Proporção com presets do protótipo e valores personalizados.
- **Timer e cronômetro independentes:** cálculo baseado em timestamps, preservação ao alternar abas, recuperação após recarregamento e alarme contínuo com respeito às preferências de som/vibração e Wake Lock.
- **Persistência local:** armazenamento versionado em `localStorage`, validação defensiva e migração da chave legada `horaCafe`.
- **Interface principal:** combinação C+B compacta, mobile-first, com temas claro, escuro e sistema; o tema sistema acompanha a preferência atual do dispositivo.
- **Configurações:** tema, proporção e duração padrão, restauração dos últimos valores, som, vibração e Wake Lock; confirmação ao restaurar padrões sem interromper contagens ativas.
- **Sobre:** autoria, licença MIT, privacidade, projetos relacionados confirmados, compartilhamento com fallback para cópia e apoio Pix com QR gerado localmente.
- **Acessibilidade:** rótulos, ícones decorativos ocultos de leitores de tela, foco visível, controles com alvos de pelo menos 44 px e suporte a teclado.
- **PWA:** instalação quando suportada, app shell e recursos locais preparados para uso offline após a primeira carga; atualizações aguardam ação explícita e não podem ser aplicadas enquanto uma contagem estiver ativa.
- **Identidade:** ícones e imagem de compartilhamento da xícara com relógio escolhida em T6; os metadados que exigem URL HTTPS absoluta permanecem pendentes da confirmação do endereço público.

O app não garante alarme sonoro quando a página está fechada ou suspensa pelo navegador/sistema. Veja [arquitetura e limitações](docs/architecture.md#5-limitações-conhecidas-da-plataforma-web) e o [registro de progresso](docs/progress.md).

## Stack

- Vue 3 (`<script setup lang="ts">`) + Pinia + Lucide
- QR Pix gerado localmente (`qrcode`)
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
- `npm run test:e2e:cross-browser` — suíte E2E completa em Chromium e Firefox (instale os browsers com `npx playwright install chromium firefox`)
- `npm run check` — executa todas as verificações obrigatórias

## Documentação

- [Regras permanentes](AGENTS.md)
- [Arquitetura](docs/architecture.md)
- [Plano de implementação](docs/implementation-plan.md)
- [Registro de progresso](docs/progress.md)
- [Evidências visuais e E2E da T4](docs/qa/t4/README.md)
- [Evidências visuais e E2E da T5](docs/qa/t5/README.md)
- [Evidências de identidade e PWA da T6](docs/qa/t6/README.md)
- [Evidências de QA da T7](docs/qa/t7/README.md)
- [Relatório de prontidão e homologação da T8](docs/qa/t8/README.md)
- [Checklist de publicação da v0.1.0](docs/release-checklist-v0.1.0.md)
- [Proposta de release notes da v0.1.0](docs/release-notes-v0.1.0-proposal.md)
- [Guia manual Android/iOS/desktop](docs/manual-qa-mobile.md)
- [Protótipo aprovado](docs/reference/hora-do-cafe-v9.html)

## Licença

Distribuído sob a [Licença MIT](LICENSE).
