---
name: landing-craft
description: Design and build standards for the Opusgen marketing site (apps/web). Load before changing any landing-page section, visual, copy, token or motion, and before reviewing screenshots of the page. Covers the visual direction (Swiss ledger, not pitch deck), the anti-"AI-generated" checklist, copy voice, layout and type system, motion rules, truth rules, and the screenshot review loop.
---

# Opusgen landing craft

The page sells analytics for software whose users are AI agents. Its buyers are engineers, DevRel and growth leads at developer-tool companies. They judge a product site the way they judge code: by precision, honesty and taste. The page should feel like it was built by a small senior team that cares, not generated.

## 1. Direction: a product page, not a pitch deck

A pitch deck runs one idea per screen: an eyebrow, a giant heading and a single visual, repeated. Market thesis, then problem, then insight, then why now. A product page shows the product early and often. It packs information densely and uses a different layout in each section.

- **Lead with the product.** The hero shows a high-fidelity Opusgen dashboard, not a slogan beside a widget.
- **Each section earns its height.** If a section is mostly whitespace at 1440×900, it is a slide. Merge it or cut it.
- **Vary the layout.** No two neighboring sections share a layout. Use split headings (title left, paragraph right), full-bleed figures, dense tables, a dark lab band, and a document-style report.
- **Keep it short.** About 10 content blocks. Market data appears once, as an editorial figure with sources, not as giant stat cards.

## 2. Visual system ("Swiss ledger")

Ledger paper, ruled lines and red ink, set in a newspaper grotesk. White, near-black and one red.

| Token (tokens.css) | Use |
| --- | --- |
| `paper` #FAFAF7 | page background |
| `card` #FFFFFF | raised surfaces, product UI |
| `wash` #F2F2EE | alternate bands, inset wells |
| `ink` #0E0F0C / `ink-2` #1A1B18 | text on light; dark bands (lab, CTA, footer) |
| `line` / `line-strong` | hairlines, table rules, axes |
| `body` / `muted` | secondary text and captions (both pass 4.5:1) |
| `data-grey` | non-highlighted data marks |
| `signal` #E2412D | **red ink**: failures, losses, the one mark that matters, the last bar of the logo |
| `signal-text` / `signal-on-ink` | red used as text on light or dark |

**Color semantics are strict.** Red means a problem or the single highlighted mark. Ink means "you" or normal emphasis. Grey means baseline or others. Primary buttons are ink, not red. Never add a second accent, a gradient, or a tinted glow.

**Type:** Archivo, semi-condensed (`font-stretch: 88%`), weight 600, for display and headings. IBM Plex Sans for text. IBM Plex Mono for data, code and labels. Labels are mono in sentence case. Never use uppercase tracked "eyebrows" above headings.

**Shape:** radii are 8 (controls), 12 (cards) and 14 (panels and windows). Borders are 1px hairlines. Use at most one real shadow per viewport, reserved for the product window. Cards change border color on hover and never scale.

## 3. The anti-"AI-generated" checklist

Before shipping a section, reject it if it has any of these:

- Uppercase mono eyebrows (`THE PROBLEM`, `HOW IT WORKS`) or "01 / 02 / 03" step numbering used as decoration
- A centered giant heading with a grey subtitle and three icon cards below it
- Gradient text, gradient blobs, glows, glassmorphism, dot-grid backgrounds or noise overlays
- Cream backgrounds with a terracotta accent, purple-to-blue gradients, or lime on black
- Sparkle icons, emoji, icons inside rounded squares, "New ✨" pills
- Bento grids of equal, vague cards; feature cards with an icon, a title and a single line
- A full-bleed color band holding one inspirational sentence (a "manifesto" slide)
- Giant stat cards (96px "70%") with no context
- Fake browser chrome with traffic-light dots
- Copy tells: em dashes, "seamlessly", "unlock", "supercharge", "empower", "leverage", "elevate", "game-changer", "in today's…", "whether you're…", "not just X, it's Y", rhetorical-question headings, triplets like "Fast. Simple. Powerful."

## 4. Copy voice

- Write like a founder explaining the product to an engineer across a table: concrete, short and specific.
- Use real nouns: `POST /v1/send`, `403`, `claude-code`, "the quickstart", "the scope on the default key".
- Headings state a fact or a consequence. "Your dashboard logged a signup. The agent installed a competitor." beats "The problem with analytics today."
- Use one idea per sentence. Join clauses with periods and commas, not dashes.
- All copy lives in `apps/web/content/landing.ts`. Components never hard-code words or numbers.

## 5. Truth rules (non-negotiable)

- Show no logos, testimonials, customer names, user counts or ratings. The `<SocialProof />` slot stays commented out.
- Every statistic cites `content/sources.ts` through `<SourceRef />`, and only the facts listed there are used. There is no on-page sources list: each footnote opens the publisher's page in a new tab, numbered by first appearance. The Markdown version keeps `[^n]` footnote definitions for agents.
- Every product mockup carries an "Illustrative data" label, shown once per figure as a quiet caption or, on the hero dashboard and terminal, as a small tag in their top bars (the owner asked to drop the longer caption sentence; keep the tag).
- Competitor comparisons use fictional vendors (Postbox, Relaymail, Sendwell, Letterkit…) and say so.
- Agent names appear as mono text (`claude-code`, `codex`), never as logos or monogram badges.
- Unconfirmed facts render literally as `[PLACEHOLDER]` values from `content/placeholders.ts`.

## 6. Layout and rhythm

- The container is `max-w-page` (1280px including 40px padding) on a 12-column grid. Mobile padding is 20px.
- Section padding is `py-16 md:py-22 lg:py-26` (the `Section` default). The old 160px rhythm is what made each section a slide.
- Headings use a **split layout**: H2 across 6–7 columns on the left, and the explanatory paragraph across 4–5 columns on the right, aligned to the heading's last baseline. Stack them on mobile.
- Separate light sections with full-width hairlines. Use dark (`ink`) for at most three bands: the lab, the final CTA and the footer.
- Product UI mockups are built in HTML/SVG at real UI density (13px mono rows, 12px labels). They must stay legible at 390px; crop or simplify on mobile rather than shrinking.
- **One fictional customer, one dataset.** Every mockup follows Postbox, a fictional email API, and the numbers agree everywhere (1,860 signups → 610 first working calls = 43% of 1,420 keys → 92 paid → $38.4k MRR; top failure "403 on first send", 38%; the fix lifts lab success from 72% to 90%). When you add a figure, derive it from these numbers rather than inventing new ones. The header comment in `content/landing.ts` holds the ledger.

## 7. Motion

- Values come only from `apps/web/lib/motion.ts` (tokens in `packages/tokens`). Animate `transform` and `opacity`, plus SVG attributes inside charts.
- Motion explains data. Rows arrive, bars grow and a trace plays once. Only the hero's two live visuals loop: the dashboard stream and the identification terminal. Both share `lib/use-live.ts` and pause off screen, in background tabs, under a mouse and for reduced motion. Don't add a third.
- The live stream (`visuals/dashboard/live-stream.tsx`) and the terminal (`identify-terminal.tsx`) each sit in a fixed-height, clipped viewport. Rows are absolutely positioned in slots and move only by transform, so each arrival is one synchronized glide with zero layout shift. Never switch it back to per-row layout animations (`layout`, `AnimatePresence popLayout`): that version shifted the page on every tick (0.081 shift in 6 s) and dropped frames. Re-measure with a layout-shift observer after any change.
- No scroll-jacking and no tall sticky "story" tracks. The visitor drives with tabs and hovers.
- The hero H1 never animates (it is the LCP element). Reduced motion shows final states with no movement.

## 8. Engineering conventions

- Use only the tokens and Tailwind utilities from `packages/tokens/tokens.css`, never raw hex in components. In SVG/OG code, use `tokens.ts`.
- Surface-aware colors: wrap a block in `data-surface="paper|ink"` and use `bg-surface`, `bg-raised`, `text-fg`, `text-fg-secondary`, `text-fg-muted`, `border-hairline` and `text-accent`.
- `content/to-markdown.ts` renders `landing.ts` for `/index.md`, `/llms-full.txt` and Agent View. Every H2 on the page must appear there, in order.
- Below-the-fold sections render on the server and hydrate when visible (`HydrateOnVisible`). Keep client components small.
- Each deferred section has a measured `[phone, desktop]` height in `components/landing-page.tsx` (`H`), used as its `content-visibility` placeholder. If you change a section's layout, re-measure, or Agent View and the nav anchors will land off target. The e2e test "Agent View toggles, keeps scroll position" catches drift.
- Helpers called from server components (e.g. `lib/estimate.ts`) must not live in `"use client"` files.
- The OG image (`app/opengraph-image.tsx`) uses a committed static Archivo instance (`assets/fonts/Archivo-SemiBold-SemiCondensed.ttf`, OFL), because `next/og` can't read variable axes.
- Ask before adding dependencies. Use conventional commits.

## 9. Review loop (do this after every section)

1. Run the dev server (`pnpm --filter @ledgerline/web dev`) and screenshot at 1440 and 390 with Playwright, one viewport at a time and scrolling so lazy sections wake.
2. Look at each screenshot as a stranger would, and ask:
   - Can I tell what this section says in three seconds?
   - Is any area of the viewport empty for no reason?
   - Does anything on the §3 checklist appear?
   - Is red used only for problems and the single highlight?
   - Would this pass next to Linear, Stripe or Vercel without looking like a template?
3. Fix what you find before moving to the next section. Then run `pnpm typecheck`, `pnpm lint` and the e2e suite.

## 10. The demo workspace (`/demo`)

The landing page leads into a working, frontend-only Opusgen workspace for Postbox: overview, live stream, funnel, accounts, lab runs, failures, fixes, benchmark and sources. The hero window's sidebar, the "Explore the demo" CTA, the nav, and each How-it-works figure link into the matching demo page. Every rule above applies, with these additions:

- **One dataset, extended.** `lib/demo/model.ts` holds the tables that extend the landing ledger (stuck accounts by agent and cause, paid plans, sessions by agent) and throws in development if they stop adding up to `content/landing.ts`. The 1,860 accounts (`lib/demo/accounts.ts`), run 412's trial matrix (`lib/demo/lab.ts`) and fix lifts (`lib/demo/fixes.ts`) are derived from it. Change a number there, never in a component.
- **Stories are authored.** `content/demo/backlog.ts` is the live stream's first three minutes and contains the hero stream's twelve rows at the same times; `content/demo/accounts.ts` holds the hand-written accounts (receipt-mailer is the problem section's cursor session). Keep them in sync with the landing page.
- **Copy** lives in `content/demo/copy*.ts`. Product strings follow §4; the demo banner states plainly that Postbox and every number are illustrative. Postbox has no hostname: use paths.
- **The loop is the product.** 403 in the live stream → cluster (cause, cost) → fix #214 (diff, lab proof) → merge → agents recover in the stream → a lab run shows 90%. `e2e/demo.spec.ts` walks it; keep it green.
- **State** (merges, drafted fixes, started runs, guide progress) lives in `lib/demo/store.tsx` for the browser session; the live feed (`lib/demo/live.ts`) is a per-tab external store. Server render and hydration always see the snapshot.
- **Dev server quirk:** Turbopack has served a stale `content/demo/copy.ts` to newly compiled pages after edits (`Cannot read properties of undefined` on a new key). Restart `next dev` when that happens; new copy for a new page can go in its own file.
