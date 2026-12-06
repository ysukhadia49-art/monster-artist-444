# MONSTER ARTIST 444 — Brand Guidelines

## 1. Brand Overview
- **Brand Name**: MONSTER ARTIST 444
- **Primary Slogan / Tagline**: `NOT JUST A CAN. IT'S ART.`
- **Origin Label**: `HANDCRAFTED / INDIA / 444`
- **Instagram**: `@monster_artist_444` (https://www.instagram.com/monster_artist_444/)
- **Business**: Independent handmade decorative art brand transforming ordinary recycled beverage cans into unique illuminated artwork.
- **Aesthetic**: Dark industrial, underground, Gen-Z, streetwear-inspired, minimal, high-contrast.

---

## 2. Colour Palette
| Role | Name | Hex / Value | Usage |
| :--- | :--- | :--- | :--- |
| Main Background | Deep Black | `#080808` | Page canvas, dark studio backdrop |
| Secondary Background | Charcoal Surface | `#141414` | Cards, panels, modals, announcement bar |
| Primary Accent | Acid Lime | `#B6FF00` | Primary CTAs, active indicators, `///` labels, badges |
| Electric Accent | Electric Blue | `#087BFF` | Hero ambient glow, Monster Electric Blue lighting |
| Secondary Neon | Neon Pink | `#FF1493` | Coca-Cola Neon Pink lighting, low-stock / alert accents |
| Metallic | Brushed Silver | `#BFC2C5` | Technical labels, secondary links |
| Primary Text | White | `#FFFFFF` | Headings, product titles, prices |
| Secondary Text | Muted Grey | `#999999` | Body descriptions, metadata |

---

## 3. Typography
Loaded via `next/font/google` in `src/app/layout.tsx`:
- **Display / Headings**: `Space Grotesk` (weights `500`, `700`) — Uppercase, tight tracking (`tracking-tight`), bold industrial presence.
- **Body**: `Inter` (weights `400`, `500`, `600`, `700`) — Clean, legible UI and product descriptions.
- **Technical / Mono Labels**: `Space Mono` (weights `400`, `700`) — Uppercase wide tracking (`tracking-[0.2em]` to `tracking-[0.25em]`) for SKU codes, status tags, section prefixes (`///`), and prices.

---

## 4. UI & Component Styling
- **Geometry**: Sharp `0px` rectangular corners (no excessive rounded cards). Thin `1px` borders (`border-white/10`, `border-white/15`, or `border-acid`).
- **Buttons**:
  - Primary CTA: Solid `#B6FF00` background, `#080808` bold uppercase `Space Mono` text, transitions to `#FFFFFF` on hover.
  - Secondary CTA: `#141414` or transparent background with `1px solid rgba(255,255,255,0.25)` border, transitions to `#B6FF00` border/text on hover.
- **Textures**: Subtle SVG fractal-noise industrial grain overlay at `0.035` opacity (`industrial-grain.svg`).
- **Existing Animations** (Framer Motion):
  - Hero entrance: `opacity: 0 -> 1`, `y: 20 -> 0` (`0.6s easeOut`).
  - Hero scroll parallax: `y: 0% -> 12%`, `scale: 1 -> 1.06`.
  - Cart drawer slide: `x: 100% -> 0` (`0.25s tween`).
  - Lights ON/OFF crossfade: `500ms` opacity transition.
  - Hover zoom on product cards: `scale: 1 -> 1.05` (`500ms`).
  - Strict `prefers-reduced-motion` support.

---

## 5. Brand Messaging & Copy
- **Hero Heading**: `ORDINARY CANS. EXTRAORDINARY ART.`
- **Hero Subheading**: `Handcrafted illuminated artwork. Made from recycled cans. Designed to stand out.`
- **Transformation Heading**: `FROM WASTE TO ART.`
- **Brand Story Heading**: `WE SEE ART WHERE OTHERS SEE WASTE.`
- **Custom Orders Heading**: `YOUR CAN. YOUR VIBE.`

---

## 6. Product Catalogue & Collections
**Collections**:
1. Illuminated Can Art
2. Monster Collection
3. Coca-Cola Collection
4. Metallic Artwork
5. Wall Art
6. Custom Creations

**Starter Product Names**:
1. Monster Electric Blue Can Art (`MA444-MEB-001`)
2. Coca-Cola Neon Pink Can Art (`MA444-CCNP-002`)
3. Metallic Edition Can Art (`MA444-MET-003`)
4. Red Glow Edition (`MA444-RGE-004`)
5. Industrial Monster Wall Art (`MA444-IMWA-005`)
6. Custom Illuminated Can Art (`MA444-CICA-006`)
