# T8 — prontidão para homologação final

- **Data:** 10 de dezembro de 2026
- **Branch:** `feat/v0.1.0-mvp`
- **Estado:** preparação concluída; aguardando homologação manual do responsável. T8 não está marcada como concluída.
- **Escopo:** preservar T4 e identidade C, verificar endereços e GitHub em modo consulta, recuperar WebKit em ambiente isolado, revisar a candidata `v0.1.0`, preparar T9 e manter a prévia local acessível.

## Situação das tarefas

| Tarefa | Situação atual                                                                                                                |
| ------ | ----------------------------------------------------------------------------------------------------------------------------- |
| T1–T3  | Concluídas; decisões e correções permanecem registradas em `docs/progress.md`.                                                |
| T4     | Homologada manualmente; interface principal e identidade C preservadas.                                                       |
| T5–T6  | Concluídas; Sobre, configurações, Pix, identidade e PWA permanecem sem alteração funcional nesta etapa.                       |
| T7     | Relatório aprovado; testes automatizados WebKit foram completados na T8 por container oficial. QA manual real segue pendente. |
| T8     | Em preparação; falta a homologação manual final e, se autorizada, validação física em HTTPS.                                  |
| T9     | Não iniciada; depende da homologação final e autorização expressa.                                                            |

## Endereços Vercel

Consultas feitas em 10/12/2026, sem criar projeto, alias, domínio ou deployment:

| Ordem | Candidato                        | HTTP observado | Resultado                                            |
| ----: | -------------------------------- | -------------: | ---------------------------------------------------- |
|     1 | `horadocafe.vercel.app`          |            200 | Em uso. A página respondeu com o título “Exemplo 4”. |
|     2 | `hora-do-cafe-app.vercel.app`    |            404 | Indeterminado; 404 não confirma disponibilidade.     |
|     3 | `horadocafe-app.vercel.app`      |            404 | Indeterminado; 404 não confirma disponibilidade.     |
|     4 | `hora-do-cafe-marco.vercel.app`  |            404 | Indeterminado; 404 não confirma disponibilidade.     |
|     5 | `calculadora-do-cafe.vercel.app` |            404 | Indeterminado; 404 não confirma disponibilidade.     |

Também foi feita consulta somente leitura ao endpoint público de busca de domínios para registro. Ele retornou `available: false` para todos os nomes, mas essa consulta é de registro de domínios personalizados e não verifica aliases `*.vercel.app`; o resultado não foi tratado como evidência de disponibilidade ou ocupação dos aliases. A consulta REST de alias sem token retornou 403 `missingToken`. O painel Vercel está autenticado como `marrcandre`, mas não foi encontrado um verificador global de aliases disponível em modo leitura. A Vercel informa que URLs `*.vercel.app` são atribuídas por ordem de chegada e não podem ser reservadas; sua orientação de conflito é verificar deployments e `vercel alias list` nas contas pertinentes ([domínios Vercel](https://vercel.com/docs/domains/working-with-domains), [resolução de conflitos de alias](https://vercel.com/kb/guide/how-to-resolve-alias-errors-on-vercel)).

**Recomendação:** nenhum dos candidatos restantes pode ser chamado de efetivamente disponível com a evidência atual. O segundo nome da preferência (`hora-do-cafe-app.vercel.app`) é o próximo a verificar, mas permanece não confirmado. `hora-do-cafe.vercel.app` também foi confirmado como outro aplicativo ativo e não deve ser usado.

## GitHub

- O GitHub CLI está autenticado via keyring como `marrcandre`, conta ativa, com escopos `repo` e `workflow` entre os concedidos; o token não foi exibido.
- `gh repo view marrcandre/hora-do-cafe` não encontrou o repositório. A API REST retornou 404 e a listagem autenticada de repositórios privados próprios não retornou esse nome.
- Resultado mais consistente: o repositório pretendido ainda não existe com esse caminho. Não há sinal de falta de autenticação, falta de escopo/autorização ou indisponibilidade da API.
- `git remote -v` está vazio. Nenhum remote foi configurado nesta etapa.
- Após autorização para T9, criar ou confirmar o repositório em `marrcandre/hora-do-cafe`, adicionar o remote usando a URL HTTPS/SSH sem credenciais embutidas, conferir branch e URL e só então enviar a branch e abrir a integração para `main`.

## WebKit e navegadores

No host Manjaro, o browser WebKit baixado pelo Playwright não iniciava por falta de bibliotecas do sistema, incluindo `libicu74`; nenhuma dependência antiga foi instalada no host e nenhum comando administrativo foi usado. A verificação foi executada numa cópia temporária do checkout com a imagem oficial e versionada `mcr.microsoft.com/playwright:v1.65.2-noble`, que inclui os browsers e dependências correspondentes. O `@playwright/test` do lockfile também é `1.65.2`.

- Build de produção na cópia isolada: passou.
- Playwright WebKit: **12/12 E2E passaram** em 19,4 s.
- Playwright Chromium/Firefox: **24/24 E2E passaram** em cópia isolada e porta temporária 4174.
- Os testes cobrem os fluxos funcionais, temas, cálculos, atualização/offline PWA, foco, contraste e viewports já aprovados.
- O container usa Node `v26.14.0`; o `npm run check` e a validação principal deste checkout usam Node `v24.24.0`, conforme `.nvmrc`. O `engines` do pacote aceita Node 24 ou superior.
- Playwright WebKit não é Safari e não comprova compatibilidade integral com iOS. Testes manuais continuam pendentes ([Playwright browsers](https://playwright.dev/docs/browsers), [Playwright Docker](https://playwright.dev/docs/docker)).

A primeira tentativa de executar Chromium/Firefox na cópia isolada colidiu com a porta `4173`, mantida pelo preview homologável. A suíte foi repetida em `4174`, passou 24/24 e não modificou screenshots rastreadas. Os arquivos atuais de T4/T5/T7 e o protótipo v9 foram preservados.

## Revisão de pré-publicação

### Corrigido nesta etapa

- `package.json` é agora a fonte única da versão de runtime; `src/config/app.ts` deixou de aceitar `VITE_APP_VERSION`, que podia divergir de `package.json` e `package-lock.json`.
- `index.html` agora inclui o metadado estático `twitter:card=summary_large_image`, válido mesmo antes de conhecer o endereço final.
- Testes de regressão validam a versão contra `package.json` mesmo quando `VITE_APP_VERSION=9.9.9` está no ambiente e verificam o metadado Twitter antes da execução do JavaScript.

### Confirmado

- Versão `0.1.0` em `package.json`, `package-lock.json` e interface; a única fonte de runtime é `package.json`.
- `README.md`, `CHANGELOG.md`, `LICENSE` MIT e telas Sobre/Configurações estão presentes. O nome público curto `Marco André Mendes`, o texto de licença MIT e os dados Pix (`marcoandre@gmail.com`, `MARCO ANDRE MENDES`, `JOINVILLE`) correspondem ao padrão real do Hora de Lavar. O `AGENTS.md` usa o nome completo `Marco André Lopes Mendes`; a forma pública abreviada segue o padrão existente e os dados do app não foram inventados.
- Links de autoria (GitHub e LinkedIn), Hora de Lavar, Julib e repositório Julib responderam HTTP 200. O link do repositório Hora do Café permanece oculto enquanto o repositório não existe; o link público de produção permanece oculto enquanto o endereço não é confirmado.
- O QR Pix é gerado localmente e a chave também pode ser copiada; não depende de serviço externo.
- Manifest PWA tem nome, descrição, idioma, `start_url`, `scope`, modo standalone, cores e ícones locais. O build contém ícones PNG de 192, 512, maskable 512 e Apple Touch 180, favicon SVG e `og-image.png` de 1200×630.
- Service Worker Workbox mantém app shell e recursos locais no precache, limpeza de caches antigos e atualização explícita sem `skipWaiting` automático. Os E2E PWA passaram em Chromium, Firefox e WebKit.
- `vercel.json` define CSP sem `unsafe-inline`, `frame-ancestors 'none'`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` e revalidação de `sw.js`/manifest.
- A busca de padrões de credenciais no conteúdo versionado não encontrou tokens ou chaves privadas. Não há arquivo `.env*` no diretório do projeto. O `dist/` contém 13 arquivos do build; nenhum relatório ou arquivo temporário foi incluído.
- O workflow `.github/workflows/ci.yml` usa `.nvmrc`, `npm ci` e `npm run check` em pushes/PRs. Ele ainda não executa Playwright E2E; as 36 execuções E2E foram realizadas localmente nesta preparação.

### Dependentes do endereço ou de acesso real

- Canonical, `og:url`, `og:image` absoluta e `twitter:image` continuam ausentes até escolha e aprovação do endereço HTTPS.
- `vercel.json` foi inspecionado, mas headers e política de cache efetivos só podem ser validados em deployment; o preview local Vite não simula a camada de headers da Vercel.
- Não houve deployment de preview/produção. Instalação PWA, Service Worker e offline em aparelhos físicos exigem uma origem HTTPS acessível; HTTP por IP na rede local não substitui esse contexto. Para validar em Android/iOS, será necessário um deployment de preview HTTPS separado, com autorização específica.
- Não foram executados testes manuais em Android, Safari/iOS ou desktop.

## Dependências

`npm audit --omit=dev --json` terminou com 0 vulnerabilidades em dependências de produção. A auditoria completa encontrou **7 pacotes vulneráveis moderados** em desenvolvimento, atingidos por **5 advisory IDs GHSA** (3 de `glob`, 2 de `minimatch`). Os demais pacotes na cadeia são `@vue/test-utils`, `editorconfig`, `js-beautify`, `vite-plugin-pwa` e `workbox-build`.

As versões lockadas `@vue/test-utils@2.6.0`, `vite-plugin-pwa@2.0.0` e `workbox-build@7.4.1` são as versões máximas publicadas consultadas. As resoluções apresentadas pelo `npm audit` exigem downgrade major para `@vue/test-utils@2.4.11` ou `vite-plugin-pwa@1.1.0`. Não identifiquei correção compatível de baixo risco; nenhuma dependência foi alterada e `npm audit fix --force` não foi executado.

## Validação e preview local

Validação final executada com Node `v24.24.0` e npm `11.21.3`:

| Verificação               | Resultado                                                                                            |
| ------------------------- | ---------------------------------------------------------------------------------------------------- |
| `npm run check`           | Passou: lint, Prettier, typecheck, 88 testes em 19 arquivos, cobertura e build de produção/PWA.      |
| Cobertura do domínio      | 100% de statements, branches, funções e linhas (limiares configurados passaram).                     |
| Serviços                  | 90,57% statements; 85,04% branches; 92,85% funções; 91,63% linhas.                                   |
| Store                     | 87,17% statements; 74,86% branches; 100% funções; 90,07% linhas.                                     |
| E2E Chromium + Firefox    | 24/24 passaram.                                                                                      |
| E2E WebKit container      | 12/12 passaram.                                                                                      |
| `npm audit --omit=dev`    | 0 vulnerabilidades.                                                                                  |
| Verificação de whitespace | `git diff --check` passou nos arquivos rastreados; `--no-index --check` passou nos 4 arquivos novos. |

O build produziu 17 entradas de precache (1294,04 KiB), `dist/sw.js` e manifest. O preview do build de produção está acessível em [`http://127.0.0.1:4173/`](http://127.0.0.1:4173/) e respondeu HTTP 200 com `twitter:card=summary_large_image` no HTML entregue.

## Documentos para T9

- [Checklist detalhado de publicação da v0.1.0](../../release-checklist-v0.1.0.md).
- [Proposta interna das release notes da v0.1.0](../../release-notes-v0.1.0-proposal.md).
- Como referência, o fluxo do Hora de Lavar registra gates locais, integração GitHub–Vercel, inspeção de endpoints/headers/PWA, tag anotada e GitHub Release em `hora-de-lavar/docs/release-readiness/2026-12-02-finalizacao-b2.md` e notas separadas em `docs/release-notes/`.

T9 não foi iniciada. A T8 aguarda homologação manual deste preview local. Nenhuma alteração de remote, push, merge, tag, release, criação de projeto ou deployment foi feita.
