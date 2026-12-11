# Checklist de publicação — Hora do Café v0.1.0

**Estado:** T8 homologada pelo proprietário e T9 concluída em 11/12/2026. A v0.1.0 está publicada em [`https://hora-do-cafe-app.vercel.app`](https://hora-do-cafe-app.vercel.app/) pelo deployment `dpl_5ZUuKHaig8c8ogtQiyzL3KGof61F`; tag anotada `v0.1.0` e GitHub Release publicadas. A validação detalhada em dispositivos físicos continua como acompanhamento manual.

## 1. Aprovações e identidade

- [x] Registrar a homologação final do preview e aprovação manual T8 informada pelo proprietário; nenhum aparelho ou resultado por sistema foi especificado.
- [x] Confirmar o endereço HTTPS definitivo pela atribuição da Vercel. `https://hora-do-cafe-app.vercel.app` foi associado ao projeto autorizado e respondeu HTTP 200; `hora-do-cafe.vercel.app` serve outro aplicativo.
- [x] Autorização para criar o repositório público `marrcandre/hora-do-cafe` recebida em 10/12/2026.
- [x] Manter nome público Hora do Café, slug do repositório `hora-do-cafe`, projeto Vercel `hora-do-cafe-app` e alias público aprovado.
- [x] Confirmar em revisão local que autoria, licença MIT e dados Pix seguem os registros do Hora de Lavar.

## 2. Repositório e GitHub

- [x] Confirmar, antes da criação, que `marrcandre/hora-do-cafe` não existia; criar repositório público vazio sem README, licença ou arquivos automáticos.
- [x] Confirmar autenticação e escopos `repo`/`workflow` do GitHub CLI sem imprimir tokens.
- [x] Configurar descrição, homepage e tópicos relevantes do repositório.
- [x] Adicionar o remote aprovado, revisar `git remote -v` e confirmar que a URL não contém credenciais.
- [x] Confirmar que a branch de release é `feat/v0.1.0-mvp`, que os commits e arquivos preparados estão presentes e que `.env.local` foi removido; `.gitignore` exclui `.vercel` e `.env*`.
- [x] Enviar a branch `feat/v0.1.0-mvp`; push confirmou o resultado.
- [x] Integrar localmente em `main` por merge commit `--no-ff`, preservando o histórico e sem squash/rebase. Commit de release `eaa9ac8`.
- [x] Aguardar CI verde em `main`; run [48775471032](https://github.com/marrcandre/hora-do-cafe/actions/runs/48775471032), commit `eaa9ac8`.

## 3. Revisão e verificações locais

- [x] Revisar o diff e a lista de commits planejados; confirmar preservação do protótipo v9, T4, identidade C, evidências e decisões arquiteturais.
- [x] Preparar `CHANGELOG.md` com `[0.1.0] - 2026-12-11` como data prevista nesta publicação; a versão `0.1.0` de `package.json`/lockfile permanece sincronizada e é a fonte única de runtime.
- [x] Executar localmente Node 24 pelo `.nvmrc`, `npm ci`, `npm ls --depth=0`, `npm run check`, `git diff --check` e auditoria de dependências. Executar `npm run test:e2e:ci` na CI remota.
- [x] Executar Playwright WebKit no container oficial `mcr.microsoft.com/playwright:v1.65.2-noble`; pacote Playwright e browsers alinham na versão `1.65.2`.
- [x] Confirmar 100% de cobertura do domínio nas quatro dimensões; registrar cobertura real de serviços e store.
- [x] Confirmar zero vulnerabilidades em produção; documentar os avisos moderados de desenvolvimento e as correções breaking sugeridas sem executar `npm audit fix --force`.
- [x] Inspecionar o conteúdo do build `dist/`, sem screenshots temporárias, relatórios E2E, `.env`, chaves ou credenciais.

O workflow executa `npm ci`, `npm run check` e Playwright em Chromium, Firefox e WebKit. A execução verde final de `main` está registrada acima.

## 4. Vercel e endereço

- [x] Confirmar conta/team Vercel autorizado e acesso ao projeto; a conexão GitHub está ativa.
- [x] Criar o projeto Vercel `hora-do-cafe-app` na conta proprietária; framework Vite, Node `24.x`, install `npm ci`, build `npm run build`, saída `dist`.
- [x] Atribuir o alias HTTPS aprovado ao primeiro deployment, que recebeu `READY`; não adotar outro endereço.
- [x] Configurar `main` como branch de produção; a build final usa `main`.
- [x] Revisar `vercel.json`, CSP, cabeçalhos anti-framing/sniffing, Referrer-Policy, Permissions-Policy e política de cache; verificar os headers do primeiro deployment.
- [x] Configurar canonical, `og:url`, `og:image` absoluta e `twitter:image` após confirmação do endereço, mantendo `twitter:card=summary_large_image`.
- [x] A autorização de produção foi expressa; a Vercel promoveu o primeiro deployment automaticamente. Esse deployment é intermediário e não substitui o deployment final de `main`/Node 24.
- [x] Validar e registrar o deployment final de `main`, Node 24, CI verde, URL e identificador: `dpl_5ZUuKHaig8c8ogtQiyzL3KGof61F`, `READY`.
- [x] Validar em produção `/`, `/manifest.webmanifest`, `/sw.js`, favicon, ícones, Apple Touch Icon, imagem OG e assets. Recursos responderam HTTP 200; HTML/manifest/SW revalidam e assets fingerprinted usam cache imutável.
- [x] Conferir CSP e cabeçalhos de segurança na resposta HTTP; smoke de produção confirmou fluxo PWA e QR sem erro de JavaScript.
- [x] Buscar os metadados públicos em simulador Open Graph e conferir título, descrição, URL e imagem de 1200 × 630. O simulador não limpa nem comprova o cache de plataformas sociais específicas.

## 5. PWA, dispositivos e smoke tests

- [ ] Em Android/Chrome real, repetir pós-publicação instalação, nome/ícone, modo standalone, temas, permissões de áudio/vibração/Wake Lock, offline após primeira carga e atualização explícita. Sem evidência por aparelho nesta publicação.
- [ ] Em iPhone/iPad/Safari real, repetir pós-publicação Adicionar à Tela de Início, Apple Touch Icon, standalone, offline, foco/VoiceOver, teclado virtual e comportamento temporal em segundo plano. Sem evidência por aparelho nesta publicação.
- [x] Registrar que Playwright WebKit não equivale à validação completa do Safari/iOS.
- [ ] Em Android e iOS, iniciar timer e cronômetro, suspender/trocar app e confirmar reconciliação; documentar limitações reais do sistema e ausência de garantia de alarme com app encerrado/suspenso.
- [ ] Conferir compartilhamento, cópia de link, Sobre, autoria, repositório, links externos, licença e QR Pix sem pagamento de teste.
- [x] Executar smoke de produção para cálculo, proporção, tema persistido, timer/cronômetro simultâneos e Sobre; a suíte de CI cobre Chromium, Firefox e WebKit. O smoke pós-release não repetiu os seis viewports em produção.
- [x] Validar carga online seguida de controle do Service Worker e recarga offline na URL HTTPS de produção. Atualização sem interrupção de timer/alarmes foi coberta pela suíte automatizada; validação física por aparelho continua pendente.

## 6. Versão, tag, Release e rollback

- [x] Confirmar versão final `0.1.0`, changelog, autoria e documentação no commit de release em `main` (`eaa9ac8`).
- [x] Criar tag anotada `v0.1.0` no commit de release após CI, smoke tests e confirmação de produção.
- [x] Enviar a tag anotada e criar [GitHub Release](https://github.com/marrcandre/hora-do-cafe/releases/tag/v0.1.0) com `docs/release-notes-v0.1.0.md`.
- [x] Registrar commit, tag, URL, deployment, CI e evidências finais em `docs/progress.md` e neste checklist/relatório T9. `CHANGELOG.md` contém a entrada `[0.1.0] - 2026-12-11`.
- [ ] Para rollback de hosting, promover o deployment anterior da Vercel e verificar a URL; corrigir em novo commit sem reescrever histórico.
- [ ] Se houver correção de código pós-release, preparar patch versionado `v0.1.1`, preservar armazenamento local e validar recuperação/update da PWA.
