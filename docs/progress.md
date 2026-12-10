# Registro de Progresso — Hora do Café v0.1.0

## Status Geral

| Etapa / Tarefa                         | Status                       | Observações                                                                                          |
| :------------------------------------- | :--------------------------- | :--------------------------------------------------------------------------------------------------- |
| Etapa 0 — Análise e Planejamento       | Concluída                    | Aprovada em 2026-12-10; repositórios `hora-de-lavar` e `julib` inspecionados em modo somente leitura |
| T1 — Fundação, qualidade e docs        | Concluída                    | Fundação criada, `@lucide/vue`, `npm run check` e `npm audit --omit=dev` aprovados                   |
| T2 — Domínio puro (100% cobertura)     | Concluída                    | 6 módulos em `src/domain/`, 25 testes unitários, 100% statements/branches/functions/lines            |
| T3 — Serviços, persistência e stores   | Concluída                    | 5 serviços + `appStore.ts`, 40 testes passando, 92,55% linhas globais / 100% domínio                 |
| T4 — Interface principal C+B           | Em andamento                 | —                                                                                                    |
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

### 2026-12-10 — T2: Domínio puro e testes unitários (100% de cobertura)

- **Arquivos criados:** `src/domain/presets.ts`, `src/domain/calculator.ts`, `src/domain/timer.ts`, `src/domain/stopwatch.ts`, `src/domain/settings.ts`, `src/domain/storageSchema.ts`, além dos testes `tests/unit/domain/calculator.test.ts`, `tests/unit/domain/timer.test.ts`, `tests/unit/domain/stopwatch.test.ts` e `tests/unit/domain/settingsAndStorage.test.ts`.
- **Regras implementadas e testadas:**
  - Fórmulas puras sem arredondamento intermediário, parsing pt-BR (vírgula/ponto), limites positivos finitos e presets idênticos ao protótipo v9.
  - Máquinas de estado independentes para timer (`idle | running | paused | completed | alarm`) e cronômetro (`idle | running | paused`), cálculo por timestamps (`deadlineMs`, `startedAtMs`, `accumulatedMs`) e relógio injetável.
  - Bloqueio de alteração de duração enquanto timer estiver `running`, `paused` ou `alarm`; preservação contra saltos negativos do relógio do sistema.
  - Schema versionado (`horaDoCafe:v1`, versão 1), validação defensiva contra corrupção e migração da chave legada `horaCafe`.
- **Evidências:** `npm run check` aprovado; `vitest run --coverage`: `5 passed (25 tests)` e **100% Statements / 100% Branches / 100% Functions / 100% Lines** em todo `src/domain/`.
- **Revisão técnica (passagem própria separada — limitação: sem agente revisor independente):** verificado zero imports de DOM/Vue/storage em `src/domain/`, ausência de `any`, invariantes de relógio e cobertura integral sem testes artificiais.
- **Próximo passo:** Executar T3 (serviços de infraestrutura, persistência, áudio/vibração/WakeLock, sincronização multi-aba e stores Pinia).

### 2026-12-10 — T3: Serviços de infraestrutura, persistência, multi-aba e stores Pinia

- **Arquivos criados:** `src/services/storageService.ts`, `src/services/audioService.ts`, `src/services/vibrationService.ts`, `src/services/wakeLockService.ts`, `src/services/tabSyncService.ts`, `src/stores/appStore.ts`, e testes `tests/unit/services/storageService.test.ts`, `tests/unit/services/audioService.test.ts`, `tests/unit/services/vibrationAndWakeLock.test.ts`, `tests/unit/services/tabSyncService.test.ts`, `tests/unit/stores/appStore.test.ts`.
- **Decisões e achados:**
  - `TabSyncService` coordena múltiplas abas via `BroadcastChannel("hora-do-cafe-sync")`, eventos `storage` e lease temporal (`horaDoCafe:alarmLease`, TTL 4s), evitando alarmes sonoros/vibratórios duplicados e garantindo transferência de liderança quando a aba líder é fechada.
  - Durante os testes multi-aba, foi detectada e corrigida uma condição de corrida onde `persistAndNotify()` era chamado antes da aquisição de lease pela aba que detectou o vencimento do timer, além de garantir liberação explícita do lease em `TabSyncService.stop()`.
  - `VibrationService` repete o padrão vibratório enquanto o alarme estiver ativo até parada explícita.
  - Persistência ocorre exclusivamente em transições de estado e configurações, nunca a cada tick.
- **Evidências:** `npm run check` aprovado (`10 passed, 40 tests`; `domain` 100%, `services` 90,9% linhas, `appStore.ts` 87,28% linhas; `vite build` em 129ms).
- **Revisão técnica (passagem própria separada — limitação: sem agente revisor independente):** verificada resiliência a falhas de `localStorage`, autoplay bloqueado, ausência de `WakeLock`/`vibrate`, e preservação de contagens ativas ao restaurar padrões.
- **Próximo passo:** Executar T4 (interface principal C+B fiel ao protótipo v9 e validação visual).
