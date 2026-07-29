---
name: ui-ux-pro-max
description: AI-powered design intelligence with 84 UI styles, 192 color palettes, 74 font pairings, 98 UX guidelines, and 25 chart types across 22 tech stacks. Use when the user requests UI/UX work: building new pages or components, choosing colors/fonts/styles, reviewing UI for accessibility or quality, implementing dark mode, adding charts, or asking for design system recommendations. Also use when UI looks unprofessional or when preparing for launch. Source: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill v2.11.0
---

# UI/UX Pro Max

AI-powered design intelligence with 84 UI styles, 192 color palettes, 74 font pairings, 98 UX guidelines, and 25 chart types across 22 tech stacks.

## When to Apply

Use this skill when tasks involve **UI structure, visual design decisions, interaction patterns, or UX quality control**.

- Designing new pages (Landing Page, Dashboard, Admin, SaaS, Mobile App)
- Creating or refactoring UI components (buttons, modals, forms, tables, charts)
- Choosing color schemes, font systems, spacing, or layout systems
- Reviewing UI code for UX, accessibility, or visual consistency
- Implementing navigation, animations, or responsive behavior
- Making product-level design decisions (style, information hierarchy, brand expression)
- Improving perceived quality, clarity, or usability of an interface

**Skip** for: pure backend logic, API/database design, infrastructure, non-visual scripts.

**Rule**: If the task changes how something *looks*, *feels*, *moves*, or *is interacted with*, use this skill.

---

> **Note:** The scripts below require Python 3 (standard library only). Check: `python3 --version`
> If not available, ask the user to install it, or rely on the Quick Reference sections instead.

## How to Use This Skill

| Scenario | Trigger Examples | Start From |
|----------|-----------------|------------|
| **New project / page** | "Build a dashboard", "Make a landing page" | Step 1 → Step 2 (design system) |
| **New component** | "Create a pricing card", "Add a modal" | Step 3 (domain search: style, ux) |
| **Choose style / color / font** | "What style fits a fintech app?", "Recommend colors" | Step 2 (design system) |
| **Review existing UI** | "Review this page for UX issues", "Check accessibility" | Quick Reference checklist |
| **Fix a UI bug** | "Button hover is broken", "Layout shifts on load" | Quick Reference → relevant section |
| **Improve / optimize** | "Make this faster", "Improve mobile experience" | Step 3 (domain: ux, react) |
| **Add charts / data viz** | "Add an analytics dashboard chart" | Step 3 (domain: chart) |
| **Stack best practices** | "React performance tips", "SwiftUI navigation" | Step 4 (stack search) |

---

### Step 1: Analyze User Requirements

Extract:
- **Product type**: Entertainment, Tool, Productivity, or hybrid
- **Target audience**: age group, usage context
- **Style keywords**: playful, vibrant, minimal, dark mode, content-first, immersive
- **Stack**: infer from package.json / existing files, or ask. Use `--stack <name>` below.
- **Platform**: web or native (safe areas, haptics, bottom nav are mobile-only)

### Step 2: Generate Design System (REQUIRED for new pages)

```bash
python3 skills/ui-ux-pro-max/scripts/search.py "<product_type> <industry> <keywords>" --design-system [-p "Project Name"]
```

This searches domains in parallel (product, style, color, landing, typography), applies reasoning rules, and returns: pattern, style, colors, typography, effects, anti-patterns.

**Example:**
```bash
python3 skills/ui-ux-pro-max/scripts/search.py "beauty spa wellness service" --design-system -p "Serenity Spa"
```

**Persist across sessions:**
```bash
python3 skills/ui-ux-pro-max/scripts/search.py "<query>" --design-system --persist -p "Project Name"
```

### Step 3: Domain Search

Search specific categories:

```bash
python3 skills/ui-ux-pro-max/scripts/search.py "<query>" --domain <domain> [--limit N]
```

Available domains: `style`, `color`, `product`, `landing`, `typography`, `ux`, `chart`, `react`

**Example:**
```bash
python3 skills/ui-ux-pro-max/scripts/search.py "dark mode minimal" --domain style
python3 skills/ui-ux-pro-max/scripts/search.py "form validation errors" --domain ux
python3 skills/ui-ux-pro-max/scripts/search.py "time series line chart" --domain chart
```

### Step 4: Stack-Specific Search

```bash
python3 skills/ui-ux-pro-max/scripts/search.py "<query>" --stack <stack_name>
```

Available stacks: `react`, `nextjs`, `shadcn`, `vue`, `nuxtjs`, `nuxt-ui`, `svelte`, `angular`, `astro`, `html-tailwind`, `react-native`, `flutter`, `swiftui`, `jetpack-compose`, `threejs`, `laravel`, `javafx`, `avalonia`, `wpf`, `winui`, `uwp`, `uno`

**Example:**
```bash
python3 skills/ui-ux-pro-max/scripts/search.py "virtualized list performance" --stack react
python3 skills/ui-ux-pro-max/scripts/search.py "bottom sheet modal" --stack react-native
```

---

## Rule Priority Reference

| Priority | Category | Impact | Domain | Key Checks |
|----------|----------|--------|--------|------------|
| 1 | Accessibility | CRITICAL | `ux` | Contrast 4.5:1, Alt text, Keyboard nav |
| 2 | Touch & Interaction | CRITICAL | `ux` | Min 44×44px targets, Loading feedback |
| 3 | Performance | HIGH | `ux` | WebP/AVIF, Lazy loading, CLS < 0.1 |
| 4 | Style Selection | HIGH | `style`, `product` | Match product type, SVG icons |
| 5 | Layout & Responsive | HIGH | `ux` | Mobile-first, No horizontal scroll |
| 6 | Typography & Color | MEDIUM | `typography`, `color` | Base 16px, line-height 1.5 |
| 7 | Animation | MEDIUM | `ux` | 150–300ms, respect reduced-motion |
| 8 | Forms & Feedback | MEDIUM | `ux` | Visible labels, inline errors |
| 9 | Navigation Patterns | HIGH | `ux` | Predictable back, Bottom nav ≤5 |
| 10 | Charts & Data | LOW | `chart` | Legends, Tooltips, Accessible colors |

---

## Pre-Delivery Checklist

### Visual Quality
- [ ] No emojis as icons (use SVG)
- [ ] Consistent icon family and style
- [ ] Semantic theme tokens used (no ad-hoc hardcoded colors)

### Interaction
- [ ] Touch targets ≥ 44×44pt (iOS) / ≥ 48×48dp (Android)
- [ ] All tappable elements have pressed feedback
- [ ] Micro-interaction timing 150–300ms
- [ ] Disabled states are visually clear

### Light/Dark Mode
- [ ] Primary text contrast ≥ 4.5:1 in both modes
- [ ] Secondary text contrast ≥ 3:1 in both modes
- [ ] Both themes tested before delivery

### Layout
- [ ] Safe areas respected (headers, tab bars, bottom CTAs)
- [ ] Scroll content not hidden behind fixed bars
- [ ] 4/8dp spacing rhythm maintained

### Accessibility
- [ ] All meaningful images/icons have accessibility labels
- [ ] Form fields have labels, hints, clear error messages
- [ ] Color is not the only indicator
- [ ] Reduced motion and dynamic text size supported

---

## Quick Reference

See `quick-reference.md` in this skill directory for the full 10-category reference (Accessibility, Touch & Interaction, Performance, Style, Layout, Typography, Animation, Forms, Navigation, Charts).

---

## Data Files

All reference data lives in `data/`:
- `styles.csv` — 84 UI styles
- `colors.csv` — 192 color palettes
- `typography.csv` / `google-fonts.csv` — 74 font pairings
- `ux-guidelines.csv` — 98 UX guidelines
- `charts.csv` — 25 chart types
- `products.csv`, `landing.csv`, `app-interface.csv`, `icons.csv`, `motion.csv`, `react-performance.csv`, `ui-reasoning.csv`
- `stacks/` — per-stack best practices for 22 frameworks
