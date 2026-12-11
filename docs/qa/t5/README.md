# Evidências da T5

Capturas geradas pelo Playwright em 390 × 844 CSS pixels. As telas auxiliares têm rolagem natural e as imagens foram salvas em página completa.

- [Configurações, tema claro, após restauração confirmada](screenshots/390x844-light-settings.png)
- [Sobre, tema claro, QR Pix e estado local sem URL pública confirmada](screenshots/390x844-light-about.png)

Fluxo automatizado: `tests/e2e/t5.spec.ts`. O teste percorre as preferências, confirma e cancela a restauração, mantém um cronômetro em andamento, verifica o QR Pix como imagem PNG local e confirma que uma prévia local não apresenta URL pública ou ação de compartilhamento até haver endereço confirmado. Web Share e fallback de cópia são cobertos em testes de serviço e componente.
