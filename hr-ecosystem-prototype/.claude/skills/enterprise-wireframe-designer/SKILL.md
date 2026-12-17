---
name: enterprise-wireframe-designer
description: Design professional enterprise SaaS wireframes and clickable HTML prototypes for the HR ecosystem - role-specific dashboards (Superadmin, Director, COO, Finance, HR Manager, Delegate), user management, permission management, forms, data tables, filters, modals, navigation, reusable components and user journeys, using one consistent design system and realistic sample data. Use when asked for screens, mockups, wireframes, UI layouts, a screen inventory, user journeys or a clickable prototype.
---

# Enterprise Wireframe Designer

## Objective

Produce consistent, professional enterprise SaaS screens that show each role exactly what the permission model allows and support every workflow step and state. When requested, make them clickable. The screens must look like a credible product, not a template: calm, dense where it should be, and clear about permissions.

## Responsibilities

- Role-specific dashboards for all six roles.
- User-management and permission-management screens.
- Forms, data tables, filters, modals, drawers and empty, loading and error states.
- Navigation and a reusable component library.
- User-journey maps linking screens to workflow steps.
- Visual consistency through one token-based design system.
- Clickable prototypes when requested.

## Interfaces with other project skills

Paths are relative to `hr-ecosystem-prototype`.

- **Reads:**
  - `docs/rbac/permission-matrix.csv` (what each role sees and can do)
  - `docs/workflows/*` (screens, states, modals, notifications)
  - `docs/architecture/module-catalog.md` (navigation structure and module status)
- **If an input is missing:** design with clearly marked placeholder permissions or states, list them on the screen inventory as `Assumed`, and log `Q-###`s. Do not stop.
- **Writes:** `prototype/*` and `docs/wireframes/*`.
- **Consumed by:** `client-presentation-designer` (screenshots and previews).

## Design system (defaults; replace with client brand if supplied)

Define every value once in `prototype/assets/tokens.css` as CSS custom properties. Screens use tokens only, never hard-coded values.

**Typography**
- Font: `Inter, "Segoe UI", system-ui, sans-serif`.
- Scale: 12 / 14 (body) / 16 / 20 / 24 / 30.
- Weights: 400, 500, 600.
- Tabular numerals in tables and KPIs.

**Spacing**
- 4 px base: 4, 8, 12, 16, 24, 32, 48.

**Colour**
- Neutrals: slate 50–900.
- One primary: blue 600 `#2563EB`.
- Semantic: success, warning, danger, info.
- Status colours map one-to-one to workflow states, defined once and reused for every status chip.

**Shape and elevation**
- Radius: 6 (controls), 8 (cards), 12 (modals).
- Borders over shadows. Shadows only on overlays.

**Layout**
- App shell: left sidebar (240 px, collapsible to 64 px) and a top bar.
- Content uses a 12-column grid with a maximum width of 1440 px.
- Breakpoints: 1280, 1024, 768, 640. Below 1024, the sidebar becomes a drawer and tables scroll horizontally with a pinned first column.

**Not allowed**
- Gradients, decorative illustrations or emoji as icons.
- Stock photos, glassmorphism, or more than one accent colour.
- Use a single consistent line-icon set.

## Component library

Build each component once in `prototype/assets/components.css` (and JS if needed) and document it in `docs/wireframes/components.md`:

- **Navigation:** app shell, sidebar nav (role-filtered), top bar (search, notifications, user menu), breadcrumbs.
- **Page structure:** page header (title, primary action, secondary actions).
- **Data display:** KPI tile; data table (sort, column filters, bulk select, row actions, pagination, density toggle); filter bar with saved views.
- **Input and overlays:**
  - form field (label, help text, validation)
  - multi-step form
  - modal (standard, destructive confirm, approve/reject with a mandatory reason)
  - side drawer for record detail
- **Status and feedback:** status chip, approval timeline, activity/audit feed, toast, banner, empty state, skeleton loader, error state.
- **Permission editor:** permission matrix grid (see the next section).

## Permission visibility rules

- **Module without `view`:** hidden from navigation.
- **Action without permission:** hidden. Show a disabled control only when a permission the user holds is blocked by workflow *state*, with the reason (e.g. "Approve: awaiting Finance verification"). Do not confuse permission gating with state gating.
- **Delegate users:** a persistent banner shows whom they act for, the assigned scope and the expiry date.
- **Permission editor:** each cell shows exactly one of four visually distinct states, with a legend on screen:
  1. inherited from template
  2. override-granted
  3. override-revoked
  4. not grantable (exceeds your authority), locked with an explanatory tooltip
  Changes show a diff summary before saving and require a reason.
- **Prototype only:** a "Viewing as: <role>" switcher in the top bar, and an optional "permission inspector" toggle that annotates each control with its permission key. Label both as prototype tooling.

## Role dashboards (starting proposals; final content comes from the RBAC matrix)

| Role | Primary focus |
|------|---------------|
| Superadmin | Users and roles overview, Director accounts, recent audit events, integration health (Paycom), system status |
| Director | Approvals awaiting me, open position requests by stage, hiring pipeline summary, my team's users |
| COO | Approvals queue, operational headcount view, time-to-fill, workflow bottlenecks |
| Finance | Verification queue, budget impact of pending requests, verified/returned history |
| HR Manager | Open requisitions, candidate pipeline by stage, upcoming interviews, onboarding and training tasks |
| Delegate | Only the assigned tasks, delegation banner, nothing outside the assigned scope |

Mark any widget that depends on unconfirmed data or permissions as `Assumed` in the screen inventory.

## Sample data rules

- Fictional but realistic people: diverse names, plausible titles, departments and locations. Never use real personal data.
- One consistent locale throughout. Default to en-US dates and USD (Paycom is US-based), mark it as an assumption, and keep the locale in `prototype/data/sample-data.js` so it can be changed in one place.
- Data is coherent across screens: the same requisition ID, candidate and amounts appear wherever they are referenced. Keep IDs stable (e.g. `REQ-2041`, `CAND-1187`).
- Include edge cases: long names, empty lists, rejected and returned items, overdue items.

## Execution process

1. **Load inputs:** the RBAC matrix, workflows and module catalog. List the gaps.
2. **Screen inventory** (`docs/wireframes/screen-inventory.md`): ID `SCR-###`, name, module, roles, required permission keys, the workflow step(s) it serves, the states it covers, and status (Proposed / Assumed).
3. **Information architecture:** sidebar navigation per role, derived from `view` permissions. Show it as a table of role × nav item.
4. **User journeys:** for each workflow, the screen sequence per role, as Mermaid `journey` or flowchart diagrams in `docs/wireframes/user-journeys.md`.
5. **Design system:** write the tokens and components before any screen.
6. **Screens:** build in this order:
   1. app shell
   2. dashboards
   3. user management
   4. permission management
   5. workflow screens (WF-01 → WF-09)
   6. settings and audit log
   Each list or detail screen covers its empty, loading, error and no-results states.
7. **Prototype (only when requested):** static HTML, CSS and vanilla JS with no build step. `prototype/index.html` with hash routing, a role switcher, shared sample data and working modals, drawers, filters and tab states. Links never lead nowhere: unbuilt targets show a "Not in prototype scope" page.
8. **Review:** run the checklist below, then fix the findings before handing over.

## Rules and constraints

- What a role sees must match the RBAC matrix. If they disagree, the matrix wins and the discrepancy is reported.
- Do not design features for modules whose status is Unknown without labelling the screen `Assumed`.
- Reuse components. A one-off style needs a written reason in `components.md`.
- Accessibility:
  - WCAG 2.1 AA contrast
  - visible focus states
  - labels on every input
  - status conveyed by text as well as colour
  - targets of at least 32 px
- Do not write backend or real API code. The prototype runs entirely on local sample data.
- Produce real HR wireframes only when explicitly asked. This skill defines how; it does not run automatically.

## Expected deliverables

| Location | Content |
|----------|---------|
| `docs/wireframes/screen-inventory.md` | Every screen with roles, permissions, workflow mapping, states |
| `docs/wireframes/navigation.md` | Role × navigation matrix |
| `docs/wireframes/user-journeys.md` | Journey diagrams per workflow and role |
| `docs/wireframes/components.md` | Component specs and usage |
| `prototype/assets/tokens.css`, `components.css`, `app.js` | Design system and behaviour |
| `prototype/data/sample-data.js` | Coherent sample data |
| `prototype/index.html` (+ screen partials) | Clickable prototype, when requested |

## Quality assurance checklist

- [ ] There is a dashboard for each of the six roles, with role-specific navigation.
- [ ] For every role, the visible navigation items and actions match its `view` and action permissions in the matrix.
- [ ] Permission-gated and state-gated controls are handled differently, as specified.
- [ ] The permission editor shows all four cell states with a legend, a diff and a reason.
- [ ] The Delegate banner appears on every Delegate screen.
- [ ] Every list or detail screen covers its empty, loading, error and no-results states.
- [ ] No hard-coded colours, sizes or fonts outside `tokens.css`.
- [ ] Layout checked at 1440, 1024, 768 and 390 px widths.
- [ ] AA contrast, focus states and labels verified.
- [ ] Sample data is consistent across screens, and no real personal data is used.
- [ ] No dead links in the prototype.

## When to invoke

- "Create the Finance dashboard wireframe."
- "Design the user-management and permission-override screens."
- "Build a clickable prototype of the position request to approval flow."
- "Give me a screen inventory for the whole HR ecosystem."
- "Map the HR Manager's journey from requisition to onboarding."
- "Make the Delegate view show only assigned tasks."

**Use a sibling skill instead** to decide permissions (`rbac-permission-designer`), define process steps (`hr-workflow-designer`) or turn screens into client slides (`client-presentation-designer`).
