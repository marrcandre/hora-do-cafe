# Evidências da T6 — identidade e PWA

## Identidade escolhida

Marco escolheu a proposta C em 2026-12-10: xícara clara com mostrador espresso integrado ao corpo. O quadro comparativo e as fontes finais estão em [`identity/`](identity/).

- [Quadro com as três propostas](identity/identity-proposals.png)
- [Fonte da arte do ícone escolhido](identity/final-icon-source.png)
- [Fonte da arte de compartilhamento](identity/og-artwork-source.png)
- Ícones PWA: [`192 × 192`](../../../public/icons/icon-192.png), [`512 × 512`](../../../public/icons/icon-512.png), [`maskable 512 × 512`](../../../public/icons/icon-maskable-512.png)
- [Apple Touch Icon, 180 × 180](../../../public/apple-touch-icon.png)
- [Favicon SVG](../../../public/favicon.svg)
- [Open Graph, 1200 × 630](../../../public/og-image.png)

## PWA e atualização

O build de produção gerou `dist/sw.js`, `dist/workbox-*.js` e `dist/manifest.webmanifest`. O precache incluiu 17 recursos locais (1.293,23 KiB). A atualização usa prompt e só pode ser aplicada quando o timer, cronômetro e alarme estiverem inativos; os cenários da regra estão em `tests/unit/domain/updatePolicy.test.ts` e `tests/unit/services/pwaUpdateManager.test.ts`.

`vercel.json` configura cabeçalhos de segurança e revalidação do service worker/manifest. Como nenhuma publicação foi autorizada, não foi possível validar os cabeçalhos em uma resposta Vercel real.

## Metadados pendentes

O HTML estático tem os metadados descritivos Open Graph e Twitter. O arquivo OG está pronto, mas os campos que precisam de URL absoluta — canonical, `og:url`, `og:image` e `twitter:image` — ficam pendentes até Marco confirmar o host HTTPS correto. A URL candidata verificada servia um aplicativo diferente e não foi usada.
