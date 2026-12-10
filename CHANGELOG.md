# Histórico de alterações

Este arquivo segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Unreleased]

### Adicionado

- Estrutura inicial do projeto (Vue 3, Vite, TypeScript strict, Pinia, Lucide, Vitest, Playwright, ESLint, Prettier e workflow de CI).
- Documentação viva inicial (`README.md`, `CHANGELOG.md`, `docs/architecture.md`, `docs/implementation-plan.md`, `docs/progress.md`, `LICENSE`).
- Camada de domínio puro (`src/domain/`) com calculadora, presets, timer, cronômetro, preferências, schema versionado e migração legada (`horaCafe`), com 100% de cobertura unitária.
