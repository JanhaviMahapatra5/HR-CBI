# HR Ecosystem: client prototype

An interactive, multi-role prototype of the proposed HR Ecosystem, built for leadership review. It's plain HTML, CSS and JavaScript with no build step. All data is fictional and lives in the browser (`localStorage`). Nothing sends email, calls Paycom or performs real authentication.

## Run it

From this folder:

```powershell
python -m http.server 5178 --directory prototype
```

Then open http://localhost:5178. (Opening `index.html` directly from disk also works in most browsers.)

- Sign in by choosing a sample account. Any password works.
- **Viewing as** in the dark prototype bar switches users. Navigation and actions follow that user's permissions.
- **Reset data** restores the original sample data.
- The **Client demo guide** (`#/system/demo`) lists the presentation order, one click per step.

## Structure

| Path | Purpose |
|---|---|
| `prototype/index.html` | Entry point |
| `prototype/assets/tokens.css` | Design tokens (light + dark) |
| `prototype/assets/components.css` | Component library |
| `prototype/assets/app.js` | Store, permission engine, UI kit, router, app shell |
| `prototype/data/sample-data.js` | Roles, permission catalog, templates, users, departments, position requests, audit trail, assumptions, open questions |
| `prototype/data/inventory.js` | Screen inventory (feeds the in-app page and the docs) |
| `prototype/screens/auth.js` | Phase 1: login, forgot password, invitation, access denied; placeholders; dashboard dispatch |
| `prototype/screens/admin-users.js` | Phase 2: users, create-user wizard, edit user, individual permission editor |
| `prototype/screens/admin-system.js` | Phase 2: Superadmin dashboard, roles, template editor, audit trail, organization, system overview |
| `prototype/screens/requests.js` | Phase 3: position requests (PAF) and the approval workflow engine |
| `prototype/screens/finance.js` | Phase 3: Finance dashboard, verification queue and checks, history, budget reports |
| `prototype/screens/leadership.js` | Phase 4–5: Director and COO dashboards, approvals, departments, activity |
| `prototype/screens/recruiting.js` | Phase 6: job postings, candidates (board and table), screening |
| `prototype/screens/hiring.js` | Phase 6: interviews and blind scorecards, offers and hire authorization |
| `prototype/screens/onboarding.js` | Phase 6: HR dashboard, new hires, first week, 13-week plan, 30/60/90 reviews, Paycom handoff |
| `prototype/screens/delegate.js` | Phase 7: Delegate dashboard, assigned tasks, task details, assigned records, submission history; manager task review |
| `prototype/screens/account.js` | Phase 8: notifications, profile, account settings, access history, help |
| `prototype/screens/system.js` | Design system, screen inventory, demo guide |
| `docs/wireframes/screen-inventory.md` | Screen inventory with status |
| `docs/wireframes/components.md` | Design system reference |
| `docs/decisions/open-questions.md` | Confirmed decisions, open questions, design assumptions |

## Status

All 67 screens in the inventory are built (Phases 1–8 plus prototype tooling). Assumptions (A-xx) and open client questions (Q-xxx) are listed in `docs/decisions/open-questions.md` and in the app under Organization → Settings. The approval order is proposed until the client confirms it.

## Permission model

`effective = role template + individual grants − individual removals`. A grantor can only grant permissions they hold themselves. Keys follow `<module>.<resource>.<action>`, with the actions view, create, edit, delete, approve, export and manage.
