# Design system and components

Live reference: open the prototype at `#/system/design`.
Tokens: `prototype/assets/tokens.css` · Components: `prototype/assets/components.css` · Behaviour: `prototype/assets/app.js` (`HR.UI`).

## Tokens

| Group | Values |
|---|---|
| Font | Inter, Segoe UI, system-ui · weights 400 / 500 / 600 · tabular numerals in tables and KPIs |
| Type scale | 11 overline · 12 caption/badge · 13 dense table · **14 body** · 16 section · 20 page title · 24 KPI |
| Spacing | 4 px base: 4, 8, 12, 16, 20, 24, 32, 40, 48 |
| Radius | 6 controls · 8 cards · 12 modals |
| Colour | Slate neutrals · one accent (blue 600 `#2563EB`) · success / warning / danger / info · violet = proposed / assumption |
| Role hues | Used only on avatars and role chips, never for actions |
| Elevation | Borders first; shadows only on overlays (modal, drawer, menu, toast) |
| Layout | Sidebar 248 px (64 collapsed) · top bar 56 px · content max 1440 px · breakpoints 1280 / 1024 / 768 |
| Dark mode | Same tokens re-mapped under `[data-theme="dark"]` |

## Components

| Component | Class / API | Notes |
|---|---|---|
| App shell | `.shell`, `.sidebar`, `.topbar` | Role-filtered navigation: items without `view` permission are hidden. Unbuilt items show a `P#` phase tag and open a placeholder (no dead links). |
| Prototype bar | `.demo-bar` | "Viewing as" user switcher + Reset data. Labelled as prototype tooling. |
| Delegate banner | shell | Shown on every Delegate screen: acting for, scope, expiry. |
| Page header | `UI.pageHeader()` | Breadcrumbs, title, subtitle, actions. |
| KPI card | `.card.kpi` | Label, value, meta; clickable variant. |
| Data table | `.table` + `.toolbar` | Search, filters, sortable headers, row menu, empty and no-results states, footer. |
| Tabs / segmented | `.tabs`, `.segmented` | Tabs are links where the state belongs in the URL. |
| Form field | `.field`, `.input`, `.select`, `.textarea` | Label, required marker, help text, inline error with icon. |
| Stepper | `.stepper` | Create-user wizard; completed steps are clickable. |
| Choice card | `.choice` | Role selection; disabled cards explain why. |
| Badges | `.badge-*`, `.tag`, `.tag-assumption` | Text + colour. Assumption tags carry an ID and tooltip. |
| Banners | `.banner-info/success/warning/danger/proposed` | Proposed = dashed violet. |
| Modal | `UI.modal()`, `UI.confirm()` | Destructive confirm with mandatory reason (`reason: true`). Esc closes. |
| Drawer | `UI.drawer()` | Record detail (audit event, department, notifications). |
| Toast | `UI.toast()` | Success / info / error. |
| Menu | `UI.menu()` | Row actions, user menu, search results. |
| Permission matrix | `HR_SCREENS.matrix` | See below. |
| Timeline / tree | `.timeline`, `.tree` | Tree: solid = confirmed, dashed violet = proposed. |
| Empty state | `UI.empty()` | Icon, title, guidance, optional action. |

## Permission matrix

Rows are resources (`<module>.<resource>`), columns are the seven actions. Each cell is exactly one of:

1. **From role template** (grey, check)
2. **Granted for this person** (green, plus)
3. **Removed for this person** (red, minus)
4. **Not grantable** (striped, lock): exceeds the editor's own authority, or a Delegate restriction
5. **Not applicable** (—)

Unsaved changes get a blue outline. Saving opens a diff review and asks for a reason (assumption A-05). The same component in template mode shows Included / Not included / Not grantable.

## One-off styles

None so far.
