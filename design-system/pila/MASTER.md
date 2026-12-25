# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** Pila
**Generated:** 2026-12-18 06:04:10
**Category:** Hyperlocal Services

---

## Global Rules

### Color Palette

| Role | Hex | CSS Variable |
|------|-----|--------------|
| Primary | `#059669` | `--color-primary` |
| On Primary | `#000000` | `--color-on-primary` |
| Secondary | `#10B981` | `--color-secondary` |
| On Secondary | `#0F172A` | `--color-on-secondary` |
| Accent/CTA | `#EA580C` | `--color-accent` |
| On Accent/CTA | `#000000` | `--color-on-accent` |
| Background | `#ECFDF5` | `--color-background` |
| Foreground | `#064E3B` | `--color-foreground` |
| Card | `#FFFFFF` | `--color-card` |
| Card Foreground | `#064E3B` | `--color-card-foreground` |
| Muted | `#E8F1F3` | `--color-muted` |
| Muted Foreground | `#475569` | `--color-muted-foreground` |
| Border | `#A7F3D0` | `--color-border` |
| Destructive | `#DC2626` | `--color-destructive` |
| On Destructive | `#FFFFFF` | `--color-on-destructive` |
| Ring | `#059669` | `--color-ring` |

**Color Notes:** Location green + action orange [Accent adjusted from #F97316]

### Typography

- **Heading Font:** Inter
- **Body Font:** Inter
- **Mood:** flat, clean, system, bold, geometric, cross-platform, icon, poster, minimal, functional, responsive
- **Google Fonts:** [Inter + Inter](https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap)

**CSS Import:**
```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap');
```

### Spacing Variables

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | `4px` / `0.25rem` | Tight gaps |
| `--space-sm` | `8px` / `0.5rem` | Icon gaps, inline spacing |
| `--space-md` | `16px` / `1rem` | Standard padding |
| `--space-lg` | `24px` / `1.5rem` | Section padding |
| `--space-xl` | `32px` / `2rem` | Large gaps |
| `--space-2xl` | `48px` / `3rem` | Section margins |
| `--space-3xl` | `64px` / `4rem` | Hero padding |

### Shadow Depths

| Level | Value | Usage |
|-------|-------|-------|
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Subtle lift |
| `--shadow-md` | `0 4px 6px rgba(0,0,0,0.1)` | Cards, buttons |
| `--shadow-lg` | `0 10px 15px rgba(0,0,0,0.1)` | Modals, dropdowns |
| `--shadow-xl` | `0 20px 25px rgba(0,0,0,0.15)` | Hero images, featured cards |

---

## Component Specs

### Buttons

```css
/* Primary Button */
.btn-primary {
  background: #EA580C;
  color: #000000;
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  transition: all 200ms ease;
  cursor: pointer;
}

.btn-primary:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

/* Secondary Button */
.btn-secondary {
  background: transparent;
  color: #064E3B;
  border: 2px solid #059669;
  padding: 12px 24px;
  border-radius: 8px;
  font-weight: 600;
  transition: all 200ms ease;
  cursor: pointer;
}
```

### Cards

```css
.card {
  background: #ECFDF5;
  border-radius: 12px;
  padding: 24px;
  box-shadow: var(--shadow-md);
  transition: all 200ms ease;
  cursor: pointer;
}

.card:hover {
  box-shadow: var(--shadow-lg);
  transform: translateY(-2px);
}
```

### Inputs

```css
.input {
  padding: 12px 16px;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
  font-size: 16px;
  transition: border-color 200ms ease;
}

.input:focus {
  border-color: #059669;
  outline: none;
  box-shadow: 0 0 0 3px #05966920;
}
```

### Modals

```css
.modal-overlay {
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
}

.modal {
  background: white;
  border-radius: 16px;
  padding: 32px;
  box-shadow: var(--shadow-xl);
  max-width: 500px;
  width: 90%;
}
```

---

## Style Guidelines

**Style:** Minimalism & Swiss Style

**Keywords:** Clean, simple, spacious, functional, white space, high contrast, geometric, sans-serif, grid-based, essential

**Best For:** Enterprise apps, dashboards, documentation sites, SaaS platforms, professional tools

**Key Effects:** Subtle hover (200-250ms), smooth transitions, sharp shadows if any, clear type hierarchy, fast loading

### Page Pattern

**Pattern Name:** Funnel (3-Step Conversion)

- **Conversion Strategy:** Progressive disclosure. Show only essential info per step. Use progress indicators. Multiple CTAs.
- **CTA Placement:** Each step: mini-CTA. Final: main CTA
- **Section Order:** Hero > Step 1 (problem) > Step 2 (solution) > Step 3 (action) > CTA progression

---

## Anti-Patterns (Do NOT Use)

- ❌ No map
- ❌ Hidden reviews

### Additional Forbidden Patterns

- ❌ **Emojis as icons** — Use SVG icons (Heroicons, Lucide, Simple Icons)
- ❌ **Missing cursor:pointer** — All clickable elements must have cursor:pointer
- ❌ **Layout-shifting hovers** — Avoid scale transforms that shift layout
- ❌ **Low contrast text** — Maintain 4.5:1 minimum contrast ratio
- ❌ **Instant state changes** — Always use transitions (150-300ms)
- ❌ **Invisible focus states** — Focus states must be visible for a11y

---

## Pre-Delivery Checklist

Before delivering any UI code, verify:

- [ ] No emojis used as icons (use SVG instead)
- [ ] All icons from consistent icon set (Heroicons/Lucide)
- [ ] `cursor-pointer` on all clickable elements
- [ ] Hover states with smooth transitions (150-300ms)
- [ ] Light mode: text contrast 4.5:1 minimum
- [ ] Focus states visible for keyboard navigation
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive: 375px, 768px, 1024px, 1440px
- [ ] No content hidden behind fixed navbars
- [ ] No horizontal scroll on mobile

---

## Pila Adjustments (override the generated rules above)

Decided when applying this system to the customer pages. Contrast ratios were checked against WCAG AA (4.5:1).

- **Primary action** (Get my number, Call next): background `#047857` with white text (5.48:1). The generated orange-with-black-text button reads as a warning on a phone.
- **"Your turn" / attention state:** `#C2410C` with white text (5.18:1). Orange means "act now" in Pila and is used only for that.
- **Text:** foreground `#064E3B` on background `#ECFDF5` (9.23:1); muted text `#475569` (7.19:1 on background, 7.58:1 on cards).
- **Font:** Inter through `next/font/google` (self-hosted, no layout shift). Not the CSS `@import`.
- **Page pattern:** Pila pages are single-task phone screens (join, ticket, staff, display), not funnels. One primary action per screen, the Number as the hero.
- **Live updates:** announce changes with one `role="status"` message that has context ("2 people ahead of you"), never a bare number.
- **Touch:** buttons at least 48px tall, full width on phones.
- **Motion:** state changes animate 150–250ms and are disabled under `prefers-reduced-motion`.
- **Icons:** inline SVG only, never emoji.

---

## Hallmark restyle (2026-12-18, overrides the type, background and component rules above)

Built with the Hallmark skill (`.claude/skills/hallmark`). Fred chose the theme **Coral** (first build used Furrow). The Pila brand is kept. The tokens live at the top of `src/app/globals.css`, under the Hallmark stamp.

- **Warm grey paper and cotton stock:** background `oklch(97% 0.006 55)`, cards and the Ticket on cotton `oklch(98.8% 0.0045 80)` with a generated texture (`public/textures/cotton.svg`, `felt.svg`), warm ink `oklch(21% 0.012 38)`, muted `oklch(47% 0.013 45)`.
- **One light from the left:** every paper object has a lit top edge, a shaded bottom edge and a shadow falling right (`--edge-stock`, `--cast-stock`). No borders around cards.
- **Brand colours unchanged:** green `#047857` for every primary action, orange `#C2410C` only for "your turn". Coral's ink primary is not used. Focus rings are deep coral.
- **Type:** General Sans 400/500/600 throughout, loaded from Fontshare at runtime (next/font can't self-host it). Geist Mono only for figures people copy (links, PINs, phone inputs, dates, the countdown). Labels are sentence case, never uppercase.
- **The signature is the Ticket:** a cotton stub with a warm-black head ("Your number", the day), the Number set huge, a perforated tear line, and cells below. It turns orange when it's your turn. The Staff screen uses the same stub.
- **Keys:** letterpress cards, 8px radius, 56px tall in the app (52px on the home page). They lift 1px on hover and press 1px when tapped. The language switch is a groove with a cotton card riding in it.
- **Owner page:** one column on a phone, two from 60rem. **TV:** the warm-black board with cotton type. **Home:** the hero on a felt desk; the price on the black board.
- **Checks:** `node .claude/skills/hallmark/scripts/sloplint.mjs src/app/globals.css --url <route>` (needs `puppeteer-core` and `CHROME_PATH`); keep it at 0 FAIL.

---

## Ka-pila (2026-12-24, adds to the restyle above)

- **Every Ticket has an animal.** Twelve Philippine animals, drawn as cut-paper shapes in `src/kapila/figure.tsx`. Same 120 by 120 stage, front view, feet on the bottom edge. Each keeps its own colours, so the rest of a screen stays paper, ink, green and orange.
- **They stand on something.** Place a figure on a real edge: the Ticket's tear line, the line's floor, the TV's lower band. Never floating in a circle or a tile.
- **One name everywhere.** Use the Filipino name in both languages, so the phone matches the TV and the voice.
- **Never the only cue.** The Number is always beside the animal.
- **Being called fills the screen** in orange, on the phone and the TV. That is the only full-screen colour in the app.
- **Motion:** figures walk in from the right (where the back of the line is), hop when called, and blink. All of it stops under `prefers-reduced-motion`.
- **Charts:** one series, one green; the day or hour that matters at full strength, the rest in `--color-bar`.

### Layout on every screen (quality check, 2026-12-24)

- **Phones:** checked from 320px wide. Waits are written "3 hr 10 min" (`durationText`), never "190 min". Shop names over 28 letters use `ShopName`, which sets them smaller.
- **Computers (60rem and up):** customer pages put the Ticket beside its news (`.pair`); pages with one form put the words beside the form (`Door`).
- **TV:** every size is a multiple of `--u`, the smaller of 1% of the width and a share of the height, so the Next row never falls off the bottom. Don't use `vw` there.
- **A phone on its side:** "your turn" sets the animal beside the Number.
- **Long lines on the Staff screen:** 8 rows, then "Show all". On a computer Call next stays in view.

### PilaPilot (2026-12-25)

- **Name and tagline** come from `src/lib/brand.ts`: PilaPilot, "Sit back. Kami na sa pila." Lowercase "pila" stays the everyday word for a line. Old cookie, storage and repository names keep "pila".
- **The pilot** marks the product: wordmark, app icon, sign-in pages, the TV with nobody called, error and not-found pages. Never on a Ticket.
- **No signal:** keep the last known line on screen, say how old it is (`OfflineNote`), and turn a failed tap into a message (`src/lib/connection.ts`). A page is never replaced by an error.
- **The Ticket says what to do** ("You can step out", "Almost your turn"), since the numbers are already on it.

### Motion (2026-12-25)

Built with CSS and the browser's own animation API; no animation library and no three.js, because customers open these pages on cheap phones with mobile data. Timing follows LottieFiles' motion-design skill (playful for the animals, quick and plain for the controls).

- **One idea: the line walks.** When the line moves, everyone in it hops forward to their new place (`useLineMotion`, on anything marked `data-move`). On the Staff list rows only slide, in 200ms.
- **A call is a small fiesta.** The animal leaps in, the Number lands, banderitas drop and sway. Only on "your turn" and the TV call.
- **Numbers never wait.** The new Number is readable from the first frame, and motion never delays a tap. Staff's own Number doesn't move at all.
- **The TV** replays the line stepping forward as the call lifts, because the call hides the real move.
- **Home** plays each scene once, when it scrolls into view (`Scene`). Without JavaScript everything is simply there.
- **Transform, opacity and clip-path only**, so nothing pushes the layout around. Under `prefers-reduced-motion` all of it is off.
