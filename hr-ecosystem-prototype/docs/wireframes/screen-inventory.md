# Screen inventory

Generated from `prototype/data/inventory.js` (single source; the in-app page `#/system/inventory` reads the same file).

Status: Not started · In progress · Completed · Needs review · Blocked

| Status | Screens |
|---|---|
| Completed | 67 |
| In progress | 0 |
| Needs review | 0 |
| Blocked | 0 |
| Not started | 0 |

## Phase 1 — Authentication and account access

| ID | Screen | Roles | Route | Permission | Status | Notes |
|---|---|---|---|---|---|---|
| SCR-001 | Login | all | `#/login` | `public` | Completed | default, validation error, locked-account notice |
| SCR-002 | Forgot password | all | `#/forgot` | `public` | Completed | default, invalid email, sent confirmation |
| SCR-003 | Invitation acceptance | all | `#/invite/INV-7Q2K-OKAFOR` | `public (valid token)` | Completed | valid, expired, password rules, accepted |
| SCR-004 | Access denied | all | `#/denied` | `any signed-in user` | Completed | missing permission, out of scope, request access sent |

## Phase 2 — Superadmin workspace

| ID | Screen | Roles | Route | Permission | Status | Notes |
|---|---|---|---|---|---|---|
| SCR-010 | Superadmin dashboard | superadmin | `#/dashboard` | `hr-core.user.view` | Completed | default |
| SCR-011 | User management | superadmin, director, coo, finance, hr | `#/users` | `hr-core.user.view` | Completed | list, filters, no results, empty tab, row actions |
| SCR-012 | Create Director account (create-user wizard) | superadmin | `#/users/new?role=director` | `hr-core.user.create` | Completed | role, details, permissions, review, invitation sent |
| SCR-013 | Edit user | superadmin, director, coo, finance, hr | `#/users/u-002` | `hr-core.user.edit` | Completed | profile, status changes, deactivate confirm, activity |
| SCR-014 | Role management | superadmin, director | `#/roles` | `hr-core.role-template.view` | Completed | default |
| SCR-015 | Role permission template editor | superadmin, director | `#/roles/finance` | `hr-core.role-template.edit` | Completed | read-only, editing, locked cells, diff review, saved |
| SCR-016 | Individual permission editor | superadmin, director, coo, finance, hr | `#/users/u-006/permissions` | `hr-core.user.manage` | Completed | inherited, granted, revoked, not grantable, self-protection, diff + reason |
| SCR-017 | Audit logs | superadmin | `#/audit` | `hr-core.audit-log.view` | Completed | list, filters, detail drawer, no results, export |
| SCR-018 | Organization and department overview | superadmin, director | `#/org` | `hr-core.department.view` | Completed | creation hierarchy, departments, assumptions panel |
| SCR-019 | System overview (module register) | superadmin | `#/modules` | `hr-core.user.view` | Completed | status per module and submodule, open questions |

## Phase 3 — Director workspace

| ID | Screen | Roles | Route | Permission | Status | Notes |
|---|---|---|---|---|---|---|
| SCR-020 | Director dashboard | director | `#/dashboard` | `hr-req.leadership-approval.view` | Completed | KPIs, pending decisions, pipeline, org, users and permissions, activity |
| SCR-021 | Organization overview | director | `#/org` | `hr-core.department.view` | Completed | Shared with SCR-018: creation hierarchy, departments, assumptions |
| SCR-022 | Department management | director | `#/departments` | `hr-core.department.edit` | Completed | list, archived tab, add/edit modal, archive guard, restore |
| SCR-023 | User management (scoped) | director | `#/users` | `hr-core.user.view` | Completed | SCR-011 scoped by creation chain |
| SCR-024 | Create subordinate user | director | `#/users/new?role=finance&fresh=1` | `hr-core.user.create` | Completed | SCR-012 wizard: Journeys B and C |
| SCR-025 | Customize subordinate permissions | director | `#/users/u-004/permissions` | `hr-core.user.manage` | Completed | SCR-016 with delegation limit (locked cells) |
| SCR-026 | Role template management | director | `#/roles/finance` | `hr-core.role-template.edit` | Completed | SCR-014/015 for subordinate roles (A-06) |
| SCR-027 | Approval overview | director | `#/approvals` | `hr-req.leadership-approval.view` | Completed | pipeline, awaiting me, upstream, all in approval |
| SCR-028 | User activity and access history | director | `#/activity` | `hr-core.audit-log.view` | Completed | all, access changes, sign-ins, requests, by person |

## Phase 4 — COO workspace

| ID | Screen | Roles | Route | Permission | Status | Notes |
|---|---|---|---|---|---|---|
| SCR-030 | COO dashboard | coo | `#/dashboard` | `hr-req.leadership-approval.view` | Completed | KPIs, pending, history, pipeline, operational overview by department |
| SCR-031 | Pending approval requests | coo | `#/approvals` | `hr-req.leadership-approval.view` | Completed | Shared with SCR-027: COO queue + coming up |
| SCR-032 | Position request details | coo | `#/requests/PAF-2026-012` | `hr-req.position-request.view` | Completed | Shared request detail (SCR-053) |
| SCR-033 | Approval and rejection actions | coo | `#/requests/PAF-2026-012` | `hr-req.leadership-approval.approve` | Completed | Approve / return / reject with reason; state-gated disabled buttons |
| SCR-034 | Approval history | coo | `#/approvals/history` | `hr-req.leadership-approval.view` | Completed | own vs all leadership decisions |

## Phase 5 — Finance workspace

| ID | Screen | Roles | Route | Permission | Status | Notes |
|---|---|---|---|---|---|---|
| SCR-040 | Finance dashboard | finance | `#/dashboard` | `hr-req.finance-verification.view` | Completed | queue, verified budgets, returned, budget lines |
| SCR-041 | Pending budget verification | finance | `#/finance/queue` | `hr-req.finance-verification.view` | Completed | queue with automatic pre-checks, with-HR list |
| SCR-042 | Position request financial details | finance | `#/finance/verify/PAF-2026-014` | `hr-req.finance-verification.view` | Completed | request financial summary, cost calculation |
| SCR-043 | Funding source and budget code verification | finance | `#/finance/verify/PAF-2026-014` | `hr-req.finance-verification.approve` | Completed | funding and budget-code checks with availability table |
| SCR-044 | Wage-floor coverage verification | finance | `#/finance/verify/PAF-2026-015` | `hr-req.finance-verification.approve` | Completed | wage-floor check (PAF-2026-015 fails) |
| SCR-045 | Verification history | finance | `#/finance/history` | `hr-req.finance-verification.view` | Completed | filter by result, export |
| SCR-046 | Finance reports | finance | `#/finance/reports` | `hr-core.report.view` | Completed | by line, by fund, by status, export |

## Phase 6 — HR Manager workspace

| ID | Screen | Roles | Route | Permission | Status | Notes |
|---|---|---|---|---|---|---|
| SCR-050 | HR Manager dashboard | hr | `#/dashboard` | `hr-req.position-request.view` | Completed | attention list, KPIs, upcoming interviews, pipeline per posting, new hires, my requests |
| SCR-051 | Position requests | hr | `#/requests` | `hr-req.position-request.view` | Completed | tabs, needs-my-action, export (shared with Finance/Director/COO) |
| SCR-052 | Create position request | hr | `#/requests/new` | `hr-req.position-request.create` | Completed | Pulled forward for Journey E: form, validation, live pre-check, draft, submit, resubmit |
| SCR-053 | Position request details and status tracking | hr | `#/requests/PAF-2026-014` | `hr-req.position-request.view` | Completed | Shared detail: route timeline, finance results, activity, role actions |
| SCR-054 | Job publishing | hr | `#/postings/new?paf=PAF-2026-008` | `hr-post.job-posting.create` | Completed | from approved PAF, range guard, channels (simulated), live preview, draft/publish |
| SCR-055 | Job posting management | hr | `#/postings` | `hr-post.job-posting.view` | Completed | ready-to-post, tabs, detail with pipeline, pause/resume/close/reopen |
| SCR-056 | Candidate management | hr | `#/candidates` | `hr-recruit.candidate.view` | Completed | board (drag between early stages) and table, filters, add candidate, export |
| SCR-057 | Candidate profile | hr | `#/candidates/CAND-1187` | `hr-recruit.candidate.view` | Completed | stage stepper, overview/screening/interviews/activity, assign to Delegate, reject, withdraw |
| SCR-058 | Resume screening | hr | `#/screening` | `hr-recruit.candidate.edit` | Completed | queue, requirements checklist, 1–5 score, advance/hold/reject |
| SCR-059 | Interview scheduling | hr | `#/interviews` | `hr-recruit.interview.create` | Completed | upcoming by day, awaiting feedback, schedule/reschedule/cancel, panel conflict warning |
| SCR-060 | Interview feedback | hr | `#/interviews/INT-298` | `hr-recruit.interview.edit` | Completed | 4-area scorecard, recommendation, blind feedback (A-23), reminders |
| SCR-061 | Offer management | hr | `#/offers` | `hr-recruit.offer.view` | Completed | tabs by status, ready-for-offer list, offer form with range and wage-floor checks |
| SCR-062 | Hire authorization | hr | `#/offers/OFF-0041` | `hr-recruit.offer.approve` | Completed | authorize/return (COO/Director, A-20), separation of duties, sent/accepted/declined, creates onboarding |
| SCR-063 | HR Manager onboarding dashboard | hr | `#/onboarding` | `onboard.plan.view` | Completed | A-21 banner, KPIs, new hires table, review schedule |
| SCR-064 | First-week checklist | hr | `#/onboarding/ONB-007?tab=week1` | `onboard.plan.edit` | Completed | checklist by day with owners |
| SCR-065 | 13-week development plan | hr | `#/onboarding/ONB-007?tab=plan` | `onboard.plan.view` | Completed | 13 weeks in 4 phases; status and notes per week |
| SCR-066 | 30/60/90-day reviews | hr | `#/onboarding/ONB-006?tab=reviews` | `onboard.plan.edit` | Completed | 30/60/90 with due/overdue, opens 14 days before due, rating form |
| SCR-067 | Paycom handoff (new hire) | hr | `#/onboarding/ONB-008?tab=paycom` | `hr-pay.paycom-handoff.create` | Completed | checklist, method choice, simulated record; method pending Q-012 |

## Phase 7 — Delegate workspace

| ID | Screen | Roles | Route | Permission | Status | Notes |
|---|---|---|---|---|---|---|
| SCR-070 | Delegate dashboard | delegate | `#/dashboard` | `assigned` | Completed | KPIs, my tasks, your access (effective permissions), assigned records, upcoming interviews |
| SCR-071 | Assigned tasks | delegate | `#/tasks` | `assigned` | Completed | to do / awaiting review / done, due and overdue, checklist progress |
| SCR-072 | Task details | delegate | `#/tasks/TSK-2046` | `assigned` | Completed | instructions, checklist (auto-detected items), notes, files, submit for review, returned banner |
| SCR-073 | Assigned candidate / HR records | delegate | `#/my-records` | `hr-recruit.candidate.view (assigned)` | Completed | assigned + task-linked records, why visible, allowed actions, locked links |
| SCR-074 | Task completion and submission history | delegate | `#/tasks/history` | `assigned` | Completed | submissions with outcomes, actions recorded on behalf of manager |
| SCR-075 | Delegated tasks (manager review) | hr, finance, coo | `#/tasks` | `creator of the Delegate` | Completed | assign with permission warning, review queue, accept/return/cancel |

## Phase 8 — Shared administration

| ID | Screen | Roles | Route | Permission | Status | Notes |
|---|---|---|---|---|---|---|
| SCR-080 | Notifications | all | `#/notifications` | `signed in` | Completed | all/unread, category filter, grouped by day, mark read/unread, drawer links here, muting respected in bell |
| SCR-081 | User profile | all | `#/profile` | `signed in` | Completed | details, editable contact info, creation chain, delegation, effective permissions with source, request access |
| SCR-082 | Account settings | all | `#/settings` | `signed in` | Completed | notification preferences (email proposed), theme and sidebar, password change with rules, 2-step (unknown), sessions |
| SCR-083 | Access history | all | `#/access-history` | `signed in` | Completed | changes to my access, sign-ins, my actions, current adjustments, CSV download |
| SCR-084 | Help and documentation | all | `#/help` | `signed in` | Completed | search, articles in drawer, glossary, role start-here guide, support status |

## Prototype tooling

| ID | Screen | Roles | Route | Permission | Status | Notes |
|---|---|---|---|---|---|---|
| SCR-090 | Design system | prototype | `#/system/design` | `prototype tooling` | Completed |  |
| SCR-091 | Screen inventory | prototype | `#/system/inventory` | `prototype tooling` | Completed |  |
| SCR-092 | Client demo guide | prototype | `#/system/demo` | `prototype tooling` | Completed |  |
