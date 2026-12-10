# Registro de Progresso — Hora do Café v0.1.0

## Status Geral

| Etapa / Tarefa                         | Status                             | Observações                                                                                                   |
| :------------------------------------- | :--------------------------------- | :------------------------------------------------------------------------------------------------------------ |
| Etapa 0 — Análise e Planejamento       | Concluída                          | Aprovada em 2026-12-10; repositórios `hora-de-lavar` e `julib` inspecionados em modo somente leitura          |
| T1 — Fundação, qualidade e docs        | Concluída                          | Baseline refeita sob Node 24; lint, formato, tipos, unitários, cobertura, build e audit de produção aprovados |
| T2 — Domínio puro (100% cobertura)     | Concluída                          | 6 módulos em `src/domain/`; 100% em linhas, funções, branches e statements                                    |
| T3 — Serviços, persistência e stores   | Concluída com correções            | Falhas de storage, eleição multi-aba, parada remota, Wake Lock e corrida de áudio cobertas por regressões     |
| T4 — Interface principal C+B           | Homologada manualmente             | Aprovação registrada em 2026-12-10; evidências preservadas em `docs/qa/t4/`                                   |
| T5 — Configurações e Sobre             | Concluída                          | Revisão independente corrigida; 77 unitários, 7 E2E, build e audit de produção aprovados                      |
| T6 — Identidade, PWA, offline e SEO/OG | Concluída com pendência externa    | Opção C escolhida; canonical e URLs absolutas aguardam domínio HTTPS confirmado                               |
| T7 — E2E, auditoria e QA               | Concluída; QA manual pendente      | 24/24 Chromium/Firefox na T7; WebKit 12/12 em container na T8; Safari/iOS e QA manual pendentes               |
| T8 — Homologação final                 | Em preparação; aguarda homologação | Preview local ativo; HTTPS físico exige autorização específica; nenhum deployment feito                       |
| T9 — Release v0.1.0                    | Pendente de autorização            | Sem push, merge, tag, deploy ou publicação                                                                    |

---

## Diário de Execução

### 2026-12-10 — Homologação da T4 e autorização de continuidade

- Marco confirmou a homologação visual da T4 e autorizou implementação, revisão e validação autônomas das tarefas T5, T6 e T7.
- A implementação começa pela T5, conforme solicitado. A T6 mantém um checkpoint para escolha explícita de uma entre três propostas de identidade visual; a T7 termina com relatório para aprovação final.
- A T4 permanece encerrada e seus testes/screenhots permanecem como evidências; nenhuma alteração significativa na tela principal foi autorizada. T8 e T9 não estão autorizadas nesta etapa.
- Preservar a branch `feat/v0.1.0-mvp`, os commits existentes e o histórico do Antigravity; executar localmente, sem remotes, push, merge ou publicação.

### 2026-12-10 — T5: Configurações, Sobre e revisão independente

- **Implementação:** preferências de tema, proporção e duração padrão, restauração dos últimos valores, som/teste, vibração, Wake Lock, orientação de instalação, confirmação para restaurar padrões, página Sobre, compartilhamento Web Share/clipboard e QR Pix local.
- **Referências:** Hora de Lavar e Julib foram inspecionados nos projetos locais somente para leitura. A tela Sobre segue a leitura editorial do Hora de Lavar e a complementa com links e autoria verificados no Julib.
- **Disponibilidade externa verificada:** `https://hora-do-cafe.vercel.app` responde HTTP 200, mas seu HTML descreve outro aplicativo (intervalo para café); `https://github.com/marrcandre/hora-do-cafe` responde 404. O repositório `https://github.com/marrcandre/hora-de-lavar` também responde 404; o app Hora de Lavar e o projeto Julib respondem 200, e o repositório Julib está acessível.
- **Decisões após revisão independente:** não exibir nem compartilhar a URL de produção candidata; deixar `productionUrl` e `repositoryUrl` sem configuração até confirmar endereços corretos. Em execução local sem URL pública confirmada, a tela explica a limitação e não mostra uma ação que compartilhe `localhost`. O link de código-fonte do Hora de Lavar foi removido enquanto retorna 404. A descrição da duração padrão foi alinhada à precedência aprovada: ela é usada em nova sessão quando “Restaurar os últimos valores usados” está desativado; com a opção ativada, restaura-se a duração anterior. Contagens ativas continuam preservadas.
- **Revisão independente:** um agente revisou a T5 em passagem separada, sem modificar arquivos nem executar testes. Encontrou três pontos: URL pública candidata apontava para outro aplicativo (corrigido), link do repositório Hora de Lavar retorna 404 (corrigido) e texto da duração padrão divergia da precedência (corrigido). Também confirmou bons resultados de acessibilidade visual em 390 × 844.
- **Validação final:** em Node `v24.24.0`/npm `11.21.1`, `npm ci`, `npm ls --depth=0`, `npm run check` e `npm run test:e2e` aprovados. Foram aprovados 77 testes unitários em 16 arquivos e 7 testes E2E; lint, formatação, typecheck e build também passaram. Cobertura: domínio 100% em statements/branches/functions/lines; serviços 90,45% / 84,54% / 94,31% / 91,62%; `appStore` 87,17% / 74,86% / 100% / 90,07%; global 91,50% / 87,76% / 97,17% / 92,97%.
- **Auditoria e diff:** `npm audit --omit=dev` encontrou zero vulnerabilidades; a auditoria completa reportava 7 pacotes de desenvolvimento afetados por 5 advisories GHSA moderados. As correções disponíveis exigem downgrade incompatível de `vite-plugin-pwa`; dependências não foram alteradas indiscriminadamente. `git diff --check` passou; capturas Playwright em `docs/qa/t5/screenshots/` revisadas e artefatos de T4 preservados.
- **Evidências:** fluxo automatizado em `tests/e2e/t5.spec.ts`; capturas de Configurações e Sobre em `docs/qa/t5/screenshots/`. A T5 está concluída e commitada antes do início das mudanças da T6.

### 2026-12-10 — T6: Identidade visual e PWA

- **Escolha visual:** Marco comparou as três propostas e escolheu C — xícara clara com mostrador espresso integrado ao corpo. Quadro, arte selecionada e imagem OG estão preservados em `docs/qa/t6/identity/`; ícones finais em `public/icons/`, `public/apple-touch-icon.png`, `public/favicon.svg` e `public/og-image.png` (1200 × 630).
- **PWA:** `vite-plugin-pwa` 2.0.0 com Workbox `generateSW`, prompt explícito, `skipWaiting:false`, `clientsClaim:false` e limpeza segura de caches obsoletos. O build gerou `dist/sw.js`, `dist/manifest.webmanifest`, runtime Workbox e 17 entradas de precache (1.293,23 KiB). Os recursos principais e ícones são locais.
- **Proteção de atualização:** serviço guarda a aplicação de nova versão enquanto timer está executando/pausado/em alarme ou cronômetro executando/pausado. Ação é explícita; atualizações não usam `autoUpdate`. Cobertura unitária verifica bloqueio durante contagens e aplicação depois de inativas.
- **Segurança:** `vercel.json` acrescenta CSP sem `unsafe-inline`, proteção contra framing e sniffing, política de referrer e revalidação para `sw.js` e manifest. Revisar cabeçalhos em implantação fica para a etapa autorizada de publicação.
- **Metadados e pendência:** o HTML estático contém descrição, título, locale, site, tipo Open Graph, `twitter:card`, título e descrição Twitter. A imagem OG está pronta, mas canonical, `og:url`, `og:image` absoluta e `twitter:image` precisam de um host HTTPS confirmado. O domínio candidato verificado serve outro app e não foi usado.
- **Validação T6:** `npm run check` sob Node `v24.24.0` passou; 86 testes unitários em 18 arquivos, cobertura do domínio segue 100% nas quatro dimensões e build Vite/Workbox gerou os artefatos PWA. `npm audit --omit=dev` encontrou zero vulnerabilidades.
- **Continuidade:** QA ampliado, auditorias, revisão independente e roteiro manual foram concluídos na T7, registrada abaixo.

### 2026-12-10 — T7: QA final, auditoria e revisão independente

- **Validação reproduzível:** em Node `v24.24.0`/npm `11.21.3`, `npm ci` e `npm ls --depth=0` passaram. `npm run check` passou com lint, formatação, typecheck, 87 testes unitários em 18 arquivos e build PWA; `git diff --check` passou.
- **Cobertura:** domínio continua em 100% de statements, branches, funções e linhas (limiares configurados no Vitest). Serviços: 90,57% / 85,04% / 92,85% / 91,63%; `appStore`: 87,17% / 74,86% / 100% / 90,07%; global: 91,55% / 87,95% / 96,27% / 92,95%, na mesma ordem.
- **E2E:** `npm run test:e2e:cross-browser` passou em 24/24 testes: 12 Chromium e 12 Firefox. Inclui os seis viewports, temas, cálculos, relógios simultâneos, sincronização/alarme, teclado, contraste, Configurações/Sobre, HTML/manifest, primeira carga offline e atualização do Service Worker. Os testes PWA removem seus registros e caches ao terminar.
- **Falhas encontradas durante QA:** a primeira execução do `npm run check` parou no Prettier para o teste PWA e o guia manual; após formatar os arquivos, a suíte passou. A primeira rodada cross-browser foi 19/20: no Firefox, a spec PWA deixou um Service Worker modificado aguardando e seu aviso cobriu um botão da spec T5. A spec agora limpa registros e caches no `afterEach`; a rodada final passou 24/24. Testes de regressão também confirmaram inicialmente as falhas de aviso dispensado (PWA), foco de título e contraste (3,58:1), todas corrigidas.
- **Correções após revisão:** aviso de atualização dispensado durante uma contagem reaparece quando o estado fica seguro; os títulos de Configurações/Sobre recebem foco ao entrar, retornam o foco ao navegar para trás e têm indicador sólido visível de 3 px; o eyebrow escuro passou de 3,58:1 para 5,32:1. O roteiro manual foi ampliado para desktop.
- **Revisão independente final:** três agentes fizeram revisões somente de leitura em passagens separadas, sem executar testes. A revisão funcional e PWA confirmou a correção do aviso e o isolamento dos testes sem achados adicionais; a revisão de acessibilidade confirmou contraste, foco e checklist desktop sem regressões.
- **Auditoria de dependências:** `npm audit --omit=dev` encontrou zero vulnerabilidades. `npm audit` completo reporta 7 pacotes de desenvolvimento afetados por 5 advisories GHSA moderados (glob/minimatch e a cadeia transitiva editorconfig/js-beautify/workbox-build). As correções sugeridas exigem downgrades breaking; nenhuma alteração foi feita e `npm audit fix --force` não foi executado.
- **Build e recursos:** Workbox gerou `dist/sw.js`, runtime e manifest; precache de 17 entradas (1.293,98 KiB). HTML estático, ícones locais (192, 512, maskable 512 e Apple 180) e `og-image.png` 1200 × 630 conferidos em `dist/`.
- **Evidências:** fluxo e capturas offline/atualização em `docs/qa/t7/`; tela principal em `docs/qa/t4/screenshots/`; Configurações e Sobre em `docs/qa/t5/screenshots/`. Os 32 arquivos de evidência T4/T5 foram restaurados e conferidos por SHA-256 depois das rodadas E2E.
- **Limitações registradas na T7:** WebKit não iniciou no host por dependências ausentes, incluindo `libicu74`. A execução foi recuperada na T8 por container oficial. Não houve QA manual em aparelhos Android/iOS nem desktop; o roteiro está em `docs/manual-qa-mobile.md`. A URL `https://hora-do-cafe.vercel.app` serve outro aplicativo, e o repositório pretendido não está acessível; canonical, URLs OG absolutas e imagem Twitter seguem ausentes até confirmação de domínio HTTPS. Ações públicas, deploy e publicação continuam pendentes.
- **Commits locais:** `4fbbedd` (T5), `1b22a49` (T6), `209b183` (fechamento T7). Preview do build de produção está ativo em `http://127.0.0.1:4173/` e respondeu HTTP 200 para a homologação visual.
- **Estado na conclusão da T7:** T1–T7 concluídas conforme os critérios e limitações então registradas; T8/T9 ainda não estavam autorizadas. A autorização e o trabalho posterior da T8 estão no registro abaixo.

### 2026-12-10 — T8: prontidão para homologação final e pré-publicação

- **Autorização e preservação:** Marco aprovou o relatório da T7, manteve T4 homologada e a identidade C aprovada e autorizou preparar a T8. O trabalho continuou em `feat/v0.1.0-mvp`; protótipo v9, interface, screenshots, decisões e commits existentes foram preservados. Nenhum escopo funcional da v0.1.0 foi ampliado.
- **Vercel:** `horadocafe.vercel.app` respondeu HTTP 200 e título “Exemplo 4”, portanto está em uso. Os demais candidatos da ordem aprovada (`hora-do-cafe-app`, `horadocafe-app`, `hora-do-cafe-marco`, `calculadora-do-cafe`) responderam HTTP 404; isso não comprova disponibilidade. A busca pública da Vercel para registro não serve para aliases `*.vercel.app`; a API REST de alias exigiu token. O dashboard Vercel está autenticado como `marrcandre`, mas não há consulta global de alias disponível em modo leitura. Nenhum candidato restante foi confirmado como efetivamente disponível; `hora-do-cafe-app.vercel.app` é o próximo a verificar, ainda sem recomendação definitiva. Não houve criação/reserva/deploy.
- **GitHub:** GitHub CLI autenticado como `marrcandre`, conta ativa, com escopos `repo` e `workflow`. O `gh repo view` e a API REST retornaram “not found”; a lista autenticada de repositórios privados próprios não inclui `marrcandre/hora-do-cafe`. O resultado indica repositório ainda inexistente nesse caminho, não falta de autenticação/autorização nem indisponibilidade da API. `git remote -v` permanece vazio.
- **WebKit:** o host Manjaro não inicia o browser por bibliotecas ausentes, incluindo `libicu74`; nenhuma biblioteca do host foi instalada. A cópia temporária passou build e **12/12 testes E2E WebKit** na imagem oficial versionada `mcr.microsoft.com/playwright:v1.65.2-noble`, sem modificar o sistema. Chromium/Firefox passaram **24/24** numa cópia isolada com porta 4174 para preservar o preview ativo. WebKit automatizado não valida Safari/iOS.
- **Revisão e correções:** conferidos versão `0.1.0`, README/changelog/licença/autoria/Sobre/Pix/QR/links, manifest/service worker/atualização/ícones/imagem OG/metadados, `vercel.json`, CSP/cache, CI, credenciais e conteúdo do build. Corrigido o override `VITE_APP_VERSION` para `package.json` ser a fonte única de runtime; adicionado `twitter:card=summary_large_image` ao HTML estático. Testes novos falharam corretamente antes das correções e passaram depois, inclusive com `VITE_APP_VERSION=9.9.9` no ambiente. Canonical, `og:url`, `og:image` absoluta e `twitter:image` aguardam URL aprovada. A aplicação não exibe link de repositório ainda inexistente.
- **Autoria e Pix:** a forma pública `Marco André Mendes`, MIT e os dados Pix (`marcoandre@gmail.com`, `MARCO ANDRE MENDES`, `JOINVILLE`) conferem com os arquivos reais do Hora de Lavar. `AGENTS.md` preserva a forma completa `Marco André Lopes Mendes`; não houve alteração dos dados públicos.
- **Dependências:** `npm audit --omit=dev --json` encontrou zero vulnerabilidades. A auditoria completa reportou 7 pacotes vulneráveis moderados de desenvolvimento afetados por 5 advisory IDs GHSA. As versões atuais `@vue/test-utils@2.6.0`, `vite-plugin-pwa@2.0.0` e `workbox-build@7.4.1` são as versões máximas consultadas; as soluções do npm exigem downgrades breaking. `npm audit fix --force` não foi executado.
- **Validação:** em Node `v24.24.0`/npm `11.21.3`, `npm run check` passou com 88 testes em 19 arquivos; domínio 100% statements/branches/functions/lines; serviços 90,57% / 85,04% / 92,85% / 91,63%; store 87,17% / 74,86% / 100% / 90,07%. Build PWA passou com 17 entradas de precache (1294,04 KiB). `npm audit --omit=dev` passou. Preview local respondeu HTTP 200 e serviu o metadado Twitter atualizado.
- **Preview físico e pendências:** o roteiro `docs/manual-qa-mobile.md` está mantido. Testes PWA em Android/iOS exigem HTTPS em dispositivo; HTTP pela rede local não é suficiente. Será necessário um deployment de preview HTTPS, sujeito a autorização específica. Nenhum deployment, push, merge, tag ou release foi feito. A CI existente cobre `npm ci` e `npm run check`, sem E2E; a suíte Playwright foi executada localmente.
- **Documentos T9:** preparados `docs/release-checklist-v0.1.0.md` e `docs/release-notes-v0.1.0-proposal.md`, seguindo como referência o registro de release do Hora de Lavar.
- **Estado:** T8 permanece em preparação e aguarda homologação manual do preview local e eventual autorização específica para preview HTTPS. T9 não foi iniciada e depende de homologação final e autorização expressa.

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

### 2026-12-10 — Auditoria de continuidade e baseline sob Node 24

- **Branch e preservação:** continuidade na `feat/v0.1.0-mvp`, HEAD inicial `87646e6` (T3). Foram mantidos os arquivos pendentes existentes: `src/App.vue`, `src/main.ts`, `src/assets/main.css`, `src/components/CalculatorCard.vue`, `src/components/ClockCard.vue`, `src/composables/useTheme.ts` e `tests/unit/components/App.test.ts`. Nenhuma operação destrutiva de Git foi usada; não havia remote configurado.
- **Estado auditado:** T1, T2 e T3 tinham commits históricos; havia uma implementação parcial e não commitada da T4. A arquitetura de uma `appStore` preservava regras puras em `src/domain/` e APIs em `src/services/`; foi mantida por não haver problema concreto que justificasse divisão.
- **Achados antes das correções:** `storageService` tolerava falha, mas o getter padrão de `localStorage` em `TabSyncService` podia lançar; sem storage a eleição assumia liderança em toda aba; a leitura/escrita do lease não era atômica; faltava snapshot em BroadcastChannel para sincronizar estado sem armazenamento; saída assíncrona de alarme podia iniciar áudio após a store parar; Wake Lock podia resolver tarde; alternância de tema não oferecia caminho para `system`; não havia teste E2E no diretório configurado. O plano original dizia timer de 4 min e o protótipo confirma esse default.
- **Ambiente real:** `.nvmrc` = Node 24; executado Node `v24.24.0` e npm `11.21.1` via instalação temporária, sem alterar a stack do sistema.
- **Baseline antes de implementar correções** (todas executadas de novo; resultados históricos não foram usados como substituto):

| Verificação                                                   | Resultado inicial                                                                                                                                                                   |
| :------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci` e `npm ls --depth=0`                                 | Aprovados; lockfile consistente e dependências instaladas                                                                                                                           |
| `npm run lint` / `npm run format:check` / `npm run typecheck` | Aprovados                                                                                                                                                                           |
| `npm run test:run`                                            | 11 arquivos, 42 testes aprovados                                                                                                                                                    |
| `npm run test:coverage`                                       | Domínio 100% em linhas, funções, branches e statements; global: 92,79% statements, 90,01% branches, 97,70% funções, 94,10% linhas; services 92,04% linhas; `appStore` 90,78% linhas |
| `npm run build`                                               | Aprovado                                                                                                                                                                            |
| `npm run test:e2e`                                            | Falhou com `No tests found`; lacuna preexistente, coberta nesta continuidade                                                                                                        |
| `npm audit --omit=dev`                                        | `found 0 vulnerabilities`                                                                                                                                                           |
| `npm audit` completo                                          | 7 pacotes de desenvolvimento afetados por 5 advisories GHSA moderados; correções propostas exigem downgrade major, nenhuma atualização indiscriminada realizada                     |
| `git diff --check`                                            | Aprovado                                                                                                                                                                            |

- **Plano e execução:** T2 manteve timestamps persistíveis de relógio de parede e ganhou testes de saltos positivos; T3 foi corrigida conforme `docs/architecture.md`; T4 completada com UI, E2E e comparação visual. Nenhuma modificação foi feita na referência v9.

### 2026-12-10 — Correções de continuidade T2/T3 e implementação T4

- **T2 / estratégia de relógio:** `Date.now()` permanece canônico durante sessões e recuperação. Mudanças positivas são contadas como tempo transcorrido; timer preserva restante após salto negativo; cronômetro nunca retrocede. `performance.now()` foi avaliado, mas não adotado como fonte de verdade por não ser persistível e ter comportamento inconsistente durante suspensão entre plataformas. Limitações e cenários de suspensão/relógio manual estão descritos em `docs/architecture.md`.
- **T3 / persistência e sincronização:** getter de `localStorage` protegido; sem storage, snapshots são transmitidos em memória por BroadcastChannel com revisão lógica e desempate por ID de aba. A ordem de coordenação é Web Locks, eleição determinística de melhor esforço por BroadcastChannel e lease de localStorage de 4s quando BroadcastChannel não existe. Uma reivindicação de líder ativa não é preemptada por uma aba concorrente com ID menor. O lease localStorage não é exclusão atômica; sem mecanismos disponíveis, várias abas podem alarmar. Fechar a aba líder libera sua liderança; a parada do alarme é propagada.
- **T3 / recursos assíncronos:** solicitações Wake Lock obsoletas liberam sentinela e falhas têm backoff; geração de saída impede áudio/vibração atrasados após parada do alarme ou encerramento da store.
- **T4 / interface:** tela principal mantém layout compacto C+B, modos Café/Água/Proporção, campos lado a lado, seletores personalizados, timer/cronômetro independentes e simultâneos, seleção de duração no visor e alternância claro/escuro/sistema. Não há controle de Configurações/Sobre sem ação; telas completas continuam na T5.
- **Evidência visual:** E2E cobre resoluções `320×568`, `360×640`, `390×844`, `412×915`, `768×1024` e `1440×900`, dois temas, valores personalizados, estados de contagem/alarme, teclado, contraste e alvos. O E2E também verificou duas abas Chromium sincronizando o timer e propagando a parada. Comparação pareada com capturas do protótipo: [docs/qa/t4/README.md](qa/t4/README.md). Screenshots mantidos em `docs/qa/t4/reference/` e `docs/qa/t4/screenshots/`.
- **Revisão independente (passagem separada):** T4 sem defeito bloqueador; limitações: não houve homologação em Android/iOS reais nem validação manual com leitor de tela. A revisão T2/T3 identificou concorrência de snapshots em memória, preempção de líder BC e lock mantido após parada remota sem storage; os três pontos foram corrigidos com testes regressivos. A segunda leitura independente não encontrou defeito concreto restante.
- **Validação final:** `npm run check` aprovado (`lint`, `format:check`, `typecheck`, cobertura e build); 59 testes unitários aprovados. Cobertura: domínio 100% statements/branches/functions/lines; serviços 91,09% statements / 84,76% branches / 93,75% funções / 91,42% linhas; `appStore` 85,61% / 71,34% / 100% / 88,92%; global 91,50% / 87,53% / 97,38% / 92,71%. `npm run test:e2e`: 6 testes aprovados; `npm audit --omit=dev`: zero vulnerabilidades; sem erros em `git diff --check`.
