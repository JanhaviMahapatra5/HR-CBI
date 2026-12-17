/* =========================================================================
   Prototype tooling — SCR-090 Design system · SCR-091 Screen inventory · SCR-092 Demo guide
   ========================================================================= */
(function () {
  const { S, P, F, UI, R, ROLES, SEED, icon, esc } = window.HR;
  const M = window.HR_SCREENS.matrix;

  /* ---------------- Design system ---------------- */
  R.add("/system/design", { render() {
    const sw = (name, v) => `<div class="swatch"><div class="chip" style="background:var(${v})"></div><div class="meta"><div style="font-weight:500">${name}</div><div class="code-chip">${v}</div></div></div>`;
    const type = [["Display / KPI", "--fs-24", 600], ["Page title", "--fs-20", 600], ["Section title", "--fs-16", 600], ["Body", "--fs-14", 400], ["Dense table / secondary", "--fs-13", 400], ["Caption / badge", "--fs-12", 500], ["Overline", "--fs-11", 600]];
    return { title: "Design system", html: `
      ${UI.pageHeader({ crumbs: [["Prototype"], ["Design system"]], title: "Design system", sub: "One token set and one component library for all six roles. Source: <span class=\"mono\">assets/tokens.css</span> and <span class=\"mono\">assets/components.css</span>." })}
      <div class="stack">
      <div class="card"><div class="card-head"><div class="card-title">Principles</div></div><div class="card-body grid g-4" style="font-size:var(--fs-13)">
        <div><b>Calm and dense</b><p class="secondary">Borders over shadows, 14px base, compact tables. Shadows only on overlays.</p></div>
        <div><b>One accent</b><p class="secondary">Blue 600 for primary actions and selection. Status colours carry meaning only.</p></div>
        <div><b>Status is text + colour</b><p class="secondary">Every chip has a label, never colour alone (WCAG 2.1 AA).</p></div>
        <div><b>Honest about certainty</b><p class="secondary">Dashed violet = proposed / assumption. Assumptions carry an ID and are configurable.</p></div></div></div>

      <div class="card"><div class="card-head"><div class="card-title">Colour</div></div><div class="card-body stack">
        <div><div class="label mb-2">Primary and surfaces</div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${sw("Primary", "--primary")}${sw("Primary hover", "--primary-hover")}${sw("Primary subtle", "--primary-subtle")}${sw("App background", "--bg-app")}${sw("Surface", "--bg-surface")}${sw("Muted", "--bg-muted")}${sw("Border", "--border")}${sw("Text", "--text")}${sw("Text secondary", "--text-secondary")}${sw("Text muted", "--text-muted")}</div></div>
        <div><div class="label mb-2">Semantic</div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${sw("Success", "--success")}${sw("Warning", "--warning")}${sw("Danger", "--danger")}${sw("Info", "--info")}${sw("Proposed", "--proposed")}</div></div>
        <div><div class="label mb-2">Role identity (avatars and role chips only)</div><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${SEED.ROLE_ORDER.map(r => sw(ROLES[r].name, "--role-" + r)).join("")}</div></div>
      </div></div>

      <div class="grid g-2">
        <div class="card"><div class="card-head"><div class="card-title">Typography · Inter / Segoe UI</div></div><div class="card-body stack-sm">${type.map(t => `<div class="row-between" style="border-bottom:1px solid var(--border-subtle);padding-bottom:6px"><span style="font-size:var(${t[1]});font-weight:${t[2]}">${t[0]}</span><span class="code-chip">${t[1]} · ${t[2]}</span></div>`).join("")}<p class="help">Weights 400 / 500 / 600. Tabular numerals in tables and KPIs.</p></div></div>
        <div class="card"><div class="card-head"><div class="card-title">Spacing · 4px base</div></div><div class="card-body stack-sm">${[1, 2, 3, 4, 5, 6, 8, 10, 12].map(n => `<div class="row"><span class="code-chip" style="width:64px">--sp-${n}</span><span style="height:12px;width:var(--sp-${n});background:var(--primary);border-radius:2px"></span><span class="help">${n * 4}px</span></div>`).join("")}
          <p class="help mt-2">Radius: 6 controls · 8 cards · 12 modals. Sidebar 248px (64 collapsed). Content max 1440px. Breakpoints 1280 / 1024 / 768.</p></div></div>
      </div>

      <div class="card"><div class="card-head"><div class="card-title">Buttons, inputs and selection</div></div><div class="card-body stack">
        <div class="row wrap"><button class="btn btn-primary">${icon("plus")}Primary</button><button class="btn">Secondary</button><button class="btn btn-ghost">Ghost</button><button class="btn btn-danger">Destructive</button><button class="btn btn-danger-ghost">Destructive ghost</button><button class="btn" disabled>Disabled</button><button class="btn btn-sm">Small</button><button class="btn btn-icon" aria-label="More">${icon("more")}</button></div>
        <div class="form-grid">
          <div class="field"><label for="ds1">Text input<span class="req">*</span></label><input class="input" id="ds1" placeholder="Placeholder"><div class="help">Help text explains the field.</div></div>
          <div class="field"><label for="ds2">Invalid input</label><input class="input invalid" id="ds2" value="aisha@"><div class="error-text">${icon("alert", "icon-sm")}Enter a valid email address.</div></div>
          <div class="field"><label for="ds3">Dropdown</label><select class="select" id="ds3"><option>Finance</option><option>Human Resources</option></select></div>
          <div class="field"><label>Choices</label><div class="row wrap" style="gap:16px"><label class="check"><input type="checkbox" checked> Checkbox</label><label class="switch"><input type="checkbox" checked> Switch</label></div></div>
        </div>
        <div class="row wrap"><div class="segmented"><button class="active">24 h</button><button>7 days</button><button>All</button></div>
          <div class="tabs" style="margin:0;border:0"><button class="tab active">Active tab</button><button class="tab">Tab<span class="count">4</span></button></div></div>
      </div></div>

      <div class="grid g-2">
        <div class="card"><div class="card-head"><div class="card-title">Status badges</div></div><div class="card-body stack-sm">
          <div class="row wrap">${UI.userStatus("active")}${UI.userStatus("invited")}${UI.userStatus("suspended")}${UI.userStatus("deactivated")}</div>
          <div class="row wrap">${Object.keys(SEED.STATUS).map(k => UI.modStatus(k)).join("")}</div>
          <div class="row wrap">${["Completed", "In progress", "Needs review", "Blocked", "Not started"].map(UI.invStatus).join("")}</div>
          <div class="row wrap">${UI.assumption("A-01", "Example assumption tag")}<span class="tag">Neutral tag</span>${SEED.ROLE_ORDER.map(UI.roleChip).join("")}</div>
        </div></div>
        <div class="card"><div class="card-head"><div class="card-title">Banners</div></div><div class="card-body stack-sm">
          <div class="banner banner-info">${icon("info")}<div>Information — neutral guidance.</div></div>
          <div class="banner banner-success">${icon("check")}<div>Success — action completed.</div></div>
          <div class="banner banner-warning">${icon("alert")}<div>Warning — limits or attention needed.</div></div>
          <div class="banner banner-danger">${icon("alert")}<div>Error — something failed.</div></div>
          <div class="banner banner-proposed">${icon("flag")}<div>Proposed — pending client decision.</div></div>
        </div></div>
      </div>

      <div class="grid g-2">
        <div class="card"><div class="card-head"><div class="card-title">KPI cards and data table</div></div><div class="card-body stack">
          <div class="grid g-2"><div class="card kpi"><span class="kpi-label">Active accounts</span><span class="kpi-value">8</span><span class="kpi-meta">5 signed in today</span></div><div class="card kpi"><span class="kpi-label">Pending invitations</span><span class="kpi-value">2</span><span class="kpi-meta">Awaiting activation</span></div></div>
          <div class="card"><table class="table dense"><thead><tr><th>User</th><th>Role</th><th>Status</th></tr></thead><tbody><tr><td>${UI.person(S.user("u-004"), false)}</td><td>${UI.roleChip("finance")}</td><td>${UI.userStatus("active")}</td></tr><tr><td>${UI.person(S.user("u-006"), false)}</td><td>${UI.roleChip("finance")}</td><td>${UI.userStatus("invited")}</td></tr></tbody></table></div>
        </div></div>
        <div class="card"><div class="card-head"><div class="card-title">Empty, error and overlays</div></div><div class="card-body stack">
          <div class="card">${UI.empty("search", "No users match your filters", "Try a different name or clear the filters.", '<button class="btn btn-sm">Clear filters</button>')}</div>
          <div class="row wrap"><button class="btn" id="ds-modal">Open confirmation dialog</button><button class="btn" id="ds-drawer">Open drawer</button><button class="btn" id="ds-toast">Show toast</button></div>
        </div></div>
      </div>

      <div class="card"><div class="card-head"><div class="card-title">Permission matrix component</div><span class="help">Four cell states + not applicable, with legend</span></div>
        <div class="card-body" style="padding-bottom:8px">${M.legend()}</div>
        <table class="pm"><thead><tr><th>Area</th><th>View</th><th>Create</th><th>Edit</th><th>Delete</th><th>Approve</th><th>Export</th><th>Manage</th></tr></thead><tbody>
          <tr><td><div class="res-name">Position requests</div><div class="res-key">hr-req.position-request</div></td><td>${M.cell("hr-req.position-request.view", "on", { readonly: true })}</td><td>${M.cell("hr-req.position-request.create", "grant", { readonly: true })}</td><td>${M.cell("hr-req.position-request.edit", "revoke", { readonly: true })}</td><td>${M.cell("hr-req.position-request.delete", "off", { readonly: true })}</td><td>${M.cell("hr-req.position-request.approve", "lockedOff", { readonly: true })}</td><td>${M.cell("hr-req.position-request.export", "on", { readonly: true, changed: true })}</td><td><span class="pm-cell na">—</span></td></tr>
        </tbody></table></div>
      </div>`,
      mount(root) {
        root.querySelector("#ds-modal").onclick = () => UI.confirm({ title: "Deactivate Jordan Blake?", body: "Destructive confirmations name the object, explain the consequence and require a reason.", confirmLabel: "Deactivate account", danger: true, reason: true });
        root.querySelector("#ds-drawer").onclick = () => UI.drawer({ title: "Record detail", body: `<p class="secondary">Drawers show the detail of a row without leaving the list.</p>` });
        root.querySelector("#ds-toast").onclick = () => UI.toast("Changes saved", "Toasts confirm completed actions.");
      } };
  } });

  /* ---------------- Screen inventory ---------------- */
  let invF = { phase: "", status: "", q: "" };
  R.add("/system/inventory", { render() {
    const inv = window.HR_INVENTORY, real = inv.filter(s => s.phase > 0);
    const statuses = ["Completed", "In progress", "Needs review", "Blocked", "Not started"];
    const c = (s) => real.filter(x => x.status === s).length;
    return { title: "Screen inventory", html: `
      ${UI.pageHeader({ crumbs: [["Prototype"], ["Screen inventory"]], title: "Screen inventory", sub: `${real.length} product screens across 8 phases. Also exported to <span class="mono">docs/wireframes/screen-inventory.md</span>.` })}
      <div class="grid g-4 mb-4" style="grid-template-columns:repeat(5,minmax(0,1fr))">${statuses.map(s => `<div class="card kpi"><span class="kpi-label">${UI.invStatus(s)}</span><span class="kpi-value">${c(s)}</span></div>`).join("")}</div>
      <div class="card mb-4"><div class="card-body"><div class="label mb-2">Progress by phase</div>${Object.entries(window.HR_PHASES).filter(([k]) => +k > 0).map(([k, name]) => { const ps = real.filter(s => s.phase === +k), done = ps.filter(s => s.status === "Completed").length, rev = ps.filter(s => s.status === "Needs review" || s.status === "In progress").length;
        return `<div class="bar-row" style="grid-template-columns:260px 1fr 60px"><span>Phase ${k} · ${name}</span><div class="stacked"><span style="flex:${done};background:var(--success)"></span><span style="flex:${rev};background:var(--warning)"></span><span style="flex:${ps.length - done - rev};background:transparent"></span></div><span class="num" style="text-align:right">${done}/${ps.length}</span></div>`; }).join("")}</div></div>
      <div class="card">
        <div class="toolbar"><div class="search">${icon("search")}<input class="input" id="inv-q" placeholder="Search screens" aria-label="Search screens" value="${esc(invF.q)}"></div>
          <select class="select" id="inv-phase" aria-label="Phase"><option value="">All phases</option>${Object.entries(window.HR_PHASES).map(([k, n]) => `<option value="${k}">${+k ? "Phase " + k + " · " : ""}${n}</option>`).join("")}</select>
          <select class="select" id="inv-status" aria-label="Status"><option value="">All statuses</option>${statuses.map(s => `<option>${s}</option>`).join("")}</select><span style="flex:1"></span><span class="help" id="inv-count"></span></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>ID</th><th>Screen</th><th>Phase</th><th>Roles</th><th>Permission</th><th>Status</th><th></th></tr></thead><tbody id="inv-body"></tbody></table></div>
      </div>`,
      mount(root) {
        const $ = (s) => root.querySelector(s);
        $("#inv-phase").value = invF.phase; $("#inv-status").value = invF.status;
        const draw = () => {
          const rows = inv.filter(s => (invF.phase === "" || s.phase === +invF.phase) && (!invF.status || s.status === invF.status) && (!invF.q || (s.id + s.name).toLowerCase().includes(invF.q.toLowerCase())));
          $("#inv-count").textContent = rows.length + " screens";
          $("#inv-body").innerHTML = rows.length ? rows.map(s => `<tr><td class="mono">${s.id}</td><td><div style="font-weight:500">${esc(s.name)}</div>${s.note ? `<div class="help">${esc(s.note)}</div>` : s.states ? `<div class="help">States: ${esc(s.states)}</div>` : ""}</td><td>${s.phase || "—"}</td>
            <td>${s.roles.map(r => ROLES[r] ? UI.roleChip(r) : `<span class="tag">${r}</span>`).join(" ")}</td><td class="mono" style="font-size:var(--fs-11)">${esc(s.perms)}</td><td>${UI.invStatus(s.status)}</td>
            <td class="actions"><a class="btn btn-sm btn-ghost" href="${s.route}">Open</a></td></tr>`).join("") : `<tr><td colspan="7">${UI.empty("search", "No screens match", "Change the filters.")}</td></tr>`;
        };
        $("#inv-q").oninput = e => { invF.q = e.target.value; draw(); };
        $("#inv-phase").onchange = e => { invF.phase = e.target.value; draw(); };
        $("#inv-status").onchange = e => { invF.status = e.target.value; draw(); };
        draw();
      } };
  } });

  /* ---------------- Client demo guide ---------------- */
  const JOURNEYS = [
    { id: "1", title: "Sign in and see access control", as: null, story: "Who controls the system", steps: [
      ["Sign out, then open the login page and pick the Superadmin sample account", "#/login"],
      ["Open an expired invitation to show the error state", "#/invite/INV-EXPIRED-DEMO"],
      ["Show the forgot-password flow", "#/forgot"]] },
    { id: "A", title: "Journey A — Superadmin creates the Director", as: "u-001", story: "Who creates users", steps: [
      ["Superadmin dashboard: users, role distribution, recent access changes", "#/dashboard"],
      ["User management → Create Director account", "#/users"],
      ["Wizard: role is preselected, enter details, review the Director defaults, adjust one permission, add a reason, create", "#/users/new?role=director&fresh=1"],
      ["Confirmation shows the invitation link; preview it as the new Director and activate the account", null]] },
    { id: "B", title: "Journey B — Director creates a Finance user", as: "u-002", story: "How permissions are assigned", steps: [
      ["Switch to Marcus Ellison (Director) in the top bar", null],
      ["Create user → Finance → assign the Finance department", "#/users/new?role=finance&fresh=1"],
      ["On Permissions, note striped cells: the Director can't grant what it doesn't hold", null]] },
    { id: "C", title: "Journey C — Director creates an HR Manager", as: "u-002", story: "What each role can access", steps: [
      ["Create user → HR Manager, load defaults, remove 'Offers · Create', review, create", "#/users/new?role=hr&fresh=1"]] },
    { id: "D", title: "Journey D — Manager creates a Delegate", as: "u-005", story: "Limited, assigned access", steps: [
      ["Switch to Lena Park (HR Manager): only the Delegate role is available", "#/users/new?role=delegate&fresh=1"],
      ["Department is locked to Human Resources; add responsibilities and expiry", null],
      ["User-management and permission cells are locked for Delegates", null],
      ["Switch to Tomás Alvarez (Delegate): the delegation banner appears; opening Users shows Access denied", "#/users"]] },
    { id: "G", title: "Journey G — Permission management", as: "u-001", story: "Role access vs individual changes", steps: [
      ["Roles → Compare all roles", "#/roles?tab=compare"],
      ["Edit the Finance role: add 'Reports · Export'… review the diff and impact, give a reason, save", "#/roles/finance"],
      ["Individual change: Aisha Okafor has 'Finance verification · Approve' removed — restore it", "#/users/u-006/permissions"],
      ["Self-protection: try to edit your own permissions", "#/users/u-001/permissions"]] },
    { id: "T", title: "Tracking and audit", as: "u-001", story: "How activity is tracked", steps: [
      ["Activity log: filter by 'Permissions and roles', open an event drawer, export CSV", "#/audit"],
      ["Organization: creation hierarchy (confirmed vs proposed) and configurable assumptions", "#/org"],
      ["System overview: module status by evidence", "#/modules"]] },
    { id: "E1", title: "Journey E — HR raises a position request", as: "u-005", story: "How a request starts", steps: [
      ["Lena Park (HR Manager) → Position requests → New position request", "#/requests/new"],
      ["Fill the form; watch the live pre-check (funding, budget code, wage floor) on the right", null],
      ["Submit: the route is shown as proposed; Finance is notified", null]] },
    { id: "E2", title: "Journey E — Finance verifies funding", as: "u-004", story: "How Finance verifies funding", steps: [
      ["Robert Chen's dashboard: verification queue and budget lines", "#/dashboard"],
      ["Verify PAF-2026-014: mark funding, budget code and wage floor; verify and send to the Director", "#/finance/verify/PAF-2026-014"],
      ["Contrast PAF-2026-015: the wage-floor check fails, so Verify stays disabled — return it to HR with a reason", "#/finance/verify/PAF-2026-015"],
      ["Budget reports: committed vs pending by budget line and fund", "#/finance/reports"]] },
    { id: "E3", title: "Journey E — Leadership approvals", as: "u-002", story: "How a request moves through the organization", steps: [
      ["Marcus Ellison (Director) dashboard: pending decisions and pipeline", "#/dashboard"],
      ["Approve PAF-2026-014 (or PAF-2026-013) from the request page", "#/approvals"],
      ["Switch to Dana Whitfield (COO): approve or reject PAF-2026-012 with a reason", null],
      ["Switch back to Lena Park: release the approved request for recruiting; the budget is committed", "#/requests"]] },
    { id: "D3", title: "Director workspace extras", as: "u-002", story: "How departments collaborate", steps: [
      ["Department management: add, edit, archive (guarded)", "#/departments"],
      ["User activity and access history, by person", "#/activity?tab=people"],
      ["Approval history across leadership", "#/approvals/history?all=1"]] },
    { id: "D2", title: "Delegate workspace — doing assigned work", as: "u-007", story: "Delegates see only what they're assigned", steps: [
      ["Tomás Alvarez's dashboard: tasks, his exact access, assigned records", "#/dashboard"],
      ["Overdue task: fill in the INT-298 feedback form; the task checklist ticks itself", "#/tasks/TSK-2041"],
      ["Returned task: read Lena's note, tick the last step, resubmit", "#/tasks/TSK-2047"],
      ["Assigned records: why each record is visible and what he can do with it", "#/my-records"],
      ["Switch to Grace Kim (Finance Delegate): she sees only PAF-2026-014 in Finance verification, read-only", null]] },
    { id: "D4", title: "Manager reviews Delegate work", as: "u-005", story: "Delegated work needs sign-off", steps: [
      ["Lena → Delegated tasks: TSK-2044 is waiting for review; accept it", "#/tasks?tab=review"],
      ["Assign a new task to Tomás linked to a candidate (permission warning appears for missing access)", "#/tasks"],
      ["Switch to Robert Chen: review Grace's reconciliation (TSK-3009)", null]] },
    { id: "H", title: "Everyone — account and help", as: "u-004", story: "What every user gets", steps: [
      ["Notifications page: filter unread, open an item", "#/notifications"],
      ["My profile: what I can do and where each permission comes from; request more access", "#/profile"],
      ["Account settings: mute a category, switch to dark mode, try a weak password", "#/settings"],
      ["My access history: who changed my access and why", "#/access-history"],
      ["Help: search 'wage floor', open an article", "#/help?q=wage"]] },
    { id: "F1", title: "Journey F — Post and screen", as: "u-005", story: "How HR turns an approved request into hires", steps: [
      ["Lena's dashboard: 'Needs your attention' pulls together requests, screening, feedback, offers and reviews", "#/dashboard"],
      ["Create a posting from approved PAF-2026-008 (pay range locked to the approved range; publishing simulated)", "#/postings/new?paf=PAF-2026-008"],
      ["Candidate board for Case Manager II; drag a card from Applied to Screening", "#/candidates?job=JOB-2026-021"],
      ["Screen Ana Lucía Torres against the posting's requirements and advance her", "#/screening?cand=CAND-1195"]] },
    { id: "F2", title: "Journey F — Interview and feedback", as: "u-005", story: "How interviews and feedback work", steps: [
      ["Schedule a round for Ana Lucía Torres; add Tomás to the panel and see the conflict warning on Dec 17 at 10:00", "#/candidates/CAND-1195"],
      ["INT-298: Tomás's feedback form is missing; send an in-app reminder", "#/interviews/INT-298"],
      ["Switch to Tomás Alvarez (Delegate): he sees only assigned candidates; submit his blind feedback form", null]] },
    { id: "F3", title: "Journey F — Offer and hire authorization", as: "u-003", story: "How a hire is authorized", steps: [
      ["Dana Whitfield (COO) → Hire authorizations: OFF-0041 for Jasmine Ortiz", "#/offers?tab=pending"],
      ["Authorize the hire (or return it with a reason)", "#/offers/OFF-0041"],
      ["Switch to Lena: mark the offer sent, then record acceptance; an onboarding plan is created", null]] },
    { id: "F4", title: "Onboarding — first 90 days", as: "u-005", story: "How new hires are onboarded", steps: [
      ["New hires overview with the Q-011 assumption shown", "#/onboarding"],
      ["Jamal Rivers: finish the first-week checklist", "#/onboarding/ONB-007?tab=week1"],
      ["Mei Tanaka: 90-day review is overdue; complete it", "#/onboarding/ONB-006?tab=reviews"],
      ["Hannah Okoro: Paycom payroll setup checklist (simulated; method pending Q-012)", "#/onboarding/ONB-008?tab=paycom"]] }
  ];
  R.add("/system/demo", { public: false, render(p, q, me) {
    return { title: "Client demo guide", html: `
      ${UI.pageHeader({ crumbs: [["Prototype"], ["Client demo guide"]], title: "Client demo guide", sub: "Suggested order for presenting to leadership (about 20 minutes). Each step opens the right screen; the 'Present as' button switches the demo user first.",
        actions: `<a class="btn" href="#/system/inventory">${icon("list")}Screen list</a><a class="btn" href="#/system/design">${icon("grid")}Design system</a><button class="btn" id="demo-reset">${icon("refresh")}Reset data before demo</button>` })}
      <div class="banner banner-proposed mb-4">${icon("flag")}<div><span class="banner-title">Say this up front:</span> everything marked with a dashed violet tag is a proposal or assumption, not a confirmed decision. The open decisions are listed under Organization › Assumptions and decisions.</div></div>
      <div class="stack">${JOURNEYS.map(j => `<div class="card"><div class="card-head"><span class="tag">${j.id}</span><div class="card-title">${esc(j.title)}</div><span class="help hide-sm">${esc(j.story)}</span>${j.as ? `<button class="btn btn-sm" data-as="${j.as}">${icon("user", "icon-sm")}Present as ${esc(F.name(S.user(j.as)))}</button>` : ""}</div>
        <ol class="list" style="list-style:none">${j.steps.map((s, i) => `<li class="list-item"><span class="step-num" style="width:22px;height:22px;font-size:var(--fs-11)">${i + 1}</span><span class="grow" style="align-self:center">${esc(s[0])}</span>${s[1] ? `<a class="btn btn-sm btn-ghost" href="${s[1]}" ${j.as ? `data-go-as="${j.as}"` : ""}>Open${icon("arrowRight", "icon-sm")}</a>` : ""}</li>`).join("")}</ol></div>`).join("")}</div>`,
      mount(root) {
        const sw = (id) => { if (S.user(id) && S.user(id).status === "active") { S.state.session = { userId: id }; S.save(); } };
        root.querySelectorAll("[data-as]").forEach(b => b.onclick = () => { sw(b.dataset.as); UI.toast("Presenting as " + F.name(S.user(b.dataset.as)), ROLES[S.user(b.dataset.as).role].name, "info"); window.HR.render(); });
        root.querySelectorAll("[data-go-as]").forEach(a => a.addEventListener("click", () => sw(a.dataset.goAs)));
        root.querySelector("#demo-reset").onclick = () => { S.reset(); S.state.session = { userId: me.id }; S.save(); UI.toast("Sample data restored"); window.HR.render(); };
      } };
  } });
})();
