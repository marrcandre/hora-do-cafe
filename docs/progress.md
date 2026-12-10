# Registro de Progresso — Hora do Café v0.1.0

## Status Geral

| Etapa / Tarefa                         | Status                       | Observações                                                                                          |
| :------------------------------------- | :--------------------------- | :--------------------------------------------------------------------------------------------------- |
| Etapa 0 — Análise e Planejamento       | Concluída                    | Aprovada em 2026-12-10; repositórios `hora-de-lavar` e `julib` inspecionados em modo somente leitura |
| T1 — Fundação, qualidade e docs        | Concluída                    | Fundação criada, `@lucide/vue`, `npm run check` e `npm audit --omit=dev` aprovados                   |
| T2 — Domínio puro (100% cobertura)     | Em andamento                 | —                                                                                                    |
| T3 — Serviços, persistência e stores   | Pendente                     | —                                                                                                    |
| T4 — Interface principal C+B           | Pendente                     | —                                                                                                    |
| T5 — Configurações e Sobre             | Aguardando homologação de T4 | —                                                                                                    |
| T6 — Identidade, PWA, offline e SEO/OG | Aguardando homologação de T4 | —                                                                                                    |
| T7 — E2E, auditoria e QA mobile        | Aguardando T5–T6             | —                                                                                                    |
| T8 — Homologação final                 | Pendente                     | —                                                                                                    |
| T9 — Release v0.1.0                    | Pendente de autorização      | —                                                                                                    |

---

## Diário de Execução

### 2026-12-10 — Etapa 0 e Baseline

- **Referências inspecionadas (somente leitura):**
  - `hora-de-lavar` (`https://github.com/marrcandre/hora-de-lavar`, commit `1614b6b`): confirmados autoria (`Marco André Mendes`), licença `MIT`, links (`github.com/marrcandre`, `linkedin.com/in/marrcandre/`, `marcoandre@gmail.com`), padrão da tela `Sobre`, dados Pix (`marcoandre@gmail.com`, `MARCO ANDRE MENDES`, `JOINVILLE`), configuração Workbox (`registerType: "prompt"`, `skipWaiting: false`, `clientsClaim: false`), headers `vercel.json` e estilo ESLint/Prettier.
  - `julib` (`https://github.com/marrcandre/julib`, commit `dd15d8a`): confirmada organização geral de governança e releases.
- **Ambiente local verificado:** `git 2.56.1`, `node v26.13.1`, `npm 12.2.2`, `/usr/bin/firefox` no PATH (sem Chrome/Playwright global instalado).
- **Decisões registradas:** Opção A para presets personalizados; precedência de restaurar últimos valores com preservação de timers/cronômetros ativos; coordenação multi-aba para evitar alarmes duplicados; escopo enxuto sem features futuras.
- **Próximo passo:** Commit de baseline em `main`, criação da branch `feat/v0.1.0-mvp` e início da tarefa T1.

### 2026-12-10 — T1: Fundação do projeto, qualidade e documentação viva

- **Arquivos criados:** `.nvmrc`, `.gitignore`, `.prettierignore`, `.prettierrc.json`, `LICENSE`, `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `eslint.config.js`, `vite.config.ts`, `playwright.config.ts`, `.github/workflows/ci.yml`, `index.html`, `src/env.d.ts`, `src/config/app.ts`, `src/config/author.ts`, `src/App.vue`, `src/main.ts`, `tests/setup.ts`, `tests/unit/smoke.test.ts`, `README.md`, `CHANGELOG.md`, `docs/architecture.md`.
- **Decisões e achados:**
  - Substituído `lucide-vue-next` por `@lucide/vue` (`^1.0.0`) após aviso de depreciação durante instalação.
  - Mantido `typescript ~5.9.3` para compatibilidade estrita com `typescript-eslint` (`>=4.8.4 <6.1.0`).
  - Padronizado Node `24` (LTS) em `.nvmrc`, `engines` e `.github/workflows/ci.yml`.
  - Adicionado `.prettierignore` para preservar intactos `AGENTS.md`, `PROMPT-INICIAL.md` e `docs/reference/`.
- **Evidências:**
  - `npm audit --omit=dev`: `found 0 vulnerabilities`.
  - `npm run check` (`lint`, `format:check`, `typecheck`, `test:coverage`, `build`): todos aprovados (`1 passed` em `tests/unit/smoke.test.ts`; build `dist/` gerado em `379ms`).
- **Revisão técnica (passagem própria separada — limitação: sem agente revisor independente):** verificado que `AGENTS.md`, `PROMPT-INICIAL.md` e `docs/reference/hora-do-cafe-v9.html` não sofreram alterações em relação ao baseline (`5e9ac0d`), nenhum segredo foi incluído e todos os scripts obrigatórios funcionam.
- **Próximo passo:** Executar T2 (domínio puro em `src/domain/` com 100% de cobertura).
