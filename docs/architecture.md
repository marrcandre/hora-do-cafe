# Arquitetura — Hora do Café

## 1. Camadas e Separação de Responsabilidades

A aplicação segue separação estrita entre regras puras, infraestrutura, estado reativo e interface:

1. **`src/domain/` (Domínio puro — sem Vue, sem DOM, sem storage):**
   - Funções puras e máquinas de estado determinísticas.
   - Relógio e adaptadores injetados por parâmetro quando necessário.
   - Meta de cobertura: 100% em linhas, funções, branches e statements.
2. **`src/services/` (Adaptadores de infraestrutura):**
   - Persistência em `localStorage` com validação e fallback seguro.
   - Áudio (Web Audio API), vibração (`navigator.vibrate`), `WakeLock`, coordenação entre abas (`BroadcastChannel` / `storage`), compartilhamento (`navigator.share` / clipboard) e ciclo de vida PWA.
3. **`src/stores/` (Pinia):**
   - Orquestram domínio e serviços para a camada visual, disparando persistência apenas em transições de estado (nunca a cada tick).
4. **`src/composables/`, `src/components/`, `src/views/` (Interface):**
   - Componentes Vue 3 em `<script setup lang="ts">` seguindo a paleta C+B e layout compacto do protótipo [`docs/reference/hora-do-cafe-v9.html`](reference/hora-do-cafe-v9.html).
5. **`src/config/`:**
   - Metadados institucionais (`app.ts`, `author.ts`, projetos relacionados).

## 2. Persistência e Migração

- Chave própria versionada em `localStorage` (`horaDoCafe:v1`) com migração automática da chave legada `horaCafe` na mesma origem quando válida.
- Ausência ou corrupção de `localStorage` degrada graciosamente para valores em memória sem interromper a calculadora ou os relógios.

## 3. Tempo, Suspensão e Múltiplas Abas

- Timer e cronômetro operam por timestamps (`startedAtMs`, `deadlineMs`, `accumulatedMs`) e estados explícitos; intervalos de UI apenas recalculam a exibição.
- Proteções explícitas contra saltos negativos ou positivos do relógio do sistema e bloqueio de alteração de duração em execução sem ação explícita de reinício.
- Coordenação entre abas da mesma origem evita alarmes sonoros duplicados mantendo a visibilidade e a ação de parada disponíveis em qualquer aba aberta.

## 4. Limitações Conhecidas da Plataforma Web

- Navegadores móveis e sistemas operacionais (Android/iOS) podem suspender scripts, Web Audio e Wake Lock quando o aplicativo é fechado ou colocado em segundo plano por períodos prolongados. Ao retornar ou recarregar, a aplicação reconcilia o tempo real decorrido e exibe o estado atualizado, mas não promete disparo sonoro garantido com o app fechado/suspenso.
