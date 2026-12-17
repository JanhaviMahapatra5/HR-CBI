/* =========================================================================
   Screen inventory — single source for the in-app inventory page,
   planned-screen placeholders and docs/wireframes/screen-inventory.md.
   Status: Not started | In progress | Completed | Needs review | Blocked
   ========================================================================= */
window.HR_INVENTORY = [
  // PHASE 1 — Authentication and account access
  { id: "SCR-001", phase: 1, name: "Login", roles: ["all"], route: "#/login", status: "Completed", perms: "public", states: "default, validation error, locked-account notice" },
  { id: "SCR-002", phase: 1, name: "Forgot password", roles: ["all"], route: "#/forgot", status: "Completed", perms: "public", states: "default, invalid email, sent confirmation" },
  { id: "SCR-003", phase: 1, name: "Invitation acceptance", roles: ["all"], route: "#/invite/INV-7Q2K-OKAFOR", status: "Completed", perms: "public (valid token)", states: "valid, expired, password rules, accepted" },
  { id: "SCR-004", phase: 1, name: "Access denied", roles: ["all"], route: "#/denied", status: "Completed", perms: "any signed-in user", states: "missing permission, out of scope, request access sent" },

  // PHASE 2 — Superadmin workspace
  { id: "SCR-010", phase: 2, name: "Superadmin dashboard", roles: ["superadmin"], route: "#/dashboard", status: "Completed", perms: "hr-core.user.view", states: "default" },
  { id: "SCR-011", phase: 2, name: "User management", roles: ["superadmin", "director", "coo", "finance", "hr"], route: "#/users", status: "Completed", perms: "hr-core.user.view", states: "list, filters, no results, empty tab, row actions" },
  { id: "SCR-012", phase: 2, name: "Create Director account (create-user wizard)", roles: ["superadmin"], route: "#/users/new?role=director", status: "Completed", perms: "hr-core.user.create", states: "role, details, permissions, review, invitation sent" },
  { id: "SCR-013", phase: 2, name: "Edit user", roles: ["superadmin", "director", "coo", "finance", "hr"], route: "#/users/u-002", status: "Completed", perms: "hr-core.user.edit", states: "profile, status changes, deactivate confirm, activity" },
  { id: "SCR-014", phase: 2, name: "Role management", roles: ["superadmin", "director"], route: "#/roles", status: "Completed", perms: "hr-core.role-template.view", states: "default" },
  { id: "SCR-015", phase: 2, name: "Role permission template editor", roles: ["superadmin", "director"], route: "#/roles/finance", status: "Completed", perms: "hr-core.role-template.edit", states: "read-only, editing, locked cells, diff review, saved" },
  { id: "SCR-016", phase: 2, name: "Individual permission editor", roles: ["superadmin", "director", "coo", "finance", "hr"], route: "#/users/u-006/permissions", status: "Completed", perms: "hr-core.user.manage", states: "inherited, granted, revoked, not grantable, self-protection, diff + reason" },
  { id: "SCR-017", phase: 2, name: "Audit logs", roles: ["superadmin"], route: "#/audit", status: "Completed", perms: "hr-core.audit-log.view", states: "list, filters, detail drawer, no results, export" },
  { id: "SCR-018", phase: 2, name: "Organization and department overview", roles: ["superadmin", "director"], route: "#/org", status: "Completed", perms: "hr-core.department.view", states: "creation hierarchy, departments, assumptions panel" },
  { id: "SCR-019", phase: 2, name: "System overview (module register)", roles: ["superadmin"], route: "#/modules", status: "Completed", perms: "hr-core.user.view", states: "status per module and submodule, open questions" },

  // PHASE 3 — Director workspace
  { id: "SCR-020", phase: 3, name: "Director dashboard", roles: ["director"], route: "#/dashboard", status: "Completed", perms: "hr-req.leadership-approval.view", note: "KPIs, pending decisions, pipeline, org, users and permissions, activity" },
  { id: "SCR-021", phase: 3, name: "Organization overview", roles: ["director"], route: "#/org", status: "Completed", perms: "hr-core.department.view", note: "Shared with SCR-018: creation hierarchy, departments, assumptions" },
  { id: "SCR-022", phase: 3, name: "Department management", roles: ["director"], route: "#/departments", status: "Completed", perms: "hr-core.department.edit", note: "list, archived tab, add/edit modal, archive guard, restore" },
  { id: "SCR-023", phase: 3, name: "User management (scoped)", roles: ["director"], route: "#/users", status: "Completed", perms: "hr-core.user.view", note: "SCR-011 scoped by creation chain" },
  { id: "SCR-024", phase: 3, name: "Create subordinate user", roles: ["director"], route: "#/users/new?role=finance&fresh=1", status: "Completed", perms: "hr-core.user.create", note: "SCR-012 wizard: Journeys B and C" },
  { id: "SCR-025", phase: 3, name: "Customize subordinate permissions", roles: ["director"], route: "#/users/u-004/permissions", status: "Completed", perms: "hr-core.user.manage", note: "SCR-016 with delegation limit (locked cells)" },
  { id: "SCR-026", phase: 3, name: "Role template management", roles: ["director"], route: "#/roles/finance", status: "Completed", perms: "hr-core.role-template.edit", note: "SCR-014/015 for subordinate roles (A-06)" },
  { id: "SCR-027", phase: 3, name: "Approval overview", roles: ["director"], route: "#/approvals", status: "Completed", perms: "hr-req.leadership-approval.view", note: "pipeline, awaiting me, upstream, all in approval" },
  { id: "SCR-028", phase: 3, name: "User activity and access history", roles: ["director"], route: "#/activity", status: "Completed", perms: "hr-core.audit-log.view", note: "all, access changes, sign-ins, requests, by person" },

  // PHASE 4 — COO
  { id: "SCR-030", phase: 4, name: "COO dashboard", roles: ["coo"], route: "#/dashboard", status: "Completed", perms: "hr-req.leadership-approval.view", note: "KPIs, pending, history, pipeline, operational overview by department" },
  { id: "SCR-031", phase: 4, name: "Pending approval requests", roles: ["coo"], route: "#/approvals", status: "Completed", perms: "hr-req.leadership-approval.view", note: "Shared with SCR-027: COO queue + coming up" },
  { id: "SCR-032", phase: 4, name: "Position request details", roles: ["coo"], route: "#/requests/PAF-2026-012", status: "Completed", perms: "hr-req.position-request.view", note: "Shared request detail (SCR-053)" },
  { id: "SCR-033", phase: 4, name: "Approval and rejection actions", roles: ["coo"], route: "#/requests/PAF-2026-012", status: "Completed", perms: "hr-req.leadership-approval.approve", note: "Approve / return / reject with reason; state-gated disabled buttons" },
  { id: "SCR-034", phase: 4, name: "Approval history", roles: ["coo"], route: "#/approvals/history", status: "Completed", perms: "hr-req.leadership-approval.view", note: "own vs all leadership decisions" },

  // PHASE 5 — Finance
  { id: "SCR-040", phase: 5, name: "Finance dashboard", roles: ["finance"], route: "#/dashboard", status: "Completed", perms: "hr-req.finance-verification.view", note: "queue, verified budgets, returned, budget lines" },
  { id: "SCR-041", phase: 5, name: "Pending budget verification", roles: ["finance"], route: "#/finance/queue", status: "Completed", perms: "hr-req.finance-verification.view", note: "queue with automatic pre-checks, with-HR list" },
  { id: "SCR-042", phase: 5, name: "Position request financial details", roles: ["finance"], route: "#/finance/verify/PAF-2026-014", status: "Completed", perms: "hr-req.finance-verification.view", note: "request financial summary, cost calculation" },
  { id: "SCR-043", phase: 5, name: "Funding source and budget code verification", roles: ["finance"], route: "#/finance/verify/PAF-2026-014", status: "Completed", perms: "hr-req.finance-verification.approve", note: "funding and budget-code checks with availability table" },
  { id: "SCR-044", phase: 5, name: "Wage-floor coverage verification", roles: ["finance"], route: "#/finance/verify/PAF-2026-015", status: "Completed", perms: "hr-req.finance-verification.approve", note: "wage-floor check (PAF-2026-015 fails)" },
  { id: "SCR-045", phase: 5, name: "Verification history", roles: ["finance"], route: "#/finance/history", status: "Completed", perms: "hr-req.finance-verification.view", note: "filter by result, export" },
  { id: "SCR-046", phase: 5, name: "Finance reports", roles: ["finance"], route: "#/finance/reports", status: "Completed", perms: "hr-core.report.view", note: "by line, by fund, by status, export" },

  // PHASE 6 — HR Manager
  { id: "SCR-050", phase: 6, name: "HR Manager dashboard", roles: ["hr"], route: "#/dashboard", status: "Completed", perms: "hr-req.position-request.view", note: "attention list, KPIs, upcoming interviews, pipeline per posting, new hires, my requests" },
  { id: "SCR-051", phase: 6, name: "Position requests", roles: ["hr"], route: "#/requests", status: "Completed", perms: "hr-req.position-request.view", note: "tabs, needs-my-action, export (shared with Finance/Director/COO)" },
  { id: "SCR-052", phase: 6, name: "Create position request", roles: ["hr"], route: "#/requests/new", status: "Completed", perms: "hr-req.position-request.create", note: "Pulled forward for Journey E: form, validation, live pre-check, draft, submit, resubmit" },
  { id: "SCR-053", phase: 6, name: "Position request details and status tracking", roles: ["hr"], route: "#/requests/PAF-2026-014", status: "Completed", perms: "hr-req.position-request.view", note: "Shared detail: route timeline, finance results, activity, role actions" },
  { id: "SCR-054", phase: 6, name: "Job publishing", roles: ["hr"], route: "#/postings/new?paf=PAF-2026-008", status: "Completed", perms: "hr-post.job-posting.create", note: "from approved PAF, range guard, channels (simulated), live preview, draft/publish" },
  { id: "SCR-055", phase: 6, name: "Job posting management", roles: ["hr"], route: "#/postings", status: "Completed", perms: "hr-post.job-posting.view", note: "ready-to-post, tabs, detail with pipeline, pause/resume/close/reopen" },
  { id: "SCR-056", phase: 6, name: "Candidate management", roles: ["hr"], route: "#/candidates", status: "Completed", perms: "hr-recruit.candidate.view", note: "board (drag between early stages) and table, filters, add candidate, export" },
  { id: "SCR-057", phase: 6, name: "Candidate profile", roles: ["hr"], route: "#/candidates/CAND-1187", status: "Completed", perms: "hr-recruit.candidate.view", note: "stage stepper, overview/screening/interviews/activity, assign to Delegate, reject, withdraw" },
  { id: "SCR-058", phase: 6, name: "Resume screening", roles: ["hr"], route: "#/screening", status: "Completed", perms: "hr-recruit.candidate.edit", note: "queue, requirements checklist, 1–5 score, advance/hold/reject" },
  { id: "SCR-059", phase: 6, name: "Interview scheduling", roles: ["hr"], route: "#/interviews", status: "Completed", perms: "hr-recruit.interview.create", note: "upcoming by day, awaiting feedback, schedule/reschedule/cancel, panel conflict warning" },
  { id: "SCR-060", phase: 6, name: "Interview feedback", roles: ["hr"], route: "#/interviews/INT-298", status: "Completed", perms: "hr-recruit.interview.edit", note: "4-area scorecard, recommendation, blind feedback (A-23), reminders" },
  { id: "SCR-061", phase: 6, name: "Offer management", roles: ["hr"], route: "#/offers", status: "Completed", perms: "hr-recruit.offer.view", note: "tabs by status, ready-for-offer list, offer form with range and wage-floor checks" },
  { id: "SCR-062", phase: 6, name: "Hire authorization", roles: ["hr"], route: "#/offers/OFF-0041", status: "Completed", perms: "hr-recruit.offer.approve", note: "authorize/return (COO/Director, A-20), separation of duties, sent/accepted/declined, creates onboarding" },
  { id: "SCR-063", phase: 6, name: "HR Manager onboarding dashboard", roles: ["hr"], route: "#/onboarding", status: "Completed", perms: "onboard.plan.view", note: "A-21 banner, KPIs, new hires table, review schedule" },
  { id: "SCR-064", phase: 6, name: "First-week checklist", roles: ["hr"], route: "#/onboarding/ONB-007?tab=week1", status: "Completed", perms: "onboard.plan.edit", note: "checklist by day with owners" },
  { id: "SCR-065", phase: 6, name: "13-week development plan", roles: ["hr"], route: "#/onboarding/ONB-007?tab=plan", status: "Completed", perms: "onboard.plan.view", note: "13 weeks in 4 phases; status and notes per week" },
  { id: "SCR-066", phase: 6, name: "30/60/90-day reviews", roles: ["hr"], route: "#/onboarding/ONB-006?tab=reviews", status: "Completed", perms: "onboard.plan.edit", note: "30/60/90 with due/overdue, opens 14 days before due, rating form" },
  { id: "SCR-067", phase: 6, name: "Paycom handoff (new hire)", roles: ["hr"], route: "#/onboarding/ONB-008?tab=paycom", status: "Completed", perms: "hr-pay.paycom-handoff.create", note: "checklist, method choice, simulated record; method pending Q-012" },

  // PHASE 7 — Delegate
  { id: "SCR-070", phase: 7, name: "Delegate dashboard", roles: ["delegate"], route: "#/dashboard", status: "Completed", perms: "assigned", note: "KPIs, my tasks, your access (effective permissions), assigned records, upcoming interviews" },
  { id: "SCR-071", phase: 7, name: "Assigned tasks", roles: ["delegate"], route: "#/tasks", status: "Completed", perms: "assigned", note: "to do / awaiting review / done, due and overdue, checklist progress" },
  { id: "SCR-072", phase: 7, name: "Task details", roles: ["delegate"], route: "#/tasks/TSK-2046", status: "Completed", perms: "assigned", note: "instructions, checklist (auto-detected items), notes, files, submit for review, returned banner" },
  { id: "SCR-073", phase: 7, name: "Assigned candidate / HR records", roles: ["delegate"], route: "#/my-records", status: "Completed", perms: "hr-recruit.candidate.view (assigned)", note: "assigned + task-linked records, why visible, allowed actions, locked links" },
  { id: "SCR-074", phase: 7, name: "Task completion and submission history", roles: ["delegate"], route: "#/tasks/history", status: "Completed", perms: "assigned", note: "submissions with outcomes, actions recorded on behalf of manager" },
  { id: "SCR-075", phase: 7, name: "Delegated tasks (manager review)", roles: ["hr", "finance", "coo"], route: "#/tasks", status: "Completed", perms: "creator of the Delegate", note: "assign with permission warning, review queue, accept/return/cancel" },

  // PHASE 8 — Shared administration
  { id: "SCR-080", phase: 8, name: "Notifications", roles: ["all"], route: "#/notifications", status: "Completed", perms: "signed in", note: "all/unread, category filter, grouped by day, mark read/unread, drawer links here, muting respected in bell" },
  { id: "SCR-081", phase: 8, name: "User profile", roles: ["all"], route: "#/profile", status: "Completed", perms: "signed in", note: "details, editable contact info, creation chain, delegation, effective permissions with source, request access" },
  { id: "SCR-082", phase: 8, name: "Account settings", roles: ["all"], route: "#/settings", status: "Completed", perms: "signed in", note: "notification preferences (email proposed), theme and sidebar, password change with rules, 2-step (unknown), sessions" },
  { id: "SCR-083", phase: 8, name: "Access history", roles: ["all"], route: "#/access-history", status: "Completed", perms: "signed in", note: "changes to my access, sign-ins, my actions, current adjustments, CSV download" },
  { id: "SCR-084", phase: 8, name: "Help and documentation", roles: ["all"], route: "#/help", status: "Completed", perms: "signed in", note: "search, articles in drawer, glossary, role start-here guide, support status" },

  // Prototype tooling
  { id: "SCR-090", phase: 0, name: "Design system", roles: ["prototype"], route: "#/system/design", status: "Completed", perms: "prototype tooling" },
  { id: "SCR-091", phase: 0, name: "Screen inventory", roles: ["prototype"], route: "#/system/inventory", status: "Completed", perms: "prototype tooling" },
  { id: "SCR-092", phase: 0, name: "Client demo guide", roles: ["prototype"], route: "#/system/demo", status: "Completed", perms: "prototype tooling" }
];

window.HR_PHASES = {
  0: "Prototype tooling", 1: "Authentication and account access", 2: "Superadmin workspace", 3: "Director workspace",
  4: "COO workspace", 5: "Finance workspace", 6: "HR Manager workspace", 7: "Delegate workspace", 8: "Shared administration"
};
