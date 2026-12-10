# Guia de QA manual em Android, iOS e desktop

Este roteiro complementa os testes automatizados em Chromium, Firefox e Playwright WebKit em container. O WebKit automatizado não equivale ao Safari nem valida iOS. Em 10/12/2026, o proprietário informou ter realizado testes manuais e homologou a candidata; não informou modelos, versões de sistema/navegador, fluxos ou resultados individuais. A homologação não é aqui convertida em evidência detalhada por dispositivo. Use o checklist abaixo para registrar testes físicos pós-publicação e preencher as lacunas de rastreabilidade.

## Preparação

- Registre modelo do aparelho ou sistema operacional, navegador e data do teste.
- Use a versão publicada em HTTPS. Um endereço HTTP da rede local não é contexto seguro para service worker em muitos navegadores e não valida instalação PWA de forma integral.
- Comece com dados do site limpos; carregue o app online e aguarde terminar a primeira carga antes de desligar a rede.

## Android — Chrome

- [ ] Abra o app e confirme que nome, favicon e ícone usam a identidade C+B aprovada.
- [ ] Instale pelo menu do Chrome quando o navegador oferecer a opção; reabra em modo standalone.
- [ ] Teste modos Café, Água e Proporção, seletores personalizados, timer e cronômetro simultâneos.
- [ ] Inicie timer e cronômetro; alterne entre abas, bloqueie a tela e retorne. Confira tempo reconciliado, Wake Lock com a preferência ligada/desligada e recuperação após recarga.
- [ ] Em timer/alarme, mande o app para segundo plano e teste som, vibração e controles. Registre limites do aparelho; não espere alarme garantido com app fechado ou suspenso.
- [ ] Após a primeira carga, ative modo avião e reabra o app. Confirme tela principal, assets e navegação local disponíveis offline.
- [ ] Com contagem ativa, disponibilize uma atualização de teste e confirme que o app não a aplica. Encerre a contagem e aplique manualmente; confira que a nova versão carrega sem perder preferências persistidas.
- [ ] Teste teclado virtual, zoom, orientação retrato/paisagem, rolagem e áreas de toque.
- [ ] Inspecione contraste, foco visível e rótulos com TalkBack.

## iOS — Safari

- [ ] Use Compartilhar → Adicionar à Tela de Início e abra o app instalado.
- [ ] Confira Apple Touch Icon, nome, modo standalone, temas e persistência após encerrar/reabrir.
- [ ] Repita fluxos de cálculo, campos personalizados, timer/cronômetro simultâneos e alarme.
- [ ] Teste com o app em segundo plano, tela bloqueada e retornos após suspensão. Registre o comportamento real de áudio, vibração e Wake Lock; não prometa alarme em suspensão.
- [ ] Após carregar todos os recursos online, ative modo avião e confirme recuperação offline.
- [ ] Faça a verificação de atualização com contagem ativa e parada; confirme que o Safari não recarrega por conta própria durante a contagem.
- [ ] Teste zoom, teclado virtual, rolagem, safe areas e VoiceOver.

## Desktop — Chrome, Edge e Firefox

- [ ] Registre sistema operacional, navegador e versão. Teste zoom em 200% e 400%, janela redimensionada e navegação por teclado.
- [ ] Instale pelo comando do navegador quando a PWA for oferecida; confira ícone, nome, modo standalone e abertura após fechar/reabrir.
- [ ] Carregue o aplicativo online, fique offline e reabra. Confira calculadora, telas auxiliares, preferências e recursos locais.
- [ ] Com timer, cronômetro e alarme, confirme que a atualização aguarda um estado seguro; encerre cada contagem e aplique a atualização manualmente.
- [ ] Confira recuperação de contagens e preferências após recarregar ou fechar/reabrir a aplicação; teste os temas claro, escuro e sistema.
- [ ] Use somente teclado para chegar à calculadora, Configurações e Sobre, entrar e voltar; confira foco visível e foco anunciado nos títulos.
- [ ] Confira rótulos e ordem de leitura com NVDA, VoiceOver ou o leitor de tela disponível; valide contraste e alvos de interação.
- [ ] Teste compartilhar/copiar link e controles de som. Registre limites de execução em segundo plano e de alarmes com o navegador fechado.

## Registro por aparelho

| Data       | Aparelho / SO                   | Navegador     | Instalação                                           | Offline       | Contagens em segundo plano | Acessibilidade | Observações                                                                                                  |
| :--------- | :------------------------------ | :------------ | :--------------------------------------------------- | :------------ | :------------------------- | :------------- | :----------------------------------------------------------------------------------------------------------- |
| 10/12/2026 | Não informado pelo proprietário | Não informado | Homologação geral informada; detalhes não fornecidos | Não informado | Não informado              | Não informado  | Proprietário afirma ter testado manualmente e homologado a candidata; sem evidência por aparelho/fluxo       |
| Pendente   | Android / iOS / desktop         | —             | —                                                    | —             | —                          | —              | Preencher após registrar aparelho, SO, navegador e resultado de cada fluxo; Playwright WebKit não valida iOS |
