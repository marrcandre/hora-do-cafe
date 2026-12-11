# Histórico de alterações

Este arquivo segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Unreleased]

## [0.1.0] - 2026-12-11

### Adicionado

- Telas de Configurações e Sobre com preferências locais, confirmação ao restaurar padrões e preservação de contagens ativas.
- Instalação condicionada ao prompt nativo do navegador e compartilhamento com fallback para cópia quando existe um endereço válido do app.
- Apoio voluntário via Pix com BR Code e QR gerados localmente, chave copiável e seleção manual como fallback.
- Testes de preferências, APIs de instalação/compartilhamento, dados Pix e telas auxiliares; fluxo E2E e screenshots da T5 em `docs/qa/t5/`.
- Identidade visual escolhida por Marco (xícara com relógio no corpo), ícones PWA/Apple/favicon e imagem OG local de 1200 × 630.
- Service worker Workbox com precache do app shell, limpeza de caches antigos e atualização explícita após timer, cronômetro e alarme ficarem inativos; cabeçalhos CSP e de segurança em `vercel.json`.
- Canonical, metadados Open Graph/Twitter estáticos e URLs absolutas de compartilhamento para `https://hora-do-cafe-app.vercel.app` após a atribuição do endereço.
- QA E2E da T7 em Chromium e Firefox, fluxos offline e atualização real do Service Worker, isolamento do CacheStorage entre testes, foco entre telas e contraste das telas auxiliares; roteiro manual também cobre desktop.
- Metadado estático `twitter:card=summary_large_image`, independente da confirmação do host público.
- Teste que confirma `package.json` como fonte única da versão exibida pela aplicação.
- Workflow de CI com Node 24, `npm ci`, verificações completas e Playwright Chromium/Firefox/WebKit.
- Estrutura inicial do projeto (Vue 3, Vite, TypeScript strict, Pinia, Lucide, Vitest, Playwright, ESLint, Prettier e workflow de CI).
- Documentação viva inicial (`README.md`, `CHANGELOG.md`, `docs/architecture.md`, `docs/implementation-plan.md`, `docs/progress.md`, `LICENSE`).
- Camada de domínio puro (`src/domain/`) com calculadora, presets, timer, cronômetro, preferências, schema versionado e migração legada (`horaCafe`), com 100% de cobertura unitária.
- Serviços de persistência resiliente, áudio Web Audio contínuo, vibração repetitiva, Wake Lock, coordenação multi-aba e store Pinia (`src/services/`, `src/stores/`).
- Interface principal fiel à referência v9, com calculadora, timer, cronômetro, controles acessíveis e temas claro/escuro/sistema.
- Suíte Playwright para cálculos personalizados, sincronização visual do tema, relógios simultâneos, alarme, acessibilidade e seis resoluções; screenshots de referência e da aplicação em `docs/qa/t4/`.

### Corrigido

- Acesso bloqueado a `localStorage` não impede o uso em memória; snapshots sincronizam entre abas via BroadcastChannel quando disponível.
- Liderança de alarmes usa Web Locks quando disponível, eleição de melhor esforço via BroadcastChannel e lease de armazenamento como fallback; parada do alarme é propagada.
- Wake Lock libera solicitações que resolvem após perderem a demanda; saída de alarme não reinicia após a store parar enquanto aguardava liderança.
- Alternância rápida de tema permite retornar ao modo sistema.
- Fechar o aviso de uma atualização pendente apenas o adia enquanto as contagens estão ativas; ele reaparece quando a aplicação fica segura para atualizar.
- Contraste do rótulo das telas auxiliares no tema escuro e foco visível/gerenciado ao entrar e voltar de Configurações e Sobre.
- Versão da aplicação não pode mais ser sobrescrita por `VITE_APP_VERSION`, evitando divergência de `package.json`.
- Timer começa mesmo quando o desbloqueio assíncrono do áudio fica pendente no navegador.
- Cache de assets fingerprinted usa validade imutável de um ano; HTML, manifest e Service Worker continuam revalidando para permitir atualizações.
