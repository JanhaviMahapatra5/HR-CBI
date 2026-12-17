/* =========================================================================
   Position request workflow (HR-REQ) — shared by HR, Finance, Director, COO
   Engine W · SCR-051 list · SCR-052 create/edit · SCR-053 detail + approval actions
   Route order is PROPOSED (A-07, Q-005) and read from config.approvalRoute.
   ========================================================================= */
(function () {
  const { S, P, F, UI, R, ROLES, SEED, icon, esc } = window.HR;

  /* ======================= ENGINE ======================= */
  const STAGE = {
    draft: { label: "Draft", cls: "" },
    finance: { label: "Finance budget check", cls: "badge-info" },
    director: { label: "Director approval", cls: "badge-info" },
    coo: { label: "COO approval", cls: "badge-info" },
    hr: { label: "Ready for HR to release", cls: "badge-info" },
    approved: { label: "Approved", cls: "badge-success" },
    returned: { label: "Sent back to HR", cls: "badge-warning" },
    rejected: { label: "Rejected", cls: "badge-danger" },
    withdrawn: { label: "Withdrawn", cls: "" }
  };
  const ACTION_TXT = { created: "created the request", submitted: "sent it to Finance for a budget check", resubmitted: "resubmitted after changes", verified: "confirmed the budget",
    returned: "sent the request back to HR", rejected: "rejected the request", approved: "approved", released: "released the position so hiring can start", withdrawn: "withdrew the request", edited: "edited the request" };
  const CHECKS = [["funding", "Source of the money"], ["budget", "Enough money in the budget"], ["wage", "Salary meets the minimum"]];
  const IN_FLIGHT = ["finance", "director", "coo", "hr"];

  const W = {
    STAGE, CHECKS, IN_FLIGHT,
    route() { return S.state.config.approvalRoute; },
    get(id) { return S.state.paf.find(p => p.id === id); },
    budget(code) { return S.state.budgets.find(b => b.code === code); },
    available(b) { return b.allocated - b.committed; },
    cost(p) { return Math.round((+p.salaryMax || 0) * (+p.headcount || 0) * (1 + S.state.config.fringeRate)); },
    pendingCost(code, exceptId) { return S.state.paf.filter(p => p.budgetCode === code && IN_FLIGHT.includes(p.stage) && p.id !== exceptId).reduce((a, p) => a + W.cost(p), 0); },
    badge(p) { const s = STAGE[p.stage]; return `<span class="badge ${s.cls}">${p.stage === "approved" && p.recruiting ? "Approved · recruiting" : IN_FLIGHT.includes(p.stage) ? "In " + s.label.toLowerCase() : s.label}</span>`; },
    next(stage) { const r = W.route(); const i = r.indexOf(stage); return i >= 0 && i < r.length - 1 ? r[i + 1] : "approved"; },
    approverFor(p, stage) {
      stage = stage || p.stage;
      if (stage === "hr" || stage === "returned" || stage === "draft") return S.user(p.requestedBy);
      const perm = stage === "finance" ? "hr-req.finance-verification.approve" : "hr-req.leadership-approval.approve";
      return S.state.users.find(u => u.role === stage && u.status === "active" && P.has(u, perm));
    },
    last(p) { return p.history[p.history.length - 1]; },
    daysWaiting(p) { return Math.max(0, Math.floor((new Date(S.now()) - new Date(W.last(p).at)) / 864e5)); },
    byStage(st) { return S.state.paf.filter(p => p.stage === st); },
    visible(me) { return S.state.paf.filter(p => p.stage !== "draft" || p.requestedBy === me.id); },
    queueFor(me) {
      if (!me) return [];
      if (me.role === "finance" && P.has(me, "hr-req.finance-verification.approve")) return W.byStage("finance");
      if ((me.role === "director" || me.role === "coo") && P.has(me, "hr-req.leadership-approval.approve")) return W.byStage(me.role);
      if (me.role === "hr" && P.has(me, "hr-req.position-request.edit")) return S.state.paf.filter(p => p.requestedBy === me.id && (p.stage === "hr" || p.stage === "returned"));
      return [];
    },
    /* automatic pre-checks shown to Finance (Finance still records the determination) */
    auto(p) {
      const b = W.budget(p.budgetCode), cost = W.cost(p), out = {};
      if (!p.fundingSource) out.funding = ["fail", "No funding source stated."];
      else if (b && b.fund !== p.fundingSource) out.funding = ["warn", `Stated source differs from the budget line's fund (${b.fund}).`];
      else if (b && b.restricted) out.funding = ["warn", "Restricted fund: confirm salaries are an allowable use and the award covers the full period."];
      else out.funding = ["pass", b ? "Matches the budget line's fund." : "Source stated; no budget line to match against."];
      if (!p.budgetCode) out.budget = ["fail", "No budget code provided."];
      else if (!b) out.budget = ["fail", `Budget code ${p.budgetCode} not found in the FY2026 budget.`];
      else {
        const avail = W.available(b) - W.pendingCost(b.code, p.id);
        if (b.dept !== p.dept) out.budget = ["warn", `Code belongs to ${(S.dept(b.dept) || {}).name}, not the requesting department.`];
        else if (avail < cost) out.budget = ["fail", `Available ${F.money(avail)} (after other pending requests) is less than the annual cost ${F.money(cost)}.`];
        else out.budget = ["pass", `Available ${F.money(avail)} covers the annual cost ${F.money(cost)}.`];
      }
      const floor = S.state.config.wageFloor;
      out.wage = +p.salaryMin >= floor ? ["pass", `Minimum ${F.money(p.salaryMin)} meets the wage floor ${F.money(floor)}.`] : ["fail", `Minimum ${F.money(p.salaryMin)} is below the wage floor ${F.money(floor)}.`];
      return out;
    },
    autoBadge(a) { return `<span class="badge ${a[0] === "pass" ? "badge-success" : a[0] === "warn" ? "badge-warning" : "badge-danger"}">${a[0] === "pass" ? "Looks fine" : a[0] === "warn" ? "Needs a look" : "Problem"}</span>`; },
    resultBadge(r) { return r === "verified" ? '<span class="badge badge-success">Confirmed</span>' : r === "not_verified" ? '<span class="badge badge-danger">Problem found</span>' : '<span class="badge">Not answered</span>'; },

    /* ---- state transitions ---- */
    act(p, action, data, me) {
      data = data || {};
      const from = p.stage, now = S.now();
      const entry = { at: now, actor: me.id, action, stage: from };
      if (data.reason) entry.reason = data.reason;
      if (data.note) entry.note = data.note;
      let to = from, ev = "", detail = "";
      if (action === "submitted" || action === "resubmitted") {
        to = W.route()[0]; p.submittedAt = now; if (action === "resubmitted") delete p.finance;
        ev = "hr-req.position_request." + action; detail = (action === "submitted" ? "Submitted " : "Resubmitted ") + p.title + " for Finance verification.";
      } else if (action === "verified") {
        to = W.next(from); p.finance = { by: me.id, at: now, checks: data.checks, decision: "verified" };
        ev = "hr-req.finance_verification.verified"; detail = "Funding, budget code and wage floor verified.";
      } else if (action === "returned") {
        to = "returned"; if (from === "finance") p.finance = { by: me.id, at: now, checks: data.checks || (p.finance || {}).checks, decision: "returned" };
        ev = (from === "finance" ? "hr-req.finance_verification" : "hr-req.leadership_approval") + ".returned"; detail = "Returned to HR at " + STAGE[from].label + ".";
      } else if (action === "rejected") {
        to = "rejected"; if (from === "finance") p.finance = { by: me.id, at: now, checks: data.checks || (p.finance || {}).checks, decision: "rejected" };
        ev = (from === "finance" ? "hr-req.finance_verification" : "hr-req.leadership_approval") + ".rejected"; detail = "Rejected at " + STAGE[from].label + ".";
      } else if (action === "approved") {
        to = W.next(from); ev = "hr-req.leadership_approval.approved"; detail = ROLES[me.role].name + " approved " + p.title + ".";
      } else if (action === "released") {
        to = "approved"; const b = W.budget(p.budgetCode); if (b) b.committed += W.cost(p);
        ev = "hr-req.position_request.released"; detail = "Released for recruiting; " + F.money(W.cost(p)) + " committed to " + p.budgetCode + ".";
      } else if (action === "withdrawn") {
        to = "withdrawn"; ev = "hr-req.position_request.withdrawn"; detail = "Withdrawn by requester.";
      }
      entry.to = to; p.history.push(entry); p.stage = to;
      S.log(ev, p.id, detail, { reason: data.reason, before: { stage: from }, after: { stage: to } });
      // notifications (in-app only; email channel proposed)
      const link = (st) => st === "finance" ? "#/finance/verify/" + p.id : "#/requests/" + p.id;
      if (IN_FLIGHT.includes(to)) { const ap = W.approverFor(p, to); if (ap && ap.id !== me.id) S.notify(ap.id, to === "hr" ? "Ready to release" : "Action needed", `${p.id} ${p.title} is waiting for ${STAGE[to].label.toLowerCase()}.`, link(to)); }
      if (me.id !== p.requestedBy && ["returned", "rejected", "approved"].includes(to) || (action === "verified" || action === "approved") && me.id !== p.requestedBy)
        S.notify(p.requestedBy, `${p.id} ${action}`, `${F.name(me)} ${ACTION_TXT[action]}${data.reason ? ": " + data.reason : ""}.`, "#/requests/" + p.id);
      if (to === "approved") ["director", "coo", "finance"].forEach(r => { const u = W.approverFor(p, r); if (u && u.id !== me.id) S.notify(u.id, "Position approved", `${p.id} ${p.title} is approved and released for recruiting.`, "#/requests/" + p.id); });
      S.save();
      return to;
    },
    /* what may this user do on this request? permission-gated vs state-gated */
    actions(me, p) {
      const out = [];
      const route = W.route();
      const myStage = route.includes(me.role) ? me.role : null;
      const own = p.requestedBy === me.id;
      if (me.role === "finance" && P.has(me, "hr-req.finance-verification.approve")) {
        if (p.stage === "finance") out.push({ key: "verify", label: "Check the budget", primary: true, href: "#/finance/verify/" + p.id });
        else if (p.stage === "draft" || p.stage === "returned") out.push({ key: "verify", label: "Check the budget", disabled: "Not submitted yet" });
      }
      if ((me.role === "director" || me.role === "coo") && P.has(me, "hr-req.leadership-approval.approve")) {
        if (p.stage === me.role) {
          if (own && S.state.config.selfProtection) out.push({ key: "approve", label: "Approve", disabled: "You can't approve your own request" });
          else { out.push({ key: "reject", label: "Reject", danger: true }); out.push({ key: "return", label: "Send back to HR" }); out.push({ key: "approve", label: "Approve", primary: true }); }
        } else if (IN_FLIGHT.includes(p.stage) && route.indexOf(p.stage) < route.indexOf(myStage)) {
          out.push({ key: "approve", label: "Approve", primary: true, disabled: "Awaiting " + STAGE[p.stage].label.toLowerCase() });
        }
      }
      if (me.role === "hr" && own && P.has(me, "hr-req.position-request.edit")) {
        if (p.stage === "draft") { if (P.has(me, "hr-req.position-request.delete")) out.push({ key: "delete", label: "Delete draft", danger: true }); out.push({ key: "edit", label: "Edit", href: "#/requests/" + p.id + "/edit" }); out.push({ key: "submit", label: "Submit", primary: true }); }
        if (p.stage === "returned") { out.push({ key: "withdraw", label: "Withdraw", danger: true }); out.push({ key: "edit", label: "Make changes and send again", primary: true, href: "#/requests/" + p.id + "/edit" }); }
        if (p.stage === "hr") out.push({ key: "release", label: "Release so hiring can start", primary: true });
        if (["finance", "director", "coo"].includes(p.stage)) out.push({ key: "withdraw", label: "Withdraw request" });
      }
      return out;
    },
    /* run an action with the right dialog */
    async run(key, p, me, after) {
      const nxt = W.next(p.stage);
      const nextTxt = nxt === "approved" ? "the request is fully approved" : "it goes to " + (W.approverFor(p, nxt) ? F.name(W.approverFor(p, nxt)) : "the next person") + " (" + STAGE[nxt].label + ")";
      let r;
      if (key === "approve") {
        r = await UI.modal({ title: "Approve the " + p.title + " request?", sub: F.plural(p.headcount, "position") + " · " + F.money(W.cost(p)) + " a year", iconName: "check", tone: "success",
          body: `<p>When you approve, ${esc(nextTxt)}.</p><div class="field mt-4"><label for="ap-note">Comment <span class="secondary" style="font-weight:400">(optional)</span></label><textarea class="textarea" id="ap-note" placeholder="HR and the next approver will see this"></textarea></div>`,
          actions: [{ label: "Cancel", value: null }, { label: "Yes, approve", cls: "btn-primary", value: m => ({ note: m.querySelector("#ap-note").value.trim() }) }] });
        if (!r) return; W.act(p, "approved", r, me); UI.toast("Request approved", p.title + (nxt === "approved" ? " is fully approved." : " has been sent to " + (W.approverFor(p, nxt) ? F.name(W.approverFor(p, nxt)) : STAGE[nxt].label) + "."));
      } else if (key === "return" || key === "reject") {
        const rej = key === "reject";
        r = await UI.confirm({ title: (rej ? "Reject the " : "Send back the ") + p.title + " request?", body: rej ? "This ends the request. HR would have to start a new one. Please say why." : "HR can make changes and send it again. It will then start again with the Finance budget check " + UI.assumption("A-17") + ". Please say what needs changing.", confirmLabel: rej ? "Yes, reject" : "Yes, send back to HR", danger: rej, reason: true });
        if (!r) return; W.act(p, rej ? "rejected" : "returned", { reason: r.reason }, me); UI.toast(rej ? "Request rejected" : "Request sent back to HR", "HR has been told and can see your reason.");
      } else if (key === "submit") {
        const a = W.auto(p), fails = CHECKS.filter(c => a[c[0]][0] === "fail");
        r = await UI.modal({ title: "Send the " + p.title + " request for approval?", sub: "It goes to: " + W.route().map(s => STAGE[s].label).join(", then ") + " " + UI.assumption("A-07"),
          body: fails.length ? `<div class="banner banner-warning">${icon("alert")}<div><span class="banner-title">Finance will probably send this back.</span> ${fails.map(c => esc(c[1] + ": " + a[c[0]][1])).join(" ")}</div></div>` : `<p>Finance checks the budget first.</p>`,
          actions: [{ label: "Cancel", value: null }, { label: "Yes, send it", cls: "btn-primary", value: true }] });
        if (!r) return; W.act(p, p.history.some(h => h.action === "submitted") ? "resubmitted" : "submitted", {}, me); UI.toast("Request sent", "Finance has been told and will check the budget.");
      } else if (key === "release") {
        r = await UI.modal({ title: "Release " + p.title + " so hiring can start?", iconName: "check", tone: "success", body: `<p>Everyone has approved. Releasing sets aside ${F.money(W.cost(p))} a year from the budget, and you can then create the job advert.</p>`, actions: [{ label: "Cancel", value: null }, { label: "Yes, release", cls: "btn-primary", value: true }] });
        if (!r) return; W.act(p, "released", {}, me); p.recruiting = false; S.save(); UI.toast("Position released", "You can now create the job posting.");
      } else if (key === "withdraw") {
        r = await UI.confirm({ title: "Withdraw the " + p.title + " request?", body: "The request stops here and the approvers are told. Please say why.", confirmLabel: "Yes, withdraw", danger: true, reason: true });
        if (!r) return; W.act(p, "withdrawn", { reason: r.reason }, me); UI.toast("Request withdrawn");
      } else if (key === "delete") {
        r = await UI.confirm({ title: "Delete draft " + p.id + "?", body: "Drafts were never submitted, so nothing else references them. This can't be undone.", confirmLabel: "Delete draft", danger: true });
        if (!r) return; S.state.paf = S.state.paf.filter(x => x.id !== p.id); S.log("hr-req.position_request.deleted", p.id, "Deleted draft " + p.title + "."); S.save(); UI.toast("Draft deleted"); R.go("#/requests"); return;
      }
      if (after) after(); else window.HR.render();
    },
    actionButtons(me, p) {
      return W.actions(me, p).map(a => a.disabled ? `<span title="${esc(a.disabled)}"><button class="btn ${a.primary ? "btn-primary" : ""}" disabled>${a.key === "approve" ? icon("check") : ""}${esc(a.label)}</button></span><span class="help" style="align-self:center">${icon("clock", "icon-sm")} ${esc(a.disabled)}</span>`
        : a.href ? `<a class="btn ${a.primary ? "btn-primary" : ""}" href="${a.href}">${esc(a.label)}</a>`
        : `<button class="btn ${a.primary ? "btn-primary" : a.danger ? "btn-danger-ghost" : ""}" data-act="${a.key}">${a.key === "approve" || a.key === "release" ? icon("check") : a.key === "reject" ? icon("x") : a.key === "return" ? icon("arrowLeft") : ""}${esc(a.label)}</button>`).join("");
    },
    bindActions(root, me, p, after) { root.querySelectorAll("[data-act]").forEach(b => b.onclick = () => W.run(b.dataset.act, p, me, after)); },
    timeline(p) {
      const route = W.route();
      const done = {}; p.history.forEach(h => { if (["verified", "approved", "released"].includes(h.action)) done[h.stage] = h; });
      const stopped = ["returned", "rejected", "withdrawn"].includes(p.stage) ? W.last(p) : null;
      const sub = p.history.filter(h => h.action === "submitted" || h.action === "resubmitted").pop();
      const items = [`<li><span class="tl-dot ${sub ? "done" : "current"}">${sub ? icon("check", "icon-sm") : ""}</span><b>HR Manager submits</b><div class="help">${sub ? esc(F.name(S.user(sub.actor))) + " · " + F.dateTime(sub.at) : "Draft"}</div></li>`];
      route.forEach(st => {
        const d = done[st], cur = p.stage === st, ap = W.approverFor(p, st);
        const stop = stopped && stopped.stage === st;
        items.push(`<li><span class="tl-dot ${d ? "done" : cur ? "current" : stop ? "" : "proposed"}" style="${stop ? "background:var(--danger);border-color:var(--danger);color:#fff" : ""}">${d ? icon("check", "icon-sm") : stop ? icon("x", "icon-sm") : ""}</span>
          <b>${STAGE[st].label}</b> <span class="help">${ap ? esc(F.name(ap)) : "Unassigned"}</span>
          <div class="help">${d ? ACTION_TXT[d.action] + " · " + F.dateTime(d.at) : cur ? "Waiting " + F.plural(W.daysWaiting(p), "day") : stop ? cap(stopped.action) + " · " + F.dateTime(stopped.at) : "Upcoming"}</div></li>`);
      });
      return `<ul class="timeline">${items.join("")}</ul>`;
    }
  };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  window.HR.W = W;

  /* ======================= SCR-051 Position request list ======================= */
  let lf = { tab: "all", q: "", dept: "" };
  R.add("/requests", { perm: "hr-req.position-request.view", render(p, q, me) {
    const all = W.visible(me);
    const mine = W.queueFor(me);
    const tabs = (mine.length ? [["action", "Needs my action", mine]] : []).concat([["all", "All", all], ["review", "Being approved", all.filter(x => IN_FLIGHT.includes(x.stage))], ["returned", "Sent back", all.filter(x => x.stage === "returned")],
      ["approved", "Approved", all.filter(x => x.stage === "approved")], ["closed", "Closed", all.filter(x => x.stage === "rejected" || x.stage === "withdrawn")]]);
    if (all.some(x => x.stage === "draft")) tabs.push(["draft", "Drafts", all.filter(x => x.stage === "draft")]);
    if (!tabs.some(t => t[0] === lf.tab)) lf.tab = tabs[0][0];
    return { title: "Position requests", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Position requests"]], title: "Position requests", sub: "Requests to create or refill a job. Each one is checked by Finance, then approved by leadership. Click a request to open it.",
        actions: `${P.can("hr-req.position-request.export") ? `<button class="btn" id="r-export">${icon("download")}Export</button>` : ""}${P.can("hr-req.position-request.create") ? `<a class="btn btn-primary" href="#/requests/new">${icon("plus")}New position request</a>` : ""}` })}
      <div class="card">
        <div class="tabs" role="tablist">${tabs.map(t => `<button class="tab ${lf.tab === t[0] ? "active" : ""}" data-tab="${t[0]}">${t[1]}<span class="count">${t[2].length}</span></button>`).join("")}</div>
        <div class="toolbar"><div class="search">${icon("search")}<input class="input" id="r-q" aria-label="Search requests" placeholder="Search by job title or request number" value="${esc(lf.q)}"></div>
          <select class="select" id="r-dept" aria-label="Department"><option value="">All departments</option>${S.state.departments.map(d => `<option value="${d.id}" ${lf.dept === d.id ? "selected" : ""}>${esc(d.name)}</option>`).join("")}</select><span style="flex:1"></span><span class="help" id="r-count"></span></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Job</th><th>Positions</th><th>Yearly cost</th><th>Status</th><th>Waiting for</th></tr></thead><tbody id="r-body"></tbody></table></div>
        <div class="table-foot"><span>Yearly cost includes ${Math.round(S.state.config.fringeRate * 100)}% for benefits ${UI.assumption("A-16")}.</span></div>
      </div>`,
      mount(root) {
        const body = root.querySelector("#r-body");
        const draw = () => {
          const set = tabs.find(t => t[0] === lf.tab)[2], ql = lf.q.toLowerCase();
          const rows = set.filter(x => (!lf.dept || x.dept === lf.dept) && (!ql || (x.id + " " + x.title).toLowerCase().includes(ql)));
          root.querySelector("#r-count").textContent = rows.length + " requests";
          body.innerHTML = rows.length ? rows.map(x => { const ap = IN_FLIGHT.includes(x.stage) || x.stage === "returned" ? W.approverFor(x) : null; return `<tr class="clickable" data-id="${x.id}">
            <td><div style="font-weight:600">${esc(x.title)}</div><div class="help">${esc((S.dept(x.dept) || {}).name)} · ${x.id}</div></td>
            <td class="num">${x.headcount}</td><td class="num">${F.money(W.cost(x))}</td><td>${W.badge(x)}</td>
            <td>${ap ? `${esc(F.name(ap))}${IN_FLIGHT.includes(x.stage) ? `<div class="help" style="color:${W.daysWaiting(x) > 5 ? "var(--warning-text)" : "inherit"}">for ${W.daysWaiting(x)} day${W.daysWaiting(x) === 1 ? "" : "s"}</div>` : ""}` : '<span class="secondary">No one</span>'}</td></tr>`; }).join("")
            : `<tr><td colspan="5">${lf.tab === "action" ? UI.empty("check", "Nothing needs your action", "Requests waiting for you appear here.") : UI.empty("search", "No requests match", "Change the tab or filters.")}</td></tr>`;
        };
        root.querySelectorAll("[data-tab]").forEach(t => t.onclick = () => { lf.tab = t.dataset.tab; root.querySelectorAll("[data-tab]").forEach(x => x.classList.toggle("active", x === t)); draw(); });
        root.querySelector("#r-q").oninput = e => { lf.q = e.target.value; draw(); };
        root.querySelector("#r-dept").onchange = e => { lf.dept = e.target.value; draw(); };
        body.addEventListener("click", e => { const tr = e.target.closest("tr[data-id]"); if (tr) R.go("#/requests/" + tr.dataset.id); });
        const ex = root.querySelector("#r-export");
        if (ex) ex.onclick = () => { UI.downloadCsv("position-requests.csv", [["ID", "Position", "Department", "Headcount", "Salary min", "Salary max", "Annual cost", "Funding source", "Budget code", "Status", "Submitted"]].concat(all.map(x => [x.id, x.title, (S.dept(x.dept) || {}).name, x.headcount, x.salaryMin, x.salaryMax, W.cost(x), x.fundingSource, x.budgetCode, STAGE[x.stage].label, x.submittedAt || ""])));
          S.log("hr-req.position_request.exported", "requests", "Exported " + all.length + " position requests (CSV)."); S.save(); UI.toast("Export ready", all.length + " requests saved as CSV."); };
        draw();
      } };
  } });

  /* ======================= SCR-052 Create / edit position request ======================= */
  function formPage(me, p) {
    const isNew = !p;
    const d = p || { title: "", dept: "", headcount: 1, type: "New position", employment: "Full-time, exempt", location: "Chicago, IL", targetStart: "", salaryMin: "", salaryMax: "", fundingSource: "", budgetCode: "", justification: "" };
    const ret = p && p.stage === "returned" ? W.last(p) : null;
    const opt = (list, v) => list.map(x => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("");
    return { title: isNew ? "New position request" : "Edit " + p.id, html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Position requests", "#/requests"], [isNew ? "New request" : p.id]], title: isNew ? "New position request" : "Change the " + esc(p.title) + " request",
        sub: "Three short steps. When you send it, Finance checks the budget first, then leadership approves it " + UI.assumption("A-07") + ".", actions: `<a class="btn btn-ghost" href="${isNew ? "#/requests" : "#/requests/" + p.id}">Cancel</a>` })}
      ${ret ? `<div class="banner banner-warning mb-4">${icon("arrowLeft")}<div><span class="banner-title">${esc(F.name(S.user(ret.actor)))} sent this back.</span> What they asked for: ${esc(ret.reason || "")}</div></div>` : ""}
      <form id="paf-form" novalidate><div class="grid g-main-side">
        <div class="card"><div class="card-body">
          <div class="stepper" style="margin-top:0">${["About the job", "Pay and budget", "Why it's needed"].map((t, i) => `<button type="button" class="step" data-goto="${i}"><span class="step-num">${i + 1}</span><span class="step-label">${t}</span></button>`).join("")}</div>
          <div class="form-section" data-step="0"><div class="form-section-title">Step 1: About the job</div><div class="form-section-sub">What job is needed, and where.</div><div class="form-grid">
            <div class="field full"><label for="f-title">Job title<span class="req">*</span></label><input class="input" id="f-title" value="${esc(d.title)}" placeholder="e.g. Program Coordinator"></div>
            <div class="field"><label for="f-dept">Department<span class="req">*</span></label><select class="select" id="f-dept"><option value="">Select department</option>${S.state.departments.filter(x => x.status === "active").map(x => `<option value="${x.id}" ${d.dept === x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></div>
            <div class="field"><label for="f-type">New job or replacement?<span class="req">*</span></label><select class="select" id="f-type">${opt(["New position", "Replacement"], d.type)}</select></div>
            <div class="field"><label for="f-hc">Number of people needed<span class="req">*</span></label><input class="input" id="f-hc" type="number" min="1" max="20" value="${d.headcount}"></div>
            <div class="field"><label for="f-emp">Employment type<span class="req">*</span></label><select class="select" id="f-emp">${opt(["Full-time, exempt", "Full-time, non-exempt", "Part-time"], d.employment)}</select></div>
            <div class="field"><label for="f-loc">Location<span class="req">*</span></label><input class="input" id="f-loc" value="${esc(d.location)}"></div>
            <div class="field"><label for="f-start">When should they start?<span class="req">*</span></label><input class="input" id="f-start" type="date" value="${d.targetStart}"></div>
          </div></div>
          <div class="form-section" data-step="1" hidden><div class="form-section-title">Step 2: Pay and budget</div><div class="form-section-sub">Finance will check that the money is available and the pay meets the minimum.</div><div class="form-grid">
            <div class="field"><label for="f-min">Lowest yearly salary ($)<span class="req">*</span></label><input class="input" id="f-min" type="number" step="500" value="${d.salaryMin}"></div>
            <div class="field"><label for="f-max">Highest yearly salary ($)<span class="req">*</span></label><input class="input" id="f-max" type="number" step="500" value="${d.salaryMax}"></div>
            <div class="field"><label for="f-fund">Where does the money come from?<span class="req">*</span></label><select class="select" id="f-fund"><option value="">Choose one</option>${opt(SEED.FUNDING_SOURCES, d.fundingSource)}</select></div>
            <div class="field"><label for="f-code">Budget line<span class="req">*</span></label><select class="select" id="f-code"><option value="">Choose one</option>${S.state.budgets.map(b => `<option value="${b.code}" ${d.budgetCode === b.code ? "selected" : ""}>${esc(b.name)} (${b.code})</option>`).join("")}</select><div class="help">Filled in for you when you choose a department.</div></div>
          </div></div>
          <div class="form-section" data-step="2" hidden><div class="form-section-title">Step 3: Why it's needed</div><div class="form-section-sub">Finance, the Director and the COO will read this.</div><div class="form-grid">
            <div class="field full"><label for="f-just">Why is this job needed now?<span class="req">*</span></label><textarea class="textarea" id="f-just" rows="5" placeholder="What will this person do? What happens if the job isn't filled?">${esc(d.justification)}</textarea><div class="help">Two or three sentences (at least 40 characters).</div></div>
          </div></div>
          <div class="error-text mt-3" id="f-err" hidden></div>
          <div class="form-steps-bar mt-6"><button type="button" class="btn" id="f-back">${icon("arrowLeft")}Back</button><span class="secondary" id="f-stepno"></span>
            <div class="form-steps-actions"><button type="button" class="btn" id="f-draft">Save and finish later</button><button type="button" class="btn btn-primary" id="f-next">Next ${icon("arrowRight")}</button><button type="submit" class="btn btn-primary" id="f-submit">${icon("check")}${ret ? "Send again" : "Send for approval"}</button></div></div>
        </div></div>
        <div class="stack">
          <div class="card" style="position:sticky;top:72px"><div class="card-head"><div class="card-title">What Finance will check</div></div><div class="card-body stack-sm" id="f-check"></div></div>
        </div></div></form>`,
      mount(root) {
        const $ = (s) => root.querySelector(s);
        const read = () => ({ title: $("#f-title").value.trim(), dept: $("#f-dept").value, type: $("#f-type").value, headcount: +$("#f-hc").value, employment: $("#f-emp").value, location: $("#f-loc").value.trim(),
          targetStart: $("#f-start").value, salaryMin: +$("#f-min").value || "", salaryMax: +$("#f-max").value || "", fundingSource: $("#f-fund").value, budgetCode: $("#f-code").value, justification: $("#f-just").value.trim() });
        const preview = () => {
          const v = Object.assign({ id: p ? p.id : "new" }, read()), a = W.auto(v);
          $("#f-check").innerHTML = `<div class="row-between"><span class="secondary">Yearly cost</span><b class="num">${F.money(W.cost(v))}</b></div><div class="help">Including benefits</div>
            ${CHECKS.map(c => { const empty = !v[{ funding: "fundingSource", budget: "budgetCode", wage: "salaryMin" }[c[0]]]; return `<div style="border-top:1px solid var(--border-subtle);padding-top:8px"><div class="row-between"><b style="font-size:var(--fs-13)">${c[1]}</b>${empty ? '<span class="badge">Not filled in yet</span>' : W.autoBadge(a[c[0]])}</div>${empty ? "" : `<div class="help">${esc(a[c[0]][1])}</div>`}</div>`; }).join("")}
            <p class="help">Minimum yearly salary: ${F.money(S.state.config.wageFloor)} ${UI.assumption("A-18")}</p>`;
        };
        root.querySelectorAll("input,select,textarea").forEach(i => i.addEventListener("input", preview));
        $("#f-dept").addEventListener("change", () => { const b = S.state.budgets.find(x => x.dept === $("#f-dept").value); if (b && !$("#f-code").value) { $("#f-code").value = b.code; if (!$("#f-fund").value) $("#f-fund").value = b.fund; } preview(); });
        preview();
        let step = 0; const steps = root.querySelectorAll("[data-step]");
        const STEP_FIELDS = [["#f-title", "#f-dept", "#f-hc", "#f-start"], ["#f-min", "#f-max", "#f-fund", "#f-code"], ["#f-just"]];
        const show = (n) => { step = Math.max(0, Math.min(2, n)); steps.forEach((el, i) => el.hidden = i !== step);
          root.querySelectorAll("[data-goto]").forEach((b, i) => { b.classList.toggle("current", i === step); b.classList.toggle("done", i < step); });
          $("#f-back").style.visibility = step ? "visible" : "hidden"; $("#f-next").hidden = step === 2; $("#f-stepno").textContent = "Step " + (step + 1) + " of 3";
          $("#f-submit").hidden = step !== 2; };
        $("#f-next").onclick = () => { const v = read(); if (!validate(v, true, STEP_FIELDS[step])) return; show(step + 1); window.scrollTo(0, 0); };
        $("#f-back").onclick = () => { $("#f-err").hidden = true; show(step - 1); };
        root.querySelectorAll("[data-goto]").forEach(b => b.onclick = () => { const n = +b.dataset.goto; if (n < step) show(n); else if (n > step) $("#f-next").click(); });
        const validate = (v, full, only) => {
          const bad = [];
          if (!v.title) bad.push(["#f-title", "Enter a job title."]);
          if (!v.dept) bad.push(["#f-dept", "Select a department."]);
          if (full) {
            if (!(v.headcount >= 1 && v.headcount <= 20)) bad.push(["#f-hc", "Number of people must be between 1 and 20."]);
            if (!v.targetStart) bad.push(["#f-start", "Choose a start date."]);
            if (!v.salaryMin) bad.push(["#f-min", "Enter the lowest salary."]);
            if (!v.salaryMax) bad.push(["#f-max", "Enter the highest salary."]);
            else if (v.salaryMin && v.salaryMax < v.salaryMin) bad.push(["#f-max", "The highest salary must be at least the lowest."]);
            if (!v.fundingSource) bad.push(["#f-fund", "Choose where the money comes from."]);
            if (!v.budgetCode) bad.push(["#f-code", "Choose a budget line."]);
            if (v.justification.length < 40) bad.push(["#f-just", "Write a little more about why the job is needed (at least 40 characters)."]);
          }
          if (only) bad.splice(0, bad.length, ...bad.filter(b => only.includes(b[0])));
          root.querySelectorAll(".invalid").forEach(i => i.classList.remove("invalid"));
          bad.forEach(b => $(b[0]).classList.add("invalid"));
          if (bad.length && !only) { const st = STEP_FIELDS.findIndex(f => f.includes(bad[0][0])); if (st >= 0 && st !== step) show(st); }
          $("#f-err").hidden = !bad.length; $("#f-err").innerHTML = bad.length ? icon("alert", "icon-sm") + "Please fix: " + bad.map(b => b[1]).join(" ") : "";
          if (bad.length) $(bad[0][0]).focus();
          return !bad.length;
        };
        const save = (v) => {
          let rec = p;
          if (!rec) {
            const n = Math.max.apply(null, S.state.paf.map(x => +x.id.slice(-3))) + 1;
            rec = Object.assign({ id: "PAF-2026-" + String(n).padStart(3, "0"), requestedBy: me.id, stage: "draft", createdAt: S.now(), submittedAt: null, wageFloor: S.state.config.wageFloor, history: [{ at: S.now(), actor: me.id, action: "created" }] }, v);
            S.state.paf.unshift(rec); S.log("hr-req.position_request.created", rec.id, "Created draft " + rec.title + ".");
          } else {
            const changed = Object.keys(v).filter(k => String(rec[k]) !== String(v[k]));
            const before = {}; changed.forEach(k => before[k] = rec[k]);
            Object.assign(rec, v);
            if (changed.length) { rec.history.push({ at: S.now(), actor: me.id, action: "edited", stage: rec.stage, note: "Changed " + changed.join(", ") }); S.log("hr-req.position_request.updated", rec.id, "Updated " + changed.join(", ") + ".", { before, after: v }); }
          }
          S.save(); return rec;
        };
        $("#f-draft").onclick = () => { const v = read(); if (!validate(v, false)) return; const rec = save(v); UI.toast("Saved", "Your request " + rec.id + " is saved. You can finish it later."); R.go("#/requests/" + rec.id); };
        show(0);
        $("#paf-form").onsubmit = (e) => { e.preventDefault(); if (step !== 2) { $("#f-next").click(); return; } const v = read(); if (!validate(v, true)) return; const rec = save(v); W.run("submit", rec, me, () => R.go("#/requests/" + rec.id)); };
      } };
  }
  R.add("/requests/new", { perm: "hr-req.position-request.create", render(p, q, me) { return formPage(me, null); } });
  R.add("/requests/:id/edit", { perm: "hr-req.position-request.edit",
    guard: (me, p) => { const r = W.get(p.id); if (!r) return "Request not found."; if (r.requestedBy !== me.id) return "Only the requester can edit this request."; return ["draft", "returned"].includes(r.stage) ? false : "Only drafts and returned requests can be edited. This one is " + STAGE[r.stage].label.toLowerCase() + "."; },
    render(p, q, me) { return formPage(me, W.get(p.id)); } });

  /* ======================= SCR-053 Position request detail ======================= */
  R.add("/requests/:id", { perm: "hr-req.position-request.view",
    guard: (me, p) => { const r = W.get(p.id); if (!r) return "Request " + p.id + " doesn't exist."; return r.stage === "draft" && r.requestedBy !== me.id ? "Drafts are visible only to the person who created them." : false; },
    render(p, q, me) {
      const r = W.get(p.id), dept = S.dept(r.dept), req = S.user(r.requestedBy), b = W.budget(r.budgetCode), a = W.auto(r), cost = W.cost(r);
      const stopped = ["returned", "rejected", "withdrawn"].includes(r.stage) ? W.last(r) : null;
      const ap = IN_FLIGHT.includes(r.stage) ? W.approverFor(r) : null;
      const fin = r.finance;
      const mine = ap && ap.id === me.id, hasActions = !!W.actionButtons(me, r).trim();
      const actTxt = r.stage === "hr" ? "release it for hiring" : r.stage === "finance" ? "record the budget check" : "approve it, send it back to HR, or reject it";
      return { title: r.title + " request", html: `
        ${UI.crumbs([["Home", "#/dashboard"], ["Position requests", "#/requests"], [esc(r.title)]])}
        <div class="page-header"><div class="titles"><div class="row wrap" style="gap:12px"><h1 class="page-title">${esc(r.title)}</h1>${W.badge(r)}</div>
          <p class="page-sub">Position request ${r.id} · ${esc(dept ? dept.name : "—")} · requested by ${esc(F.name(req))}${r.submittedAt ? " on " + F.date(r.submittedAt) : ""}</p></div>
          <div class="page-actions" id="r-actions">${W.actionButtons(me, r)}</div></div>
        ${mine && hasActions ? `<div class="banner banner-info mb-4">${icon("fileCheck")}<div class="grow"><span class="banner-title">Your decision is needed.</span> Read the summary and the Finance budget check below. The buttons to ${actTxt} are under the Finance check, and also at the top right. It has waited ${W.daysWaiting(r)} day${W.daysWaiting(r) === 1 ? "" : "s"}.</div></div>`
          : ap ? `<div class="banner banner-info mb-4">${icon("clock")}<div class="grow">Waiting for <b>${esc(F.name(ap))}</b> (${STAGE[r.stage].label}) for ${W.daysWaiting(r)} day${W.daysWaiting(r) === 1 ? "" : "s"}.</div></div>` : ""}
        ${stopped ? `<div class="banner ${r.stage === "rejected" ? "banner-danger" : "banner-warning"} mb-4">${icon(r.stage === "rejected" ? "x" : "arrowLeft")}<div><span class="banner-title">${r.stage === "returned" ? "Sent back" : cap(stopped.action)} by ${esc(F.name(S.user(stopped.actor)))} on ${F.date(stopped.at)}.</span> ${stopped.reason ? "Reason: " + esc(stopped.reason) : ""}</div></div>` : ""}
        ${r.stage === "approved" ? `<div class="banner banner-success mb-4">${icon("check")}<div class="grow"><span class="banner-title">Fully approved.</span> HR can now advertise the job.</div></div>` : ""}
        <div class="grid g-main-side">
          <div class="stack">
            <div class="card"><div class="card-head"><div class="card-title">Summary</div></div><div class="card-body"><dl class="dl">
              <dt>Job title</dt><dd><b>${esc(r.title)}</b></dd>
              <dt>Department</dt><dd>${esc(dept ? dept.name : "—")}</dd>
              <dt>Number of positions</dt><dd>${r.headcount}</dd>
              <dt>Salary range</dt><dd class="num">${F.money(r.salaryMin)} to ${F.money(r.salaryMax)} a year</dd>
              <dt>Total yearly cost</dt><dd class="num"><b>${F.money(cost)}</b> <span class="secondary">including benefits</span></dd>
              <dt>Paid from</dt><dd>${esc(r.fundingSource) || '<span class="muted">Not given yet</span>'}</dd>
              <dt>Start date</dt><dd>${F.date(r.targetStart)}</dd>
              <dt>Why it's needed</dt><dd>${esc(r.justification) || '<span class="muted">Not given yet</span>'}</dd></dl></div></div>
            <div class="card"><div class="card-head"><div class="card-title">Finance budget check</div>${fin && !fin.draft ? `<span class="secondary">by ${esc(F.name(S.user(fin.by)))}, ${F.date(fin.at)}</span>` : ""}</div>
              <ul class="list">${CHECKS.map(c => { const fc = fin && !fin.draft && fin.checks ? fin.checks[c[0]] : null; return `<li class="list-item" style="align-items:center"><div class="grow"><b>${c[1]}</b>${fc && fc.note ? `<div class="secondary">${esc(fc.note)}</div>` : ""}</div>${fc ? W.resultBadge(fc.result) : '<span class="badge">Not checked yet</span>'}</li>`; }).join("")}</ul></div>
            ${mine && hasActions ? `<section class="card decision-bar" aria-labelledby="decision-title"><div class="card-body">
              <div><h2 class="card-title" id="decision-title">Your decision</h2><p class="secondary" style="margin:4px 0 0">${r.stage === "hr" || r.stage === "finance" ? "When you're ready, " + actTxt + "." : "When you've read the summary and the Finance check, " + actTxt + "."}</p></div>
              <div class="page-actions">${W.actionButtons(me, r)}</div></div></section>` : ""}
            ${UI.more("Full details", `<div class="card-body"><dl class="dl">
              <dt>Request type</dt><dd>${esc(r.type)}</dd><dt>Employment</dt><dd>${esc(r.employment)}</dd><dt>Location</dt><dd>${esc(r.location)}</dd>
              <dt>Cost center</dt><dd>${dept ? esc(dept.costCenter) : "—"}</dd>
              <dt>How the cost is worked out</dt><dd>${F.money(r.salaryMax)} highest salary × ${F.plural(r.headcount, "position")} × ${1 + S.state.config.fringeRate} for benefits ${UI.assumption("A-16")}</dd>
              <dt>Budget line</dt><dd>${r.budgetCode ? `${b ? esc(b.name) + " " : ""}<span class="secondary">(${esc(r.budgetCode)})</span>${b ? `<div class="secondary">${F.money(W.available(b))} still available of ${F.money(b.allocated)}</div>` : ""}` : '<span class="muted">—</span>'}</dd>
              <dt>Minimum salary allowed</dt><dd class="num">${F.money(S.state.config.wageFloor)} a year ${UI.assumption("A-18")}</dd></dl></div>`)}
            ${UI.more("Automatic checks (done by the system before Finance)", `<ul class="list">${CHECKS.map(c => `<li class="list-item" style="align-items:center"><div class="grow"><b>${c[1]}</b><div class="secondary">${esc(a[c[0]][1])}</div></div>${W.autoBadge(a[c[0]])}</li>`).join("")}</ul><div class="card-foot help">Finance makes the final decision on each check ${UI.assumption("A-19")}.</div>`)}
            ${UI.more("History of this request", `<ul class="list">${r.history.slice().reverse().map(h => `<li class="list-item"><div class="grow"><div><b>${esc(F.name(S.user(h.actor)))}</b> <span class="secondary">(${ROLES[S.user(h.actor).role].name})</span> ${ACTION_TXT[h.action] || h.action}</div>${h.reason ? `<div class="secondary">Reason: ${esc(h.reason)}</div>` : ""}${h.note ? `<div class="secondary">${esc(h.note)}</div>` : ""}</div><span class="time">${F.dateTime(h.at)}</span></li>`).join("")}</ul>`, { hint: r.history.length + " entries" })}
            ${UI.more("Attached documents", `<ul class="list">${["Position description.pdf", r.fundingSource.indexOf("grant") >= 0 ? "Grant award letter.pdf" : "Budget worksheet.xlsx"].map(f => `<li class="list-item">${icon("file")}<span class="grow">${f}</span><span class="help">Sample file</span></li>`).join("")}</ul>`, { hint: "2 files" })}
          </div>
          <div class="stack">
            <div class="card"><div class="card-head"><div class="card-title">Approval steps</div></div><div class="card-body">${W.timeline(r)}</div>
              <div class="card-foot help">Steps with a dashed circle haven't happened yet. This order is proposed ${UI.assumption("A-07", "Proposed order — pending client confirmation (Q-005, HR-REQ-ROUTE).")}.</div></div>
          </div>
        </div>`,
        mount(root) { W.bindActions(root, me, r); } };
    } });
})();
