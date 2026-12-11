# Hora do Café v0.1.0

**Seu café, na medida certa.**

A primeira versão do Hora do Café reúne cálculo de preparo e relógios independentes numa aplicação local-first, sem conta ou backend.

**Aplicação:** [hora-do-cafe-app.vercel.app](https://hora-do-cafe-app.vercel.app/)

**Código-fonte:** [marrcandre/hora-do-cafe](https://github.com/marrcandre/hora-do-cafe)

## Recursos

- Calcule café, água ou proporção com presets e valores personalizados.
- Use timer regressivo e cronômetro independentes, inclusive ao alternar entre eles.
- Configure proporção, duração padrão, tema claro/escuro/sistema, som, vibração e manutenção da tela ligada.
- Recupere preferências e contagens salvas após recarregar a página.
- Instale como PWA em navegadores compatíveis e use offline após a primeira carga online bem-sucedida.
- Consulte a tela Sobre, compartilhe o endereço da aplicação e veja o apoio Pix com QR Code gerado localmente.
- Navegue por teclado com foco visível e controles acessíveis.

## Privacidade e compatibilidade

Os dados da aplicação ficam no dispositivo; a versão não usa conta, backend ou telemetria. O funcionamento em segundo plano, áudio, vibração e Wake Lock depende do navegador e do sistema operacional. Não há garantia de alarme sonoro quando a página é fechada ou suspensa. Playwright WebKit cobre testes automatizados de WebKit, mas não substitui validação de Safari/iOS em aparelho físico.

## Verificação

Na publicação, os resultados finais de CI, smoke tests, cobertura e auditoria estão registrados em [`progress.md`](progress.md) e no [relatório T9](qa/t9/README.md).
