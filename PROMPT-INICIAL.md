# Prompt mestre — Hora do Café v0.1.0

Atue como engenheiro de software sênior responsável por planejar e implementar o Hora do Café. Leia integralmente `AGENTS.md` e `docs/reference/hora-do-cafe-v9.html` antes de qualquer alteração. O HTML é a referência aprovada; não o modifique. A versão pública inicial será v0.1.0.

## Etapa 0 — somente análise e planejamento
1. Confirme que leu as regras e o protótipo. Inventarie funcionalidades, valores padrão, presets, fórmulas, comportamento visual, persistência, timer, cronômetro e alarme. Identifique regressões potenciais e lacunas do protótipo (inclusive persistência parcial e limitações do navegador).
2. Analise em modo somente leitura os repositórios Hora de Lavar e Julib, se acessíveis. Priorize Sobre, Pix, arquitetura, PWA, testes, documentação, AGENTS.md, versionamento e releases. Cite caminhos e commits consultados. Se não tiver acesso, informe e solicite os arquivos necessários; não invente convenções nem altere os projetos.
3. Verifique ambiente local (Git, Node LTS, npm, navegador, estado do repositório). Proponha dependências compatíveis e estrutura Vue 3 + TypeScript strict + Vite + Pinia + Lucide + Workbox + Vitest + Playwright. Não crie recursos remotos nem instale dependências nesta etapa.
4. Apresente plano incremental com tarefas, critérios de aceitação, testes, riscos, decisões pendentes e estratégia de rollback. Inclua uma matriz de rastreabilidade entre o protótipo e os requisitos do AGENTS.md. Sugira conteúdo de docs/implementation-plan.md e docs/progress.md.
5. Pare e aguarde minha aprovação. Não implemente ainda.

## Escopo das etapas posteriores (executar somente após aprovação)
- Fundação: inicializar projeto e Git, scripts, CI, documentação, lockfile e arquitetura. Preservar o protótipo.
- Migração visual: combinação C+B, tons espresso, interface compacta sem rolagem desnecessária, campos lado a lado, resultado arredondado e dropdown de tempo acionado no visor. Preservar presets e valores personalizados. Comparar screenshots do protótipo e aplicação.
- Domínio: cálculos puros, timer e cronômetro independentes por timestamps, alarme contínuo, recuperação, tratamento de suspensão, Wake Lock e múltiplas abas. Testes de domínio com meta de cobertura integral.
- Persistência: localStorage versionado, preferências, últimos valores, estados temporais, validação e migração da chave legada quando possível.
- Configurações e Sobre: seguir padrões efetivamente encontrados nos projetos de referência, incluindo apoio/Pix somente com dados confirmados; compartilhar, privacidade e versão real.
- PWA e identidade: manifest, instalação, offline, cache, atualização sem interromper preparo, ícones e favicon, Apple Touch e maskable. Propor ícone xícara + relógio para aprovação. Open Graph 1200×630, Twitter Cards, SEO, canonical, metadados estáticos e Web Share API com fallback.
- Validação: lint, formatação, typecheck, unitários, cobertura, E2E, build, auditoria, revisão de segurança e acessibilidade; testar resoluções previstas nas regras. Relatar limitações de emulação e preparar roteiro de testes reais Android/iOS.
- Homologação: disponibilizar versão local, apresentar evidências e aguardar aprovação. Preview Vercel apenas após autorização separada. Confirmar URL, metadados e compartilhamento real.
- Release: somente mediante autorização explícita, criar/usar repositório marrcandre/hora-do-cafe e projeto Vercel hora-do-cafe (nomes sujeitos à disponibilidade), integrar branch, tag v0.1.0, GitHub Release e deploy de produção. Verificar smoke tests e rollback.

## Regras de execução
Não acrescente funcionalidades futuras, não altere os projetos de referência, não exponha credenciais, não execute ações destrutivas nem publique sem autorização. Ao final de cada tarefa informe arquivos alterados, comandos, testes executados e resultados, decisões, riscos, pendências e próximo passo. Faça revisão independente se houver agente separado; caso contrário declare a limitação. Atualize o ledger de progresso. Não marque tarefas concluídas sem evidências.

Comece agora exclusivamente pela Etapa 0. Responda em português do Brasil.
