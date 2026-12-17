/* =========================================================================
   PHASE 3 — Director workspace · PHASE 4 — COO workspace
   SCR-020 Director dashboard · SCR-022 Departments · SCR-027 Approval overview · SCR-028 Activity
   SCR-030 COO dashboard · SCR-031 Pending approvals · SCR-034 Approval history
   (SCR-032/033 request details and actions are served by #/requests/:id)
   ========================================================================= */
(function () {
  const { S, P, F, UI, R, ROLES, SEED, icon, esc } = window.HR;
  const W = window.HR.W;

  const pipeline = () => {
    const stages = ["finance", "director", "coo", "hr"];
    return `<div class="grid" style="grid-template-columns:repeat(${stages.length + 1},minmax(0,1fr));gap:8px">${stages.concat(["approved"]).map((s, i) => { const l = W.byStage(s); return `<a href="#/requests" class="card" style="padding:12px;color:inherit;text-decoration:none;${i < stages.length ? "" : "background:var(--success-bg)"}"><div class="help">${i < stages.length ? "Step " + (i + 1) : "Done"}</div><div style="font-weight:600;font-size:var(--fs-13)">${W.STAGE[s].label}</div><div class="kpi-value" style="font-size:var(--fs-24)">${l.length}</div><div class="help">request${l.length === 1 ? "" : "s"}</div></a>`; }).join("")}</div>
      <div class="help mt-2">This order of steps is proposed ${UI.assumption("A-07", "Order proposed; pending confirmation (Q-005).")}. ${W.byStage("returned").length} sent back to HR · ${W.byStage("rejected").length} rejected.</div>`;
  };
  const decisionsBy = (role) => { const out = []; S.state.paf.forEach(p => p.history.forEach(h => { if (h.stage === role && ["approved", "returned", "rejected"].includes(h.action)) out.push({ p, h }); })); return out.sort((a, b) => b.h.at.localeCompare(a.h.at)); };
  const decBadge = (a) => a === "approved" ? '<span class="badge badge-success">Approved</span>' : a === "returned" ? '<span class="badge badge-warning">Sent back</span>' : '<span class="badge badge-danger">Rejected</span>';
  const queueRows = (list, me) => list.length ? `<table class="table"><thead><tr><th>Request</th><th>Annual cost</th><th>Finance</th><th>Waiting</th><th></th></tr></thead><tbody>${list.map(p => `<tr class="clickable" onclick="location.hash='#/requests/${p.id}'"><td><div style="font-weight:500">${p.id} · ${esc(p.title)}</div><div class="help">${esc((S.dept(p.dept) || {}).name)} · ${F.plural(p.headcount, "position")}</div></td><td class="num">${F.money(W.cost(p))}</td><td>${p.finance && p.finance.decision === "verified" ? '<span class="badge badge-success">Verified</span>' : '<span class="badge">—</span>'}</td><td class="num" style="color:${W.daysWaiting(p) > 5 ? "var(--warning-text)" : "inherit"}">${W.daysWaiting(p)} d</td><td class="actions"><a class="btn btn-sm btn-primary" href="#/requests/${p.id}">Review</a></td></tr>`).join("")}</tbody></table>`
    : UI.empty("check", "Nothing waiting for you", "Requests appear here after Finance verifies them" + (me.role === "coo" ? " and the Director approves." : "."));
  const evShort = (e) => `<li class="list-item"><span class="feed-icon ${/revoked|suspended|returned|rejected/.test(e.event) ? "warn" : /granted|created|invited|verified|approved|activated/.test(e.event) ? "ok" : ""}">${icon(/permission|template/.test(e.event) ? "key" : /hr-req/.test(e.event) ? "file" : /auth/.test(e.event) ? "lock" : "user", "icon-sm")}</span><div class="grow"><div><b>${esc(F.name(S.user(e.actor)))}</b> ${esc(e.detail)}</div>${e.target && e.target.startsWith("PAF") ? `<div><a href="#/requests/${e.target}">Open request ${e.target}</a></div>` : ""}</div><span class="time">${F.rel(e.at)}</span></li>`;
  const todosFor = (me, queue, team) => {
    const t = queue.map(p => ({ tone: W.daysWaiting(p) > 5 ? "warn" : "info", icon: "fileCheck", title: `Decide on the ${esc(p.title)} request`, sub: `${esc((S.dept(p.dept) || {}).name)} · ${F.plural(p.headcount, "position")} · ${F.money(W.cost(p))} a year · waiting ${W.daysWaiting(p)} day${W.daysWaiting(p) === 1 ? "" : "s"}`, href: "#/requests/" + p.id, cta: "Review" }));
    if (P.has(me, "hr-recruit.offer.approve")) S.state.offers.filter(o => o.status === "pending").forEach(o => { const c = (window.HR.RC && window.HR.RC.cand(o.cand)) || {}; t.push({ tone: "info", icon: "shield", title: `Approve a job offer for ${esc((c.first || "") + " " + (c.last || ""))}`, sub: `${F.money(o.salary)} a year · prepared by HR`, href: "#/offers/" + o.id, cta: "Review offer" }); });
    const inv = team.filter(u => u.status === "invited");
    if (inv.length) t.push({ tone: "", icon: "mail", title: `${inv.length} ${inv.length === 1 ? "person has" : "people have"} not accepted their invitation`, sub: inv.slice(0, 3).map(u => esc(F.name(u))).join(", "), href: "#/users", cta: "See users", primary: false });
    return t;
  };
  const scoped = (me) => { const ids = new Set(P.visibleUsers(me).map(u => u.id)); return S.state.audit.filter(e => ids.has(e.actor) || ids.has(e.target) || (e.target || "").startsWith("PAF")); };

  /* ---------------- SCR-020 Director dashboard ---------------- */
  window.HR_SCREENS.directorDashboard = function (me) {
    const queue = W.queueFor(me), team = P.visibleUsers(me).filter(u => u.id !== me.id && u.status !== "deactivated");
    const approvedQ = S.state.paf.filter(p => p.history.some(h => h.action === "released" && h.at >= "2026-10-01"));
    const inFlight = S.state.paf.filter(p => W.IN_FLIGHT.includes(p.stage));
    return { title: "Dashboard", html: `
      ${UI.pageHeader({ title: `${window.HR.greet()}, ${esc(me.first)}`, sub: queue.length ? `You have ${queue.length} decision${queue.length === 1 ? "" : "s"} waiting. Start with the list below.` : "Nothing is waiting for your decision right now.",
        actions: queue[0] ? `<a class="btn btn-primary" href="#/requests/${queue[0].id}">${icon("fileCheck")}Review next request</a>` : "" })}
      <div class="stack">
        ${UI.todos(todosFor(me, queue, team))}
        ${UI.stats([
          { label: "Waiting for my decision", value: queue.length, meta: queue.length ? F.money(queue.reduce((a, p) => a + W.cost(p), 0)) + " a year in total" : "All clear", href: "#/approvals", icon: "fileCheck" },
          { label: "Requests being approved", value: inFlight.length, meta: inFlight.reduce((a, p) => a + p.headcount, 0) + " positions", href: "#/requests", icon: "file" },
          { label: "People I manage", value: team.length, meta: team.filter(u => u.status === "invited").length + " have not accepted their invitation yet", href: "#/users", icon: "users" }])}
        <div><a class="btn" href="#/users/new?fresh=1">${icon("userPlus")}Create a user account</a></div>
        ${UI.more("More information", `
          <div class="card"><div class="card-head"><div class="card-title">Where requests are in the approval process</div></div><div class="card-body">${pipeline()}</div></div>
          <div class="card"><div class="card-head"><div class="card-title">Departments</div><a class="btn btn-sm btn-ghost" href="#/departments">Manage departments</a></div>
            <table class="table"><thead><tr><th>Department</th><th>People</th><th>Requests in progress</th></tr></thead><tbody>${S.state.departments.filter(d => d.status === "active").map(d => `<tr><td>${esc(d.name)}</td><td class="num">${S.state.users.filter(u => u.dept === d.id && u.status !== "deactivated").length}</td><td class="num">${inFlight.filter(p => p.dept === d.id).length || "None"}</td></tr>`).join("")}</tbody></table></div>
          <div class="card"><div class="card-head"><div class="card-title">User accounts by role</div><a class="btn btn-sm btn-ghost" href="#/users">Manage users</a></div>
            <table class="table"><tbody>${["coo", "finance", "hr", "delegate"].map(r => { const l = team.filter(u => u.role === r); return `<tr><td>${UI.roleChip(r)}</td><td class="num">${F.plural(l.length, "account")}</td><td class="num">${l.filter(u => Object.keys(u.overrides || {}).length).length} with individual changes</td><td class="actions"><a class="btn btn-sm" href="#/users/new?role=${r}&fresh=1">${icon("plus", "icon-sm")}Add</a></td></tr>`; }).join("")}</tbody></table>
            <div class="card-foot"><a href="#/roles">Change what each role can do</a> · <a href="#/org">Organization settings</a></div></div>
          <div class="card"><div class="card-head"><div class="card-title">Recent activity</div><a class="btn btn-sm btn-ghost" href="#/activity">See all activity</a></div><ul class="list">${scoped(me).slice(0, 5).map(evShort).join("")}</ul></div>`)}
      </div>` };
  };

  /* ---------------- SCR-030 COO dashboard ---------------- */
  window.HR_SCREENS.cooDashboard = function (me) {
    const queue = W.queueFor(me), dec = decisionsBy("coo"), upcoming = W.byStage("director");
    const durations = S.state.paf.filter(p => p.stage === "approved").map(p => (new Date(p.history.find(h => h.action === "released").at) - new Date(p.submittedAt)) / 864e5);
    const avg = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : null;
    const byDept = {}; S.state.paf.filter(p => W.IN_FLIGHT.includes(p.stage) || p.stage === "approved").forEach(p => { const d = byDept[p.dept] = byDept[p.dept] || { n: 0, cost: 0 }; d.n += p.headcount; d.cost += W.cost(p); });
    const maxN = Math.max.apply(null, Object.values(byDept).map(x => x.n).concat([1]));
    return { title: "Dashboard", html: `
      ${UI.pageHeader({ title: `${window.HR.greet()}, ${esc(me.first)}`, sub: queue.length ? `You have ${queue.length} request${queue.length === 1 ? "" : "s"} to approve. Start with the list below.` : "Nothing is waiting for your approval right now.",
        actions: queue[0] ? `<a class="btn btn-primary" href="#/requests/${queue[0].id}">${icon("fileCheck")}Review next request</a>` : "" })}
      <div class="stack">
        ${UI.todos(todosFor(me, queue, P.visibleUsers(me).filter(u => u.id !== me.id)))}
        ${UI.stats([
          { label: "Waiting for my approval", value: queue.length, meta: queue.length ? "Oldest has waited " + Math.max.apply(null, queue.map(W.daysWaiting)) + " days" : "All clear", href: "#/approvals", icon: "clock" },
          { label: "Coming to me next", value: upcoming.length, meta: "With the Director now", icon: "arrowRight" },
          { label: "Decisions I've made", value: dec.length, meta: dec.filter(d => d.h.action === "approved").length + " approved", href: "#/approvals/history", icon: "check" }])}
        ${UI.more("More information", `
          <div class="card"><div class="card-head"><div class="card-title">My recent decisions</div><a class="btn btn-sm btn-ghost" href="#/approvals/history">See all</a></div><ul class="list">${dec.slice(0, 5).map(d => `<li class="list-item"><div class="grow"><a href="#/requests/${d.p.id}" style="font-weight:600">${esc(d.p.title)}</a> <span class="secondary">(${d.p.id})</span>${d.h.reason ? `<div class="secondary">${esc(d.h.reason)}</div>` : ""}</div><div style="text-align:right">${decBadge(d.h.action)}<div class="time">${F.date(d.h.at)}</div></div></li>`).join("") || `<li class="list-item muted">No decisions yet.</li>`}</ul></div>
          <div class="card"><div class="card-head"><div class="card-title">Where requests are in the approval process</div></div><div class="card-body">${pipeline()}</div></div>
          <div class="card"><div class="card-head"><div class="card-title">Positions requested or approved, by department</div></div><div class="card-body">
            ${Object.entries(byDept).map(([d, v]) => `<div class="bar-row" style="grid-template-columns:180px 1fr 200px"><span>${esc((S.dept(d) || {}).name)}</span><div class="bar-track"><div class="bar-fill" style="width:${v.n / maxN * 100}%;background:var(--role-coo)"></div></div><span class="num" style="text-align:right">${v.n} positions · ${F.money(v.cost)}</span></div>`).join("")}
            <p class="help mt-3">On average, a request takes ${avg != null ? avg + " days" : "—"} from submission to release. Time-to-fill figures need hiring and time-tracking data, which come later.</p></div></div>`)}
      </div>` };
  };

  /* ---------------- SCR-027 / SCR-031 Approvals (Director overview, COO pending) ---------------- */
  let apTab = "mine";
  R.add("/approvals", { perm: "hr-req.leadership-approval.view", render(p, q, me) {
    const mine = W.queueFor(me);
    const isDir = me.role === "director", isCoo = me.role === "coo";
    const tabs = [["mine", isDir || isCoo ? "Waiting for me" : "Waiting for leadership", isDir || isCoo ? mine : W.byStage("director").concat(W.byStage("coo"))],
      ["upstream", isCoo ? "Coming to me next" : "Still with Finance", isCoo ? W.byStage("director") : W.byStage("finance")],
      ["all", "All being approved", S.state.paf.filter(x => W.IN_FLIGHT.includes(x.stage))]];
    if (!tabs.some(t => t[0] === apTab)) apTab = "mine";
    const set = tabs.find(t => t[0] === apTab)[2];
    return { title: "Waiting for my approval", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Waiting for my approval"]], title: "Waiting for my approval",
        sub: isCoo ? "Requests that Finance has checked and the Director has approved. Click Review to decide." : "Requests that Finance has checked. Click Review to decide.",
        actions: `<a class="btn" href="#/approvals/history">${icon("clock")}My past decisions</a>` })}
      <div class="card"><div class="tabs">${tabs.map(t => `<button class="tab ${apTab === t[0] ? "active" : ""}" data-tab="${t[0]}">${t[1]}<span class="count">${t[2].length}</span></button>`).join("")}</div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Job</th><th>Positions</th><th>Yearly cost</th><th>Status</th><th>Waiting</th><th></th></tr></thead><tbody>
        ${set.length ? set.map(x => `<tr class="clickable" data-id="${x.id}"><td><div style="font-weight:600">${esc(x.title)}</div><div class="help">${esc((S.dept(x.dept) || {}).name)} · ${x.id}</div></td><td class="num">${x.headcount}</td><td class="num">${F.money(W.cost(x))}</td>
          <td>${W.badge(x)}</td><td class="num">${W.daysWaiting(x)} day${W.daysWaiting(x) === 1 ? "" : "s"}</td>
          <td class="actions">${x.stage === me.role && P.can("hr-req.leadership-approval.approve") ? `<a class="btn btn-primary" href="#/requests/${x.id}">Review</a>` : `<a class="btn btn-sm" href="#/requests/${x.id}">View</a>`}</td></tr>`).join("")
          : `<tr><td colspan="6">${UI.empty("check", "Nothing here", apTab === "mine" ? "No requests are waiting for your decision." : "No requests at this stage.")}</td></tr>`}
        </tbody></table></div>
        </div>
      <div class="mt-6">${UI.more("Where all requests are in the approval process", `<div class="card-body">${pipeline()}</div>`)}</div>`,
      mount(root) {
        root.querySelectorAll("[data-tab]").forEach(t => t.onclick = () => { apTab = t.dataset.tab; window.HR.render(); });
        root.querySelector("tbody").addEventListener("click", e => { if (e.target.closest("a")) return; const tr = e.target.closest("tr[data-id]"); if (tr) R.go("#/requests/" + tr.dataset.id); });
      } };
  } });

  /* ---------------- SCR-034 Approval history ---------------- */
  R.add("/approvals/history", { perm: "hr-req.leadership-approval.view", render(p, q, me) {
    const role = me.role === "coo" ? "coo" : "director";
    const dec = q.all ? decisionsBy("director").concat(decisionsBy("coo")).sort((a, b) => b.h.at.localeCompare(a.h.at)) : decisionsBy(role);
    return { title: "Approval history", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Approval history"]], title: "Approval history", sub: q.all ? "Director and COO decisions." : ROLES[role].name + " decisions on position requests, with reasons.",
        actions: `<div class="segmented"><a class="btn btn-sm ${q.all ? "" : "btn-primary"}" href="#/approvals/history">${ROLES[role].name}</a><a class="btn btn-sm ${q.all ? "btn-primary" : ""}" href="#/approvals/history?all=1">All leadership</a></div>` })}
      <div class="grid g-3 mb-4">${["approved", "returned", "rejected"].map(a => `<div class="card kpi"><span class="kpi-label">${decBadge(a)}</span><span class="kpi-value">${dec.filter(d => d.h.action === a).length}</span></div>`).join("")}</div>
      <div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Decided</th><th>Request</th><th>Stage</th><th>Decision</th><th>Reason / comment</th><th>By</th><th>Current status</th></tr></thead><tbody>
        ${dec.length ? dec.map(d => `<tr class="clickable" onclick="location.hash='#/requests/${d.p.id}'"><td class="num">${F.dateTime(d.h.at)}</td><td><div class="mono">${d.p.id}</div><div style="font-weight:500">${esc(d.p.title)}</div></td><td>${W.STAGE[d.h.stage].label}</td><td>${decBadge(d.h.action)}</td><td class="secondary" style="max-width:300px">${esc(d.h.reason || d.h.note || "—")}</td><td>${esc(F.name(S.user(d.h.actor)))}</td><td>${W.badge(d.p)}</td></tr>`).join("")
          : `<tr><td colspan="7">${UI.empty("clock", "No decisions yet", "Approvals, returns and rejections will be listed here.")}</td></tr>`}
      </tbody></table></div></div>` };
  } });

  /* ---------------- SCR-022 Department management ---------------- */
  async function deptForm(me, d) {
    const heads = S.state.users.filter(u => u.status === "active" && u.role !== "delegate");
    const isNew = !d; d = d || { name: "", code: "", costCenter: "", location: "", head: "" };
    return UI.modal({ title: isNew ? "Add department" : "Edit " + esc(d.name), body: `<div class="form-grid">
        <div class="field full"><label for="dd-name">Name<span class="req">*</span></label><input class="input" id="dd-name" value="${esc(d.name)}"></div>
        <div class="field"><label for="dd-code">Code<span class="req">*</span></label><input class="input" id="dd-code" maxlength="4" value="${esc(d.code)}" ${isNew ? "" : "disabled"}>${isNew ? "" : '<div class="help">Codes are permanent: they appear in audit records.</div>'}</div>
        <div class="field"><label for="dd-cc">Cost centre<span class="req">*</span></label><input class="input" id="dd-cc" value="${esc(d.costCenter)}" placeholder="CC-6000"></div>
        <div class="field"><label for="dd-loc">Location</label><input class="input" id="dd-loc" value="${esc(d.location)}"></div>
        <div class="field"><label for="dd-head">Department head</label><select class="select" id="dd-head"><option value="">Not assigned</option>${heads.map(u => `<option value="${u.id}" ${d.head === u.id ? "selected" : ""}>${esc(F.name(u))} — ${ROLES[u.role].name}</option>`).join("")}</select></div>
      </div><div class="error-text mt-3" id="dd-err" hidden>${icon("alert", "icon-sm")}<span></span></div>`,
      actions: [{ label: "Cancel", value: null }, { label: isNew ? "Add department" : "Save changes", cls: "btn-primary",
        validate: (m) => { const n = m.querySelector("#dd-name").value.trim(), c = m.querySelector("#dd-code").value.trim().toUpperCase(), cc = m.querySelector("#dd-cc").value.trim();
          const msg = !n ? "Enter a name." : !c ? "Enter a code." : isNew && S.state.departments.some(x => x.code === c) ? "That code is already used." : !cc ? "Enter a cost centre." : "";
          m.querySelector("#dd-err span").textContent = msg; m.querySelector("#dd-err").hidden = !msg; return !msg; },
        value: (m) => ({ name: m.querySelector("#dd-name").value.trim(), code: m.querySelector("#dd-code").value.trim().toUpperCase(), costCenter: m.querySelector("#dd-cc").value.trim(), location: m.querySelector("#dd-loc").value.trim() || "—", head: m.querySelector("#dd-head").value || null }) }] });
  }
  R.add("/departments", { perm: "hr-core.department.view", render(p, q, me) {
    const canC = P.can("hr-core.department.create"), canE = P.can("hr-core.department.edit"), canD = P.can("hr-core.department.delete");
    const tab = q.tab === "archived" ? "archived" : "active";
    const list = S.state.departments.filter(d => (d.status === "archived") === (tab === "archived"));
    return { title: "Departments", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Departments"]], title: "Department management", sub: "Departments, heads and cost centres. Used by users, position requests and budget lines.",
        actions: canC ? `<button class="btn btn-primary" id="d-add">${icon("plus")}Add department</button>` : "" })}
      <div class="card"><div class="tabs"><a class="tab ${tab === "active" ? "active" : ""}" href="#/departments">Active<span class="count">${S.state.departments.filter(d => d.status !== "archived").length}</span></a><a class="tab ${tab === "archived" ? "active" : ""}" href="#/departments?tab=archived">Archived<span class="count">${S.state.departments.filter(d => d.status === "archived").length}</span></a></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Code</th><th>Department</th><th>Head</th><th>Cost centre</th><th>Location</th><th>Users</th><th>Open requests</th><th>Budget lines</th><th></th></tr></thead><tbody>
        ${list.length ? list.map(d => { const head = d.head ? S.user(d.head) : null; return `<tr><td class="mono">${d.code}</td><td style="font-weight:500">${esc(d.name)}</td><td>${head ? UI.person(head, head.title) : '<span class="badge badge-warning">No head</span>'}</td><td class="mono">${esc(d.costCenter)}</td><td>${esc(d.location)}</td>
          <td class="num">${S.state.users.filter(u => u.dept === d.id && u.status !== "deactivated").length}</td><td class="num">${S.state.paf.filter(x => x.dept === d.id && W.IN_FLIGHT.includes(x.stage)).length || "—"}</td><td class="num">${S.state.budgets.filter(b => b.dept === d.id).length || "—"}</td>
          <td class="actions">${canE || canD ? `<button class="btn btn-sm" data-menu="${d.id}" aria-label="Options for ${esc(d.name)}">Options ${icon("chevronDown", "icon-sm")}</button>` : ""}</td></tr>`; }).join("")
          : `<tr><td colspan="9">${UI.empty("building", tab === "archived" ? "No archived departments" : "No departments", tab === "archived" ? "Archived departments stay here for the activity log." : "Add the first department.")}</td></tr>`}
        </tbody></table></div><div class="table-foot"><span>Archive = soft delete. Departments with active users or open requests can't be archived.</span></div></div>`,
      mount(root) {
        const add = root.querySelector("#d-add");
        if (add) add.onclick = async () => { const r = await deptForm(me); if (!r) return; const id = "d-" + r.code.toLowerCase(); S.state.departments.push(Object.assign({ id, status: "active" }, r)); S.log("hr-core.department.created", id, "Created department " + r.name + " (" + r.code + ")."); S.save(); UI.toast("Department added", r.name); window.HR.render(); };
        root.querySelectorAll("[data-menu]").forEach(b => b.onclick = () => {
          const d = S.dept(b.dataset.menu), items = [];
          if (canE && d.status !== "archived") items.push({ label: "Edit department", icon: "edit", onClick: async () => { const r = await deptForm(me, d); if (!r) return; const before = { name: d.name, head: d.head, costCenter: d.costCenter, location: d.location }; Object.assign(d, { name: r.name, head: r.head, costCenter: r.costCenter, location: r.location }); S.log("hr-core.department.updated", d.id, "Updated department " + d.name + ".", { before, after: r }); S.save(); UI.toast("Department saved"); window.HR.render(); } });
          if (canD && d.status !== "archived") items.push({ label: "Archive department", icon: "ban", danger: true, onClick: async () => {
            const users = S.state.users.filter(u => u.dept === d.id && u.status !== "deactivated").length, reqs = S.state.paf.filter(x => x.dept === d.id && W.IN_FLIGHT.includes(x.stage)).length;
            if (users || reqs) { UI.modal({ title: "Can't archive " + esc(d.name), iconName: "alert", tone: "danger", body: `<p>${F.plural(users, "active user")} and ${F.plural(reqs, "open request")} belong to this department. Move them first.</p>` }); return; }
            const r = await UI.confirm({ title: "Archive " + esc(d.name) + "?", body: "It disappears from selection lists but stays in records and the activity log.", confirmLabel: "Archive", danger: true, reason: true });
            if (!r) return; d.status = "archived"; S.log("hr-core.department.archived", d.id, "Archived department " + d.name + ".", { reason: r.reason }); S.save(); UI.toast("Department archived"); window.HR.render(); } });
          if (d.status === "archived" && canE) items.push({ label: "Restore", icon: "refresh", onClick: () => { d.status = "active"; S.log("hr-core.department.restored", d.id, "Restored department " + d.name + "."); S.save(); window.HR.render(); } });
          if (items.length) UI.menu(b, items);
        });
      } };
  } });

  /* ---------------- SCR-028 User activity and access history ---------------- */
  let actF = { q: "", user: "" };
  R.add("/activity", { perm: "hr-core.audit-log.view", render(p, q, me) {
    const tab = q.tab || "all";
    const evs = scoped(me);
    const people = P.visibleUsers(me).filter(u => u.status !== "deactivated");
    const filt = { all: () => true, access: e => /permission|role_template|user\.(created|invited|suspended|deactivated|reactivated|activated)/.test(e.event), signin: e => /\.auth\./.test(e.event), requests: e => /hr-req/.test(e.event) }[tab] || (() => true);
    const tabs = [["all", "Everything"], ["access", "Access changes"], ["signin", "Sign-ins"], ["requests", "Position requests"], ["people", "By person"]];
    return { title: "Activity", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Activity"]], title: "Activity log", sub: me.role === "superadmin" ? "Everything people have done in the system, newest first." : "What the people you manage have done, and activity on position requests. Newest first." })}
      <div class="card"><div class="tabs">${tabs.map(t => `<a class="tab ${tab === t[0] ? "active" : ""}" href="#/activity?tab=${t[0]}">${t[1]}</a>`).join("")}</div>
      ${tab === "people" ? `<div class="table-wrap"><table class="table"><thead><tr><th>Person</th><th>Status</th><th>Last active</th><th>Sign-ins (last 30 days)</th></tr></thead><tbody>
          ${people.map(u => { const mine = S.state.audit.filter(e => e.target === u.id || e.actor === u.id); return `<tr class="clickable" onclick="location.hash='#/users/${u.id}?tab=activity'"><td>${UI.person(u, ROLES[u.role].name)}</td><td>${UI.userStatus(u.status)}</td><td class="num">${F.rel(u.lastActive)}</td>
            <td class="num">${mine.filter(e => /signed_in/.test(e.event) && e.actor === u.id).length}</td></tr>`; }).join("")}</tbody></table></div>`
        : `<div class="toolbar"><div class="search">${icon("search")}<input class="input" id="ac-q" aria-label="Search activity" placeholder="Search, for example a name or job title" value="${esc(actF.q)}"></div>
          <select class="select" id="ac-user" aria-label="Person"><option value="">Everyone</option>${people.map(u => `<option value="${u.id}" ${actF.user === u.id ? "selected" : ""}>${esc(F.name(u))}</option>`).join("")}</select><span style="flex:1"></span><span class="help" id="ac-count"></span></div>
          <ul class="list" id="ac-list"></ul>`}
      </div>`,
      mount(root) {
        const list = root.querySelector("#ac-list"); if (!list) return;
        const draw = () => {
          const rows = evs.filter(filt).filter(e => (!actF.user || e.actor === actF.user || e.target === actF.user) && (!actF.q || (e.detail + e.event + e.target).toLowerCase().includes(actF.q.toLowerCase()))).slice(0, 60);
          root.querySelector("#ac-count").textContent = rows.length + " entries";
          list.innerHTML = rows.length ? rows.map(evShort).join("") : `<li>${UI.empty("activity", "No activity", "Nothing matches these filters.")}</li>`;
        };
        root.querySelector("#ac-q").oninput = e => { actF.q = e.target.value; draw(); };
        root.querySelector("#ac-user").onchange = e => { actF.user = e.target.value; draw(); };
        draw();
      } };
  } });
})();
