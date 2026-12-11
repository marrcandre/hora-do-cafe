# T9 — publicação da v0.1.0

> Atualizado em 11 de dezembro de 2026. **T9 concluída:** a aplicação v0.1.0 está publicada. As seções de preparação abaixo preservam os checkpoints e pendências como existiam antes da integração; o resultado final está registrado ao fim deste documento e em [`progress.md`](../../progress.md).

- **Data:** 10 de dezembro de 2026
- **Branch de trabalho:** `feat/v0.1.0-mvp`
- **Versão:** `0.1.0` (fonte runtime única em `package.json`)
- **Estado:** publicada; tag anotada, GitHub Release, CI de `main` e deployment final concluídos.
- **Autorização:** homologação manual T8 e execução integral T9 aprovadas pelo proprietário em 10/12/2026.

## Endereços e recursos externos

- A Vercel atribuiu `https://hora-do-cafe-app.vercel.app` ao projeto `hora-do-cafe-app` da conta `marrcandre`. Configuração inspecionada: Vite, Node `24.x`, `npm ci`, `npm run build`, saída `dist`.
- A primeira implantação CLI ficou `READY` com ID `dpl_J2nQd8MmhYS5UP2MddiEKZEkN79b` e alias público ativo. A Vercel classificou automaticamente a implantação como produção mesmo sem `--prod`; ela ocorreu antes da conexão Git e antes da atualização para Node `24.x`, então é intermediária e não representa a release final.
- Essa primeira build usou Node `26.x`. A resposta inicial da aplicação entregou HTTP 200, CSP, `X-Frame-Options`, `X-Content-Type-Options`, Referrer-Policy, Permissions-Policy, HSTS e revalidação do HTML. O host público também respondeu HTTP 200 para `/manifest.webmanifest`, `/sw.js` e `/og-image.png`; esses recursos ainda precisam de smoke test após o deployment final.
- Antes da criação do repositório, `gh auth status` confirmou a conta `marrcandre` e escopos `repo`/`workflow`. A consulta REST autenticada a `marrcandre/hora-do-cafe` retornou 404; como owner autenticado com acesso `repo`, o resultado foi tratado como inexistência, não falta de autenticação.
- Criado o repositório público vazio [marrcandre/hora-do-cafe](https://github.com/marrcandre/hora-do-cafe), sem README, licença ou conteúdo inicial. A descrição, homepage aprovada e tópicos `coffee`, `coffee-calculator`, `timer`, `pwa`, `offline-first`, `vue`, `typescript` e `pt-br` foram configurados. Remote ainda não configurado; não houve push.

## Validação local pré-merge

Executada em Node `v24.24.0` e npm `11.21.3`.

| Verificação            | Resultado                                                                                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci`               | Passou; lockfile instalou 567 pacotes. npm informou 7 avisos moderados em dependências de desenvolvimento.                                                                            |
| `npm ls --depth=0`     | Passou; dependências de topo instaladas de acordo com o manifesto.                                                                                                                    |
| `npm run check`        | Passou: lint, Prettier, typecheck, 91 testes unitários em 19 arquivos, cobertura e build.                                                                                             |
| Cobertura do domínio   | 100% em statements, branches, functions e lines.                                                                                                                                      |
| Serviços               | 90,57% statements; 85,04% branches; 92,85% functions; 91,63% lines.                                                                                                                   |
| Store                  | 86,88% statements; 74,86% branches; 97,56% functions; 90,07% lines.                                                                                                                   |
| E2E                    | 36/36 em container oficial `mcr.microsoft.com/playwright:v1.65.2-noble`: 12 Chromium, 12 Firefox, 12 WebKit.                                                                          |
| Build PWA              | Passou; 17 recursos de precache, 1294,86 KiB.                                                                                                                                         |
| `npm audit --omit=dev` | Zero vulnerabilidades.                                                                                                                                                                |
| `npm audit`            | 7 pacotes de desenvolvimento afetados por 5 advisories GHSA moderados; nenhum alto/crítico. Sem correção compatível de baixo risco encontrada; não executado `npm audit fix --force`. |
| `git diff --check`     | Passou após os ajustes desta etapa; arquivos novos também passaram em inspeção de whitespace.                                                                                         |

O Playwright WebKit automatizado não comprova compatibilidade plena com Safari/iOS. O proprietário informou testes manuais e homologou a candidata, mas os dispositivos, sistemas, navegadores e resultados individuais não foram registrados; ver [`manual-qa-mobile.md`](../../manual-qa-mobile.md).

## Correções e preparação

- `toggleTimer()` solicita o desbloqueio de áudio no gesto, mas não aguarda uma promessa que pode ficar pendente em Firefox; teste de regressão cobre esse comportamento.
- Testes PWA aguardam controle real do Service Worker e o estado efetivo de atualização. Testes de telas auxiliares tratam o aviso offline sobreposto sem falhas de ação por timing.
- O HTML estático agora contém canonical, `og:url`, imagem Open Graph/Twitter absoluta, dimensões e alt; `appConfig` aponta para os destinos aprovados. Testes unitários e E2E conferem essas URLs.
- A CI agora usa Node `.nvmrc`, `npm ci`, `npm run check` e E2E Chromium/Firefox/WebKit com `contents: read`; a aprovação remota depende do primeiro push.

## Revisão independente

Três agentes revisaram em passagem separada o diff T9 em relação a `d379c6a`:

- **Funcionalidade e tempo:** nenhuma regressão no início do timer ou nos testes PWA. Observou que os links de repositório estavam habilitados antes do repositório existir; resolvido pela criação do repositório vazio autorizado.
- **Segurança, CI, PWA e metadados:** nenhum problema relevante identificado além da mesma condição temporária dos links. Sem achados em CSP, cache, metadata, CI ou ciclo de atualização.
- **Acessibilidade e qualidade de testes/docs:** nenhuma regressão relevante. Apontou a referência ao relatório T9 ainda não criado; resolvido pela criação deste documento.

Não restou achado crítico ou relevante aberto nesta revisão. A revisão foi feita antes dos commits de preparação e não substitui os gates da CI e os smoke tests do deployment final.

## Gates registrados no início da publicação (histórico)

- Fazer commits locais coerentes após revisar o diff final.
- Confirmar novamente o repositório e adicionar `origin` sem credenciais embutidas.
- Push da branch de trabalho e aprovação da CI; conectar GitHub ao projeto Vercel com acesso somente ao repositório necessário.
- Validar preview da branch e configurar `main` como branch de produção.
- Fazer merge local `--no-ff`, executar verificações no commit integrado, push de `main` e aguardar CI.
- Confirmar deployment final Node 24 no commit integrado e executar smoke tests de aplicação, links, headers, metadados e PWA/offline.
- Registrar a publicação final em `docs/progress.md`, `CHANGELOG.md` e neste relatório; depois criar/push da tag anotada `v0.1.0` e GitHub Release.
- QA físico Android/iOS pós-publicação continua separado: Playwright WebKit não substitui Safari/iOS, e a homologação reportada não contém identificação de aparelhos/fluxos.

## Correção de runtime e validação atual

- A documentação oficial da Vercel estabelece que `engines.node` em `package.json` pode substituir a versão do projeto. A faixa anterior `^22.12.0 || >=24.0.0` permitia Node 26; por isso `package.json` e `package-lock.json` foram fixados em `24.x`, coerentes com `.nvmrc` e CI. O deployment final ainda precisa comprovar a versão efetiva pelo log de build.
- O repositório público foi criado, `origin` configurado e `feat/v0.1.0-mvp` enviado. A CI run `48663279424` passou no commit `82d2775`; Actions usa versões que executam em Node 24.
- O projeto Vercel está ligado a `marrcandre/hora-do-cafe`; a branch de produção ainda era `feat/v0.1.0-mvp` enquanto `main` não estava no remoto. Um preview protegido está `READY` (`dpl_DgGWexu8uDdeocupLG45ewsBcF7M`). A configuração final de branch, novo deployment e smoke tests públicos são pendentes.
- A integração Git implantou automaticamente o commit `82d2775` como Production (`dpl_5zuuej7yFJ4KrYGFziGkMnz3xnfp`, `READY`) e atribuiu o alias público `https://hora-do-cafe-app.vercel.app`. O HTML público já contém canonical e OG/Twitter finais. O log confirma Node `26.x`, pois o deployment antecede o pin de `engines.node` a `24.x` e a integração de `main`.
- `.env.local` gerado pela CLI foi removido sem ler/exibir seu conteúdo; `.gitignore` exclui `.vercel` e `.env*`. Quatro bypass secrets criados automaticamente numa tentativa anterior de acessar o preview protegido foram revogados; a autenticação do preview segue ligada.
- Após o pin, a execução fresca com Node `v24.24.0`/npm `11.21.3` passou `npm ci`, `npm ls --depth=0`, `npm run check` (91 testes e build PWA) e `npm audit --omit=dev` (zero vulnerabilidades de produção). Cobertura: domínio 100% em linhas, funções, branches e statements; serviços 90,57% / 85,04% / 92,85% / 91,63%; store 86,88% / 74,86% / 97,56% / 90,07%.

## Gates no checkpoint anterior ao merge (histórico; concluídos na publicação abaixo)

- Revisar e commitar o pin Node 24, `.gitignore` e registros atualizados; confirmar `git diff --check` e ausência de credenciais/artefatos.
- Aguardar CI verde para a nova ponta de `feat/v0.1.0-mvp`; integrar localmente em `main` com merge `--no-ff`, sem rebase/squash, e enviar `main`.
- Definir `main` como branch padrão no GitHub e branch de produção na Vercel; não duplicar deployments se a Vercel iniciar automaticamente a produção.
- Confirmar CI verde de `main`, Node 24 no log de build e deployment `READY`; executar smoke tests públicos para aplicação, metadados, assets, PWA, headers, cache e offline.
- Criar/push da tag anotada `v0.1.0` e GitHub Release usando [`release-notes-v0.1.0.md`](../../release-notes-v0.1.0.md). Registrar URL, commit e resultados finais. QA físico detalhado Android/iOS permanece limitação manual documentada.

## Resultado final da publicação — 11/12/2026

- **Código e GitHub:** branch `feat/v0.1.0-mvp` em `de3ffdc` integrada a `main` com merge `--no-ff`. Commit de release `eaa9ac8fdb219ccd8f7242367f2f2bfd553cde45`. A tag anotada `v0.1.0` aponta para esse commit. Repositório público [`marrcandre/hora-do-cafe`](https://github.com/marrcandre/hora-do-cafe), branch padrão `main`. Release publicada em [`github.com/marrcandre/hora-do-cafe/releases/tag/v0.1.0`](https://github.com/marrcandre/hora-do-cafe/releases/tag/v0.1.0).
- **CI:** [run 48775471032](https://github.com/marrcandre/hora-do-cafe/actions/runs/48775471032) terminou `success` em `main`/`eaa9ac8`; run `48775046398` terminou `success` em `feat/v0.1.0-mvp`/`de3ffdc`. Os 36 testes E2E passaram na matriz Chromium, Firefox e WebKit (12 por navegador). Playwright WebKit não equivale à validação do Safari/iOS real.
- **Vercel:** endereço público [`hora-do-cafe-app.vercel.app`](https://hora-do-cafe-app.vercel.app/) e projeto `hora-do-cafe-app`. Deployment final `dpl_5ZUuKHaig8c8ogtQiyzL3KGof61F`, `READY`, produzido de `main`/`eaa9ac8`. Node `24.x`, `npm ci`, `npm run build`, diretório `dist`.
- **Build e segurança HTTP:** a resposta pública `/` foi HTTP 200, com CSP restritiva, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, Referrer-Policy e Permissions-Policy. O HTML inicial contém canonical e OG/Twitter estáticos. Manifest, Service Worker, favicon, Apple Touch Icon, ícones 192/512/maskable e imagem OG responderam 200. HTML, manifest e SW revalidam; assets fingerprinted recebem `public, max-age=31536000, immutable` após correção validada em produção.
- **Compartilhamento:** o PreviewBox leu o HTML público e renderizou o cartão com nome/título, descrição e `/og-image.png`; confirmou tamanho de 1200 × 630 px. A página informa que a ferramenta faz uma simulação independente; ela não atualiza caches nativos de Facebook, X, WhatsApp ou outros serviços.
- **Smoke de produção:** Playwright confirmou HTTP/renderização, calculadora (30 g × 16,5 = 495 ml), proporção, tema persistido, timer e cronômetro ativos simultaneamente, tela Sobre/versão `0.1.0`/link público/QR Pix, manifest, SW e recarga offline após controle pelo SW. Não houve erros de JavaScript na página. O teste do cronômetro aguarda a atualização visível em vez de usar uma asserção fixa de um segundo.
- **Validação do código:** em Node `v24.24.0` e npm `11.21.3`, `npm ci`, `npm ls --depth=0`, `npm run check`, auditoria de produção e `git diff --check` passaram. São 91 testes unitários/19 arquivos e 36 E2E. Cobertura: domínio 100% em statements, branches, functions e lines; services 90,57% / 85,04% / 92,85% / 91,63%; stores 86,88% / 74,86% / 97,56% / 90,07% (nessa ordem). `npm audit --omit=dev` encontrou zero vulnerabilidades; a auditoria completa registra 5 advisories moderados em 7 pacotes de desenvolvimento. Correções sugeridas exigem mudanças breaking; não foi identificada correção compatível de baixo risco e `npm audit fix --force` não foi executado.
- **Acompanhamentos manuais:** permanecem sem evidência detalhada testes pós-publicação em aparelhos físicos Android/iOS, incluindo instalação, áudio, suspensão/retomada, Wake Lock, VoiceOver/teclado virtual e atualização PWA. O proprietário informou homologação T8, mas não especificou aparelhos ou fluxos. A checklist mantém esses itens visíveis; isso não é apresentado como validação automatizada nem como equivalência de Safari.
- **Limitações funcionais documentadas:** nenhuma garantia de alarme com página suspensa/encerrada; metadados OG podem continuar em cache próprio das redes; variações de sistema e navegador requerem validação física para comprovação. Preview local disponível em `http://127.0.0.1:4173/`.
- **Histórico de integração e correção:** após a primeira integração e o primeiro teste real do host, foi constatado que os assets com hash também revalidavam. `vercel.json` foi ajustado para cache imutável somente em `/assets/(.*)`; HTML/SW/manifest mantêm revalidação. A CI de feature `48775046398` e a CI de `main` `48775471032` passaram após a correção. O commit de release/tag `eaa9ac8` contém a correção. Este relatório e o checklist são documentação posterior à tag; um commit docs-only em `main` será verificado quanto a CI e deployment separadamente.
