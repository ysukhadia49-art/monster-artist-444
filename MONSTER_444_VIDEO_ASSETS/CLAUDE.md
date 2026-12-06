# CLAUDE.md — MONSTER ARTIST 444 Motion Graphics Project

## Brand Identity
- **Brand Name**: MONSTER ARTIST 444
- **Instagram**: `@monster_artist_444` (https://www.instagram.com/monster_artist_444/)
- **Business**: Handmade illuminated beverage can artwork and decorative recycled metal art, handcrafted in India.
- **Creative Direction**: Premium, dark, industrial, minimal, youthful, and cinematic.
- **Tagline**: `NOT JUST A CAN. IT'S ART.`

---

## Video Requirements (Remotion + React)
Build and render the following compositions in **Remotion + React** at **60 FPS**:
1. **15-second Cinematic Brand Introduction** — `1920 × 1080` (Landscape, 900 frames @ 60fps)
2. **4-second Website Loading Introduction** — `1920 × 1080` (Landscape, 240 frames @ 60fps)
3. **15-second Vertical Instagram Reel** — `1080 × 1920` (Vertical 9:16, 900 frames @ 60fps; keep key text outside top 250px and bottom 420px safe zones)

### Required Motion & Audio Elements
- Kinetic typography (`Space Grotesk` 700 uppercase + `Space Mono` technical labels)
- Metallic logo / wordmark animation (`MONSTER ARTIST 444`)
- Product lighting reveals (dark/unlit silhouette -> electric blue `#087BFF` / acid lime `#B6FF00` illumination)
- Smooth, sharp industrial transitions (no cheap bouncy/cartoonish easing)
- Beat-synchronized motion graphics
- Sound design (sub-bass impact, metallic can click/tab, electrical hum, riser)

---

## Exact Relative Asset Paths in This Package
- **Primary Product Photo (Monster Electric Blue)**:
  `02_Product_Images/Monster_Energy/monster-blue-front.jpg`
- **Brand Colours & Guidelines**:
  `05_Brand_Identity/color-palette.txt`
  `05_Brand_Identity/brand-guidelines.md`
- **Industrial Grain Texture**:
  `05_Brand_Identity/Textures/industrial-grain.svg`
- **Instagram Icon SVG**:
  `05_Brand_Identity/Icons/instagram-icon.svg`
- **Motion Design Brief**:
  `09_Motion_Graphics/Motion_Design_Brief.md`
- **Website Visual References**:
  - Hero (Desktop): `06_Website_References/Homepage/hero-section-desktop.png`
  - Full Homepage (Desktop): `06_Website_References/Homepage/homepage-desktop-full.png`
  - Navbar Logo Lockup: `06_Website_References/Homepage/brand-logo-navbar.png`
  - Collections (Desktop): `06_Website_References/Desktop_Views/collections-desktop.png`
  - Shop (Desktop): `06_Website_References/Desktop_Views/shop-desktop.png`
  - About (Desktop): `06_Website_References/Desktop_Views/about-desktop.png`
  - Custom Orders (Desktop): `06_Website_References/Desktop_Views/custom-orders-desktop.png`
  - Homepage (Mobile): `06_Website_References/Mobile_Views/homepage-mobile.png`
  - Custom Orders (Mobile): `06_Website_References/Mobile_Views/custom-orders-mobile.png`

---

## Scene-by-Scene Asset Mapping
- **Scene 1 — Opening / Loading Intro**: Use `#080808` background + `05_Brand_Identity/Textures/industrial-grain.svg` + `Space Mono` label `HANDCRAFTED / INDIA / 444` + kinetic reveal of `MONSTER ARTIST 444`.
- **Scene 2 — Waste to Art**: Kinetic typography (`ORDINARY CANS.` -> `EXTRAORDINARY ART.` -> `FROM WASTE TO ART.`) using `#FFFFFF` and `#B6FF00`.
- **Scene 3 — Product Lighting Reveal**: Use `02_Product_Images/Monster_Energy/monster-blue-front.jpg`. Start with low exposure/brightness (`brightness(0.18)`) and animate an electric blue `#087BFF` lighting sweep up to full `brightness(1)` to simulate Lights OFF -> Lights ON without altering the actual product photo.
- **Scene 4 — Studio & Social Callout**: Reference `06_Website_References/Homepage/hero-section-desktop.png` layout discipline; pair `05_Brand_Identity/Icons/instagram-icon.svg` with `@monster_artist_444`.
- **Scene 5 — Closing Tagline**: `NOT JUST A CAN. IT'S ART.` in `#B6FF00` on `#080808`.

---

## Strict Preservation Rules for Claude Code
1. **Preserve original products & brand identity**: Never alter, distort, recolor, or AI-regenerate the Monster can logo, perforations, or surface texture in `monster-blue-front.jpg`.
2. **Respect missing assets**: See `MISSING_ASSETS.md`. Do not invent fake product photos or fake stats. If audio files are not yet added to `07_Audio/`, synthesize clean procedural Web Audio / placeholder beat markers or prompt the user to drop their chosen track in `07_Audio/Music/`.
3. **Use Google Fonts** (`Space Grotesk`, `Inter`, `Space Mono`) via `@remotion/google-fonts` or local `.woff2` files if added to `05_Brand_Identity/Fonts/`.
