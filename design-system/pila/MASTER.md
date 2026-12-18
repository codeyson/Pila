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

Built with the Hallmark skill (`.claude/skills/hallmark`), theme **Furrow** (dealt 3 of 3), with the Pila brand kept. The tokens live at the top of `src/app/globals.css`, under the Hallmark stamp.

- **Paper, not mint:** background warm paper `oklch(96% 0.011 85)`, ink `oklch(18% 0.006 60)`, muted `oklch(44% 0.012 60)`, hairline rules `oklch(88% 0.013 85)`.
- **Brand colours unchanged:** green `#047857` with paper text for every primary action; orange `#C2410C` only for "your turn" (called, skipped). Furrow's tangerine primary is not used.
- **Type:** Red Hat Display 600 for heads and Numbers, Red Hat Text 400/500/600 for reading, Red Hat Mono 500 only for figures people copy (links, PIN and phone inputs, dates, the countdown). Three weights at most. Labels are sentence case and untracked, never uppercase.
- **The signature is the Ticket:** an ink head ("Your number", the day), the Number set huge on an 8px notebook grid, a perforated tear line with notches, and cells below (Now serving, Ahead of you). The Staff screen uses the same stub (Now serving, Waiting, Line). Orange fills the whole stub when it is your turn.
- **Keys:** moulded 6px radius, 56px tall in the app (52px on the home page), a lit top edge, sink 1px when pressed.
- **Lists are ruled, not carded:** a 1px ink rule over a list, hairlines between rows. Only panels with forms lift. No card inside a card.
- **Owner page:** one column on a phone, two from 60rem (status and links left, settings forms right).
- **TV:** near-black green ground, paper Number, the QR on a paper sheet.
- **Home page:** a sales page for shop owners (live Ticket demo, how a day runs, what you get, the ₱399 bill). Still no way to join a line from it.
- **Checks:** run `node .claude/skills/hallmark/scripts/sloplint.mjs src/app/globals.css --url <route>` (needs `puppeteer-core` and `CHROME_PATH`); keep it at 0 FAIL.
