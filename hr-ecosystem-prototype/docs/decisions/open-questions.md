# Open questions and design assumptions

Source: `prototype/data/sample-data.js`. Assumptions keep the prototype working and are configurable under **Organization › Assumptions and decisions** (Superadmin).

## Confirmed decisions

| ID | Decision |
|---|---|
| RBAC-C1 | Superadmin creates Director accounts. |
| RBAC-C2 | Director creates authorized subordinate users. |
| RBAC-C3 | Role templates are editable by authorized users. |
| RBAC-C4 | Individual user permissions can be customized. |
| RBAC-C5 | Users cannot grant permissions beyond their own authority. |
| RBAC-C6 | Delegates receive limited, assigned access. |

## Open questions (need client decision)

| ID | Area | Question | Why it matters |
|---|---|---|---|
| Q-001 | HR-CORE-AUTH | Should Superadmin hold business permissions, or platform administration only? | Decides whether Superadmin can see requests, candidates and pay data. |
| Q-002 | HR-CORE-AUTH | Which subordinate roles may a Director create: COO, Finance, HR Manager and Delegate? | Determines the creation hierarchy. |
| Q-003 | HR-CORE-AUTH | Which managers may create Delegates, and within what scope? | Controls how far access can spread. |
| Q-004 | HR-CORE-AUTH | Who may edit role templates? | Template edits change access for every user of that role. |
| Q-005 | HR-REQ-ROUTE | Is Director → COO approval sequential, parallel or threshold-based, and where does Finance sit? | Defines the position request route. |
| Q-006 | HR-CORE | What are the actual reporting lines between COO, Finance and HR Manager? | Creation authority is shown separately from reporting lines until confirmed. |
| Q-007 | HR-CORE-AUTH | Does Delegate access expire, and can a Delegate delegate further? | Limits on temporary access. |
| Q-008 | HR-CORE-AUTH | Confirm the self-protection rule (no self-permission changes, no self-approval). | Separation of duties. |
| Q-009 | HR-CORE-AUDIT | Is a written reason mandatory for every permission change? | Audit quality versus speed. |
| Q-010 | HR-CORE-AUTH | Is data scoped by department, location or cost centre? | Determines which records each manager can see. |
| Q-011 | ONBOARD | Does 'HR Manager onboarding' mean onboarding of new HR Managers, or onboarding of new hires run by HR Managers? | Changes the ONBOARD screens entirely. |
| Q-017 | HR-RECRUIT-OFFER | Who authorizes hires and offers: COO, Director, or depends on salary or department? | Defines the hire authorization step. |
| Q-018 | HR-POST-POLICY | Does a job posting need approval before publishing, and which channels are used? | Careers website and Indeed accounts are unknown. |
| Q-019 | HR-RECRUIT-INT | Should interviewers see each other's feedback before submitting their own? | Blind feedback reduces bias but slows hiring decisions. |
| Q-020 | HR-CORE-AUTH | Do Delegates work from assigned tasks with manager review, or act directly with the manager's permissions? | Decides whether Delegate work needs sign-off. |
| Q-012 | HR-PAY | Is the Paycom handoff API-based, file export, or manual entry? | Determines the hire-to-payroll step. |
| Q-013 | HR-REQ-FIN | What is the wage floor (amount, source, per role or organization-wide), and is it compared with the minimum or the offered salary? | Drives the wage-floor coverage check. |
| Q-014 | HR-REQ-FIN | How should Finance cost a position (fringe rate, partial-year, grant indirect rates)? | Decides whether a budget line can cover the request. |
| Q-015 | HR-REQ-FIN | Can Finance edit a request (e.g. correct a budget code), or only verify, return or reject it? | Separation of duties and audit. |
| Q-016 | HR-REQ-ROUTE | Can a Director or COO return a request for changes, or only approve or reject? | Adds or removes a rework loop. |

## Design assumptions (configurable, pending confirmation)

| ID | Assumption | Setting | Question |
|---|---|---|---|
| A-01 | Superadmin creates Director accounts only; creating other roles is switched off by default. | `superadminCreatesAllRoles` | Q-001 |
| A-02 | COO, Finance and HR Manager may create Delegates inside their own department. | `managersCreateDelegates` | Q-003 |
| A-03 | Delegate access expires after a set period (default 90 days) and cannot be sub-delegated. | `delegateExpiryDays` | Q-007 |
| A-04 | No user can change their own permissions or approve their own request. | `selfProtection` | Q-008 |
| A-05 | A written reason is required for every permission change, rejection or return. | `reasonRequired` | Q-009 |
| A-06 | Director may edit the templates of roles it can create (COO, Finance, HR Manager, Delegate). | `directorEditsSubordinateTemplates` | Q-004 |
| A-07 | Position requests route HR → Finance → Director → COO → HR (release). Order is proposed. | `approvalRoute` | Q-005 |
| A-08 | en-US dates and USD currency. | — | — |
| A-09 | Delegate template contains view-only starter access; everything else is assigned per person. | — | Q-007 |
| A-10 | Users are scoped by creation chain: a manager sees and manages only users they created (directly or indirectly). | — | Q-010 |
| A-16 | Annual cost = maximum salary × headcount × (1 + fringe rate). Fringe rate 28%. | `fringeRate` | Q-014 |
| A-17 | A returned request restarts at Finance verification when resubmitted. | — | Q-005 |
| A-18 | Wage floor is a single annual amount ($50,440, sample) compared with the salary minimum. | `wageFloor` | Q-013 |
| A-19 | Finance verifies, returns or rejects; Finance does not edit the request itself. | — | Q-015 |
| A-20 | Every offer needs hire authorization from a user with offer-approval permission (COO by default; Director may also authorize). The offer creator cannot authorize it. | — | Q-017 |
| A-21 | 'HR Manager onboarding' is read as onboarding of new hires, run by the HR Manager. | — | Q-011 |
| A-22 | Job postings are published by HR without a separate approval step; publishing to the careers site and Indeed is simulated. | — | Q-018 |
| A-24 | Managers assign tasks only to Delegates they created. A task never grants access: a linked record opens only if the Delegate already holds the permission. Delegates see only records linked to their tasks or assigned to them. | — | Q-020 |
| A-23 | Interview feedback is blind: panel members see others' scorecards only after submitting their own. | `blindFeedback` | Q-019 |

Further assumptions tagged in screens: A-11 reset-link lifetime, A-12 invitation lifetime (7 days), A-13 password policy, A-14 soft delete only, A-15 role cannot change in place, RBAC-6 downstream grants flagged (not cascade-revoked) when a grantor loses a permission.
