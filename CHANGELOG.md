# Histórico de alterações

Este arquivo segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Unreleased]

### Adicionado

- Telas de Configurações e Sobre com preferências locais, confirmação ao restaurar padrões e preservação de contagens ativas.
- Instalação condicionada ao prompt nativo do navegador e compartilhamento com fallback para cópia quando existe um endereço válido do app.
- Apoio voluntário via Pix com BR Code e QR gerados localmente, chave copiável e seleção manual como fallback.
- Testes de preferências, APIs de instalação/compartilhamento, dados Pix e telas auxiliares; fluxo E2E e screenshots da T5 em `docs/qa/t5/`.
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
