# Donatella Donuts & More

Website for Donatella, Santa Cruz de la Sierra, Bolivia. Spanish, mobile first.

- 3D flavour carousel with procedural donuts (Three.js)
- GSAP and Lenis scroll animation
- Order funnel that writes the WhatsApp message
- "Tella", a virtual receptionist: Cloudflare Workers AI, with built-in answers when the AI is not available

## Before going live

1. Set the shop number in `src/data.js` (`CONFIG.whatsapp`, digits only, for example `591XXXXXXXX`). Until then, orders are copied to the clipboard and Instagram DM opens.
2. Check branches, flavours and prices in `src/data.js`. They were taken from the shop's Instagram posts. "Ventura Mall" was read from a logo, and "Donas desde 7 Bs" from a sign in a video.
3. Confirm the shop is happy to show the people who appear in the videos.

## Run

```bash
npm install
npm run dev
npm test
npm run build
```

## Deploy (Cloudflare)

```bash
npx wrangler login
npm run build
npx wrangler deploy
```

The AI receptionist uses Workers AI, so there is no API key. It is limited to 12 messages a minute per visitor; Workers AI usage is billed to the Cloudflare account beyond the free allowance. The `dist/` folder also works on any static host, with the built-in answers only.
