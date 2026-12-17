/* HR Ecosystem ERD — data model, written once and used by build-erd.js.
   Field: [key, name, explanation, target]  key: "PK" | "FK" | "" ; target = entity key the FK points to.
   Relationship: { p: parent node id, c: child node id, kind: "1:N" | "1:1", label, text, st, q, popt, copt, via }
     st: "std" standard design · "conf" confirmed · "prop" proposed · "pend" pending confirmation
     popt: parent side may be empty (zero or one) · copt: false makes the child side mandatory
     via: "right" | "left" routes a same-column link around the boxes between them. */

const AREAS = {
  A: { name: "User and Account Management", short: "Users and accounts", page: 2, fill: "#DBEAFE", stroke: "#3B6FB6", tint: "#EFF5FF" },
  B: { name: "Roles and Permission Management", short: "Roles and permissions", page: 3, fill: "#EDE7F6", stroke: "#7E57C2", tint: "#F6F2FC" },
  C: { name: "Job Requests and Approval Workflow", short: "Job requests and approvals", page: 4, fill: "#D9F2EF", stroke: "#00897B", tint: "#EEF9F7" },
  D: { name: "Recruitment Management", short: "Recruitment", page: 5, fill: "#E3F4E4", stroke: "#43A047", tint: "#F1FAF1" },
  E: { name: "Employee Onboarding", short: "Onboarding", page: 6, fill: "#FCE4EC", stroke: "#C2185B", tint: "#FDF1F5" },
  F: { name: "Audit and System Operations", short: "Audit and system", page: 7, fill: "#E7ECEF", stroke: "#546E7A", tint: "#F3F6F7" }
};

const E = {};
function ent(key, area, name, meaning, fields, extra) { E[key] = Object.assign({ key, area, name, meaning, fields }, extra || {}); }

/* ---------------- A. Users and accounts ---------------- */
ent("org", "A", "Organization", "The company or group that uses the HR system.", [
  ["PK", "Organization ID", "Unique number for each organization"],
  ["", "Name", "The organization's name"],
  ["", "Currency and time zone", "Local settings, e.g. US dollars"],
  ["", "Status", "Active or closed (never deleted)"]
], { note: ["pend", "One organization or several? (Q-023)"] });

ent("dept", "A", "Department", "A team inside the organization, such as Finance or Human Resources.", [
  ["PK", "Department ID", "Unique number for each department"],
  ["FK", "Organization ID", "Which organization it belongs to", "org"],
  ["", "Name", "e.g. Human Resources"],
  ["", "Code and cost centre", "Short codes used by Finance"],
  ["FK", "Department head", "The person who leads it (can be empty)", "user"],
  ["", "Status", "Active or archived (never deleted)"]
]);

ent("role", "A", "Role", "A type of job in the system. There are six: Superadmin, Director, COO, Finance, HR Manager and Delegate.", [
  ["PK", "Role ID", "Unique number for each role"],
  ["", "Role name", "e.g. Finance"],
  ["", "Description", "What this role is for, in plain words"],
  ["", "Fixed role?", "Yes for Superadmin: it cannot be changed"]
]);

ent("acctStatus", "A", "Account Status", "The list of states an account can be in.", [
  ["PK", "Status ID", "Unique number for each status"],
  ["", "Status name", "Invited, Active, Suspended or Deactivated"],
  ["", "Can sign in?", "Only Active accounts can sign in"]
], { note: ["conf", "Accounts are deactivated, never deleted, so their history is kept."] });

ent("user", "A", "User", "Everyone who can sign in to the HR system.", [
  ["PK", "User ID", "Unique number for each user"],
  ["FK", "Organization ID", "The organization they work for", "org"],
  ["FK", "Department ID", "The department they belong to", "dept"],
  ["FK", "Role ID", "The user's role, e.g. Finance", "role"],
  ["FK", "Account status ID", "Invited, Active, Suspended or Deactivated", "acctStatus"],
  ["FK", "Created by", "Who created this account (empty only for the first Superadmin)", "user"],
  ["", "Full name", "The person's name"],
  ["", "Work email", "Used to sign in. Must be unique."],
  ["", "Job title", "e.g. Chief Operating Officer"],
  ["", "Password (scrambled)", "Kept only as a secure scrambled code, never as readable text"],
  ["", "Created on / last signed in", "Dates kept for the record"]
]);

ent("invite", "A", "User Invitation", "The email invitation sent when a new account is created.", [
  ["PK", "Invitation ID", "Unique number for each invitation"],
  ["FK", "User ID", "The new account being invited", "user"],
  ["FK", "Invited by", "Who sent the invitation", "user"],
  ["", "Invitation code (scrambled)", "The secret code in the email link, kept scrambled"],
  ["", "Sent on / expires on", "When it was sent and when it stops working"],
  ["", "Accepted on", "Empty until the person accepts"]
]);

ent("reporting", "A", "Reporting Relationship", "Who reports to whom. Kept separate from who created the account.", [
  ["PK", "Relationship ID", "Unique number for each reporting line"],
  ["FK", "Employee (User ID)", "The person who reports", "user"],
  ["FK", "Manager (User ID)", "The person they report to", "user"],
  ["", "Start date / end date", "Old reporting lines are kept as history"],
  ["", "Decision status", "Confirmed, Proposed or Pending"]
], { tag: "pend", note: ["pend", "The real reporting lines are not yet confirmed (Q-006)."] });

ent("creationRule", "A", "Account Creation Rule", "Which role is allowed to create accounts for which other role.", [
  ["PK", "Rule ID", "Unique number for each rule"],
  ["FK", "Creating role", "The role that creates the account", "role"],
  ["FK", "Role that can be created", "The kind of account it may create", "role"],
  ["", "Decision status", "Confirmed, Proposed or Pending"],
  ["", "Reference", "Decision or question number, e.g. Q-002"]
], { note: ["conf", "Confirmed: Superadmin creates the Director (RBAC-C1). All other rules are proposed (Q-002, Q-003)."] });

/* ---------------- B. Roles and permissions ---------------- */
ent("template", "B", "Role Template", "The standard set of permissions that everyone with this role starts with.", [
  ["PK", "Template ID", "Unique number for each template"],
  ["FK", "Role ID", "The role it belongs to (one template per role)", "role"],
  ["", "Version number", "Goes up by one with every change"],
  ["", "Last changed on", "Date of the latest change"]
], { note: ["pend", "Does changing a template change existing users too, or only new users? (Q-021)"] });

ent("permission", "B", "Permission", "One thing a person may do in one part of the system, e.g. \"Approve position requests\".", [
  ["PK", "Permission ID", "Unique number for each permission"],
  ["", "System area", "e.g. Position requests, Candidates"],
  ["", "Action", "View, Create, Edit, Delete, Approve, Export or Manage permissions"],
  ["", "Plain description", "Shown on screen, e.g. \"Approve position requests\""],
  ["", "Technical code", "Used by the software only"]
]);

ent("rolePerm", "B", "Role Permission", "Link table: which permissions are in each role template.", [
  ["PK", "Role Permission ID", "Unique number for each link"],
  ["FK", "Template ID", "The role template", "template"],
  ["FK", "Permission ID", "A permission it includes", "permission"]
]);

ent("userPerm", "B", "Individual User Permission", "A change for one person only: a permission added to, or removed from, their role's standard set.", [
  ["PK", "User Permission ID", "Unique number for each change"],
  ["FK", "User ID", "The person it applies to", "user"],
  ["FK", "Permission ID", "The permission added or removed", "permission"],
  ["", "Added or removed", "Which way the change goes"],
  ["FK", "Given by", "Who made the change", "user"],
  ["", "Reason", "Why it was made (required: proposed, Q-009)"],
  ["FK", "Delegation ID", "Filled in only if given for a delegation", "delegation"],
  ["", "Starts on / ends on", "The end date is optional"],
  ["", "Status", "Active, expired, or flagged for review"]
], { note: ["conf", "Nobody can give a permission they do not have themselves (RBAC-C5)."] });

ent("delegation", "B", "Permission Delegation", "When a manager gives a Delegate limited access to help them.", [
  ["PK", "Delegation ID", "Unique number for each delegation"],
  ["FK", "Delegate (User ID)", "The assistant who receives access", "user"],
  ["FK", "Acting for (User ID)", "The manager they work for", "user"],
  ["", "What they can work on", "A plain description of the limits"],
  ["", "Starts on / ends on", "Proposed: ends after 90 days (Q-007)"],
  ["", "Status", "Active, ended or cancelled"]
], { note: ["conf", "Delegates get limited, assigned access (RBAC-C6)."] });

ent("task", "B", "Delegate Task", "A piece of work a manager gives to their Delegate.", [
  ["PK", "Task ID", "Unique number for each task"],
  ["FK", "Delegation ID", "Which delegation it belongs to", "delegation"],
  ["", "Title and instructions", "What needs to be done"],
  ["", "Linked record", "The request, candidate or interview it is about"],
  ["", "Due date / status", "e.g. In progress, Sent to check, Accepted"]
], { tag: "prop", note: ["prop", "Working through tasks with a manager's check is proposed (Q-020)."] });

ent("permChange", "B", "Permission Change History", "A permanent record of every permission change. Records are never edited or deleted.", [
  ["PK", "Change ID", "Unique number for each change"],
  ["FK", "Changed by", "Who made the change", "user"],
  ["FK", "Person affected", "Filled in for a one-person change", "user"],
  ["FK", "Template affected", "Filled in for a role template change", "template"],
  ["FK", "Permission ID", "The permission that changed", "permission"],
  ["", "Change", "Added or removed"],
  ["", "Reason / date and time", "Why and when"],
  ["FK", "Audit log ID", "The matching entry in the audit log", "audit"]
], { note: ["conf", "Permission changes must be recorded in the audit trail (confirmed)."] });

/* ---------------- C. Job requests ---------------- */
ent("position", "C", "Position", "A job in a department, such as \"Case Manager II\".", [
  ["PK", "Position ID", "Unique number for each position"],
  ["FK", "Department ID", "The department the job is in", "dept"],
  ["", "Job title", "e.g. Program Coordinator"],
  ["", "Employment type", "Full-time or part-time"],
  ["", "Location", "Where the job is based"],
  ["", "Status", "Open, filled or closed"]
]);

ent("request", "C", "Job Request (PAF)", "HR's request to create or refill a job. Also called a Position Authorization Form (PAF).", [
  ["PK", "Request ID", "e.g. PAF-2026-014"],
  ["FK", "Position ID", "The job being requested", "position"],
  ["FK", "Requested by", "The HR Manager who raised it", "user"],
  ["", "New or replacement", "A new job, or refilling an existing one"],
  ["", "Number of people", "How many to hire"],
  ["", "Lowest / highest salary", "Yearly pay range"],
  ["", "Wanted start date", "When the person should start"],
  ["FK", "Funding source ID", "Where the money comes from", "funding"],
  ["FK", "Budget code", "The budget line that pays for it", "budget"],
  ["", "Why it is needed", "The written reason"],
  ["", "Current status", "Draft, being checked, approved, sent back..."],
  ["", "Submitted on", "Date it was sent"]
]);

ent("funding", "C", "Funding Source", "Where the money comes from, e.g. a grant or the operating budget.", [
  ["PK", "Funding source ID", "Unique number for each source"],
  ["", "Name", "e.g. State Housing Grant"],
  ["", "Type", "Grant, operating budget, donation..."],
  ["", "Status", "Active or ended"]
]);

ent("budget", "C", "Budget Line", "An amount of money for one department and one year, known by its budget code.", [
  ["PK", "Budget code", "e.g. PRG-5200-GR26"],
  ["FK", "Department ID", "The department that owns it", "dept"],
  ["FK", "Funding source ID", "Where this money comes from", "funding"],
  ["", "Year", "The financial year"],
  ["", "Amount", "How much money is set aside"]
]);

ent("finVerif", "C", "Finance Verification", "Finance's check of a request: Is the money real? Is there enough? Is the pay at least the minimum?", [
  ["PK", "Verification ID", "Unique number for each check"],
  ["FK", "Request ID", "The job request being checked", "request"],
  ["FK", "Checked by", "The Finance user", "user"],
  ["", "Funding source check", "Confirmed or problem, with a note"],
  ["", "Budget code check", "Enough money? Confirmed or problem"],
  ["", "Wage-floor check", "Is the salary at least the minimum?"],
  ["", "Wage floor used", "The minimum salary at that time (Q-013)"],
  ["", "Result", "Confirmed, sent back or rejected"],
  ["", "Reason / date", "Why, and when"]
]);

ent("apprStep", "C", "Approval", "One decision point on a request, e.g. \"Director approval\".", [
  ["PK", "Approval ID", "Unique number for each approval"],
  ["FK", "Request ID", "The job request", "request"],
  ["FK", "Route step ID", "Which step of the route this is", "routeStep"],
  ["FK", "Approver (User ID)", "The person who decides", "user"],
  ["", "Status", "Waiting, approved, sent back or rejected"],
  ["", "Decided on", "Date of the decision"]
]);

ent("apprHist", "C", "Approval History", "Every action on a request, in order. Earlier decisions are never overwritten.", [
  ["PK", "History ID", "Unique number for each action"],
  ["FK", "Request ID", "The job request", "request"],
  ["FK", "Approval ID", "The approval step (if any)", "apprStep"],
  ["FK", "Done by", "Who did it", "user"],
  ["", "Action", "Sent, approved, sent back, rejected, released..."],
  ["", "Reason", "Needed when sending back or rejecting"],
  ["", "Date and time", "When it happened"],
  ["FK", "Audit log ID", "The matching entry in the audit log", "audit"]
]);

ent("routeStep", "C", "Approval Route Step", "The order of the approval steps. Kept as a setting so it can change once the client decides.", [
  ["PK", "Route step ID", "Unique number for each step"],
  ["", "Step number", "1, 2, 3..."],
  ["FK", "Role ID", "Which role decides at this step", "role"],
  ["", "Step name", "e.g. Director approval"],
  ["", "Decision status", "Proposed until confirmed"]
], { tag: "prop", note: ["prop", "Proposed: Director, then COO, then HR. Where Finance's check fits is pending (Q-005)."] });

/* ---------------- D. Recruitment ---------------- */
ent("posting", "D", "Job Posting", "The job advert, created from an approved job request.", [
  ["PK", "Posting ID", "e.g. JOB-2026-021"],
  ["FK", "Request ID", "The approved job request", "request"],
  ["", "Advert title and text", "What applicants see"],
  ["", "Salary shown", "The pay range in the advert"],
  ["", "Status", "Draft, published or closed"],
  ["", "Published on / closes on", "Advert dates"]
], { note: ["pend", "Does a posting need approval before publishing? (Q-018)"] });

ent("board", "D", "Job Board", "A place where jobs are advertised, e.g. the careers website or Indeed.", [
  ["PK", "Job board ID", "Unique number for each board"],
  ["", "Name", "e.g. Careers website, Indeed"],
  ["", "Status", "Active or not used"]
], { note: ["pend", "Which boards will be used is not yet known (Q-018)."] });

ent("channel", "D", "Posting Channel", "Link table: which boards each job is advertised on.", [
  ["PK", "Posting channel ID", "Unique number for each link"],
  ["FK", "Posting ID", "The job advert", "posting"],
  ["FK", "Job board ID", "Where it is advertised", "board"],
  ["", "Published on", "When it went live there"]
]);

ent("candidate", "D", "Candidate", "A person who applies for a job. Kept separate from employees.", [
  ["PK", "Candidate ID", "e.g. CAND-1187"],
  ["", "Full name", "The applicant's name"],
  ["", "Email and phone", "How to contact them"],
  ["", "Current job", "Where they work now"]
]);

ent("resume", "D", "Resume", "A CV file sent by a candidate.", [
  ["PK", "Resume ID", "Unique number for each file"],
  ["FK", "Candidate ID", "Whose resume it is", "candidate"],
  ["", "File name", "The stored document"],
  ["", "Uploaded on", "When it was received"]
]);

ent("application", "D", "Application", "One candidate applying for one job advert. Link table between candidates and postings.", [
  ["PK", "Application ID", "Unique number for each application"],
  ["FK", "Candidate ID", "Who applied", "candidate"],
  ["FK", "Posting ID", "Which job they applied for", "posting"],
  ["FK", "Resume ID", "The resume sent with it", "resume"],
  ["FK", "Source (job board ID)", "Where they saw the advert", "board"],
  ["", "Applied on", "Date received"],
  ["", "Stage", "Screening, interview, offer, hired, rejected..."]
], { note: ["pend", "Can one person apply for several jobs? (Q-022)"] });

ent("interview", "D", "Interview", "One interview round for an application.", [
  ["PK", "Interview ID", "e.g. INT-298"],
  ["FK", "Application ID", "The application being interviewed", "application"],
  ["", "Round number", "1st, 2nd..."],
  ["", "Type", "Phone, video or in person"],
  ["", "Date and time", "When it takes place"],
  ["", "Status", "Scheduled, done or cancelled"]
]);

ent("feedback", "D", "Interview Feedback", "Each interviewer's opinion after an interview. Also shows who is on the panel.", [
  ["PK", "Feedback ID", "Unique number for each form"],
  ["FK", "Interview ID", "Which interview", "interview"],
  ["FK", "Interviewer (User ID)", "Who gave the feedback", "user"],
  ["", "Rating", "Score on each point"],
  ["", "Recommendation", "Hire, maybe or no"],
  ["", "Comments / sent on", "Notes and date"]
], { note: ["pend", "Do interviewers see each other's feedback first? (Q-019)"] });

ent("offer", "D", "Offer", "A job offer made to a candidate.", [
  ["PK", "Offer ID", "e.g. OFF-0041"],
  ["FK", "Application ID", "The application it is for", "application"],
  ["FK", "Prepared by", "The HR Manager who wrote it", "user"],
  ["", "Salary and start date", "What is offered"],
  ["", "Valid for", "Days the candidate has to reply"],
  ["", "Status", "Draft, waiting, approved, sent, accepted..."]
]);

ent("offerAppr", "D", "Offer Approval", "Each approval decision on an offer. Earlier decisions are kept.", [
  ["PK", "Offer approval ID", "Unique number for each decision"],
  ["FK", "Offer ID", "The offer", "offer"],
  ["FK", "Approver (User ID)", "Who decided", "user"],
  ["", "Decision", "Approved or sent back"],
  ["", "Reason / date", "Why, and when"]
], { note: ["prop", "Proposed: the person who wrote the offer cannot approve it (A-04)."] });

ent("hireAuth", "D", "Hire Authorization", "The final go-ahead to hire, once the offer is approved and accepted.", [
  ["PK", "Authorization ID", "Unique number for each hire"],
  ["FK", "Offer ID", "The accepted offer", "offer"],
  ["FK", "Authorized by", "Who gave the go-ahead", "user"],
  ["", "Authorized on", "Date"]
], { tag: "pend", note: ["pend", "Who authorizes, and is this a separate step from offer approval? (Q-017, Q-025)"] });

/* ---------------- E. Onboarding ---------------- */
ent("employee", "E", "Employee", "A person who has been hired. Linked back to their candidate record.", [
  ["PK", "Employee ID", "Unique number for each employee"],
  ["FK", "Candidate ID", "Their recruitment history", "candidate"],
  ["FK", "Hire authorization ID", "The go-ahead that hired them", "hireAuth"],
  ["FK", "Position ID", "The job they hold", "position"],
  ["FK", "User ID", "Only if they also get a system account", "user"],
  ["", "Full name and work email", "Contact details"],
  ["", "Start date", "First working day"],
  ["", "Payroll number (Paycom)", "How it is sent to Paycom is pending (Q-012)"],
  ["", "Employment status", "Active or left (never deleted)"]
]);

ent("onboarding", "E", "Onboarding Record", "The new employee's welcome plan for their first 13 weeks.", [
  ["PK", "Onboarding ID", "e.g. ONB-007"],
  ["FK", "Employee ID", "The new employee", "employee"],
  ["FK", "HR owner", "The HR Manager in charge", "user"],
  ["FK", "Manager", "The new employee's manager", "user"],
  ["", "Buddy", "A colleague who helps them settle in"],
  ["", "Current stage", "Not started, first week, 13-week plan, done"],
  ["", "Payroll set-up", "Done or not done"]
], { note: ["pend", "Read as onboarding of new hires, run by HR (Q-011)."] });

ent("week1", "E", "First-Week Checklist", "The tasks for the first five days, e.g. \"Set up laptop\".", [
  ["PK", "Checklist item ID", "Unique number for each task"],
  ["FK", "Onboarding ID", "Which onboarding plan", "onboarding"],
  ["", "Day", "Day 1 to day 5"],
  ["", "Task and owner", "What to do, and who does it"],
  ["", "Done?", "Yes or no, with the date"]
]);

ent("plan13", "E", "13-Week Plan", "One row per week of the 13-week development plan.", [
  ["PK", "Plan week ID", "Unique number for each week"],
  ["FK", "Onboarding ID", "Which onboarding plan", "onboarding"],
  ["", "Week number", "1 to 13"],
  ["", "Focus and goals", "e.g. Shadowing, full ownership"],
  ["", "Status and notes", "Done, current or later"]
]);

ent("review", "E", "30 / 60 / 90-Day Review", "The check-ins after 30, 60 and 90 days. All three are kept in this one table.", [
  ["PK", "Review ID", "Unique number for each review"],
  ["FK", "Onboarding ID", "Which onboarding plan", "onboarding"],
  ["", "Review type", "30-day, 60-day or 90-day"],
  ["", "Due date", "When it should happen"],
  ["", "Status / completed on", "Upcoming, due, late or done"]
]);

ent("reviewFb", "E", "Reviewer Feedback", "What each reviewer wrote at a 30, 60 or 90-day review.", [
  ["PK", "Reviewer feedback ID", "Unique number for each entry"],
  ["FK", "Review ID", "Which review", "review"],
  ["FK", "Reviewer (User ID)", "Who wrote it", "user"],
  ["", "Rating and comments", "How the new employee is doing"],
  ["", "Sent on", "Date"]
]);

/* ---------------- F. Audit ---------------- */
ent("audit", "F", "Audit Log", "The permanent record of who did what, and when. Entries can be added but never changed or deleted.", [
  ["PK", "Log entry ID", "Unique number for each entry"],
  ["", "Date and time", "When it happened"],
  ["FK", "Done by", "The person who did it", "user"],
  ["FK", "On behalf of", "The manager, if a Delegate did it", "user"],
  ["", "What happened", "e.g. \"Permission added\", \"Request approved\""],
  ["", "Record type and record ID", "Which record it was about"],
  ["", "Before / after", "The values before and after a change"],
  ["", "Reason", "Why, when one was given"],
  ["", "Device / network address", "Where it was done from"]
]);

ent("activity", "F", "User Activity", "Sign-ins and sign-outs for each user.", [
  ["PK", "Activity ID", "Unique number for each entry"],
  ["FK", "User ID", "Whose activity it is", "user"],
  ["", "Activity", "Signed in, signed out, failed sign-in"],
  ["", "Date and time", "When"],
  ["", "Device / network address", "Where from"]
]);

ent("config", "F", "System Configuration", "The settings the system uses, e.g. the wage floor or how long Delegate access lasts.", [
  ["PK", "Setting ID", "Unique number for each setting"],
  ["FK", "Organization ID", "Which organization it applies to", "org"],
  ["", "Setting name", "e.g. Wage floor, benefits rate"],
  ["", "Value", "e.g. $50,440 (sample)"],
  ["", "Decision status", "Confirmed, Proposed or Pending"],
  ["", "Question reference", "e.g. Q-013"],
  ["FK", "Changed by", "Who last changed it", "user"],
  ["", "Changed on", "Date"]
], { note: ["conf", "Every settings change is also written to the audit log."] });

/* ---------------- Pages ----------------
   cols: one array per column of [nodeId, entityKey, opts]; a node whose id differs from the entity key,
   or that is marked ref, is drawn as a small reference box ("shown in full on page N"). */
const R = (id, key, o) => [id, key, Object.assign({ ref: true }, o || {})];
const F_ = (key, o) => [key, key, o || {}];

const PAGES = [
  { id: "p2", area: "A", title: "User and Account Management",
    does: "Who has an account, what role they have, who created their account, and which organization and department they belong to.",
    cols: [[F_("org"), F_("dept"), F_("acctStatus")], [F_("user"), F_("invite")], [F_("role"), F_("creationRule"), F_("reporting")]],
    rels: [
      { p: "org", c: "dept", kind: "1:N", label: "has", text: "One organization has many departments.", st: "std" },
      { p: "org", c: "user", kind: "1:N", label: "employs", text: "One organization has many users.", st: "std" },
      { p: "dept", c: "user", kind: "1:N", label: "contains", text: "One department has many users. Each user belongs to one department.", st: "std" },
      { p: "user", c: "dept", kind: "1:N", label: "leads", text: "One user can lead several departments. A department has at most one head.", st: "std", popt: true },
      { p: "acctStatus", c: "user", kind: "1:N", label: "describes", text: "Each account has one status (Invited, Active, Suspended or Deactivated).", st: "std" },
      { p: "role", c: "user", kind: "1:N", label: "is given to", text: "One role is given to many users. Each user has one role (Q-026).", st: "std" },
      { p: "user", c: "user", kind: "1:N", label: "creates", text: "One user can create many accounts. Every account records who created it (hierarchical chain, RBAC-C1/C2).", st: "conf", self: true },
      { p: "user", c: "invite", kind: "1:N", label: "is invited by", text: "One account can have several invitations (for example a resent one).", st: "std" },
      { p: "user", c: "invite", kind: "1:N", label: "sends", text: "One user can send many invitations.", st: "std" },
      { p: "role", c: "creationRule", kind: "1:N", label: "can create", text: "Which role may create which role is many-to-many, so it is stored in Account Creation Rule. Only Superadmin → Director is confirmed.", st: "prop", q: "Q-002" },
      { p: "role", c: "creationRule", kind: "1:N", label: "can be created by", text: "(second link of the same rule table)", st: "prop", q: "Q-003", hideText: true },
      { p: "user", c: "reporting", kind: "1:N", label: "reports", text: "One user can have many reporting lines over time (as the employee).", st: "pend", q: "Q-006" },
      { p: "user", c: "reporting", kind: "1:N", label: "manages", text: "One manager can have many people reporting to them.", st: "pend", q: "Q-006" }
    ],
    open: [["conf", "Superadmin creates the Director account (RBAC-C1)."], ["conf", "The Director creates authorized subordinate users (RBAC-C2)."],
      ["prop", "Which roles the Director may create (Q-002)."], ["pend", "Which managers may create Delegates, and within what limits (Q-003)."],
      ["pend", "The real reporting lines between COO, Finance and HR (Q-006)."], ["pend", "One organization or several (Q-023)."], ["pend", "Can a person hold more than one role? The design assumes one (Q-026)."],
      ["pend", "How people will sign in (sign-in method not decided)."]] },

  { id: "p3", area: "B", title: "Roles and Permission Management",
    does: "What each person is allowed to do. Everyone starts with their role's standard set; authorized people can add or remove permissions for one person, within their own authority.",
    cols: [[R("role_r", "role"), F_("template")], [F_("rolePerm"), F_("permission"), F_("permChange")], [F_("userPerm"), R("user_r", "user")], [F_("delegation"), F_("task")]],
    rels: [
      { p: "role_r", c: "template", kind: "1:1", label: "has", text: "Each role has exactly one standard permission set (template).", st: "conf", cmand: true },
      { p: "template", c: "rolePerm", kind: "1:N", label: "includes", text: "A template includes many permissions, and a permission can be in many templates. This many-to-many link is stored in Role Permission.", st: "std" },
      { p: "permission", c: "rolePerm", kind: "1:N", label: "is in", text: "(second link of Role Permission)", st: "std", hideText: true },
      { p: "permission", c: "userPerm", kind: "1:N", label: "is changed for", text: "A permission can be added or removed for many people, and a person can have many such changes (stored in Individual User Permission).", st: "conf" },
      { p: "user_r", c: "userPerm", kind: "1:N", label: "has changes", text: "(second link of Individual User Permission)", st: "conf", hideText: true },
      { p: "user_r", c: "userPerm", kind: "1:N", label: "gives", text: "One user can make many permission changes for others.", st: "std" },
      { p: "user_r", c: "delegation", kind: "1:N", label: "delegates", text: "One manager can have several Delegates.", st: "conf" },
      { p: "user_r", c: "delegation", kind: "1:N", label: "acts as delegate", text: "Can one Delegate work for several managers? The design allows it; it can be limited to one (Q-024).", st: "pend", q: "Q-024" },
      { p: "delegation", c: "userPerm", kind: "1:N", label: "grants", text: "A delegation can come with several permissions, which end when it ends.", st: "prop", popt: true, q: "Q-007" },
      { p: "delegation", c: "task", kind: "1:N", label: "assigns", text: "A delegation can have many tasks (Q-020).", st: "prop", q: "Q-020" },
      { p: "permission", c: "permChange", kind: "1:N", label: "is logged in", text: "Every permission change is written to Permission Change History.", st: "conf" },
      { p: "template", c: "permChange", kind: "1:N", label: "is logged in", text: "Template changes are recorded too.", st: "conf", popt: true },
      { p: "user_r", c: "permChange", kind: "1:N", label: "makes", text: "Each change records who made it.", st: "conf" },
      { p: "user_r", c: "permChange", kind: "1:N", label: "is affected by", text: "Each one-person change records who it affected.", st: "conf", popt: true }
    ],
    extra: "effective",
    open: [["conf", "Role templates can be customized by authorized users (RBAC-C3)."], ["conf", "Individual permissions can be customized (RBAC-C4)."],
      ["conf", "Nobody can give more access than they have (RBAC-C5)."], ["conf", "Permission changes are recorded in the audit trail."],
      ["pend", "Who may edit each role template (Q-004)."], ["pend", "Does a template change reach existing users, or only new users? (Q-021)"],
      ["prop", "A written reason for every change (Q-009)."], ["prop", "Delegate access ends after 90 days and cannot be passed on (Q-007)."],
      ["pend", "Can a Delegate work for several managers? (Q-024)"], ["prop", "Delegates work through tasks checked by their manager (Q-020)."]] },

  { id: "p4", area: "C", title: "Job Requests and Approval Workflow",
    does: "How HR asks for a new or replacement job, how Finance checks the money, and how leadership approves it. Every decision is kept.",
    cols: [[F_("funding"), F_("budget"), R("dept_r", "dept"), F_("position")], [F_("request"), F_("apprHist"), R("user_c", "user")], [R("user_a", "user"), F_("finVerif"), F_("apprStep")], [R("role_r", "role"), F_("routeStep"), R("user_b", "user")]],
    rels: [
      { p: "funding", c: "budget", kind: "1:N", label: "funds", text: "One funding source can pay for many budget lines.", st: "std" },
      { p: "dept_r", c: "budget", kind: "1:N", label: "owns", text: "One department has many budget lines.", st: "std" },
      { p: "dept_r", c: "position", kind: "1:N", label: "has", text: "One department has many positions.", st: "std" },
      { p: "position", c: "request", kind: "1:N", label: "is requested in", text: "A position can be requested more than once (for example, refilled later).", st: "std" },
      { p: "funding", c: "request", kind: "1:N", label: "pays for", text: "One funding source can pay for many requests.", st: "std" },
      { p: "budget", c: "request", kind: "1:N", label: "covers", text: "One budget line can cover many requests.", st: "std" },
      { p: "user_a", c: "request", kind: "1:N", label: "raises", text: "One HR Manager can raise many job requests.", st: "std" },
      { p: "user_a", c: "finVerif", kind: "1:N", label: "checks", text: "One Finance user can check many requests.", st: "std" },
      { p: "request", c: "finVerif", kind: "1:N", label: "is checked in", text: "One request can be checked several times (each time it is sent again). Old checks are kept.", st: "std" },
      { p: "request", c: "apprStep", kind: "1:N", label: "needs", text: "One request has several approvals, one per step of the route.", st: "prop", q: "Q-005" },
      { p: "role_r", c: "routeStep", kind: "1:N", label: "decides at", text: "Each route step says which role decides. Proposed order: Director → COO → HR. Where Finance fits is pending.", st: "prop", q: "Q-005" },
      { p: "routeStep", c: "apprStep", kind: "1:N", label: "is used by", text: "Each approval follows one step of the route.", st: "prop", q: "Q-005" },
      { p: "user_b", c: "apprStep", kind: "1:N", label: "decides", text: "One approver can decide on many requests.", st: "std" },
      { p: "request", c: "apprHist", kind: "1:N", label: "has history", text: "One request has many history entries. Nothing is overwritten.", st: "conf" },
      { p: "apprStep", c: "apprHist", kind: "1:N", label: "is recorded in", text: "Each approval decision is written to the history.", st: "std", popt: true },
      { p: "user_c", c: "apprHist", kind: "1:N", label: "acts", text: "Each history entry records who acted.", st: "std" }
    ],
    extra: "route",
    open: [["prop", "Approval order Director → COO → HR (Q-005)."], ["pend", "Where Finance's check sits, and whether steps are in order or at the same time (Q-005)."],
      ["pend", "Can the Director or COO send a request back, or only approve or reject? (Q-016)"], ["pend", "The wage floor: amount, and what it is compared with (Q-013)."],
      ["pend", "How Finance works out the cost (benefits rate, part-year) (Q-014)."], ["prop", "Finance checks but does not edit the request (Q-015)."],
      ["prop", "A request sent back starts again at Finance (A-17)."]] },

  { id: "p5", area: "D", title: "Recruitment Management",
    does: "How an approved job request becomes a job advert, how people apply and are interviewed, and how an offer leads to a hire.",
    cols: [[R("request_r", "request"), F_("posting"), F_("channel"), F_("board")], [F_("application"), F_("candidate"), F_("resume")], [F_("interview"), F_("feedback"), R("user_a", "user")], [F_("offer"), F_("offerAppr"), R("user_b", "user"), F_("hireAuth")]],
    rels: [
      { p: "request_r", c: "posting", kind: "1:N", label: "is advertised as", text: "An approved job request is advertised as a job posting (it can be re-posted).", st: "std" },
      { p: "posting", c: "channel", kind: "1:N", label: "appears on", text: "A posting can appear on many job boards, and a board shows many postings. This many-to-many link is Posting Channel.", st: "std" },
      { p: "board", c: "channel", kind: "1:N", label: "shows", text: "(second link of Posting Channel)", st: "std", hideText: true },
      { p: "posting", c: "application", kind: "1:N", label: "receives", text: "One posting receives many applications.", st: "std" },
      { p: "board", c: "application", kind: "1:N", label: "brings in", text: "Each application records which board it came from.", st: "std", popt: true },
      { p: "candidate", c: "application", kind: "1:N", label: "submits", text: "One candidate can submit several applications (Q-022). Application links candidates and postings.", st: "pend", q: "Q-022" },
      { p: "candidate", c: "resume", kind: "1:N", label: "uploads", text: "One candidate can send several resumes.", st: "std" },
      { p: "resume", c: "application", kind: "1:N", label: "is sent with", text: "Each application uses one resume.", st: "std", via: "right" },
      { p: "application", c: "interview", kind: "1:N", label: "is interviewed in", text: "One application can have several interview rounds.", st: "std" },
      { p: "interview", c: "feedback", kind: "1:N", label: "gets", text: "One interview gets feedback from each panel member.", st: "std" },
      { p: "user_a", c: "feedback", kind: "1:N", label: "gives", text: "One interviewer gives feedback on many interviews.", st: "std" },
      { p: "application", c: "offer", kind: "1:N", label: "leads to", text: "An application can lead to an offer (or a revised offer).", st: "std", over: true },
      { p: "user_a", c: "offer", kind: "1:N", label: "prepares", text: "One HR Manager prepares many offers.", st: "std" },
      { p: "offer", c: "offerAppr", kind: "1:N", label: "is decided in", text: "Each offer keeps all its approval decisions.", st: "std" },
      { p: "user_b", c: "offerAppr", kind: "1:N", label: "approves", text: "One approver decides on many offers.", st: "std" },
      { p: "offer", c: "hireAuth", kind: "1:1", label: "is authorized by", text: "An accepted offer gets one hire authorization (Q-017, Q-025).", st: "pend", q: "Q-017", via: "right" },
      { p: "user_b", c: "hireAuth", kind: "1:N", label: "authorizes", text: "One authorizer can authorize many hires.", st: "pend", q: "Q-017" }
    ],
    open: [["pend", "Does a job posting need approval, and which boards are used? (Q-018)"], ["pend", "Can one candidate apply for several jobs? (Q-022)"],
      ["pend", "Do interviewers see each other's feedback before giving their own? (Q-019)"], ["pend", "Who approves offers and authorizes hires (COO, Director, depends on salary)? (Q-017)"],
      ["pend", "Are offer approval and hire authorization one step or two? (Q-025)"], ["prop", "The person who wrote an offer cannot approve it (A-04)."]] },

  { id: "p6", area: "E", title: "Employee Onboarding",
    does: "How a hired candidate becomes an employee and goes through the first week, the 13-week plan and the 30, 60 and 90-day reviews.",
    cols: [[R("candidate_r", "candidate"), R("hireAuth_r", "hireAuth"), R("position_r", "position")], [F_("employee"), R("user_a", "user")], [F_("onboarding")], [F_("week1"), F_("plan13"), F_("review"), F_("reviewFb"), R("user_b", "user")]],
    rels: [
      { p: "candidate_r", c: "employee", kind: "1:1", label: "becomes", text: "A hired candidate becomes one employee. The candidate record is kept, so the hiring history stays linked.", st: "std", popt: true },
      { p: "hireAuth_r", c: "employee", kind: "1:1", label: "creates", text: "Each hire authorization creates one employee.", st: "pend", q: "Q-017", cmand: true },
      { p: "position_r", c: "employee", kind: "1:N", label: "is held by", text: "One position can be held by several employees (if more than one was hired).", st: "std" },
      { p: "user_a", c: "employee", kind: "1:1", label: "is account of", text: "An employee may also have a system account. Most do not.", st: "std", popt: true },
      { p: "employee", c: "onboarding", kind: "1:1", label: "has", text: "Each new employee has one onboarding record.", st: "std", cmand: true },
      { p: "user_a", c: "onboarding", kind: "1:N", label: "is HR owner of", text: "One HR Manager looks after many onboarding records.", st: "std" },
      { p: "user_a", c: "onboarding", kind: "1:N", label: "manages", text: "Each onboarding record names the new employee's manager.", st: "std" },
      { p: "onboarding", c: "week1", kind: "1:N", label: "lists", text: "One onboarding record has many first-week tasks.", st: "std" },
      { p: "onboarding", c: "plan13", kind: "1:N", label: "plans", text: "One onboarding record has 13 plan weeks.", st: "std" },
      { p: "onboarding", c: "review", kind: "1:N", label: "schedules", text: "One onboarding record has three reviews: 30, 60 and 90 days.", st: "std" },
      { p: "review", c: "reviewFb", kind: "1:N", label: "collects", text: "Each review can have feedback from several reviewers.", st: "std" },
      { p: "user_b", c: "reviewFb", kind: "1:N", label: "writes", text: "One reviewer writes feedback for many reviews.", st: "std" }
    ],
    open: [["pend", "\"HR Manager onboarding\" is read as onboarding of new hires, run by HR (Q-011)."], ["pend", "How new employees are sent to Paycom payroll (Q-012)."],
      ["pend", "Who authorizes a hire (Q-017)."], ["prop", "Reviews are due 30, 60 and 90 days after the start date."]] },

  { id: "p7", area: "F", title: "Audit and System Operations",
    does: "How important actions are recorded, so the organization can always see who did what, and when. Also the settings the system runs on.",
    cols: [[R("user_a", "user"), F_("activity")], [F_("audit")], [R("permChange_r", "permChange", { alias: "Permission Change" }), R("apprHist_r", "apprHist", { alias: "Approval Action" })], [R("org_r", "org"), F_("config"), R("user_b", "user")]],
    rels: [
      { p: "user_a", c: "audit", kind: "1:N", label: "does", text: "One user appears in many audit entries.", st: "conf" },
      { p: "user_a", c: "audit", kind: "1:N", label: "on behalf of", text: "When a Delegate acts, the entry also names the manager they act for.", st: "std", popt: true },
      { p: "user_a", c: "activity", kind: "1:N", label: "signs in", text: "One user has many sign-in and sign-out records.", st: "std" },
      { p: "audit", c: "permChange_r", kind: "1:1", label: "records", text: "Each permission change has one matching audit entry.", st: "conf" },
      { p: "audit", c: "apprHist_r", kind: "1:1", label: "records", text: "Each approval action has one matching audit entry.", st: "std" },
      { p: "org_r", c: "config", kind: "1:N", label: "has settings", text: "One organization has many settings.", st: "std" },
      { p: "user_b", c: "config", kind: "1:N", label: "changes", text: "Each setting records who last changed it (the full story is in the audit log).", st: "std" }
    ],
    extra: "auditflow",
    open: [["conf", "Permission changes are recorded in the audit trail."], ["prop", "Audit entries can never be edited or deleted, by anyone."],
      ["prop", "A written reason for every permission change, rejection or return (Q-009)."], ["pend", "How long audit records are kept (Q-027)."],
      ["prop", "Settings such as the wage floor are sample values until confirmed (Q-013, Q-014)."]] }
];

module.exports = { AREAS, E, PAGES };
