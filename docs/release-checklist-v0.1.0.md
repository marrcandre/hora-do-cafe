# Checklist de publicação — Hora do Café v0.1.0

**Estado:** proposta de execução para T9. Nenhum item de publicação foi executado. Exige homologação manual da T8 e autorização expressa antes de iniciar.

## 1. Aprovações e identidade

- [ ] Registrar a homologação final do preview e dos testes manuais T8.
- [ ] Confirmar o endereço HTTPS definitivo. `hora-do-cafe.vercel.app` e `horadocafe.vercel.app` já respondem com aplicações ativas; 404 nos outros candidatos não prova disponibilidade. Verificar o alias escolhido no painel/projeto autorizado imediatamente antes de associá-lo.
- [ ] Obter autorização específica para criar o repositório caso `marrcandre/hora-do-cafe` continue inexistente.
- [ ] Manter nome público Hora do Café e slug pretendido do projeto/repositório `hora-do-cafe`; configurar separadamente o alias público aprovado.
- [ ] Confirmar que nome público do autor, licença MIT e dados Pix continuam de acordo com o Hora de Lavar.

## 2. Repositório e GitHub

- [ ] Criar ou confirmar `marrcandre/hora-do-cafe` no GitHub; decidir visibilidade com o responsável.
- [ ] Confirmar autenticação e escopos do GitHub CLI sem imprimir tokens.
- [ ] Adicionar o remote aprovado, revisar `git remote -v` e confirmar que a URL não contém credenciais.
- [ ] Confirmar que a branch de release é `feat/v0.1.0-mvp`, que todos os commits e arquivos desejados estão presentes e que nenhum arquivo temporário/segredo foi incluído.
- [ ] Enviar a branch apenas após a autorização para T9 e confirmar o resultado do push.
- [ ] Abrir PR para `main` ou integrar conforme o fluxo aprovado; usar merge commit `--no-ff` se mantida a convenção do Hora de Lavar.
- [ ] Aguardar CI verde em `main`; registrar URL e execução da CI.

## 3. Revisão e verificações locais

- [ ] Revisar `git diff` e a lista de commits; confirmar preservação do protótipo v9, T4, identidade C, evidências e decisões arquiteturais.
- [ ] Atualizar `CHANGELOG.md` da seção `[Unreleased]` para `[0.1.0] - AAAA-MM-DD`, usando a data real de publicação; sincronizar `package.json` e lockfile somente se a revisão confirmar que a versão precisa mudar. `package.json` é a fonte de runtime.
- [ ] Executar Node 24 pelo `.nvmrc`, `npm ci`, `npm ls --depth=0`, `npm run check`, `npm run test:e2e:cross-browser`, `git diff --check` e auditorias de dependência.
- [ ] Reexecutar Playwright WebKit no container oficial `mcr.microsoft.com/playwright:v1.65.2-noble` ou num runner CI oficialmente suportado; confirmar que o pacote Playwright continua na versão correspondente à imagem.
- [ ] Confirmar 100% de cobertura do domínio nas quatro dimensões; registrar cobertura real de serviços e store.
- [ ] Confirmar zero vulnerabilidades em produção; documentar os avisos de desenvolvimento e evitar downgrades breaking sem decisão técnica aprovada.
- [ ] Inspecionar o conteúdo do build `dist/`, sem screenshots temporárias, relatórios E2E, `.env`, chaves ou credenciais.

O workflow atual executa `npm ci` e `npm run check`, mas não roda E2E. Registrar que a suíte Playwright foi executada localmente ou aprovar uma alteração de CI antes do merge caso E2E precise ser gate remoto.

## 4. Vercel e endereço

- [ ] Confirmar conta/team Vercel autorizado e acesso ao projeto/repositório.
- [ ] Criar ou configurar o projeto Vercel com slug `hora-do-cafe`, branch de produção `main`, Node 24, install `npm ci`, build `npm run build` e diretório estático `dist`.
- [ ] Associar apenas o alias HTTPS aprovado após verificar conflito no escopo autorizado; não assumir que ausência de HTTP 200 ou resposta 404 libera o alias.
- [ ] Revisar `vercel.json`, CSP, cabeçalhos anti-framing/sniffing, Referrer-Policy, Permissions-Policy e política de cache antes de publicar.
- [ ] Configurar canonical, `og:url`, `og:image` absoluta e `twitter:image` apenas depois da confirmação do endereço. Preservar `twitter:card=summary_large_image`.
- [ ] Publicar somente após autorização expressa de produção; registrar URL, commit de origem e identificador do deployment.
- [ ] Validar em produção `/`, `/manifest.webmanifest`, `/sw.js`, favicon, ícones, Apple Touch Icon, imagem OG e assets. Conferir status, Content-Type e cache efetivo de HTML, assets versionados, manifest e Service Worker.
- [ ] Conferir em resposta HTTP os cabeçalhos CSP e de segurança e testar que scripts/estilos/QR PWA não sejam bloqueados.
- [ ] Usar depuradores de Open Graph/Twitter após o deploy para confirmar título, descrição, `og:url`, imagem absoluta 1200×630, dimensões, alt e preview real.

## 5. PWA, dispositivos e smoke tests

- [ ] Em Android/Chrome real, testar instalação, nome/ícone, modo standalone, temas, permissões de áudio/vibração/Wake Lock, offline após primeira carga e atualização explícita.
- [ ] Em iPhone/iPad/Safari real, testar Adicionar à Tela de Início, Apple Touch Icon, standalone, offline, foco/VoiceOver, teclado virtual e comportamento temporal em segundo plano.
- [ ] Não tratar Playwright WebKit como validação completa do Safari/iOS.
- [ ] Em Android e iOS, iniciar timer e cronômetro, suspender/trocar app e confirmar reconciliação; documentar limitações reais do sistema e ausência de garantia de alarme com app encerrado/suspenso.
- [ ] Conferir compartilhamento, cópia de link, Sobre, autoria, repositório, links externos, licença e QR Pix sem pagamento de teste.
- [ ] Repetir smoke tests de cálculo, personalização, timer/cronômetro simultâneos, temas e navegação nos seis viewports homologados.
- [ ] Validar instalação/offline na URL HTTPS de produção depois de uma carga online bem-sucedida; confirmar atualização sem interromper contagem/alarmes e sem perda de preferências.

## 6. Versão, tag, Release e rollback

- [ ] Confirmar versão final `0.1.0`, changelog, autoria e documentação no commit aprovado em `main`.
- [ ] Criar tag anotada `v0.1.0` no commit de release somente após CI, smoke tests e confirmação de produção.
- [ ] Enviar a tag anotada e criar GitHub Release com as notas revisadas de `docs/release-notes-v0.1.0-proposal.md`.
- [ ] Registrar commit, tag, URL, deployment, status da CI e evidências finais em `docs/progress.md` e `CHANGELOG.md`.
- [ ] Para rollback de hosting, promover o deployment anterior da Vercel e verificar a URL; corrigir em novo commit sem reescrever histórico.
- [ ] Se houver correção de código pós-release, preparar patch versionado `v0.1.1`, preservar armazenamento local e validar recuperação/update da PWA.
