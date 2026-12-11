# Arquitetura — Hora do Café

## 1. Camadas e Separação de Responsabilidades

A aplicação segue separação estrita entre regras puras, infraestrutura, estado reativo e interface:

1. **`src/domain/` (Domínio puro — sem Vue, sem DOM, sem storage):**
   - Funções puras e máquinas de estado determinísticas.
   - Relógio e adaptadores injetados por parâmetro quando necessário.
   - Meta de cobertura: 100% em linhas, funções, branches e statements.
2. **`src/services/` (Adaptadores de infraestrutura):**
   - Persistência em `localStorage` com validação e fallback seguro.
   - Áudio (Web Audio API), vibração (`navigator.vibrate`), `WakeLock`, coordenação entre abas (`BroadcastChannel` / `storage`), instalação quando `beforeinstallprompt` é oferecido, compartilhamento (`navigator.share` / clipboard), QR Pix local e ciclo de vida PWA.
3. **`src/stores/` (Pinia):**
   - Orquestram domínio e serviços para a camada visual, disparando persistência apenas em transições de estado (nunca a cada tick).
4. **`src/composables/`, `src/components/`, `src/views/` (Interface):**
   - Componentes Vue 3 em `<script setup lang="ts">` seguindo a paleta C+B e layout compacto do protótipo [`docs/reference/hora-do-cafe-v9.html`](reference/hora-do-cafe-v9.html).
   - As telas auxiliares de Configurações e Sobre usam largura editorial responsiva e rolagem natural; a tela principal permanece compacta.
   - Ao navegar por Configurações e Sobre, o foco vai ao título da tela e retorna ao controle de navegação correspondente. O título mantém indicador de foco visível.
5. **`src/config/`:**
   - Metadados institucionais (`app.ts`, `author.ts`, projetos relacionados).

## 2. Persistência e Migração

- Chave própria versionada em `localStorage` (`horaDoCafe:v1`) com migração automática da chave legada `horaCafe` na mesma origem quando válida.
- Ausência ou corrupção de `localStorage` degrada graciosamente para valores em memória sem interromper a calculadora ou os relógios.
- Preferências rejeitadas por validação em runtime mantêm o último valor válido. Erros de leitura/escrita são capturados; quando o app detecta falha de escrita, Configurações informa que as preferências não serão persistidas.

## 3. Preferências, compartilhamento e instalação

- Configurações atualizam tema e comportamento de recursos imediatamente; proporção e duração padrão afetam sessões futuras, sem alterar silenciosamente uma contagem em andamento.
- Restaurar padrões exige uma segunda ação explícita. Timer, cronômetro e alarme ativos permanecem no estado atual.
- A instalação só mostra um botão quando o navegador fornece um evento `beforeinstallprompt`; os demais contextos recebem orientação, sem simular uma ação disponível.
- O QR Pix é composto de um BR Code local usando os dados confirmados; a biblioteca QR gera um `data:` URL no dispositivo, sem chamada de rede.
- Compartilhamento usa o URL da página em produção. Em `localhost`, loopback, domínio `.local`/`.test` ou endereço IPv4 privado, usa um endereço público somente quando confirmado; enquanto não houver URL pública válida, a tela omite a ação e explica por que o link local não pode ser compartilhado como público.
- Se Web Share for cancelado, o cancelamento é silencioso. Se a API falhar ou estiver ausente, tenta copiar; se clipboard também falhar, apresenta um campo selecionável para cópia manual.
- A URL de produção aprovada e atribuída pela Vercel é `https://hora-do-cafe-app.vercel.app`; o repositório público `marrcandre/hora-do-cafe` está sendo criado na T9 e fornecerá os links de código, releases e problemas. O nome `hora-do-cafe.vercel.app` pertence a outro aplicativo e não é usado.

## 4. Tempo, Suspensão e Múltiplas Abas

- Timer e cronômetro operam por timestamps (`startedAtMs`, `deadlineMs`, `accumulatedMs`) e estados explícitos; intervalos de UI apenas recalculam a exibição. O tempo é reconciliado ao iniciar, pausar, voltar à aba e recuperar a sessão.
- `Date.now()` (relógio de parede) é a referência canônica durante a execução e na recuperação. O timer mantém o tempo restante observado antes de um salto para trás; um salto para frente é contado como tempo transcorrido. O cronômetro nunca diminui: após um salto para trás, consolida o tempo até a última observação e recomeça a contagem a partir do novo horário.
- Não usamos `performance.now()` como fonte canônica. Embora seja monotônico durante a execução normal, não pode ser persistido para recarga e navegadores/plataformas não têm comportamento uniforme durante suspensão do dispositivo. O relógio de parede reconhece a suspensão quando o horário continua avançando, mas a Web não consegue distinguir com segurança um salto manual para frente de uma suspensão longa, nem uma mudança manual para trás ocorrida durante suspensão. Um salto positivo manual pode encerrar o timer antes do esperado; um salto negativo durante suspensão pode atrasar a conclusão. Veja [Performance.now()](https://developer.mozilla.org/en-US/docs/Web/API/Performance/now) e [Date.now()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/now).
- A alteração de duração do timer continua bloqueada enquanto ele executa, está pausado ou alarma, salvo ação explícita de parar/reiniciar.
- `appStore` é a única store Pinia. A separação por seções e funções mantém calculadora, relógios, preferências e orquestração legíveis; regras temporais e cálculos permanecem em `src/domain/`, enquanto APIs e persistência permanecem em `src/services/`. A revisão da T2–T4 não encontrou acoplamento concreto que justificasse dividir a store.

### Coordenação entre abas

- Quando disponível, Web Locks API (`navigator.locks`, lock exclusivo e não bloqueante) fornece a eleição de liderança. O lock é mantido enquanto o alarme estiver sob responsabilidade da aba e liberado ao parar ou fechar a aba.
- Sem Web Locks, `BroadcastChannel` troca reivindicações temporárias e escolhe deterministicamente uma líder entre as abas ativas. A reivindicação expira após 4 segundos e é renovada durante o alarme.
- Sem BroadcastChannel, usa-se um lease de `localStorage` com TTL de 4 segundos e eventos `storage`. A sequência de leitura e escrita desse lease não é uma operação atômica; essa estratégia é melhor esforço e não oferece exclusão mútua formal.
- Preferências e estado recuperável são sincronizados pelo `BroadcastChannel` e por eventos `storage`. Os snapshots do canal carregam uma revisão lógica e desempate por ID de aba para ignorar mensagens antigas e convergir edições simultâneas sem depender do relógio da máquina. Se o armazenamento estiver bloqueado, snapshots são enviados em memória pelo canal; continuam disponíveis somente nas abas abertas e não sobrevivem à recarga. A parada do alarme é propagada pelos mesmos canais.
- Se Web Locks, BroadcastChannel e armazenamento estiverem indisponíveis, cada aba permanece utilizável, mas não há coordenação entre abas e alarmes duplicados são possíveis. Não se promete exclusão nesse modo degradado.
- Fechar a aba líder libera o Web Lock/lease e permite que outra aba assuma. Se a aba desaparecer sem executar o encerramento, a reivindicação temporária expira.

## 5. Limitações Conhecidas da Plataforma Web

- Navegadores móveis e sistemas operacionais (Android/iOS) podem suspender scripts, Web Audio e Wake Lock quando o aplicativo é fechado ou colocado em segundo plano por períodos prolongados. Ao retornar ou recarregar, a aplicação reconcilia o tempo reconhecido pelo relógio do sistema e exibe o estado atualizado, mas não promete disparo sonoro garantido com o app fechado/suspenso.
- Wake Lock é solicitado apenas quando uma contagem ativa precisa manter a tela ligada e a página está visível. Solicitações assíncronas antigas são liberadas ao perder a demanda; falhas são toleradas e têm espera de 5 segundos antes de uma nova tentativa.

## 6. PWA, Atualizações e Cabeçalhos

- `vite-plugin-pwa` usa Workbox `generateSW` com `registerType: "prompt"`, `skipWaiting: false`, `clientsClaim: false` e limpeza de caches obsoletos. O build atual pré-cacheia o HTML, JavaScript, CSS, manifest, favicon e ícones; após a primeira instalação completa, o app shell e esses recursos locais podem ser servidos offline.
- A aplicação não usa CDN, fontes externas ou áudio externo. O QR Pix é gerado localmente e não depende de rede. A disponibilidade offline ainda depende de a primeira carga ter terminado e o navegador manter os caches.
- Quando há nova versão, a interface só oferece atualização explícita depois que timer e cronômetro estiverem inativos. Timer em execução, pausado ou em alarme, e cronômetro em execução ou pausado bloqueiam a ação. A condição lê o estado da store, sincronizado entre abas pelos mecanismos descritos na seção 4; em modo degradado sem sincronização, outra aba não pode ser observada com garantia.
- Fechar o aviso de atualização durante uma contagem só o oculta temporariamente: o Service Worker continua aguardando e o aviso reaparece quando todas as contagens ficam inativas.
- Fechar o aviso adia a atualização; não força `skipWaiting` nem recarrega a página. Se a pessoa fechar todas as abas, o ciclo normal do service worker pode ativar a versão aguardando quando não houver clientes antigos.
- `vercel.json` define CSP sem `unsafe-inline`, proteção contra framing, MIME sniffing, política de referenciador e revalidação de `sw.js`/manifest. O CSP permite imagens `data:` para exibir o QR gerado localmente.
- A imagem `public/og-image.png` tem 1200 × 630. Com o endereço de produção confirmado, o HTML estático inicial define canonical, `og:url`, `og:image` absoluta e dimensões/alt, além de `twitter:card`, título, descrição, imagem e alt. A URL de produção é `https://hora-do-cafe-app.vercel.app`; testes garantem os valores sem depender de JavaScript.
