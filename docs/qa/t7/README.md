# Evidências da T7 — QA, offline e revisão

## E2E e screenshots

- A suíte Playwright completa verifica seis viewports, temas, cálculos, entradas personalizadas, timer/cronômetro independentes, sincronização entre abas, alarmes, teclado, contraste e alvos de toque.
- `tests/e2e/pwa.spec.ts` confere os metadados HTML/manifest, recursos locais, primeira instalação e recarga offline. Na atualização real, o aviso pode ser fechado durante o timer, volta ao encerrar a contagem e só então libera a aplicação da nova versão.
- A verificação E2E cobre foco nos títulos e retorno da navegação, indicador de foco visível e contraste AA dos rótulos em Configurações/Sobre no tema escuro. Os seis viewports homologados continuam validados nos temas claro e escuro.
- [Tela offline após a primeira carga](screenshots/390x844-offline-ready.png)
- [Atualização aguardando o timer](screenshots/390x844-update-waiting-for-timer.png)
- [Atualização liberada após reset](screenshots/390x844-update-ready.png)
- As capturas homologadas da T4 em `docs/qa/t4/` e da T5 em `docs/qa/t5/` foram preservadas; os testes que as reescrevem foram executados com cópia de segurança e restauração conferida por SHA-256.

## Navegadores

`npm run test:e2e:cross-browser` executou os 24 testes completos: 12 em Chromium e 12 em Firefox. O teste PWA remove os registros de Service Worker e caches ao terminar para não contaminar outras specs. Na execução da T7, WebKit foi baixado, mas não pôde ser iniciado no host Manjaro por dependências de sistema ausentes, incluindo `libicu74`. Essa limitação automatizada foi resolvida na T8 com a imagem oficial Playwright isolada; os 12 E2E passaram em WebKit. Isso não valida Safari/iOS. A homologação manual em Android, iOS e desktop continua pendente e está detalhada em `docs/manual-qa-mobile.md` e no [relatório T8](../t8/README.md).

## URLs de compartilhamento

O arquivo `public/og-image.png` está pronto e tem 1200 × 630. O endereço HTTPS oficial permanece sem confirmação; por isso, o build local não publica canonical, `og:url`, `og:image` absoluta ou `twitter:image`. A candidata verificada serve um aplicativo diferente.

## Validação final

- Node `v24.24.0`, npm `11.21.3`; `npm ci`, `npm ls --depth=0`, `npm run check` e `git diff --check` passaram.
- Vitest: 87 testes em 18 arquivos; domínio em 100% de statements, branches, funções e linhas. Serviços: 90,57% / 85,04% / 92,85% / 91,63%; store: 87,17% / 74,86% / 100% / 90,07%; global: 91,55% / 87,95% / 96,27% / 92,95% (na mesma ordem).
- E2E: 24/24 em Chromium e Firefox. Build: 17 entradas de precache (1.293,98 KiB), `dist/sw.js`, runtime Workbox e manifest.
- Auditoria: zero vulnerabilidades em produção; 7 pacotes de desenvolvimento afetados por 5 advisories GHSA moderados, sem correção compatível de baixo risco identificada. As soluções sugeridas pelo npm exigem downgrades breaking.
- Revisão independente de correção funcional/PWA e acessibilidade confirmou as correções de atualização, contraste (5,32:1) e foco sem achados adicionais.
- WebKit indisponível por falta de `libicu74`; QA manual em Android, iOS e desktop segue pendente. Nenhum desses testes manuais foi considerado aprovado por emulação.
