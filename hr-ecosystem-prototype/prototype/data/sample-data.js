/* =========================================================================
   HR Ecosystem — Sample data (fictional) and configuration
   All people, IDs and amounts are invented for demonstration.
   Locale: en-US dates, USD — ASSUMPTION A-08 (Paycom is US-based). Change here.
   ========================================================================= */
window.HR_SEED = (function () {
  const LOCALE = { lang: "en-US", currency: "USD", timeZone: "America/Chicago" };
  const TODAY = "2026-12-16T15:30:00";

  /* ---- Status taxonomy (architecture) ---- */
  const STATUS = {
    implemented: { label: "Implemented", cls: "badge-success", note: "Exists today, with evidence" },
    proposed:    { label: "Proposed",    cls: "badge-proposed", note: "Our recommendation, not yet accepted" },
    pending:     { label: "Pending decision", cls: "badge-warning", note: "Need confirmed, awaiting client decision or detail" },
    unknown:     { label: "Unknown",     cls: "", note: "Not enough information to classify" },
    notlive:     { label: "Not live",    cls: "badge-danger", note: "Confirmed as not yet live" }
  };

  /* ---- Module register (from the client resource register) ---- */
  const MODULES = [
    { id: "HR-CORE", name: "Core HR Application", layer: "Foundation", status: "proposed", subs: [
      ["HR-CORE-APP", "Main HR application", "proposed"],
      ["HR-CORE-DB", "Job requests, offers and hire records", "proposed"],
      ["HR-CORE-AUTH", "Authentication and role permissions", "proposed"],
      ["HR-CORE-AUDIT", "Activity log", "proposed"]] },
    { id: "HR-REQ", name: "Job Requests and Approvals", layer: "Hiring", status: "proposed", subs: [
      ["HR-REQ-FORM", "Position request form", "proposed"],
      ["HR-REQ-FIN", "Finance proof, funding source, budget code, wage-floor coverage", "proposed"],
      ["HR-REQ-ROUTE", "Director → COO → HR approval route", "pending"]] },
    { id: "HR-POST", name: "Job Publishing", layer: "Hiring", status: "proposed", subs: [
      ["HR-POST-WEB", "Careers website", "unknown"],
      ["HR-POST-INDEED", "Indeed employer account", "unknown"],
      ["HR-POST-POLICY", "Job posting policy and access checklist", "pending"]] },
    { id: "HR-RECRUIT", name: "Recruitment and Hiring", layer: "Hiring", status: "proposed", subs: [
      ["HR-RECRUIT-APPS", "Online applications and resumes", "proposed"],
      ["HR-RECRUIT-SCREEN", "Candidate screening", "proposed"],
      ["HR-RECRUIT-INT", "Interview rounds and calendars", "proposed"],
      ["HR-RECRUIT-OFFER", "Offers and hire authorization", "pending"]] },
    { id: "HR-PAY", name: "Paycom Handoff", layer: "People", status: "pending", subs: [
      ["HR-PAY-ACCT", "Paycom account", "unknown"],
      ["HR-PAY-API", "API connection and test environment", "unknown"],
      ["HR-PAY-CODES", "Company, job, location and pay-group codes", "pending"],
      ["HR-PAY-MANUAL", "Manual handoff backup", "proposed"],
      ["HR-PAY-READ", "Optional payroll read-back", "unknown"]] },
    { id: "HR-TIME", name: "Time and Attendance", layer: "People", status: "notlive", subs: [
      ["HR-TIME-MOD", "Time and Attendance module", "notlive"]] },
    { id: "STUDIO", name: "Training Studio", layer: "People", status: "proposed", subs: [
      ["STUDIO-SITE", "Practice website", "proposed"],
      ["STUDIO-VIEWS", "Role-specific practice views", "proposed"],
      ["STUDIO-SWITCH", "Training on/off switch", "proposed"],
      ["STUDIO-FEEDBACK", "Feedback collection", "proposed"]] },
    { id: "ONBOARD", name: "HR Manager Onboarding", layer: "People", status: "pending", subs: [
      ["ONBOARD-WEEK1", "First-week checklist", "proposed"],
      ["ONBOARD-13WK", "13-week development plan", "proposed"],
      ["ONBOARD-REVIEWS", "30/60/90-day reviews", "proposed"],
      ["ONBOARD-FEEDBACK", "Reviewer feedback", "proposed"]] },
    { id: "OPS", name: "Infrastructure and Operations", layer: "Foundation", status: "unknown", subs: [
      ["OPS-HOST", "Hosting", "unknown"], ["OPS-ENV", "Environments", "unknown"],
      ["OPS-DEPLOY", "Deployment", "unknown"], ["OPS-MON", "Monitoring, logging and backups", "unknown"]] },
    { id: "DOCS", name: "Documentation and Governance", layer: "Foundation", status: "proposed", subs: [
      ["DOCS-KANBAN", "Kanban board", "unknown"], ["DOCS-MATRIX", "Role matrix", "proposed"],
      ["DOCS-DECISIONS", "Leadership decisions", "proposed"]] }
  ];

  /* ---- Roles ---- */
  const ROLES = {
    superadmin: { id: "superadmin", name: "Superadmin", short: "SA", color: "var(--role-superadmin)",
      desc: "Looks after the whole system. Creates the Director account and sets up roles and access." },
    director:   { id: "director", name: "Director", short: "DR", color: "var(--role-director)",
      desc: "Runs the organization. Creates the other accounts and approves position requests." },
    coo:        { id: "coo", name: "COO", short: "CO", color: "var(--role-coo)",
      desc: "Gives the final approval on position requests and job offers." },
    finance:    { id: "finance", name: "Finance", short: "FI", color: "var(--role-finance)",
      desc: "Checks that the money is there for each new job." },
    hr:         { id: "hr", name: "HR Manager", short: "HR", color: "var(--role-hr)",
      desc: "Asks for new jobs, runs hiring, and looks after new employees." },
    delegate:   { id: "delegate", name: "Delegate", short: "DL", color: "var(--role-delegate)",
      desc: "An assistant who helps one manager with the tasks they are given." }
  };
  const ROLE_ORDER = ["superadmin", "director", "coo", "finance", "hr", "delegate"];

  /* ---- Actions ---- */
  const ACTIONS = ["view", "create", "edit", "delete", "approve", "export", "manage"];
  const ACTION_LABEL = { view: "View", create: "Create", edit: "Edit", delete: "Delete", approve: "Approve", export: "Export", manage: "Manage permissions" };

  /* ---- Permission catalog: <module>.<resource>.<action> ---- */
  const CATALOG = [
    { group: "Administration", module: "HR-CORE", key: "hr-core.user", name: "Users and accounts", actions: ["view","create","edit","delete","export","manage"],
      note: "Delete = deactivate (soft delete). Manage = customize other users' permissions." },
    { group: "Administration", module: "HR-CORE", key: "hr-core.role-template", name: "Role templates", actions: ["view","edit","manage"],
      note: "Edit = change default permissions of roles you control." },
    { group: "Administration", module: "HR-CORE", key: "hr-core.department", name: "Departments", actions: ["view","create","edit","delete","export"] },
    { group: "Administration", module: "HR-CORE", key: "hr-core.audit-log", name: "Activity log", actions: ["view","export"] },
    { group: "Requests and approvals", module: "HR-REQ", key: "hr-req.position-request", name: "Position requests", actions: ["view","create","edit","delete","approve","export"] },
    { group: "Requests and approvals", module: "HR-REQ", key: "hr-req.finance-verification", name: "Finance verification", actions: ["view","edit","approve","export"] },
    { group: "Requests and approvals", module: "HR-REQ", key: "hr-req.leadership-approval", name: "Leadership approval", actions: ["view","approve","export"] },
    { group: "Recruitment and hiring", module: "HR-POST", key: "hr-post.job-posting", name: "Job postings", actions: ["view","create","edit","delete","approve","export"] },
    { group: "Recruitment and hiring", module: "HR-RECRUIT", key: "hr-recruit.candidate", name: "Candidates", actions: ["view","create","edit","delete","export"] },
    { group: "Recruitment and hiring", module: "HR-RECRUIT", key: "hr-recruit.interview", name: "Interviews", actions: ["view","create","edit","delete"] },
    { group: "Recruitment and hiring", module: "HR-RECRUIT", key: "hr-recruit.offer", name: "Offers and hire authorization", actions: ["view","create","edit","delete","approve","export"] },
    { group: "People operations", module: "ONBOARD", key: "onboard.plan", name: "Onboarding plans and reviews", actions: ["view","create","edit","delete","approve","export"] },
    { group: "People operations", module: "HR-PAY", key: "hr-pay.paycom-handoff", name: "Paycom handoff", actions: ["view","create","edit","export"] },
    { group: "People operations", module: "STUDIO", key: "studio.training", name: "Training Studio", actions: ["view","edit","manage"] },
    { group: "People operations", module: "HR-CORE", key: "hr-core.report", name: "Reports", actions: ["view","export"] }
  ];

  const ALL = [];
  CATALOG.forEach(r => r.actions.forEach(a => ALL.push(r.key + "." + a)));
  const pick = (res, acts) => acts.map(a => res + "." + a);

  /* ---- Default role templates (all PROPOSED until confirmed) ---- */
  const TEMPLATES = {
    superadmin: ALL.slice(),
    director: ALL.filter(k => !k.startsWith("hr-pay.paycom-handoff.create") && !k.startsWith("hr-pay.paycom-handoff.edit")),
    coo: [
      ...pick("hr-core.user", ["view","create","edit","manage"]),
      ...pick("hr-core.department", ["view"]),
      ...pick("hr-req.position-request", ["view","export"]),
      ...pick("hr-req.finance-verification", ["view"]),
      ...pick("hr-req.leadership-approval", ["view","approve","export"]),
      ...pick("hr-post.job-posting", ["view"]),
      ...pick("hr-recruit.candidate", ["view"]),
      ...pick("hr-recruit.offer", ["view","approve"]),
      ...pick("onboard.plan", ["view"]),
      ...pick("hr-core.report", ["view","export"])
    ],
    finance: [
      ...pick("hr-core.user", ["view","create","edit","manage"]),
      ...pick("hr-core.department", ["view"]),
      ...pick("hr-req.position-request", ["view","export"]),
      ...pick("hr-req.finance-verification", ["view","edit","approve","export"]),
      ...pick("hr-req.leadership-approval", ["view"]),
      ...pick("hr-recruit.offer", ["view"]),
      ...pick("hr-pay.paycom-handoff", ["view"]),
      ...pick("hr-core.report", ["view","export"])
    ],
    hr: [
      ...pick("hr-core.user", ["view","create","edit","manage"]),
      ...pick("hr-core.department", ["view"]),
      ...pick("hr-req.position-request", ["view","create","edit","delete","export"]),
      ...pick("hr-req.finance-verification", ["view"]),
      ...pick("hr-req.leadership-approval", ["view"]),
      ...pick("hr-post.job-posting", ["view","create","edit","delete","export"]),
      ...pick("hr-recruit.candidate", ["view","create","edit","delete","export"]),
      ...pick("hr-recruit.interview", ["view","create","edit","delete"]),
      ...pick("hr-recruit.offer", ["view","create","edit","export"]),
      ...pick("onboard.plan", ["view","create","edit","export"]),
      ...pick("hr-pay.paycom-handoff", ["view","create","edit","export"]),
      ...pick("studio.training", ["view"]),
      ...pick("hr-core.report", ["view","export"])
    ],
    delegate: [
      ...pick("hr-recruit.candidate", ["view"]),
      ...pick("hr-recruit.interview", ["view"])
    ]
  };

  /* ---- Who can create whom (creation authority, not reporting lines) ---- */
  const CREATION = [
    { from: "superadmin", to: "director", status: "confirmed", ref: "RBAC-C1" },
    { from: "director", to: "coo", status: "proposed", ref: "Q-002" },
    { from: "director", to: "finance", status: "proposed", ref: "Q-002" },
    { from: "director", to: "hr", status: "proposed", ref: "Q-002" },
    { from: "director", to: "delegate", status: "proposed", ref: "Q-002" },
    { from: "coo", to: "delegate", status: "proposed", ref: "Q-003" },
    { from: "finance", to: "delegate", status: "proposed", ref: "Q-003" },
    { from: "hr", to: "delegate", status: "proposed", ref: "Q-003" }
  ];

  /* ---- Configurable design assumptions ---- */
  const CONFIG = {
    superadminCreatesAllRoles: false,   // A-01
    managersCreateDelegates: true,      // A-02
    delegateExpiryDays: 90,             // A-03
    selfProtection: true,               // A-04
    reasonRequired: true,               // A-05
    directorEditsSubordinateTemplates: true, // A-06
    approvalRoute: ["finance", "director", "coo", "hr"], // A-07 — proposed order, Q-005
    fringeRate: 0.28,                   // A-16
    wageFloor: 50440,                   // A-18 — sample value, Q-013
    blindFeedback: true                 // A-23
  };

  const ASSUMPTIONS = [
    { id: "A-01", text: "Superadmin creates Director accounts only; creating other roles is switched off by default.", setting: "superadminCreatesAllRoles", q: "Q-001" },
    { id: "A-02", text: "COO, Finance and HR Manager may create Delegates inside their own department.", setting: "managersCreateDelegates", q: "Q-003" },
    { id: "A-03", text: "Delegate access expires after a set period (default 90 days) and cannot be sub-delegated.", setting: "delegateExpiryDays", q: "Q-007" },
    { id: "A-04", text: "No user can change their own permissions or approve their own request.", setting: "selfProtection", q: "Q-008" },
    { id: "A-05", text: "A written reason is required for every permission change, rejection or return.", setting: "reasonRequired", q: "Q-009" },
    { id: "A-06", text: "Director may edit the templates of roles it can create (COO, Finance, HR Manager, Delegate).", setting: "directorEditsSubordinateTemplates", q: "Q-004" },
    { id: "A-07", text: "Position requests route HR → Finance → Director → COO → HR (release). Order is proposed.", setting: "approvalRoute", q: "Q-005" },
    { id: "A-08", text: "en-US dates and USD currency.", setting: null, q: null },
    { id: "A-09", text: "Delegate template contains view-only starter access; everything else is assigned per person.", setting: null, q: "Q-007" },
    { id: "A-10", text: "Users are scoped by creation chain: a manager sees and manages only users they created (directly or indirectly).", setting: null, q: "Q-010" },
    { id: "A-16", text: "Annual cost = maximum salary × headcount × (1 + fringe rate). Fringe rate 28%.", setting: "fringeRate", q: "Q-014" },
    { id: "A-17", text: "A returned request restarts at Finance verification when resubmitted.", setting: null, q: "Q-005" },
    { id: "A-18", text: "Wage floor is a single annual amount ($50,440, sample) compared with the salary minimum.", setting: "wageFloor", q: "Q-013" },
    { id: "A-19", text: "Finance verifies, returns or rejects; Finance does not edit the request itself.", setting: null, q: "Q-015" },
    { id: "A-20", text: "Every offer needs hire authorization from a user with offer-approval permission (COO by default; Director may also authorize). The offer creator cannot authorize it.", setting: null, q: "Q-017" },
    { id: "A-21", text: "'HR Manager onboarding' is read as onboarding of new hires, run by the HR Manager.", setting: null, q: "Q-011" },
    { id: "A-22", text: "Job postings are published by HR without a separate approval step; publishing to the careers site and Indeed is simulated.", setting: null, q: "Q-018" },
    { id: "A-24", text: "Managers assign tasks only to Delegates they created. A task never grants access: a linked record opens only if the Delegate already holds the permission. Delegates see only records linked to their tasks or assigned to them.", setting: null, q: "Q-020" },
    { id: "A-23", text: "Interview feedback is blind: panel members see others' feedback forms only after submitting their own.", setting: "blindFeedback", q: "Q-019" }
  ];

  const QUESTIONS = [
    { id: "Q-001", module: "HR-CORE-AUTH", q: "Should Superadmin hold business permissions, or platform administration only?", why: "Decides whether Superadmin can see requests, candidates and pay data." },
    { id: "Q-002", module: "HR-CORE-AUTH", q: "Which subordinate roles may a Director create: COO, Finance, HR Manager and Delegate?", why: "Determines the creation hierarchy." },
    { id: "Q-003", module: "HR-CORE-AUTH", q: "Which managers may create Delegates, and within what scope?", why: "Controls how far access can spread." },
    { id: "Q-004", module: "HR-CORE-AUTH", q: "Who may edit role templates?", why: "Template edits change access for every user of that role." },
    { id: "Q-005", module: "HR-REQ-ROUTE", q: "Is Director → COO approval sequential, parallel or threshold-based, and where does Finance sit?", why: "Defines the position request route." },
    { id: "Q-006", module: "HR-CORE", q: "What are the actual reporting lines between COO, Finance and HR Manager?", why: "Creation authority is shown separately from reporting lines until confirmed." },
    { id: "Q-007", module: "HR-CORE-AUTH", q: "Does Delegate access expire, and can a Delegate delegate further?", why: "Limits on temporary access." },
    { id: "Q-008", module: "HR-CORE-AUTH", q: "Confirm the self-protection rule (no self-permission changes, no self-approval).", why: "Separation of duties." },
    { id: "Q-009", module: "HR-CORE-AUDIT", q: "Is a written reason mandatory for every permission change?", why: "Audit quality versus speed." },
    { id: "Q-010", module: "HR-CORE-AUTH", q: "Is data scoped by department, location or cost centre?", why: "Determines which records each manager can see." },
    { id: "Q-011", module: "ONBOARD", q: "Does 'HR Manager onboarding' mean onboarding of new HR Managers, or onboarding of new hires run by HR Managers?", why: "Changes the ONBOARD screens entirely." },
    { id: "Q-017", module: "HR-RECRUIT-OFFER", q: "Who authorizes hires and offers: COO, Director, or depends on salary or department?", why: "Defines the hire authorization step." },
    { id: "Q-018", module: "HR-POST-POLICY", q: "Does a job posting need approval before publishing, and which channels are used?", why: "Careers website and Indeed accounts are unknown." },
    { id: "Q-019", module: "HR-RECRUIT-INT", q: "Should interviewers see each other's feedback before submitting their own?", why: "Blind feedback reduces bias but slows hiring decisions." },
    { id: "Q-020", module: "HR-CORE-AUTH", q: "Do Delegates work from assigned tasks with manager review, or act directly with the manager's permissions?", why: "Decides whether Delegate work needs sign-off." },
    { id: "Q-012", module: "HR-PAY", q: "Is the Paycom handoff API-based, file export, or manual entry?", why: "Determines the hire-to-payroll step." },
    { id: "Q-013", module: "HR-REQ-FIN", q: "What is the wage floor (amount, source, per role or organization-wide), and is it compared with the minimum or the offered salary?", why: "Drives the wage-floor coverage check." },
    { id: "Q-014", module: "HR-REQ-FIN", q: "How should Finance cost a position (fringe rate, partial-year, grant indirect rates)?", why: "Decides whether a budget line can cover the request." },
    { id: "Q-015", module: "HR-REQ-FIN", q: "Can Finance edit a request (e.g. correct a budget code), or only verify, return or reject it?", why: "Separation of duties and audit." },
    { id: "Q-016", module: "HR-REQ-ROUTE", q: "Can a Director or COO return a request for changes, or only approve or reject?", why: "Adds or removes a rework loop." }
  ];

  /* ---- Departments ---- */
  const DEPARTMENTS = [
    { id: "d-exe", code: "EXE", name: "Executive Office", head: "u-002", costCenter: "CC-1000", location: "Chicago, IL", status: "active" },
    { id: "d-ops", code: "OPS", name: "Operations", head: "u-003", costCenter: "CC-2000", location: "Chicago, IL", status: "active" },
    { id: "d-fin", code: "FIN", name: "Finance", head: "u-004", costCenter: "CC-3000", location: "Chicago, IL", status: "active" },
    { id: "d-hr",  code: "HRM", name: "Human Resources", head: "u-005", costCenter: "CC-4000", location: "Chicago, IL", status: "active" },
    { id: "d-prg", code: "PRG", name: "Program Services", head: null, costCenter: "CC-5000", location: "Naperville, IL", status: "active" },
    { id: "d-it",  code: "ITP", name: "IT & Platform", head: "u-001", costCenter: "CC-9000", location: "Remote", status: "active" }
  ];

  /* ---- Users ---- */
  const USERS = [
    { id: "u-001", first: "Priya", last: "Raman", email: "priya.raman@harborview-demo.org", title: "Platform Administrator", role: "superadmin", dept: "d-it",
      status: "active", createdBy: null, createdAt: "2026-08-04T09:00:00", lastActive: "2026-12-16T14:52:00", phone: "(312) 555-0101", overrides: {} },
    { id: "u-002", first: "Marcus", last: "Ellison", email: "marcus.ellison@harborview-demo.org", title: "Executive Director", role: "director", dept: "d-exe",
      status: "active", createdBy: "u-001", createdAt: "2026-08-05T10:12:00", lastActive: "2026-12-16T13:40:00", phone: "(312) 555-0144", overrides: {} },
    { id: "u-003", first: "Dana", last: "Whitfield", email: "dana.whitfield@harborview-demo.org", title: "Chief Operating Officer", role: "coo", dept: "d-ops",
      status: "active", createdBy: "u-002", createdAt: "2026-08-07T11:30:00", lastActive: "2026-12-16T11:05:00", phone: "(312) 555-0178",
      overrides: { "hr-core.audit-log.view": { type: "grant", by: "u-002", at: "2026-11-02T16:20:00", reason: "Quarterly operational access review." } } },
    { id: "u-004", first: "Robert", last: "Chen", email: "robert.chen@harborview-demo.org", title: "Finance Controller", role: "finance", dept: "d-fin",
      status: "active", createdBy: "u-002", createdAt: "2026-08-07T11:45:00", lastActive: "2026-12-16T15:02:00", phone: "(312) 555-0122", overrides: {} },
    { id: "u-005", first: "Lena", last: "Park", email: "lena.park@harborview-demo.org", title: "HR Manager", role: "hr", dept: "d-hr",
      status: "active", createdBy: "u-002", createdAt: "2026-08-08T09:20:00", lastActive: "2026-12-16T15:18:00", phone: "(312) 555-0190",
      overrides: { "hr-core.department.edit": { type: "grant", by: "u-002", at: "2026-10-14T10:00:00", reason: "Maintains department records during restructure." } } },
    { id: "u-006", first: "Aisha", last: "Okafor", email: "aisha.okafor@harborview-demo.org", title: "Budget Analyst", role: "finance", dept: "d-fin",
      status: "invited", createdBy: "u-002", createdAt: "2026-12-14T15:10:00", lastActive: null, phone: "", overrides: {
        "hr-req.finance-verification.approve": { type: "revoke", by: "u-002", at: "2026-12-14T15:10:00", reason: "Prepares verifications; Controller records the result." } },
      invite: { token: "INV-7Q2K-OKAFOR", sentAt: "2026-12-14T15:10:00", expiresAt: "2026-12-21T15:10:00" } },
    { id: "u-007", first: "Tomás", last: "Alvarez", email: "tomas.alvarez@harborview-demo.org", title: "HR Coordinator", role: "delegate", dept: "d-hr",
      status: "active", createdBy: "u-005", createdAt: "2026-10-01T13:00:00", lastActive: "2026-12-16T10:41:00", phone: "(312) 555-0163",
      overrides: { "hr-recruit.interview.create": { type: "grant", by: "u-005", at: "2026-10-01T13:00:00", reason: "Schedules interviews for assigned requisitions." },
                   "hr-recruit.interview.edit": { type: "grant", by: "u-005", at: "2026-10-01T13:00:00", reason: "Reschedules interviews." },
                   "hr-recruit.candidate.edit": { type: "grant", by: "u-005", at: "2026-10-01T13:00:00", reason: "Updates screening notes." } },
      delegation: { actingFor: "u-005", scope: "Candidates and interviews for the Case Manager II and Payroll Specialist jobs", expiresAt: "2027-01-31" } },
    { id: "u-008", first: "Grace", last: "Kim", email: "grace.kim@harborview-demo.org", title: "Payroll Assistant", role: "delegate", dept: "d-fin",
      status: "active", createdBy: "u-004", createdAt: "2026-11-03T09:30:00", lastActive: "2026-12-15T16:22:00", phone: "(312) 555-0137",
      overrides: { "hr-req.finance-verification.view": { type: "grant", by: "u-004", at: "2026-11-03T09:30:00", reason: "Prepares budget evidence packs." },
                   "hr-recruit.candidate.view": { type: "revoke", by: "u-004", at: "2026-11-03T09:30:00", reason: "Not needed for finance tasks." },
                   "hr-recruit.interview.view": { type: "revoke", by: "u-004", at: "2026-11-03T09:30:00", reason: "Not needed for finance tasks." } },
      delegation: { actingFor: "u-004", scope: "Evidence preparation for pending Finance verifications", expiresAt: "2027-02-01" } },
    { id: "u-009", first: "Samuel", last: "Osei-Bonsu", email: "samuel.oseibonsu@harborview-demo.org", title: "Operations Analyst", role: "delegate", dept: "d-ops",
      status: "invited", createdBy: "u-003", createdAt: "2026-12-15T10:05:00", lastActive: null, phone: "", overrides: {},
      delegation: { actingFor: "u-003", scope: "Read-only review of approval queue", expiresAt: "2027-03-15" },
      invite: { token: "INV-3M8P-OSEI", sentAt: "2026-12-15T10:05:00", expiresAt: "2026-12-22T10:05:00" } },
    { id: "u-010", first: "Catherine", last: "Montgomery-Reyes", email: "catherine.montgomery-reyes@harborview-demo.org", title: "Senior Recruiter", role: "hr", dept: "d-hr",
      status: "active", createdBy: "u-002", createdAt: "2026-09-12T10:00:00", lastActive: "2026-12-16T09:12:00", phone: "(312) 555-0115",
      overrides: { "hr-recruit.offer.create": { type: "revoke", by: "u-002", at: "2026-09-12T10:00:00", reason: "Offers prepared by HR Manager only." },
                   "hr-core.user.create": { type: "revoke", by: "u-002", at: "2026-09-12T10:00:00", reason: "Recruiters do not create accounts." },
                   "hr-core.report.export": { type: "revoke", by: "u-002", at: "2026-09-12T10:00:00", reason: "Data export restricted." } } },
    { id: "u-011", first: "Evelyn", last: "Hart", email: "evelyn.hart@harborview-demo.org", title: "Interim Director (former)", role: "director", dept: "d-exe",
      status: "deactivated", createdBy: "u-001", createdAt: "2026-08-04T09:30:00", lastActive: "2026-09-30T17:00:00", phone: "", overrides: {} },
    { id: "u-012", first: "Jordan", last: "Blake", email: "jordan.blake@harborview-demo.org", title: "Facilities Coordinator", role: "delegate", dept: "d-ops",
      status: "suspended", createdBy: "u-003", createdAt: "2026-09-20T09:00:00", lastActive: "2026-11-18T12:30:00", phone: "", overrides: {},
      delegation: { actingFor: "u-003", scope: "Approval queue read-only (paused)", expiresAt: "2026-12-31" } }
  ];

  /* ---- Budget lines (Finance) — sample FY2026 figures ---- */
  const BUDGETS = [
    { code: "PRG-5210-GR26", name: "Community Services Block Grant — program staff", fund: "State grant — Community Services Block", dept: "d-prg", allocated: 420000, committed: 318000, restricted: true, endsAt: "2027-06-30" },
    { code: "PRG-5300-FD26", name: "Family Support — case management", fund: "Federal grant — Family Support", dept: "d-prg", allocated: 600000, committed: 340000, restricted: true, endsAt: "2027-09-30" },
    { code: "FIN-3100-OP26", name: "Finance operations — salaries", fund: "Operating budget", dept: "d-fin", allocated: 1250000, committed: 1080000, restricted: false, endsAt: "2026-12-31" },
    { code: "OPS-2100-OP26", name: "Operations — salaries", fund: "Operating budget", dept: "d-ops", allocated: 900000, committed: 760000, restricted: false, endsAt: "2026-12-31" },
    { code: "OPS-2440-CP26", name: "Capital projects reserve", fund: "Capital projects reserve", dept: "d-ops", allocated: 150000, committed: 40000, restricted: true, endsAt: "2027-12-31" },
    { code: "HRM-4100-OP26", name: "Human Resources — salaries", fund: "Operating budget", dept: "d-hr", allocated: 300000, committed: 255000, restricted: false, endsAt: "2026-12-31" },
    { code: "EXE-1100-OP26", name: "Executive Office — salaries", fund: "Operating budget", dept: "d-exe", allocated: 520000, committed: 498000, restricted: false, endsAt: "2026-12-31" }
  ];
  const FUNDING_SOURCES = ["Operating budget", "State grant — Community Services Block", "Federal grant — Family Support", "Capital projects reserve"];

  /* ---- Position requests (PAF) — same IDs everywhere (HR, Finance, Director, COO) ---- */
  const pass = (note) => ({ result: "verified", note: note || "" });
  const fail = (note) => ({ result: "not_verified", note });
  const POSITION_REQUESTS = [
    { id: "PAF-2026-015", title: "Accounts Payable Clerk", dept: "d-fin", requestedBy: "u-005", headcount: 1, type: "Replacement", employment: "Full-time, non-exempt", location: "Chicago, IL", targetStart: "2027-02-01",
      salaryMin: 42000, salaryMax: 46000, fundingSource: "Operating budget", budgetCode: "FIN-3100-OP26", wageFloor: 50440,
      justification: "Replaces an AP clerk who left in November. Invoice backlog is now 9 business days; vendors have raised late-payment concerns.",
      stage: "finance", createdAt: "2026-12-13T16:00:00", submittedAt: "2026-12-14T09:10:00",
      history: [ { at: "2026-12-13T16:00:00", actor: "u-005", action: "created" }, { at: "2026-12-14T09:10:00", actor: "u-005", action: "submitted" } ] },
    { id: "PAF-2026-014", title: "Program Coordinator", dept: "d-prg", requestedBy: "u-005", headcount: 1, type: "New position", employment: "Full-time, exempt", location: "Naperville, IL", targetStart: "2027-02-15",
      salaryMin: 52000, salaryMax: 58000, fundingSource: "State grant — Community Services Block", budgetCode: "PRG-5210-GR26", wageFloor: 50440,
      justification: "The grant renewal adds two new service sites. A coordinator is needed to schedule outreach, track grant deliverables and report monthly to the state.",
      stage: "finance", createdAt: "2026-12-10T15:30:00", submittedAt: "2026-12-11T10:20:00",
      history: [ { at: "2026-12-10T15:30:00", actor: "u-005", action: "created" }, { at: "2026-12-11T10:20:00", actor: "u-005", action: "submitted" } ],
      finance: { draft: true, by: "u-004", at: "2026-12-16T15:02:00", checks: { funding: pass("Grant award letter GR-26-114 on file."), budget: { result: "", note: "" }, wage: { result: "", note: "" } } } },
    { id: "PAF-2026-013", title: "Data Analyst", dept: "d-ops", requestedBy: "u-005", headcount: 1, type: "New position", employment: "Full-time, exempt", location: "Chicago, IL", targetStart: "2027-01-19",
      salaryMin: 70000, salaryMax: 78000, fundingSource: "Operating budget", budgetCode: "OPS-2100-OP26", wageFloor: 50440,
      justification: "Operations reporting is assembled manually from four systems. An analyst would own the monthly KPI pack and the grant outcome reports.",
      stage: "director", createdAt: "2026-12-04T11:00:00", submittedAt: "2026-12-05T09:30:00",
      history: [ { at: "2026-12-04T11:00:00", actor: "u-005", action: "created" }, { at: "2026-12-05T09:30:00", actor: "u-005", action: "submitted" },
        { at: "2026-12-08T13:30:00", actor: "u-004", action: "verified", stage: "finance", note: "Verified against operating budget." } ],
      finance: { by: "u-004", at: "2026-12-08T13:30:00", checks: { funding: pass("Operating budget line confirmed."), budget: pass("OPS-2100-OP26 has $140,000 available."), wage: pass() } } },
    { id: "PAF-2026-012", title: "Payroll Specialist", dept: "d-fin", requestedBy: "u-005", headcount: 1, type: "Replacement", employment: "Full-time, exempt", location: "Chicago, IL", targetStart: "2027-01-12",
      salaryMin: 61000, salaryMax: 67000, fundingSource: "Operating budget", budgetCode: "FIN-3100-OP26", wageFloor: 50440,
      justification: "Replaces the payroll specialist retiring in January. Role is needed for the Paycom go-live and year-end W-2 processing.",
      stage: "coo", createdAt: "2026-12-01T10:00:00", submittedAt: "2026-12-02T14:05:00",
      history: [ { at: "2026-12-01T10:00:00", actor: "u-005", action: "created" }, { at: "2026-12-02T14:05:00", actor: "u-005", action: "submitted" },
        { at: "2026-12-09T16:45:00", actor: "u-004", action: "verified", stage: "finance", note: "Funding, budget code and wage floor verified." },
        { at: "2026-12-10T11:00:00", actor: "u-002", action: "approved", stage: "director", note: "Critical for payroll continuity." } ],
      finance: { by: "u-004", at: "2026-12-09T16:45:00", checks: { funding: pass(), budget: pass("FIN-3100-OP26 has $170,000 available."), wage: pass() } } },
    { id: "PAF-2026-011", title: "Facilities Technician", dept: "d-ops", requestedBy: "u-005", headcount: 2, type: "New position", employment: "Full-time, non-exempt", location: "Chicago, IL", targetStart: "2027-01-05",
      salaryMin: 44000, salaryMax: 48500, fundingSource: "Capital projects reserve", budgetCode: "OPS-2440-CP26", wageFloor: 50440,
      justification: "Two technicians to support the building renovation and ongoing preventive maintenance.",
      stage: "returned", createdAt: "2026-11-26T14:00:00", submittedAt: "2026-11-27T09:40:00",
      history: [ { at: "2026-11-26T14:00:00", actor: "u-005", action: "created" }, { at: "2026-11-27T09:40:00", actor: "u-005", action: "submitted" },
        { at: "2026-12-04T11:12:00", actor: "u-004", action: "returned", stage: "finance", reason: "Salary minimum $44,000 is below the wage floor ($50,440). Capital reserve also needs board approval for ongoing salaries." } ],
      finance: { by: "u-004", at: "2026-12-04T11:12:00", checks: { funding: fail("Capital reserve is restricted; ongoing salaries need board approval."), budget: pass(), wage: fail("Minimum $44,000 < $50,440.") } } },
    { id: "PAF-2026-009", title: "Case Manager II", dept: "d-prg", requestedBy: "u-005", headcount: 3, type: "New position", employment: "Full-time, exempt", location: "Naperville, IL", targetStart: "2026-12-07",
      salaryMin: 56000, salaryMax: 63000, fundingSource: "Federal grant — Family Support", budgetCode: "PRG-5300-FD26", wageFloor: 50440,
      justification: "Federal award requires a 1:25 caseworker ratio by Q1. Current ratio is 1:38.",
      stage: "approved", recruiting: true, createdAt: "2026-11-03T09:00:00", submittedAt: "2026-11-04T11:15:00",
      history: [ { at: "2026-11-03T09:00:00", actor: "u-005", action: "created" }, { at: "2026-11-04T11:15:00", actor: "u-005", action: "submitted" },
        { at: "2026-11-06T10:00:00", actor: "u-004", action: "verified", stage: "finance" },
        { at: "2026-11-10T09:30:00", actor: "u-002", action: "approved", stage: "director" },
        { at: "2026-11-12T14:00:00", actor: "u-003", action: "approved", stage: "coo", note: "COO approved Case Manager II (3 positions)." },
        { at: "2026-11-13T08:45:00", actor: "u-005", action: "released", stage: "hr", note: "Released for recruiting." } ],
      finance: { by: "u-004", at: "2026-11-06T10:00:00", checks: { funding: pass("Federal award FS-2026-07."), budget: pass(), wage: pass() } } },
    { id: "PAF-2026-007", title: "Communications Manager", dept: "d-exe", requestedBy: "u-005", headcount: 1, type: "New position", employment: "Full-time, exempt", location: "Chicago, IL", targetStart: "2026-12-01",
      salaryMin: 72000, salaryMax: 80000, fundingSource: "Operating budget", budgetCode: "EXE-1100-OP26", wageFloor: 50440,
      justification: "Centralise newsletters, donor communications and media relations.",
      stage: "rejected", createdAt: "2026-10-15T10:00:00", submittedAt: "2026-10-16T09:00:00",
      history: [ { at: "2026-10-15T10:00:00", actor: "u-005", action: "created" }, { at: "2026-10-16T09:00:00", actor: "u-005", action: "submitted" },
        { at: "2026-10-20T15:00:00", actor: "u-004", action: "verified", stage: "finance", note: "Verified; line will be fully committed." },
        { at: "2026-10-22T10:30:00", actor: "u-002", action: "approved", stage: "director" },
        { at: "2026-10-28T16:10:00", actor: "u-003", action: "rejected", stage: "coo", reason: "Not in the FY26 operating plan. Revisit in FY27 planning." } ],
      finance: { by: "u-004", at: "2026-10-20T15:00:00", checks: { funding: pass(), budget: pass(), wage: pass() } } },
    { id: "PAF-2026-008", title: "Benefits Coordinator", dept: "d-hr", requestedBy: "u-005", headcount: 1, type: "New position", employment: "Full-time, non-exempt", location: "Chicago, IL", targetStart: "2026-12-14",
      salaryMin: 52000, salaryMax: 57000, fundingSource: "Operating budget", budgetCode: "HRM-4100-OP26", wageFloor: 50440, justification: "Open enrollment volume doubled; benefits questions currently handled by the HR Manager.",
      stage: "approved", recruiting: false, createdAt: "2026-11-24T10:00:00", submittedAt: "2026-11-24T10:00:00",
      history: [ { at: "2026-11-24T10:00:00", actor: "u-005", action: "created" }, { at: "2026-11-24T10:00:00", actor: "u-005", action: "submitted" }, { at: "2026-11-26T11:00:00", actor: "u-004", action: "verified", stage: "finance" },
        { at: "2026-12-01T09:00:00", actor: "u-002", action: "approved", stage: "director" }, { at: "2026-12-09T15:00:00", actor: "u-003", action: "approved", stage: "coo" }, { at: "2026-12-14T09:30:00", actor: "u-005", action: "released", stage: "hr" } ],
      finance: { by: "u-004", at: "2026-11-26T11:00:00", checks: { funding: pass(), budget: pass(), wage: pass() } } },
    { id: "PAF-2026-005", title: "Youth Program Specialist", dept: "d-prg", requestedBy: "u-005", headcount: 1, type: "New position", employment: "Full-time, non-exempt", location: "Aurora, IL", targetStart: "2026-10-23",
      salaryMin: 50500, salaryMax: 55000, fundingSource: "State grant — Community Services Block", budgetCode: "PRG-5210-GR26", wageFloor: 50440, justification: "New after-school site opening in Aurora under the CSBG award.",
      stage: "approved", recruiting: true, createdAt: "2026-10-06T10:00:00", submittedAt: "2026-10-06T10:00:00",
      history: [ { at: "2026-10-06T10:00:00", actor: "u-005", action: "created" }, { at: "2026-10-06T10:00:00", actor: "u-005", action: "submitted" }, { at: "2026-10-08T10:00:00", actor: "u-004", action: "verified", stage: "finance" },
        { at: "2026-10-13T10:00:00", actor: "u-002", action: "approved", stage: "director" }, { at: "2026-10-20T10:00:00", actor: "u-003", action: "approved", stage: "coo" }, { at: "2026-10-23T10:00:00", actor: "u-005", action: "released", stage: "hr" } ],
      finance: { by: "u-004", at: "2026-10-08T10:00:00", checks: { funding: pass(), budget: pass(), wage: pass() } } },
    { id: "PAF-2026-004", title: "Operations Coordinator", dept: "d-ops", requestedBy: "u-005", headcount: 1, type: "New position", employment: "Full-time, non-exempt", location: "Chicago, IL", targetStart: "2026-09-11",
      salaryMin: 54000, salaryMax: 60000, fundingSource: "Operating budget", budgetCode: "OPS-2100-OP26", wageFloor: 50440, justification: "Third site added; facilities requests are going unanswered.",
      stage: "approved", recruiting: false, createdAt: "2026-08-25T10:00:00", submittedAt: "2026-08-25T10:00:00",
      history: [ { at: "2026-08-25T10:00:00", actor: "u-005", action: "created" }, { at: "2026-08-25T10:00:00", actor: "u-005", action: "submitted" }, { at: "2026-08-27T10:00:00", actor: "u-004", action: "verified", stage: "finance" },
        { at: "2026-09-01T10:00:00", actor: "u-002", action: "approved", stage: "director" }, { at: "2026-09-08T10:00:00", actor: "u-003", action: "approved", stage: "coo" }, { at: "2026-09-11T10:00:00", actor: "u-005", action: "released", stage: "hr" } ],
      finance: { by: "u-004", at: "2026-08-27T10:00:00", checks: { funding: pass(), budget: pass(), wage: pass() } } },
    { id: "PAF-2026-016", title: "HR Generalist", dept: "d-hr", requestedBy: "u-005", headcount: 1, type: "New position", employment: "Full-time, exempt", location: "Chicago, IL", targetStart: "2027-03-01",
      salaryMin: 58000, salaryMax: 64000, fundingSource: "", budgetCode: "", wageFloor: 50440,
      justification: "", stage: "draft", createdAt: "2026-12-15T17:20:00", submittedAt: null,
      history: [ { at: "2026-12-15T17:20:00", actor: "u-005", action: "created" } ] }
  ];


  /* ---- Recruitment (HR-POST / HR-RECRUIT) — linked to approved PAFs ---- */
  const POSTINGS = [
    { id: "JOB-2026-021", paf: "PAF-2026-009", title: "Case Manager II", dept: "d-prg", location: "Naperville, IL", employment: "Full-time, exempt", openings: 3,
      salaryMin: 56000, salaryMax: 63000, status: "open", createdBy: "u-005", createdAt: "2026-11-14T10:00:00", publishedAt: "2026-11-16T09:00:00", closesAt: "2027-01-15",
      channels: { careers: true, indeed: true }, views: 1864,
      summary: "Provide intensive case management to families enrolled in the Family Support program, coordinating housing, benefits and child-care services.",
      requirements: ["Bachelor's degree in social work, psychology or related field", "2+ years of case management experience", "Valid driver's licence and reliable transport", "Bilingual English/Spanish preferred"],
      benefits: "Medical, dental and vision · 403(b) with 4% match · 20 days PTO · mileage reimbursement" },
    { id: "JOB-2026-018", paf: "PAF-2026-005", title: "Youth Program Specialist", dept: "d-prg", location: "Aurora, IL", employment: "Full-time, non-exempt", openings: 1,
      salaryMin: 50500, salaryMax: 55000, status: "open", createdBy: "u-005", createdAt: "2026-10-24T11:00:00", publishedAt: "2026-10-27T09:00:00", closesAt: "2026-12-20",
      channels: { careers: true, indeed: false }, views: 942,
      summary: "Plan and deliver after-school and summer programming for youth aged 12–18 at the Aurora community centre.",
      requirements: ["Associate degree or 2 years of youth-work experience", "Experience planning group activities", "Pass background check and child-abuse clearance", "Evening availability (until 8 pm)"],
      benefits: "Medical, dental and vision · 403(b) with 4% match · 15 days PTO" },
    { id: "JOB-2026-012", paf: "PAF-2026-004", title: "Operations Coordinator", dept: "d-ops", location: "Chicago, IL", employment: "Full-time, non-exempt", openings: 1,
      salaryMin: 54000, salaryMax: 60000, status: "filled", createdBy: "u-005", createdAt: "2026-09-12T10:00:00", publishedAt: "2026-09-15T09:00:00", closesAt: "2026-10-31", closedAt: "2026-11-05T12:00:00",
      channels: { careers: true, indeed: true }, views: 1210,
      summary: "Coordinate facilities, vendor schedules and supply ordering across three sites.",
      requirements: ["2+ years in office or facilities coordination", "Purchase-order and vendor experience", "Proficient with spreadsheets"],
      benefits: "Medical, dental and vision · 403(b) with 4% match · 15 days PTO" }
  ];
  const cand = (id, first, last, job, stage, source, appliedAt, current, years, education, highlights, extra) =>
    Object.assign({ id, first, last, job, stage, source, appliedAt, email: (first + "." + last).toLowerCase().replace(/[^a-z.]/g, "") + "@example.com",
      phone: "(555) 01" + id.slice(-2), current, years, education, highlights, screening: null, assignedTo: null,
      history: [{ at: appliedAt, actor: "system", action: "applied", note: "Applied via " + source }] }, extra || {});
  const scr = (score, criteria, notes, at, decision) => ({ score, criteria, notes, by: "u-005", at, decision });
  const CANDIDATES = [
    cand("CAND-1179", "Hannah", "Okoro", "JOB-2026-021", "hired", "Careers website", "2026-11-17T08:12:00", "Family Advocate, Lakeview Family Services", 4, "BSW, Northern Illinois University",
      ["Carried a caseload of 30 families", "Spanish (conversational)", "Trauma-informed care certificate"], { screening: scr(5, [true, true, true, false], "Strong match. Ready for panel.", "2026-11-18T10:00:00", "advance") }),
    cand("CAND-1187", "Luis", "Ferrer", "JOB-2026-021", "interview", "Indeed", "2026-11-20T19:40:00", "Case Worker, DuPage County", 3, "BA Psychology, DePaul University",
      ["Bilingual English/Spanish", "Housing-assistance specialist", "Supervised two interns"], { assignedTo: "u-007", screening: scr(4, [true, true, true, true], "Bilingual; strong housing background.", "2026-11-22T09:30:00", "advance") }),
    cand("CAND-1188", "Priyanka", "Shah", "JOB-2026-021", "interview", "Referral", "2026-11-24T12:05:00", "Program Associate, Heartland Alliance", 2, "MSW, Loyola University Chicago",
      ["MSW (2025)", "Benefits enrollment experience", "Referred by Mei Tanaka"], { assignedTo: "u-007", screening: scr(4, [true, true, true, false], "MSW; slightly less field time.", "2026-11-25T11:00:00", "advance") }),
    cand("CAND-1192", "Derek", "Müller", "JOB-2026-021", "screening", "Indeed", "2026-12-08T07:55:00", "Residential Counselor, Hope House", 1, "BA Sociology, UIC",
      ["Crisis de-escalation training", "Night-shift experience"], { screening: scr(3, [true, false, true, false], "Only 1 year of case management. Hold for now.", "2026-12-10T15:20:00", "hold") }),
    cand("CAND-1195", "Ana Lucía", "Torres", "JOB-2026-021", "applied", "Careers website", "2026-12-15T21:10:00", "Case Manager, Catholic Charities", 5, "BSW, Aurora University",
      ["Bilingual English/Spanish", "5 years of case management", "Medicaid navigator"]),
    cand("CAND-1196", "Kwame", "Mensah", "JOB-2026-021", "applied", "Indeed", "2026-12-16T06:45:00", "Youth Mentor, Big Brothers Big Sisters", 2, "BA Human Services, Governors State",
      ["Mentored 12 youth", "No driver's licence listed"]),
    cand("CAND-1197", "Sofia", "Romano", "JOB-2026-021", "applied", "Referral", "2026-12-14T13:30:00", "Intake Specialist, Metropolitan Family Services", 3, "BA Social Work, Lewis University",
      ["Intake and assessment", "Referral from board member"]),
    cand("CAND-1183", "Brian", "Cole", "JOB-2026-021", "rejected", "Indeed", "2026-11-19T10:00:00", "Retail Store Manager", 0, "BA Business, Illinois State",
      ["Team leadership", "No social-services experience"], { screening: scr(1, [true, false, true, false], "No case management experience.", "2026-11-20T09:00:00", "reject"), rejectReason: "Does not meet the 2-year case management requirement." }),
    cand("CAND-1185", "Rachel", "Nguyen", "JOB-2026-021", "withdrawn", "Careers website", "2026-11-18T16:20:00", "Case Manager, Thresholds", 4, "MSW, University of Chicago",
      ["Mental-health caseload"], { screening: scr(4, [true, true, true, false], "Good fit.", "2026-11-19T10:00:00", "advance"), rejectReason: "Accepted another offer." }),
    cand("CAND-1191", "Jasmine", "Ortiz", "JOB-2026-018", "offer", "Careers website", "2026-10-29T18:00:00", "Recreation Leader, Aurora Park District", 3, "AA Recreation Management, Waubonsee CC",
      ["Ran a 60-youth summer camp", "CPR/First-aid certified", "Spanish (fluent)"], { screening: scr(5, [true, true, true, true], "Excellent.", "2026-10-31T10:00:00", "advance") }),
    cand("CAND-1190", "Tyler", "Brooks", "JOB-2026-018", "interview", "Indeed", "2026-10-30T09:10:00", "After-school Aide, Indian Prairie SD", 2, "Some college",
      ["After-school program aide", "Coaches youth basketball"], { assignedTo: "u-007", screening: scr(3, [true, true, true, false], "Limited evening availability?", "2026-11-02T10:00:00", "advance") }),
    cand("CAND-1193", "Monique", "Davis", "JOB-2026-018", "screening", "Careers website", "2026-12-12T11:25:00", "Program Assistant, YMCA Fox Valley", 2, "BA Communications, NIU",
      ["Program logistics", "Volunteer coordination"]),
    cand("CAND-1189", "Kevin", "O'Brien", "JOB-2026-018", "rejected", "Indeed", "2026-10-28T08:00:00", "Substitute Teacher", 1, "BA Education, Elmhurst University",
      ["Classroom management"], { screening: scr(3, [true, true, true, true], "", "2026-10-31T10:00:00", "advance"), rejectReason: "Panel: limited program-planning experience." }),
    cand("CAND-1172", "Jamal", "Rivers", "JOB-2026-012", "hired", "Indeed", "2026-09-18T10:00:00", "Office Coordinator, Sterling Bay", 4, "BA Business Administration, Columbia College",
      ["Vendor management for 3 sites", "Advanced Excel"], { screening: scr(5, [true, true, true], "Strong.", "2026-09-20T10:00:00", "advance") }),
    cand("CAND-1170", "Erin", "Walsh", "JOB-2026-012", "rejected", "Careers website", "2026-09-16T12:00:00", "Receptionist", 1, "AA General Studies",
      ["Front-desk experience"], { screening: scr(2, [false, false, true], "", "2026-09-20T10:00:00", "reject"), rejectReason: "Below required coordination experience." })
  ];
  CANDIDATES.forEach(c => { if (c.screening) c.history.push({ at: c.screening.at, actor: "u-005", action: "screened", note: "Score " + c.screening.score + "/5 · " + c.screening.decision }); });
  const fb = (by, r, rec, strengths, concerns, at) => ({ by, ratings: r, rec, strengths, concerns, at });
  const INTERVIEWS = [
    { id: "INT-306", cand: "CAND-1187", round: 2, type: "Panel interview", at: "2026-12-17T10:00:00", mins: 60, mode: "Video", panel: ["u-005", "u-007"], status: "scheduled", createdBy: "u-007", feedback: [] },
    { id: "INT-305", cand: "CAND-1188", round: 2, type: "Panel interview", at: "2026-12-18T13:00:00", mins: 60, mode: "On-site · Naperville office", panel: ["u-005", "u-007"], status: "scheduled", createdBy: "u-005", feedback: [] },
    { id: "INT-302", cand: "CAND-1187", round: 1, type: "Phone screen", at: "2026-12-08T10:00:00", mins: 30, mode: "Phone", panel: ["u-005"], status: "completed", createdBy: "u-005",
      feedback: [fb("u-005", [4, 4, 3, 4], "strong_yes", "Clear examples of housing placements; warm with families.", "None significant.", "2026-12-08T11:00:00")] },
    { id: "INT-301", cand: "CAND-1188", round: 1, type: "Phone screen", at: "2026-12-10T14:00:00", mins: 30, mode: "Phone", panel: ["u-005"], status: "completed", createdBy: "u-005",
      feedback: [fb("u-005", [3, 4, 3, 4], "yes", "Strong clinical framing from the MSW.", "Less field experience with home visits.", "2026-12-10T15:00:00")] },
    { id: "INT-298", cand: "CAND-1190", round: 1, type: "Panel interview", at: "2026-12-09T16:00:00", mins: 45, mode: "On-site · Aurora centre", panel: ["u-005", "u-007"], status: "completed", createdBy: "u-005",
      feedback: [fb("u-005", [3, 3, 2, 3], "yes", "Good rapport with teens.", "Couldn't confirm evening availability.", "2026-12-09T17:30:00")] },
    { id: "INT-295", cand: "CAND-1191", round: 2, type: "Final interview", at: "2026-12-04T11:00:00", mins: 60, mode: "On-site · Aurora centre", panel: ["u-005", "u-007"], status: "completed", createdBy: "u-005",
      feedback: [fb("u-005", [4, 4, 4, 4], "strong_yes", "Designed a full program plan on the spot.", "None.", "2026-12-04T12:30:00"), fb("u-007", [4, 3, 4, 4], "strong_yes", "Great with the youth panel.", "Salary expectation near top of range.", "2026-12-04T13:00:00")] },
    { id: "INT-290", cand: "CAND-1189", round: 1, type: "Panel interview", at: "2026-11-12T15:00:00", mins: 45, mode: "Video", panel: ["u-005"], status: "completed", createdBy: "u-005",
      feedback: [fb("u-005", [2, 3, 2, 3], "no", "Polite, organised.", "Little programme-design experience.", "2026-11-12T16:00:00")] },
    { id: "INT-288", cand: "CAND-1179", round: 2, type: "Final interview", at: "2026-11-26T10:00:00", mins: 60, mode: "On-site · Naperville office", panel: ["u-005"], status: "completed", createdBy: "u-005",
      feedback: [fb("u-005", [4, 4, 4, 4], "strong_yes", "Outstanding case examples.", "None.", "2026-11-26T11:15:00")] }
  ];
  const OFFERS = [
    { id: "OFF-0041", cand: "CAND-1191", job: "JOB-2026-018", salary: 54500, start: "2027-01-11", employment: "Full-time, non-exempt", status: "pending", createdBy: "u-005", createdAt: "2026-12-11T10:00:00",
      note: "Candidate asked for top of range; settled at $54,500.", history: [{ at: "2026-12-11T10:00:00", actor: "u-005", action: "created" }, { at: "2026-12-11T10:05:00", actor: "u-005", action: "submitted", note: "Sent for hire authorization" }] },
    { id: "OFF-0040", cand: "CAND-1179", job: "JOB-2026-021", salary: 58000, start: "2027-01-04", employment: "Full-time, exempt", status: "accepted", createdBy: "u-005", createdAt: "2026-11-30T09:00:00", expiresAt: "2026-12-10",
      history: [{ at: "2026-11-30T09:00:00", actor: "u-005", action: "created" }, { at: "2026-11-30T09:05:00", actor: "u-005", action: "submitted" }, { at: "2026-12-02T14:00:00", actor: "u-003", action: "authorized" },
        { at: "2026-12-03T09:00:00", actor: "u-005", action: "sent" }, { at: "2026-12-05T16:30:00", actor: "u-005", action: "accepted", note: "Signed offer received." }] },
    { id: "OFF-0036", cand: "CAND-1172", job: "JOB-2026-012", salary: 56000, start: "2026-12-07", employment: "Full-time, non-exempt", status: "accepted", createdBy: "u-005", createdAt: "2026-10-27T09:00:00", expiresAt: "2026-11-06",
      history: [{ at: "2026-10-27T09:00:00", actor: "u-005", action: "created" }, { at: "2026-10-27T09:10:00", actor: "u-005", action: "submitted" }, { at: "2026-10-29T10:00:00", actor: "u-003", action: "authorized" },
        { at: "2026-10-29T15:00:00", actor: "u-005", action: "sent" }, { at: "2026-11-03T11:00:00", actor: "u-005", action: "accepted" }] }
  ];

  /* ---- Onboarding of new hires (ONBOARD) — reading of Q-011 assumed: A-21 ---- */
  const WEEK1 = [
    [1, "Welcome and orientation session", "HR"], [1, "I-9 identity and work-authorization check", "HR"], [1, "Workstation, email and system accounts ready", "IT"], [1, "Meet the team and site tour", "Manager"],
    [2, "Handbook and policy acknowledgement", "New hire"], [2, "Benefits enrollment walkthrough", "HR"], [3, "Shadow a senior colleague", "Manager"], [3, "Required compliance training", "New hire"],
    [4, "Systems and case-file training", "Manager"], [5, "End-of-week check-in", "Manager"], [5, "First-week feedback survey", "New hire"]];
  const PHASES13 = [[1, 2, "Orientation", "Policies, systems, team relationships"], [3, 4, "Shadowing", "Observe core work; small supervised tasks"], [5, 8, "Supported ownership", "Own part of the workload with weekly coaching"], [9, 13, "Full ownership", "Full workload; agree goals for the next quarter"]];
  const plan13 = (doneTo) => Array.from({ length: 13 }, (_, i) => { const w = i + 1, ph = PHASES13.find(p => w >= p[0] && w <= p[1]); return { week: w, phase: ph[2], focus: ph[3], status: w < doneTo ? "done" : w === doneTo ? "current" : "upcoming", note: "" }; });
  const week1 = (doneCount) => WEEK1.map((x, i) => ({ id: "w" + i, day: x[0], label: x[1], owner: x[2], done: i < doneCount }));
  const ONBOARDING = [
    { id: "ONB-008", cand: "CAND-1179", first: "Hannah", last: "Okoro", title: "Case Manager II", dept: "d-prg", start: "2027-01-04", manager: "Angela Brooks (Program Director)", buddy: "Mei Tanaka", owner: "u-005",
      week1: week1(0), plan: plan13(0), reviews: [{ day: 30, due: "2027-02-03", status: "upcoming" }, { day: 60, due: "2027-03-05", status: "upcoming" }, { day: 90, due: "2027-04-04", status: "upcoming" }],
      paycom: { status: "not_started", items: { identity: false, tax: false, deposit: false, codes: false } } },
    { id: "ONB-007", cand: "CAND-1172", first: "Jamal", last: "Rivers", title: "Operations Coordinator", dept: "d-ops", start: "2026-12-07", manager: "Victor Hale (Operations Manager)", buddy: "Sarah Lin", owner: "u-005",
      week1: week1(9), plan: plan13(2), reviews: [{ day: 30, due: "2027-01-06", status: "upcoming" }, { day: 60, due: "2027-02-05", status: "upcoming" }, { day: 90, due: "2027-03-07", status: "upcoming" }],
      paycom: { status: "handed_off", at: "2026-12-04T10:00:00", by: "u-005", method: "Manual entry (backup)", items: { identity: true, tax: true, deposit: true, codes: true } } },
    { id: "ONB-006", cand: null, first: "Mei", last: "Tanaka", title: "Case Manager II", dept: "d-prg", start: "2026-09-14", manager: "Angela Brooks (Program Director)", buddy: "Carla Diaz", owner: "u-005",
      week1: week1(11), plan: plan13(14), reviews: [
        { day: 30, due: "2026-10-14", status: "completed", by: "u-005", at: "2026-10-14T15:00:00", rating: "meets", goals: "Caseload of 12 families; documentation on time.", notes: "Settling in well." },
        { day: 60, due: "2026-11-13", status: "completed", by: "u-005", at: "2026-11-13T14:00:00", rating: "exceeds", goals: "Caseload of 22; led one team huddle.", notes: "Ahead of plan." },
        { day: 90, due: "2026-12-13", status: "upcoming" }],
      paycom: { status: "handed_off", at: "2026-09-10T10:00:00", by: "u-005", method: "Manual entry (backup)", items: { identity: true, tax: true, deposit: true, codes: true } } }
  ];


  /* ---- Delegated tasks (Phase 7) — tasks never grant access; links open only if the Delegate holds the permission (A-24) ---- */
  const chk = (labels, doneN) => labels.map((l, i) => ({ id: "c" + i, label: l, done: i < (doneN || 0) }));
  const TASKS = [
    { id: "TSK-2046", assignedTo: "u-007", assignedBy: "u-005", type: "interview", title: "Prepare the panel pack for Luis Ferrer's round 2",
      desc: "Round 2 is tomorrow at 10:00 (video). Pull the feedback form, confirm the video link works and send Lena a one-line summary of round 1.",
      record: { kind: "candidate", id: "CAND-1187" }, due: "2026-12-17", priority: "high", status: "in_progress", createdAt: "2026-12-14T09:00:00",
      checklist: chk(["Confirm video link with the candidate", "Print or share the feedback form", "Summarise round 1 feedback for the panel"], 1), notes: "Video link confirmed by email on Dec 15.", files: [],
      history: [{ at: "2026-12-14T09:00:00", actor: "u-005", action: "assigned" }, { at: "2026-12-15T11:20:00", actor: "u-007", action: "started" }] },
    { id: "TSK-2041", assignedTo: "u-007", assignedBy: "u-005", type: "feedback", title: "Fill in your feedback form for Tyler Brooks (INT-298)",
      desc: "You were on the Dec 9 panel for Youth Program Specialist. Please fill in your feedback form so we can decide on next steps.",
      record: { kind: "interview", id: "INT-298" }, due: "2026-12-11", priority: "high", status: "open", createdAt: "2026-12-09T17:45:00",
      checklist: chk(["Fill in the interview feedback form"]), notes: "", files: [], history: [{ at: "2026-12-09T17:45:00", actor: "u-005", action: "assigned" }] },
    { id: "TSK-2047", assignedTo: "u-007", assignedBy: "u-005", type: "candidate", title: "Reference check notes for Luis Ferrer",
      desc: "Call both references listed on the application and record notes. Use the standard three questions.",
      record: { kind: "candidate", id: "CAND-1187" }, due: "2026-12-18", priority: "normal", status: "returned", createdAt: "2026-12-10T10:00:00",
      checklist: chk(["Reference 1 called", "Reference 2 called", "Notes recorded"], 2), notes: "Reference 1 (DuPage County supervisor): strong on housing placements, reliable.", files: ["Ferrer_reference_1.docx"],
      submission: { at: "2026-12-15T16:00:00", note: "Reference 1 done; reference 2 hasn't returned calls." },
      review: { by: "u-005", at: "2026-12-16T09:10:00", decision: "returned", note: "Please try reference 2 again, or ask Luis for an alternative contact." },
      history: [{ at: "2026-12-10T10:00:00", actor: "u-005", action: "assigned" }, { at: "2026-12-11T09:00:00", actor: "u-007", action: "started" }, { at: "2026-12-15T16:00:00", actor: "u-007", action: "submitted", note: "Reference 1 done; reference 2 hasn't returned calls." }, { at: "2026-12-16T09:10:00", actor: "u-005", action: "returned", note: "Please try reference 2 again, or ask Luis for an alternative contact." }] },
    { id: "TSK-2044", assignedTo: "u-007", assignedBy: "u-005", type: "interview", title: "Schedule round 2 for Priyanka Shah",
      desc: "Book a 60-minute on-site panel with Lena and yourself this week or next.", record: { kind: "candidate", id: "CAND-1188" }, due: "2026-12-16", priority: "normal", status: "submitted", createdAt: "2026-12-11T09:00:00",
      checklist: chk(["Agree a time with the candidate", "Book the interview in the system", "Reserve the Naperville meeting room"], 3), notes: "Booked Dec 18, 1:00 pm. Room B reserved.", files: [],
      submission: { at: "2026-12-15T14:05:00", note: "Booked for Dec 18 at 1:00 pm (INT-305). Room B reserved." },
      history: [{ at: "2026-12-11T09:00:00", actor: "u-005", action: "assigned" }, { at: "2026-12-12T10:00:00", actor: "u-007", action: "started" }, { at: "2026-12-15T14:05:00", actor: "u-007", action: "submitted", note: "Booked for Dec 18 at 1:00 pm (INT-305). Room B reserved." }] },
    { id: "TSK-2038", assignedTo: "u-007", assignedBy: "u-005", type: "candidate", title: "Screening notes for Youth Program applicants",
      desc: "Add screening notes for the two applicants assigned to you.", record: { kind: "candidate", id: "CAND-1190" }, due: "2026-11-04", priority: "normal", status: "accepted", createdAt: "2026-10-30T12:00:00",
      checklist: chk(["Notes for Tyler Brooks"], 1), notes: "Done.", files: [], submission: { at: "2026-11-02T10:30:00", note: "Notes added; flagged evening availability." }, review: { by: "u-005", at: "2026-11-02T15:00:00", decision: "accepted", note: "Thanks — good catch on availability." },
      history: [{ at: "2026-10-30T12:00:00", actor: "u-005", action: "assigned" }, { at: "2026-11-02T10:30:00", actor: "u-007", action: "submitted", note: "Notes added; flagged evening availability." }, { at: "2026-11-02T15:00:00", actor: "u-005", action: "accepted", note: "Thanks — good catch on availability." }] },
    { id: "TSK-3012", assignedTo: "u-008", assignedBy: "u-004", type: "finance", title: "Evidence pack for PAF-2026-014 (Program Coordinator)",
      desc: "Collect the CSBG award letter and the current PRG-5210 commitment report so I can finish verification.", record: { kind: "paf", id: "PAF-2026-014" }, due: "2026-12-17", priority: "high", status: "open", createdAt: "2026-12-15T08:30:00",
      checklist: chk(["Award letter for the CSBG grant", "PRG-5210 commitment report (December)", "Confirm grant end date covers the start date"]), notes: "", files: [], history: [{ at: "2026-12-15T08:30:00", actor: "u-004", action: "assigned" }] },
    { id: "TSK-3009", assignedTo: "u-008", assignedBy: "u-004", type: "finance", title: "Reconcile PRG-5300 commitments with payroll",
      desc: "Compare the committed amount on PRG-5300-FD26 with the November payroll register and note any differences.", record: { kind: "budget", id: "PRG-5300-FD26" }, due: "2026-12-15", priority: "normal", status: "submitted", createdAt: "2026-12-08T09:00:00",
      checklist: chk(["Export November payroll register", "Compare with committed amount", "List differences"], 3), notes: "Difference of $2,140 traced to a mileage reimbursement coded to salaries.", files: ["PRG-5300_reconciliation_Nov.xlsx"],
      submission: { at: "2026-12-12T15:40:00", note: "One difference ($2,140) — mileage coded to salaries. File attached." },
      history: [{ at: "2026-12-08T09:00:00", actor: "u-004", action: "assigned" }, { at: "2026-12-12T15:40:00", actor: "u-008", action: "submitted", note: "One difference ($2,140) — mileage coded to salaries. File attached." }] },
    { id: "TSK-3005", assignedTo: "u-008", assignedBy: "u-004", type: "finance", title: "Evidence pack for PAF-2026-011 (Facilities Technician)",
      desc: "Pull the OPS-2100 availability and the capital-reserve rules.", record: { kind: "paf", id: "PAF-2026-011" }, due: "2026-12-03", priority: "normal", status: "accepted", createdAt: "2026-12-01T09:00:00",
      checklist: chk(["OPS-2100 availability", "Capital reserve policy extract"], 2), notes: "Capital reserve can't fund salaries.", files: ["Capital_reserve_policy.pdf"], submission: { at: "2026-12-02T11:00:00", note: "Capital reserve can't fund salaries (policy §4.2 attached)." }, review: { by: "u-004", at: "2026-12-02T16:00:00", decision: "accepted", note: "Used this to return PAF-2026-011." },
      history: [{ at: "2026-12-01T09:00:00", actor: "u-004", action: "assigned" }, { at: "2026-12-02T11:00:00", actor: "u-008", action: "submitted", note: "Capital reserve can't fund salaries (policy §4.2 attached)." }, { at: "2026-12-02T16:00:00", actor: "u-004", action: "accepted", note: "Used this to return PAF-2026-011." }] }
  ];

  /* ---- Audit trail ---- */
  const AUDIT = [
    { id: "EV-10482", at: "2026-12-16T15:02:00", actor: "u-004", event: "hr-req.finance_verification.started", module: "HR-REQ", target: "PAF-2026-014", detail: "Opened funding verification for Program Coordinator.", ip: "10.20.4.18" },
    { id: "EV-10481", at: "2026-12-16T14:52:00", actor: "u-001", event: "hr-core.auth.signed_in", module: "HR-CORE", target: "u-001", detail: "Signed in (password + MFA).", ip: "10.20.1.5" },
    { id: "EV-10479", at: "2026-12-16T13:40:00", actor: "u-002", event: "hr-core.auth.signed_in", module: "HR-CORE", target: "u-002", detail: "Signed in.", ip: "10.20.2.31" },
    { id: "EV-10476", at: "2026-12-16T10:41:00", actor: "u-007", onBehalfOf: "u-005", event: "hr-recruit.interview.scheduled", module: "HR-RECRUIT", target: "PAF-2026-009", detail: "Scheduled round 2 interview for CAND-1187.", ip: "10.20.6.40" },
    { id: "EV-10470", at: "2026-12-15T10:05:00", actor: "u-003", event: "hr-core.user.invited", module: "HR-CORE", target: "u-009", detail: "Created Delegate account (Operations). Invitation issued.", ip: "10.20.3.12" },
    { id: "EV-10468", at: "2026-12-14T15:10:00", actor: "u-002", event: "hr-core.permission.override_revoked", module: "HR-CORE", target: "u-006", detail: "Revoked Finance verification · Approve.", reason: "Prepares verifications; Controller records the result.", ip: "10.20.2.31" },
    { id: "EV-10467", at: "2026-12-14T15:10:00", actor: "u-002", event: "hr-core.user.invited", module: "HR-CORE", target: "u-006", detail: "Created Finance account. Invitation issued.", ip: "10.20.2.31" },
    { id: "EV-10459", at: "2026-12-14T09:10:00", actor: "u-005", event: "hr-req.position_request.submitted", module: "HR-REQ", target: "PAF-2026-015", detail: "Submitted Accounts Payable Clerk for Finance verification.", ip: "10.20.5.22" },
    { id: "EV-10452", at: "2026-12-10T11:00:00", actor: "u-002", event: "hr-req.leadership_approval.approved", module: "HR-REQ", target: "PAF-2026-012", detail: "Director approved Payroll Specialist.", ip: "10.20.2.31" },
    { id: "EV-10455", at: "2026-12-11T10:20:00", actor: "u-005", event: "hr-req.position_request.submitted", module: "HR-REQ", target: "PAF-2026-014", detail: "Submitted for Finance verification.", ip: "10.20.5.22" },
    { id: "EV-10448", at: "2026-12-09T16:45:00", actor: "u-004", event: "hr-req.finance_verification.verified", module: "HR-REQ", target: "PAF-2026-012", detail: "Funding, budget code and wage floor verified.", ip: "10.20.4.18" },
    { id: "EV-10444", at: "2026-12-08T13:30:00", actor: "u-004", event: "hr-req.finance_verification.verified", module: "HR-REQ", target: "PAF-2026-013", detail: "Verified against operating budget.", ip: "10.20.4.18" },
    { id: "EV-10437", at: "2026-12-04T11:12:00", actor: "u-004", event: "hr-req.finance_verification.returned", module: "HR-REQ", target: "PAF-2026-011", detail: "Returned: offered range below wage floor ($50,440).", reason: "Salary minimum $44,000 is below wage floor.", ip: "10.20.4.18" },
    { id: "EV-10421", at: "2026-11-24T09:05:00", actor: "u-001", event: "hr-core.role_template.updated", module: "HR-CORE", target: "role:delegate", detail: "Removed Candidates · Edit from Delegate template.", reason: "Delegates receive edit rights by assignment only.", ip: "10.20.1.5" },
    { id: "EV-10410", at: "2026-11-18T12:30:00", actor: "u-003", event: "hr-core.user.suspended", module: "HR-CORE", target: "u-012", detail: "Suspended Delegate account.", reason: "Extended leave.", ip: "10.20.3.12" },
    { id: "EV-10398", at: "2026-11-12T14:00:00", actor: "u-003", event: "hr-req.leadership_approval.approved", module: "HR-REQ", target: "PAF-2026-009", detail: "COO approved Case Manager II (3 positions).", ip: "10.20.3.12" },
    { id: "EV-10385", at: "2026-11-03T09:30:00", actor: "u-004", event: "hr-core.user.created", module: "HR-CORE", target: "u-008", detail: "Created Delegate account (Finance).", ip: "10.20.4.18" },
    { id: "EV-10371", at: "2026-11-02T16:20:00", actor: "u-002", event: "hr-core.permission.override_granted", module: "HR-CORE", target: "u-003", detail: "Granted Activity log · View.", reason: "Quarterly operational access review.", ip: "10.20.2.31" },
    { id: "EV-10322", at: "2026-10-14T10:00:00", actor: "u-002", event: "hr-core.permission.override_granted", module: "HR-CORE", target: "u-005", detail: "Granted Departments · Edit.", reason: "Maintains department records during restructure.", ip: "10.20.2.31" },
    { id: "EV-10288", at: "2026-10-01T13:00:00", actor: "u-005", event: "hr-core.user.created", module: "HR-CORE", target: "u-007", detail: "Created Delegate account (Human Resources).", ip: "10.20.5.22" },
    { id: "EV-10240", at: "2026-09-30T17:05:00", actor: "u-001", event: "hr-core.user.deactivated", module: "HR-CORE", target: "u-011", detail: "Deactivated Interim Director account.", reason: "Interim term ended.", ip: "10.20.1.5" },
    { id: "EV-10197", at: "2026-09-12T10:00:00", actor: "u-002", event: "hr-core.user.created", module: "HR-CORE", target: "u-010", detail: "Created HR Manager account with 3 restrictions.", ip: "10.20.2.31" },
    { id: "EV-10102", at: "2026-08-08T09:20:00", actor: "u-002", event: "hr-core.user.created", module: "HR-CORE", target: "u-005", detail: "Created HR Manager account.", ip: "10.20.2.31" },
    { id: "EV-10096", at: "2026-08-07T11:45:00", actor: "u-002", event: "hr-core.user.created", module: "HR-CORE", target: "u-004", detail: "Created Finance account.", ip: "10.20.2.31" },
    { id: "EV-10095", at: "2026-08-07T11:30:00", actor: "u-002", event: "hr-core.user.created", module: "HR-CORE", target: "u-003", detail: "Created COO account.", ip: "10.20.2.31" },
    { id: "EV-10061", at: "2026-08-05T10:12:00", actor: "u-001", event: "hr-core.user.created", module: "HR-CORE", target: "u-002", detail: "Created Director account.", ip: "10.20.1.5" }
  ];

  /* ---- Notifications (in-app; email channel is PROPOSED) ---- */
  const NOTIFICATIONS = [
    { id: "n-1", to: "u-001", at: "2026-12-15T10:05:00", title: "New Delegate account", body: "Dana Whitfield created Samuel Osei-Bonsu (Delegate, Operations).", link: "#/users/u-009", read: false },
    { id: "n-2", to: "u-001", at: "2026-12-14T15:10:00", title: "Permission override recorded", body: "Marcus Ellison revoked 1 permission for Aisha Okafor.", link: "#/users/u-006/permissions", read: false },
    { id: "n-3", to: "u-001", at: "2026-12-12T08:00:00", title: "Invitation expiring", body: "Aisha Okafor's invitation expires Dec 21.", link: "#/users/u-006", read: true },
    { id: "n-4", to: "u-002", at: "2026-12-08T13:30:00", title: "Approval needed", body: "PAF-2026-013 Data Analyst is awaiting your approval.", link: "#/requests/PAF-2026-013", read: false },
    { id: "n-5", to: "u-003", at: "2026-12-09T16:45:00", title: "Approval needed", body: "PAF-2026-012 Payroll Specialist is awaiting COO approval.", link: "#/requests/PAF-2026-012", read: false },
    { id: "n-6", to: "u-004", at: "2026-12-11T10:20:00", title: "Verification requested", body: "PAF-2026-014 Program Coordinator needs funding verification.", link: "#/finance/verify/PAF-2026-014", read: false },
    { id: "n-8", to: "u-004", at: "2026-12-14T09:10:00", title: "Verification requested", body: "PAF-2026-015 Accounts Payable Clerk needs funding verification.", link: "#/finance/verify/PAF-2026-015", read: false },
    { id: "n-9", to: "u-003", at: "2026-12-08T13:35:00", title: "Coming up", body: "PAF-2026-013 Data Analyst passed Finance; Director decision next.", link: "#/requests/PAF-2026-013", read: true },
    { id: "n-7", to: "u-005", at: "2026-12-04T11:12:00", title: "Request returned", body: "Finance returned PAF-2026-011: salary minimum below wage floor.", link: "#/requests/PAF-2026-011", read: false },
    { id: "n-20", to: "u-005", at: "2026-12-16T09:40:00", title: "Task submitted", body: "Tomás Alvarez submitted TSK-2044 “Screening notes for Youth Program applicants” for review.", link: "#/tasks/TSK-2044", read: false },
    { id: "n-21", to: "u-005", at: "2026-12-16T08:15:00", title: "Offer waiting for authorization", body: "OFF-0041 for Jasmine Ortiz is with the COO and Director.", link: "#/offers/OFF-0041", read: false },
    { id: "n-22", to: "u-005", at: "2026-12-15T16:20:00", title: "Interview feedback missing", body: "INT-298 (Tyler Brooks) still needs Tomás Alvarez's feedback.", link: "#/interviews/INT-298", read: false },
    { id: "n-23", to: "u-005", at: "2026-12-14T11:00:00", title: "Request released for recruiting", body: "PAF-2026-008 Benefits Coordinator is approved. Publish a job posting.", link: "#/postings/new?paf=PAF-2026-008", read: true },
    { id: "n-24", to: "u-005", at: "2026-12-10T10:00:00", title: "90-day review overdue", body: "Mei Lin's 90-day review was due Dec 8.", link: "#/onboarding/ONB-006?tab=reviews", read: true },
    { id: "n-25", to: "u-004", at: "2026-12-16T10:05:00", title: "Task submitted", body: "Grace Kim submitted TSK-3009 “Reconcile PRG-5300 commitments with payroll” for review.", link: "#/tasks/TSK-3009", read: false },
    { id: "n-26", to: "u-004", at: "2026-12-15T09:30:00", title: "Request waiting for verification", body: "PAF-2026-014 was submitted by Lena Park.", link: "#/finance/verify/PAF-2026-014", read: false },
    { id: "n-27", to: "u-007", at: "2026-12-15T16:20:00", title: "Interview feedback is late", body: "Submit your feedback for INT-298 (Tyler Brooks).", link: "#/tasks/TSK-2041", read: false },
    { id: "n-28", to: "u-007", at: "2026-12-10T09:10:00", title: "Task returned", body: "Lena Park: please try reference 2 again, or ask Luis for an alternative contact.", link: "#/tasks/TSK-2047", read: true },
    { id: "n-29", to: "u-008", at: "2026-12-15T09:45:00", title: "New task", body: "Robert Chen: Evidence pack for PAF-2026-014 (due Dec 17)", link: "#/tasks/TSK-3012", read: false },
  ];

  return { LOCALE, TODAY, STATUS, MODULES, ROLES, ROLE_ORDER, ACTIONS, ACTION_LABEL, CATALOG, ALL, TEMPLATES, CREATION,
    CONFIG, ASSUMPTIONS, QUESTIONS, DEPARTMENTS, USERS, POSITION_REQUESTS, BUDGETS, FUNDING_SOURCES, POSTINGS, CANDIDATES, INTERVIEWS, OFFERS, ONBOARDING, WEEK1, TASKS, AUDIT, NOTIFICATIONS,
    TEMPLATE_META: {
      superadmin: { updatedAt: "2026-08-04T09:00:00", updatedBy: "u-001", locked: true },
      director:   { updatedAt: "2026-08-04T09:00:00", updatedBy: "u-001" },
      coo:        { updatedAt: "2026-08-06T12:00:00", updatedBy: "u-001" },
      finance:    { updatedAt: "2026-08-06T12:00:00", updatedBy: "u-001" },
      hr:         { updatedAt: "2026-08-06T12:00:00", updatedBy: "u-001" },
      delegate:   { updatedAt: "2026-11-24T09:05:00", updatedBy: "u-001" }
    }
  };
})();
