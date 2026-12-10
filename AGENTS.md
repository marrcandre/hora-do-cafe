# AGENTS.md — Hora do Café

## 1. Missão e escopo
- Aplicativo de Marco André Lopes Mendes: “Seu café, na medida certa.” Idioma da interface e documentação: pt-BR; identificadores de código em inglês.
- Calculadora de café, água e proporção, timer regressivo e cronômetro independente. Mobile first, offline first, local first, sem backend, autenticação, telemetria ou serviços pagos.
- O protótipo `docs/reference/hora-do-cafe-v9.html` é a referência visual e funcional aprovada. Preserve-o intacto. Mudanças de UX ou escopo exigem aprovação.
- Julib e Hora de Lavar são referências de arquitetura, Sobre, documentação e release; inspecione os arquivos reais quando disponíveis, somente para leitura. Não invente padrões, dados Pix, licença ou links.

## 2. Arquitetura
- Vue 3 Composition API (`<script setup lang="ts">`), Vite, TypeScript strict, Pinia, Lucide, vite-plugin-pwa/Workbox, Vitest, Playwright, ESLint e Prettier. Use versões estáveis compatíveis, Node LTS, npm e lockfile versionado.
- Separe `src/domain` (funções puras e máquinas de estado), `stores`, `services` (persistência, áudio, PWA), `composables`, `components`, `views` e `assets`. Evite abstrações prematuras, dependências redundantes e `any` injustificado.
- Testes de domínio não dependem de DOM; injete relógio e adaptadores quando necessário. Não duplique regras entre UI e domínio.
- Build estático `dist`, hospedagem Vercel. Nenhum segredo no frontend, histórico Git ou logs. Não use CDN para recursos essenciais.

## 3. Interface e domínio
- Preserve a combinação C+B: visores espresso #392a21, destaque #805334, cappuccino #e9ded1 e crema #f8f0e6; temas claro, escuro e sistema. Ícones SVG/Lucide locais, rótulos acessíveis, foco visível, contraste WCAG AA e alvos de toque de 44 px.
- Tela principal compacta: cabeçalho, abas Café/Água/Proporção, dois seletores lado a lado, visor com identificação e resultado, abas Timer/Cronômetro, visor e controles por ícones. Sem textos explicativos ou tabela de referência na tela principal. Sem rolagem desnecessária; use 100dvh e layout adaptativo, sem ocultar controles ou impedir zoom. Configurações/Sobre em telas auxiliares.
- Fórmulas: café = água/razão; água = café×razão; razão = água/café. Valores finitos positivos; entradas personalizadas e presets do HTML; resultado de café/água arredondado em g/ml, proporção até duas casas, pt-BR. Não arredonde entradas nem cálculos intermediários. Preservar defaults do protótipo salvo decisão explícita.
- Timer padrão 4 min (prensa francesa), presets e tempo personalizado; seletor abre ao tocar no próprio visor, sem linha permanente. Não alterar duração em execução sem ação explícita de reinício. Timer e cronômetro independentes, inclusive ao alternar abas.
- Estados explícitos: parado, executando, pausado, concluído e alarme (quando aplicável). Calcule por timestamps e tempo acumulado; intervalos apenas atualizam UI. Reconcile ao retornar, recarregar e mudar visibilidade. Defina comportamento para relógio do sistema alterado e múltiplas abas; evite alarmes duplicados.
- Alarme repetitivo até ação explícita de parar; respeite preferências de som/vibração, desbloqueio de áudio por gesto, falhas de APIs e Wake Lock. Libere recursos ao parar. Nunca prometa alarme com app fechado/suspenso; documente e teste limitações reais.

## 4. Persistência e configurações
- localStorage com chave própria, schema versionado, validação, migrações, fallback seguro para corrupção/indisponibilidade. Avalie migração da chave legada `horaCafe` quando acessível na mesma origem; não prometa migração entre origens.
- Persista valores, modos, presets personalizados, tema, duração, preferências e estado recuperável de timer/cronômetro (timestamps, acumulado, estado). Não grave a cada tick. Não armazene dados pessoais desnecessários.
- Configurações: tema, proporção e duração padrão, restaurar últimos valores, som, teste de som, vibração, manter tela ligada, instalação, Sobre e restaurar padrões com confirmação. Defina precedência entre defaults e últimos valores. Não introduza IndexedDB sem necessidade aprovada.

## 5. Sobre, identidade e compartilhamento
- Padronize Sobre com Hora de Lavar/Julib após inspeção: nome, versão real, slogan, descrição, autor, código-fonte, releases, problemas, compartilhar, privacidade, apoio/Pix somente com dados confirmados. Links reais; sem placeholders em produção. Não copiar segredos ou dados de outros projetos.
- Manifest com nome, short_name, descrição, idioma, start_url, scope, display standalone, cores; ícones 192/512, maskable, Apple Touch 180, favicon SVG e compatibilidade. Identidade proposta: xícara + relógio; submeta arte à aprovação.
- Open Graph estático no HTML inicial: og:type/title/description/image/url/site_name/locale (pt_BR), dimensões e alt; imagem própria 1200×630, URL HTTPS absoluta; Twitter Cards summary_large_image, título/descrição/imagem, canonical e meta description. Não dependa de JS para crawlers. URL de produção deve ser confirmada. Web Share API com fallback copiar link e tratamento de cancelamento.
- PWA: app shell, ícones, fontes e áudio offline após primeira carga bem-sucedida; cache versionado, limpeza segura e aviso de atualização. Não ativar/recarregar automaticamente durante timer, cronômetro ou alarme ativos. Testar atualização e recuperação.

## 6. Qualidade e segurança
- Scripts documentados para dev, build, typecheck, lint, format:check, test, test:coverage e test:e2e. CI deve usar npm ci e falhar em verificações obrigatórias.
- Meta: 100% de cobertura de domínio (linhas, funções, branches e statements); não maquiar cobertura. Teste fórmulas, limites, decimais, entradas inválidas, transições temporais, recuperação, corrupção, migrações, falhas de APIs, alarmes, múltiplas abas e atualização PWA.
- E2E: modos, seletores, tempo pelo visor, personalização, persistência, temas, configurações, Sobre, offline e atualização. Verifique 320×568, 360×640, 390×844, 412×915, 768×1024 e 1440×900; ausência de rolagem desnecessária em condições normais, acessibilidade com zoom/teclado. Testes manuais Android/iOS para instalação, áudio, suspensão e Wake Lock; não confundir emulação com dispositivo real.
- Verifique metadados no build e prévia real de compartilhamento após URL pública. Auditoria de dependências de produção; não ignore vulnerabilidades sem decisão registrada. CSP/cabeçalhos compatíveis com PWA, sem relaxamentos desnecessários.

## 7. Processo de trabalho e governança
- Antes de editar: leia regras, referência e estado Git; identifique lacunas, riscos, dependências e critérios de aceitação. Apresente plano e aguarde aprovação inicial. Trabalhe em tarefas pequenas, com branch dedicada após bootstrap; preserve alterações do usuário.
- Mantenha README, CHANGELOG, docs/architecture.md, docs/implementation-plan.md, docs/progress.md e decisões relevantes atualizados. Registre evidências, comandos, resultados reais, falhas e pendências; nunca declare teste não executado como aprovado.
- Revisão independente quando houver agente separado disponível; caso contrário declare limitação e faça revisão própria em passagem separada. Não afirme independência inexistente. Revise diff, regressões, segurança e acessibilidade.
- Não faça push, merge, tag, release, criação de recursos externos, deploy preview/produção ou alterações em outros repositórios sem autorização explícita para a etapa. Não force push, reset destrutivo ou reescreva histórico. Não leia credenciais nem exponha tokens.
- Release inicial v0.1.0 (protótipo v0.9 não é versão pública). Após homologação e autorização: atualizar versão/changelog, integrar conforme convenção aprovada, tag anotada, GitHub Release, deploy Vercel, smoke test e plano de rollback. Confirmar nomes `marrcandre/hora-do-cafe` e `hora-do-cafe.vercel.app` antes de usar como definitivos.
- Fora do escopo inicial: receitas, favoritos, métodos, histórico, custos, múltiplas etapas, sincronização, login e backend. Registrar backlog, não implementar sem aprovação.

## 8. Definition of Done
- Critérios funcionais e visuais atendidos, testes e build aprovados, documentação atualizada, diff revisado, sem pendências críticas de segurança; evidências e limitações reportadas.
- Homologação manual e publicação são etapas distintas. Não publicar até aprovação expressa do responsável.
