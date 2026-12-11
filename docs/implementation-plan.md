# Plano de Implementação — Hora do Café v0.1.0

## 1. Visão Geral e Princípios

O **Hora do Café** (“Seu café, na medida certa.”) é uma aplicação web PWA mobile-first, offline-first e local-first, sem backend, autenticação, telemetria ou analytics.

- **Referência funcional e visual obrigatória:** [`docs/reference/hora-do-cafe-v9.html`](reference/hora-do-cafe-v9.html) (preservado integralmente).
- **Referências arquiteturais e institucionais (somente leitura):**
  - Hora de Lavar (`https://github.com/marrcandre/hora-de-lavar`, commit analisado `1614b6b`) — referência principal para organização de `src/config/`, `Sobre`, Pix, PWA (`vite-plugin-pwa` com `registerType: "prompt"`, `skipWaiting: false`, `clientsClaim: false`), `vercel.json`, padrões ESLint/Prettier e documentação.
  - Julib (`https://github.com/marrcandre/julib`, commit analisado `dd15d8a`) — referência complementar de governança e release.
- **Identificação do projeto:**
  - Nome: `Hora do Café` | Slug: `hora-do-cafe`
  - Repositório pretendido: `marrcandre/hora-do-cafe`
  - URL aprovada e atribuída pela Vercel durante a T9: `https://hora-do-cafe-app.vercel.app`. `https://hora-do-cafe.vercel.app` continua excluída porque serve outro aplicativo.
  - Versão pública inicial: `v0.1.0` (`v0.9` no protótipo não é versão pública)
  - Idioma da UI/documentação: `pt-BR`; identificadores de código: inglês.

### Fora do Escopo da v0.1.0

- Cadastro de receitas, histórico de preparos, favoritos, gerenciamento de listas de presets personalizados, catálogo de métodos, cálculo de custos, timers com múltiplas etapas, autenticação, backend, banco de dados remoto, sincronização entre dispositivos, analytics/rastreamento e IndexedDB.

## 2. Decisões Aprovadas na Etapa 0

1. **Presets personalizados (Opção A):** manter os presets exatos do protótipo e persistir o último valor personalizado digitado em cada campo (`water`, `coffee`, `ratio`) e no timer (`mins`/`secs`), sem listas gerenciáveis de presets.
2. **Precedência de defaults vs. últimos valores:**
   - Quando _"Restaurar últimos valores"_ estiver habilitado, os valores utilizados anteriormente prevalecem ao iniciar o app.
   - Quando desabilitado, uma nova sessão inicia com os padrões configurados nas Configurações.
   - Em ambos os casos, um timer ou cronômetro em execução, pausado ou em alarme antes de um recarregamento deve ser recuperado normalmente.
3. **Múltiplas abas na mesma origem:**
   - Sincronizar estado de preferências, timer, cronômetro e alarme entre abas (`storage` / `BroadcastChannel`).
   - Eleger uma aba líder para reprodução sonora/vibração evitando alarmes duplicados, exibindo o estado de alarme em todas as abas abertas.
   - Permitir interromper o alarme em qualquer aba com propagação para as demais, e recuperar liderança caso a aba responsável seja fechada.
4. **Sobre, Licença e Apoio:**
   - Seguir o padrão do Hora de Lavar: autoria (`Marco André Mendes`), licença `MIT`, links reais do projeto, projetos relacionados, compartilhamento (Web Share API + fallback copiar link) e apoio voluntário via Pix (`marcoandre@gmail.com`, `MARCO ANDRE MENDES`, `JOINVILLE`) com QR Code gerado localmente.
5. **Stack e Node:**
   - Vue 3 (`<script setup lang="ts">`), Vite, TypeScript `strict`, Pinia, Lucide (`lucide-vue-next`), `vite-plugin-pwa` (Workbox), Vitest (`@vitest/coverage-v8`), Playwright, ESLint e Prettier.
   - Padronizar Node LTS no desenvolvimento/CI e manter `package-lock.json` versionado.
   - CSS próprio leve preservando integralmente a combinação visual C+B e layout compacto do protótipo (sem frameworks de componentes pesados como PrimeVue).

## 3. Matriz de Rastreabilidade

| Requisito / Referência                                                                                                                   | Origem                       | Tarefa |
| :--------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------- | :----- |
| Stack, scripts, TypeScript strict, CI (`npm ci`), docs                                                                                   | `AGENTS.md` §2, §6, §7       | T1     |
| Fórmulas puras, decimais pt-BR, presets, máquina de estados timer/cronômetro, relógio injetável                                          | `AGENTS.md` §3, Protótipo v9 | T2     |
| Persistência versionada (`localStorage`), migração da chave legada `horaCafe`, áudio/vibração repetitivos, Wake Lock, multi-aba          | `AGENTS.md` §3, §4           | T3     |
| Tela principal C+B compacta (`100dvh`), temas claro/escuro/sistema, seletores lado a lado, dropdown no visor, acessibilidade 44px/AA     | `AGENTS.md` §3, Protótipo v9 | T4     |
| Configurações (defaults, som, teste de som, vibração, Wake Lock, instalar, restaurar padrões) e Sobre (padrão Hora de Lavar + Web Share) | `AGENTS.md` §4, §5           | T5     |
| Identidade visual (xícara + relógio), ícones PWA/Apple/favicon, OG `1200×630`, Twitter Cards, Workbox offline e atualização segura       | `AGENTS.md` §5               | T6     |
| 100% cobertura domínio, E2E multi-viewport (`320×568` a `1440×900`), offline/update, auditoria e roteiro manual Android/iOS              | `AGENTS.md` §6               | T7     |
| Homologação local e preview autorizado                                                                                                   | `AGENTS.md` §7, §8           | T8     |
| Tag `v0.1.0`, GitHub Release, deploy Vercel e smoke test (mediante autorização expressa)                                                 | `AGENTS.md` §7, §8           | T9     |

## 4. Tarefas Incrementais

### T1 — Fundação do projeto, qualidade e documentação viva

- **Escopo:** Inicializar `package.json`, TypeScript (`tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`), Vite, ESLint, Prettier, Vitest, Playwright, CI (`.github/workflows/ci.yml` com Node LTS e `npm ci`), `docs/architecture.md`, `README.md`, `CHANGELOG.md`, `LICENSE`.
- **Critérios de aceitação:** `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run test:run` e `npm run build` aprovados; protótipo intacto.

### T2 — Domínio puro e testes unitários (100% cobertura)

- **Escopo:** `src/domain/` sem dependência de DOM com relógio injetável: `calculator.ts`, `presets.ts`, `timer.ts`, `stopwatch.ts`, `settings.ts`, `storageSchema.ts` (incluindo migração segura da chave legada `horaCafe`).
- **Critérios de aceitação:** 100% de cobertura (statements, branches, functions, lines) em `src/domain/`; tratamento explícito de entradas inválidas, salto negativo/positivo do relógio do sistema e bloqueio de alteração de duração em execução sem reinício explícito.

### T3 — Serviços de infraestrutura, persistência, multi-aba e stores Pinia

- **Escopo:** `storageService`, `audioService` (Web Audio repetitivo + teste de som + fallback se autoplay bloqueado), `vibrationService`, `wakeLockService`, `tabSyncService` (eleição de líder/heartbeat + propagação de parada), e stores Pinia (`calculatorStore`, `clockStore`, `settingsStore`).
- **Critérios de aceitação:** Cobertura unitária robusta com simulação de falhas de APIs, corrupção de armazenamento e sincronização entre abas; nenhuma escrita em `localStorage` a cada tick.

### T4 — Interface principal fiel ao protótipo (Combinação C+B)

- **Escopo:** Implementação da tela principal em Vue 3 preservando visual, cores, tipografia, alvos 44 px, layout compacto `100dvh`, abas `Café`/`Água`/`Proporção`, `Timer`/`Cronômetro`, `<select>` sobreposto ao visor, controles por ícones Lucide/SVG locais, banner de alarme e temas `light`/`dark`/`system`. Acesso discreto a Configurações/Sobre sem poluir a tela principal.
- **Critérios de aceitação:** Comparação visual por screenshots contra `docs/reference/hora-do-cafe-v9.html`; ausência de rolagem desnecessária nas resoluções padrão; navegação por teclado e contraste WCAG AA.

### T5 — Telas auxiliares: Configurações e Sobre

- **Escopo:** Tela/modal de Configurações e tela Sobre padronizada com Hora de Lavar (autoria, licença MIT, privacidade, tecnologias, instalação, projetos relacionados, compartilhamento Web Share + copiar link, apoio Pix local com QR Code). Confirmação explícita ao restaurar padrões.
- **Critérios de aceitação:** Preferências persistidas em tempo real; cancelamento de compartilhamento tratado silenciosamente; nenhum link quebrado ou placeholder.

### T6 — Identidade visual, PWA, offline e metadados SEO/OG

- **Escopo:** Proposta de arte xícara + relógio para aprovação, geração de ícones (`192`, `512`, `maskable`, `apple-touch-icon-180`, `favicon.svg`) e `og-image.png` (`1200×630`), `vite-plugin-pwa` (`generateSW`, `registerType: "prompt"`, `skipWaiting: false`, `clientsClaim: false`), guarda contra atualização durante timer/cronômetro/alarme ativos, metadados estáticos em `index.html` e `vercel.json`.
- **Decisão visual:** Marco escolheu a opção C em 2026-12-10 — xícara clara com mostrador espresso integrado ao corpo — após comparar três propostas. Arte e evidências em `docs/qa/t6/identity/`.
- **Critérios de aceitação técnica atendidos:** Build gera SW, manifest e ícones válidos; Workbox pré-cacheia os recursos locais; atualizações exigem ação explícita e bloqueiam estados de contagem ativos; cabeçalhos Vercel e metadados básicos estão no projeto.
- **Resultado na T9:** após a Vercel atribuir `https://hora-do-cafe-app.vercel.app`, os metadados canônicos Open Graph/Twitter e os links públicos são configurados com URLs absolutas. A primeira implantação da Vercel foi automaticamente classificada como produção, conforme registrado no progresso; a release final ainda depende da CI, integração de `main` e smoke tests.

### T7 — Suíte E2E, auditoria, acessibilidade e roteiro manual

- **Escopo:** Testes Playwright nas resoluções `320×568`, `360×640`, `390×844`, `412×915`, `768×1024`, `1440×900`, fluxos offline e atualização PWA entre builds, migração de `horaCafe`, múltiplas abas, `npm audit --omit=dev`, revisão em passagem separada e roteiro manual para Android, iOS e desktop em `docs/manual-qa-mobile.md`.
- **Critérios de aceitação:** Todos os checks e E2E verdes após a edição final; auditoria sem pendências críticas sem justificativa.
- **Resultado:** Concluída; `npm run check` passou e os E2E completos passaram em Chromium e Firefox (24/24). `docs/progress.md` registra as métricas e evidências.
- **Limitações registradas à época:** Playwright WebKit não iniciou por ausência da biblioteca do sistema `libicu74`; essa limitação automatizada foi resolvida na T8 com a imagem oficial Playwright. Testes manuais em dispositivos móveis e desktop ainda dependem de execução pelo responsável. A auditoria completa reporta 7 pacotes moderados de desenvolvimento afetados por 5 advisories GHSA; produção tem zero vulnerabilidades.

### T8 — Homologação final e prontidão de pré-publicação

- **Escopo autorizado:** manter preview local do build de produção, verificar endereço Vercel e repositório GitHub apenas em consulta, resolver WebKit em ambiente isolado, revisar configuração PWA/segurança/metadados/CI/licença/autoria/Pix/dependências, corrigir pendências técnicas pequenas e preparar checklist/notas da T9.
- **Critérios de saída:** relatório com evidências reais; preview local disponível; homologação manual do responsável registrada. QA físico por dispositivo e validação HTTPS instalada permanecem evidências distintas e não são inferidas sem identificação do aparelho e dos fluxos.
- **Resultado:** homologada pelo proprietário em 2026-12-10. Marco informou ter realizado testes manuais e aprovou a candidata considerando as limitações documentadas. Não foram informados modelos, sistemas, navegadores ou resultados por aparelho. A execução Playwright WebKit 12/12 ocorreu em container oficial; não é validação de Safari/iOS.

### T9 — Release `v0.1.0`

- **Escopo autorizado em 2026-12-10:** criar o repositório público `marrcandre/hora-do-cafe`, configurar `origin`, integrar `feat/v0.1.0-mvp` em `main` com merge `--no-ff`, publicar via GitHub/Vercel, validar CI, produção, headers, metadados e PWA, depois criar tag anotada `v0.1.0` e GitHub Release. Projeto Vercel pretendido: `hora-do-cafe-app`; URL HTTPS preferida para atribuição e produção: `https://hora-do-cafe-app.vercel.app`. Só consolidar URL após a Vercel atribuí-la; se não for possível, parar e solicitar escolha de alternativa.
- **Critérios de saída:** checklist de publicação completo, verificações locais e CI verdes, deployment `main` validado em HTTPS, tag/Release no commit servido, auditoria registrada e rollback documentado.
- **Materiais de release:** [checklist de publicação](release-checklist-v0.1.0.md), [proposta histórica](release-notes-v0.1.0-proposal.md) e [release notes finais](release-notes-v0.1.0.md).
- **Estado em 10/12/2026:** o endereço aprovado foi atribuído ao projeto Vercel; o repositório GitHub público foi confirmado como inexistente antes da criação e agora está criado vazio com descrição, homepage e tópicos. A primeira implantação foi classificada automaticamente como produção antes da conexão Git; commits, remote/push, CI, produção final da branch `main`, smoke tests, tag e GitHub Release ainda estão pendentes.

## 5. Estratégia de Rollback

- **Em desenvolvimento:** commits atômicos por tarefa na branch `feat/v0.1.0-mvp`, revertíveis via `git revert` sem reescrever histórico.
- **Em produção:** reversão instantânea para o deployment anterior na Vercel e correção via patch semântico (`v0.1.1`); Service Worker versionado com limpeza segura de caches antigos.

## 6. Continuidade aprovada — 2026-12-10

O plano original e as decisões aprovadas permanecem como referência. Marco homologou manualmente a T4, escolheu a identidade C e autorizou T5–T7; depois aprovou o relatório T7 e autorizou a preparação da T8. Em 2026-12-10, informou ter realizado testes manuais, homologou oficialmente a T8 e autorizou a execução integral da T9. O registro não especifica dispositivos ou resultados por sistema e não é evidência detalhada de QA físico Android/iOS. T9 deve confirmar a atribuição de `https://hora-do-cafe-app.vercel.app`; sem sucesso, não trocar o domínio sem autorização.

- **Stores:** manter uma única `appStore`; a revisão confirmou domínio puro independente, serviços injetáveis e responsabilidades separadas em funções/seções. Não foi identificado problema técnico que justifique dividir a store.
- **Tempo:** manter timestamps de relógio de parede persistíveis (`Date.now()`). Saltos negativos preservam o restante do timer e evitam regressão do cronômetro; saltos positivos são contados como tempo, sem presumir que sejam alteração manual. `performance.now()` não é canônico porque não pode ser recuperado após recarga e seu avanço durante suspensão varia entre navegadores/plataformas. Limites documentados em `docs/architecture.md`.
- **Múltiplas abas:** preferir Web Locks; na ausência dele, usar eleição temporária via BroadcastChannel; se também indisponível, usar lease localStorage de melhor esforço; se nenhum mecanismo existir, manter o app utilizável sem afirmar exclusão. Snapshot em BroadcastChannel dá sincronização em memória quando o armazenamento falha. Parada do alarme é propagada; reivindicação expira após 4 segundos.
- **Wake Lock e áudio:** invalidar solicitações obsoletas e liberar sentinelas tardias; invalidar também continuidades de saída de alarme quando a store parar ou o alarme for encerrado.
- **T4:** concluir UI C+B com o protótipo v9 como referência, seis viewports, temas claro/escuro/sistema, campos personalizados, contagens independentes, acessibilidade básica, E2E e screenshots. Configurações e Sobre permanecem para T5; não manter controles sem ação.
- **Homologação T4:** aprovada manualmente por Marco em 2026-12-10; a validação já registrada e as evidências em `docs/qa/t4/` ficam preservadas.
- **T5–T7:** concluídas; 36 E2E passaram em Chromium/Firefox/WebKit durante a preparação da T9. A homologação manual da candidata foi informada pelo proprietário, sem aparelhos/resultados especificados.
- **T9 até aqui:** a URL `https://hora-do-cafe-app.vercel.app` foi efetivamente atribuída ao projeto autorizado e o repositório público vazio `marrcandre/hora-do-cafe` foi criado. Metadados e links absolutos foram implementados. A primeira implantação foi automaticamente marcada como produção antes da configuração Node 24 e integração Git; ela é intermediária, e ainda não satisfaz a publicação final. `npm run check`, 36 E2E, auditoria de produção e diff check passaram; commits, remote/push, CI, deployment final de `main`, smoke tests e release seguem pendentes.
- **Validação:** cobertura de domínio 100% em todas as dimensões; testes críticos de serviços/stores sem impor cobertura artificial aos adaptadores. Auditar dependências de produção, preservar e registrar advisories somente de desenvolvimento se não houver necessidade técnica para atualização.
