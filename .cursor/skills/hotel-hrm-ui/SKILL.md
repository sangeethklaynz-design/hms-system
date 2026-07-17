---
name: hotel-hrm-ui
description: >-
  Guides UI work on the hotel/restaurant HRM React app (Vite + Tailwind):
  modals, tables, action menus, filters, inventory, rooms, reservations,
  billing/sales, dual hotel+restaurant component trees. Use when editing
  src/app/components, fixing UI bugs, adding tabs/modals, or matching theme.
  After completing meaningful UI work, update the living patterns log.
---

# Hotel HRM UI Skill

## First step (always)

1. Read [patterns.md](patterns.md) for current conventions and known pitfalls.
2. Read [components.md](components.md) if unsure which file/route owns the screen.
3. Before finishing, run the [ui-checklist.md](ui-checklist.md) checks.
4. **Update the skill** when you learn something new (see Living updates below).

## Stack snapshot

- React 18 + Vite + Tailwind v4 + React Router 7
- Hotel UI: `src/app/components/*.jsx`
- Restaurant UI: `src/app/components/restaurant/*.jsx` (often mirrored)
- Shared: `src/services/api.js`, `src/app/data/mockData.ts`, `src/styles/theme.css`
- Routes: `src/app/routes.ts`

When a hotel screen has a restaurant twin, apply the same UX fix to both unless the user scopes to one.

## Theme defaults

| Token | Use |
|-------|-----|
| Navy (`#01052a` / `purple-600` remapped) | Primary buttons, active tabs, brand accents, view/edit icons, sidebar |
| Amber (`amber-400`) | Input focus borders on filters |
| Red | Destructive actions / delete icons |
| Gray-50 / white / rounded-xl–3xl | Cards, inputs, panels |
| `rounded-[28px]` | Large modals (theme may force this on white rounded panels) |

Do **not** use native dark date pickers, decorative modal bottom accent bars, or centered purple header icon tiles on popups. Brand purple utilities are remapped to navy in `theme.css` — prefer `purple-*` classes (they render as navy) or explicit `#01052a`.

## Shared components (prefer these)

| Need | Use |
|------|-----|
| Table ⋮ menu | `ActionMenu` from `src/app/components/ActionMenu.jsx` |
| Filter by date | `DateFilter` from `src/app/components/DateFilter.jsx` (`variant="field"` in forms) |
| Post-booking confirm | `BookingSuccessModal` from `src/app/components/BookingSuccessModal.jsx` |
| Action menu rule | `.cursor/rules/action-menu.mdc` |

## Modal rules

- Header: title (+ optional subtitle) and top-right X only — no centered purple icon tiles.
- Warning/delete confirms may keep a red AlertTriangle accent.
- No `absolute bottom-0 ... h-1.5 bg-purple-600 rounded-b-[28px]` (or red) accent strips.
- Wide edit modals: `max-w-3xl` / `max-w-4xl` with outer `p-6 sm:p-10` padding.
- Nested confirm/add modals over an open modal: `z-[60]`.
- Prefer tabbed edit flows when a category has both details + a child directory (see Rooms).

## Tables & actions

- Prefer one **Actions** column with `ActionMenu`.
- Default labels: **View Details**, **Edit Details**, **Delete**.
- Charcoal text + navy (`purple-*` remapped / `#01052a`) view/edit icons + red delete icon.

## Dual-tree workflow

1. Find the hotel component under `src/app/components/`.
2. Search for the restaurant twin under `src/app/components/restaurant/`.
3. Mirror behavior/UI unless intentionally different (API-backed restaurant inventory often differs).

## Living updates (required)

After any meaningful UI change or bugfix that revealed a new convention:

1. Append a dated entry to [patterns.md](patterns.md) (newest first).
2. If a new shared component or route mapping matters, update [components.md](components.md).
3. If a recurring check would have caught the bug, add it to [ui-checklist.md](ui-checklist.md).
4. Keep entries short: **problem → rule → files**.

Do not wait for the user to ask — keep this skill current so the next session is faster and more accurate.

## Output style for this repo

- Match existing JSX patterns; avoid drive-by refactors.
- Prefer compact, pointed responses after shipping UI fixes.
- Do not commit unless the user asks.
