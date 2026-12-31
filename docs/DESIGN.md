# Clinova design system

The live version is the **Design system** page in the app (`/design`, linked from the footer). It renders the real tokens and components, so it cannot drift. All tokens live in [`web/src/app/globals.css`](../web/src/app/globals.css).

## Principles
1. **Status first.** Everyone needs to know what happens next. Status is a chip with colour, icon and word, never colour alone.
2. **Calm, not clinical.** Mint paper, deep teal, saffron only where attention is needed.
3. **Large and clear.** 48px fields, 44px buttons, 16px minimum text. The Text size setting scales every rem token.
4. **One thing at a time.** One H1, one primary action per screen, generous space between groups.
5. **Accessible by default.** WCAG 2.2 AA, checked by an axe scan of every screen (including `/design`).

## Tokens
| Group | Tokens |
|---|---|
| Colour | Role accent `--accent` (teal patient, indigo reception, pine doctor); `canvas`, `surface`, `line`, `ink`, `ink-muted`; status colours (success, warning, danger, info) |
| Type | Bricolage Grotesque (headings), Figtree (text), Noto Sans Devanagari. `--fs-display/h1/h2/h3/body/small/caption`; h1 is fluid |
| Spacing | 4px base: `--space-1 2 3 4 6 8 12 16` |
| Radius | 0.75rem fields and buttons, 1.25rem cards, 999px chips |
| Elevation | `shadow-xs/sm/md/lg`, ink-tinted. Cards use xs; hover and popovers md or lg |
| Motion | `--dur-fast` 120ms, `--dur` 200ms, one easing. All motion is off under reduced motion or the Reduce motion setting |

## Themes
Signed-in screens have a dark theme (default, matching the website) and a light theme, chosen in Settings (Dark, Light or Match device). Both are the same tokens re-pointed: `[data-theme="dark"]` in `globals.css` swaps the colour scales, the role accents and `--on-accent`. The landing, login and TV screens are always dark. Use `bg-surface`, `text-on-accent` and the slate scale rather than `bg-white` / `text-white`, so a screen works in both.

## Components
`.card` (`.card-tight`, `.card-raised`, `.card-link`), `.overlay`, buttons (`btnPrimary`, `btn`, `btnQuiet`, `btnDanger` from `queue-ui.tsx`), `PageHeader` (eyebrow, title, lead, actions), `.chip-*` status chips, the token stub (`TokenLine`), `.tile`, `.empty`, `.kv`, `.section-label`.

Components sit in the CSS `components` layer, so a Tailwind utility can still override them for one-off cases.

## Rules
- Every signed-in screen opens with a `PageHeader`, then one `Hero` (`components/Hero.tsx`): an accent card with an eyebrow, one big fact (the live token, the next appointment, the amount to collect) and at most two actions. Secondary things go in a sidebar of `LinkCard`s or in plain cards below; one primary button per screen.
- New screens start with `PageHeader`; headings take their size from the scale, so do not set text sizes on `h1` to `h3`.
- Use `card` instead of hand-written border, radius and padding strings.
- Add a colour or token to the guide page when you add it to the CSS.

## Landing page
The public page at `/` (shown to signed-out visitors) is a dark, editorial layout led by real screenshots of the app in `web/public/landing/`. Re-capture them after a UI change with `node scripts/capture-landing.mjs` (run from `web/`, against a production build on port 3100).

To add photography, put a file in `web/public/landing/` and set `HERO_PHOTO` at the top of `web/src/components/Landing.tsx`: it fills the hero behind a dark overlay. Photos must be ones you have the right to use.
