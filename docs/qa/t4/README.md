# Evidências visuais da T4

As capturas do protótipo foram feitas a partir de `docs/reference/hora-do-cafe-v9.html`. As capturas da aplicação são geradas por `tests/e2e/app.spec.ts` no build de produção servido pelo Playwright.

## Comparações do estado normal

| Viewport   | Claro                                                                                          | Escuro                                                                                       |
| :--------- | :--------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------- |
| 320 × 568  | [Protótipo](reference/320x568-light.png) · [Aplicação](screenshots/320x568-light-normal.png)   | [Protótipo](reference/320x568-dark.png) · [Aplicação](screenshots/320x568-dark-normal.png)   |
| 360 × 640  | [Protótipo](reference/360x640-light.png) · [Aplicação](screenshots/360x640-light-normal.png)   | [Protótipo](reference/360x640-dark.png) · [Aplicação](screenshots/360x640-dark-normal.png)   |
| 390 × 844  | [Protótipo](reference/390x844-light.png) · [Aplicação](screenshots/390x844-light-normal.png)   | [Protótipo](reference/390x844-dark.png) · [Aplicação](screenshots/390x844-dark-normal.png)   |
| 412 × 915  | [Protótipo](reference/412x915-light.png) · [Aplicação](screenshots/412x915-light-normal.png)   | [Protótipo](reference/412x915-dark.png) · [Aplicação](screenshots/412x915-dark-normal.png)   |
| 768 × 1024 | [Protótipo](reference/768x1024-light.png) · [Aplicação](screenshots/768x1024-light-normal.png) | [Protótipo](reference/768x1024-dark.png) · [Aplicação](screenshots/768x1024-dark-normal.png) |
| 1440 × 900 | [Protótipo](reference/1440x900-light.png) · [Aplicação](screenshots/1440x900-light-normal.png) | [Protótipo](reference/1440x900-dark.png) · [Aplicação](screenshots/1440x900-dark-normal.png) |

## Estados funcionais

- [Calculadora com valores personalizados](screenshots/390x844-light-custom-values.png)
- [Timer em execução](screenshots/390x844-dark-timer-running.png)
- [Cronômetro em execução](screenshots/390x844-dark-stopwatch-running.png)
- [Alarme ativo](screenshots/390x844-light-alarm-active.png)

O E2E também abre duas abas reais do Chromium, confere a sincronização de um timer ativo e encerra o alarme na segunda aba, confirmando a propagação da parada.

## Resultado da comparação

O cabeçalho, os dois cartões compactos, a distribuição dos modos, campos lado a lado, visores escuros, alvos de controle e alinhamento geral mantêm a composição da referência. A implementação preserva o default aprovado de 4 minutos. As diferenças intencionais desta etapa são a versão real `v0.1.0` no rodapé, rótulos/estados acessíveis e o ícone de tema que indica a próxima ação (incluindo retorno ao tema sistema). Não foram introduzidos controles de Configurações ou Sobre sem comportamento.

O E2E confirmou ausência de rolagem horizontal e vertical desnecessária nos seis viewports em estado normal. Zoom e teclado não são bloqueados por CSS; campos e controles permanecem navegáveis e têm alvos mínimos de 44 px. Tema sistema também foi exercitado com as preferências simuladas claro e escuro.
