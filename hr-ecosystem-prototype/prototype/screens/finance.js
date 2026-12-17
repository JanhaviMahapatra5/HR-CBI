/* =========================================================================
   PHASE 5 — Finance workspace
   SCR-040 Dashboard · SCR-041 Pending verification · SCR-042/043/044 Verification
   SCR-045 Verification history · SCR-046 Budget reports
   ========================================================================= */
(function () {
  const { S, P, F, UI, R, ROLES, SEED, icon, esc } = window.HR;
  const W = window.HR.W;

  const finDecisions = () => {
    const out = [];
    S.state.paf.forEach(p => p.history.forEach(h => { if (h.stage === "finance" && ["verified", "returned", "rejected"].includes(h.action)) out.push({ p, h }); }));
    return out.sort((a, b) => b.h.at.localeCompare(a.h.at));
  };
  const resBadge = (a) => a === "verified" ? '<span class="badge badge-success">Budget confirmed</span>' : a === "returned" ? '<span class="badge badge-warning">Sent back</span>' : '<span class="badge badge-danger">Rejected</span>';
  const util = (b) => { const pend = W.pendingCost(b.code); const c = b.committed / b.allocated * 100, pp = Math.min(100 - c, pend / b.allocated * 100); return { c, pp, pend, after: b.allocated - b.committed - pend }; };
  const utilBar = (b) => { const u = util(b); return `<div class="stacked" title="Committed ${Math.round(u.c)}% · pending ${Math.round(u.pp)}%"><span style="flex:${u.c};background:var(--teal-600)"></span><span style="flex:${u.pp};background:var(--warning)"></span><span style="flex:${Math.max(0, 100 - u.c - u.pp)};background:transparent"></span></div>`; };

  /* ---------------- SCR-040 Finance dashboard ---------------- */
  window.HR_SCREENS.financeDashboard = function (me) {
    const queue = W.byStage("finance"), dec = finDecisions();
    const verified = dec.filter(d => d.h.action === "verified"), back = dec.filter(d => d.h.action !== "verified");
    const approvedCost = S.state.paf.filter(p => ["director", "coo", "hr", "approved"].includes(p.stage)).reduce((a, p) => a + W.cost(p), 0);
    const avail = S.state.budgets.reduce((a, b) => a + W.available(b), 0);
    const todo = queue.map(p => ({ tone: W.daysWaiting(p) > 3 ? "warn" : "info", icon: "dollar", title: `Check the budget for the ${esc(p.title)} request`, sub: `${esc((S.dept(p.dept) || {}).name)} · ${F.money(W.cost(p))} a year · paid from ${esc(p.fundingSource)} · waiting ${W.daysWaiting(p)} day${W.daysWaiting(p) === 1 ? "" : "s"}`, href: "#/finance/verify/" + p.id, cta: "Check budget" }));
    S.state.tasks.filter(t => t.assignedBy === me.id && t.status === "submitted").forEach(t => todo.push({ tone: "info", icon: "clipboard", title: `Review work from ${esc(F.name(S.user(t.assignedTo)))}`, sub: esc(t.title), href: "#/tasks/" + t.id, cta: "Review" }));
    return { title: "Dashboard", html: `
      ${UI.pageHeader({ title: `${window.HR.greet()}, ${esc(me.first)}`, sub: queue.length ? `${queue.length} position request${queue.length === 1 ? " needs" : "s need"} a budget check. Start with the list below.` : "No position requests are waiting for a budget check.",
        actions: queue[0] ? `<a class="btn btn-primary" href="#/finance/verify/${queue[0].id}">${icon("dollar")}Check next request</a>` : "" })}
      <div class="stack">
        ${UI.todos(todo)}
        ${UI.stats([
          { label: "Waiting for my check", value: queue.length, meta: queue.length ? "Oldest has waited " + Math.max.apply(null, queue.map(W.daysWaiting)) + " days" : "All clear", href: "#/finance/queue", icon: "clock" },
          { label: "Money still available", value: F.money(avail), meta: "Across " + S.state.budgets.length + " budget lines this year", href: "#/finance/reports", icon: "dollar" },
          { label: "Sent back or rejected", value: back.length, meta: "By Finance, all time", href: "#/finance/history", icon: "arrowLeft" }])}
        <div class="row wrap"><a class="btn" href="#/finance/history">${icon("clock")}My past checks</a><a class="btn" href="#/finance/reports">${icon("file")}Budget reports</a></div>
        ${UI.more("More information", `
          <div class="card"><div class="card-head"><div class="card-title">Money left on each budget line</div></div>
            <div class="card-body stack">${S.state.budgets.map(b => `<div><div class="row-between" style="margin-bottom:6px"><span><b>${esc(b.name)}</b> <span class="secondary">(${b.code})</span></span><span class="num"><b>${F.money(util(b).after)}</b> left</span></div>${utilBar(b)}</div>`).join("")}
            <p class="help">Dark part of each bar: money already committed. Lighter part: requests waiting for approval.</p></div></div>
          <div class="card"><div class="card-head"><div class="card-title">My recent decisions</div><a class="btn btn-sm btn-ghost" href="#/finance/history">See all</a></div><ul class="list">${dec.slice(0, 5).map(d => `<li class="list-item"><div class="grow"><a href="#/requests/${d.p.id}" style="font-weight:600">${esc(d.p.title)}</a> <span class="secondary">(${d.p.id})</span>${d.h.reason ? `<div class="secondary">${esc(d.h.reason)}</div>` : ""}</div><div style="text-align:right">${resBadge(d.h.action)}<div class="time">${F.rel(d.h.at)}</div></div></li>`).join("")}</ul></div>
          <div class="card"><div class="card-head"><div class="card-title">Approved budget so far</div></div><div class="card-body"><p style="margin:0"><b>${F.money(approvedCost)}</b> a year, across ${F.plural(verified.length, "request")} Finance has checked and passed.</p></div></div>`)}
      </div>` };
  };

  /* ---------------- SCR-041 Pending verification ---------------- */
  R.add("/finance/queue", { perm: "hr-req.finance-verification.view", render(p, q, me) {
    const dlScope = (l) => me.role === "delegate" ? l.filter(x => window.HR.DL.linked(me, "paf", x.id)) : l;
    const queue = dlScope(W.byStage("finance")), upcoming = dlScope(S.state.paf.filter(x => x.stage === "returned"));
    return { title: "Waiting for my check", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Waiting for my check"]], title: "Requests waiting for a budget check", sub: "HR has sent these. Open one, answer the three questions, and record your result.",
        actions: me.role !== "delegate" ? `<a class="btn" href="#/finance/history">${icon("clock")}My past checks</a>` : "" })}
      <div class="card mb-4"><div class="table-wrap"><table class="table"><thead><tr><th>Job</th><th>Yearly cost</th><th>System check</th><th>Waiting</th><th></th></tr></thead><tbody>
        ${queue.length ? queue.map(x => { const a = W.auto(x), probs = W.CHECKS.filter(c => a[c[0]][0] !== "pass"); return `<tr class="clickable" data-id="${x.id}"><td><div style="font-weight:600">${esc(x.title)}</div><div class="help">${esc((S.dept(x.dept) || {}).name)} · from ${esc(F.name(S.user(x.requestedBy)))} · ${x.id}</div></td><td class="num">${F.money(W.cost(x))}</td>
          <td>${probs.length ? `<span class="badge badge-warning">${probs.length} thing${probs.length === 1 ? "" : "s"} to look at</span><div class="help">${probs.map(c => c[1]).join(", ")}</div>` : '<span class="badge badge-success">Looks fine</span>'}</td><td class="num">${W.daysWaiting(x)} day${W.daysWaiting(x) === 1 ? "" : "s"}</td>
          <td class="actions">${P.can("hr-req.finance-verification.approve") ? `<a class="btn btn-primary" href="#/finance/verify/${x.id}">Check budget</a>` : `<a class="btn btn-sm" href="#/finance/verify/${x.id}">View</a>`}</td></tr>`; }).join("")
          : `<tr><td colspan="5">${UI.empty("check", "No requests waiting", "When HR submits a position request it appears here.")}</td></tr>`}
      </tbody></table></div></div>
      ${upcoming.length ? `<div class="card"><div class="card-head"><div class="card-title">Sent back to HR for changes</div><span class="help">They come back to you when HR sends them again ${UI.assumption("A-17")}</span></div><ul class="list">${upcoming.map(x => `<li class="list-item"><a class="grow" href="#/requests/${x.id}">${x.id} · ${esc(x.title)}</a>${W.badge(x)}</li>`).join("")}</ul></div>` : ""}`,
      mount(root) { root.querySelector("tbody").addEventListener("click", e => { if (e.target.closest("a")) return; const tr = e.target.closest("tr[data-id]"); if (tr) R.go("#/finance/verify/" + tr.dataset.id); }); } };
  } });

  /* ---------------- SCR-042/043/044 Financial details and verification ---------------- */
  const work = {};
  R.add("/finance/verify/:id", { perm: "hr-req.finance-verification.view", guard: (me, p) => { const r = W.get(p.id); if (!r || r.stage === "draft") return "Request not found or not submitted."; if (me.role === "delegate" && !window.HR.DL.linked(me, "paf", r.id)) return "This request isn't linked to one of your open tasks."; return false; }, render(p, q, me) {
    const r = W.get(p.id);
    const canDecide = P.has(me, "hr-req.finance-verification.approve") && r.stage === "finance";
    const canEdit = canDecide || (P.has(me, "hr-req.finance-verification.edit") && r.stage === "finance");
    if (!work[r.id] || work[r.id].stage !== r.stage) {
      const src = r.finance && r.finance.checks ? r.finance.checks : {};
      work[r.id] = { stage: r.stage, checks: { funding: Object.assign({ result: "", note: "" }, src.funding), budget: Object.assign({ result: "", note: "" }, src.budget), wage: Object.assign({ result: "", note: "" }, src.wage) } };
    }
    const wk = work[r.id], a = W.auto(r), b = W.budget(r.budgetCode), cost = W.cost(r), dept = S.dept(r.dept);
    return { title: "Verify " + r.id, html: `<div id="fv"></div>`, mount(root) {
      const el = root.querySelector("#fv");
      const draw = () => {
        const allV = W.CHECKS.every(c => wk.checks[c[0]].result === "verified"), anyN = W.CHECKS.some(c => wk.checks[c[0]].result === "not_verified"), done = W.CHECKS.filter(c => wk.checks[c[0]].result).length;
        const avail = b ? W.available(b) : 0, pend = b ? W.pendingCost(b.code, r.id) : 0;
        const checkCard = (key, title, sub, details) => { const c = wk.checks[key]; return `<div class="card"><div class="card-head"><span class="step-num" style="${c.result === "verified" ? "background:var(--success);border-color:var(--success);color:#fff" : c.result === "not_verified" ? "background:var(--danger);border-color:var(--danger);color:#fff" : ""}">${c.result === "verified" ? icon("check", "icon-sm") : c.result === "not_verified" ? icon("x", "icon-sm") : W.CHECKS.findIndex(x => x[0] === key) + 1}</span><div style="flex:1"><div class="card-title">${title}</div><div class="help">${sub}</div></div>${W.autoBadge(a[key])}</div>
          <div class="card-body stack-sm">${details}
            <div class="banner ${a[key][0] === "pass" ? "banner-success" : a[key][0] === "warn" ? "banner-warning" : "banner-danger"}">${icon(a[key][0] === "pass" ? "check" : "alert")}<div><span class="banner-title">The system checked this:</span> ${esc(a[key][1])}</div></div>
            <fieldset style="border:0;padding:0;margin:0" ${canEdit ? "" : "disabled"}><legend class="label mb-2" style="font-size:var(--fs-14)">Your answer${canEdit ? '<span class="req">*</span>' : ""}</legend>
              <div class="segmented" role="radiogroup"><button type="button" data-chk="${key}" data-v="verified" class="${c.result === "verified" ? "active" : ""}" ${canEdit ? "" : "disabled"}>${icon("check", "icon-sm")} Yes, confirmed</button><button type="button" data-chk="${key}" data-v="not_verified" class="${c.result === "not_verified" ? "active" : ""}" ${canEdit ? "" : "disabled"}>${icon("x", "icon-sm")} No, there is a problem</button></div>
              <div class="field mt-3"><label for="n-${key}">What did you check?${c.result === "not_verified" ? '<span class="req">*</span>' : ' <span class="secondary" style="font-weight:400">(optional)</span>'}</label><input class="input" id="n-${key}" data-note="${key}" value="${esc(c.note)}" placeholder="e.g. Award letter GR-26-114 on file" ${canEdit ? "" : "disabled"}></div></fieldset>
          </div></div>`; };
        el.innerHTML = `
          ${UI.crumbs([["Home", "#/dashboard"], ["Waiting for my check", "#/finance/queue"], [esc(r.title)]])}
          <div class="page-header"><div class="titles"><div class="row wrap"><h1 class="page-title">Budget check: ${esc(r.title)}</h1>${W.badge(r)}</div><p class="page-sub">Answer the three questions below, then record your result on the right. Request ${r.id} · ${esc(dept.name)} · sent by ${esc(F.name(S.user(r.requestedBy)))} ${F.rel(r.submittedAt)}.</p></div>
            <div class="page-actions"><a class="btn" href="#/requests/${r.id}">${icon("file")}See the full request</a></div></div>
          ${r.stage !== "finance" ? `<div class="banner banner-info mb-4">${icon("lock")}<div>Finance already recorded a result (${r.finance ? esc(r.finance.decision || "") : ""}). This view is read-only. Current status: ${W.STAGE[r.stage].label}.</div></div>` : !canDecide ? `<div class="banner banner-warning mb-4">${icon("eye")}<div>You can ${canEdit ? "prepare the checks" : "view this verification"}, but recording the result needs <span class="mono">hr-req.finance-verification.approve</span>.</div></div>` : ""}
          <div class="grid g-main-side">
            <div class="stack">
              ${checkCard("funding", "1. Is the money coming from a real source?", "The source must exist, still be running, and be allowed to pay salaries.", `<dl class="dl"><dt>Stated by HR</dt><dd>${esc(r.fundingSource) || "—"}</dd><dt>Budget line fund</dt><dd>${b ? esc(b.fund) + (b.restricted ? ' <span class="tag">Restricted</span>' : "") : "—"}</dd><dt>Fund period ends</dt><dd>${b ? F.date(b.endsAt) : "—"}${b && new Date(b.endsAt) < new Date(r.targetStart || S.now()) ? ' <span class="badge badge-warning">Before start date</span>' : ""}</dd></dl>`)}
              ${checkCard("budget", "2. Is there enough money in the budget?", "The budget line must belong to this department and have room for the yearly cost.", b ? `<dl class="dl"><dt>Code</dt><dd class="mono">${esc(r.budgetCode)} · ${esc(b.name)}</dd><dt>Owner</dt><dd>${esc((S.dept(b.dept) || {}).name)}</dd></dl>
                <table class="table dense" style="border:1px solid var(--border-subtle);border-radius:8px"><tbody><tr><td>Allocated FY2026</td><td class="num" style="text-align:right">${F.money(b.allocated)}</td></tr><tr><td>Committed</td><td class="num" style="text-align:right">− ${F.money(b.committed)}</td></tr><tr><td>Other pending requests</td><td class="num" style="text-align:right">− ${F.money(pend)}</td></tr><tr><td><b>Available for this request</b></td><td class="num" style="text-align:right"><b>${F.money(avail - pend)}</b></td></tr><tr><td>This request (annual cost)</td><td class="num" style="text-align:right">${F.money(cost)}</td></tr><tr><td><b>Remaining after</b></td><td class="num" style="text-align:right;color:${avail - pend - cost < 0 ? "var(--danger-text)" : "var(--success-text)"}"><b>${F.money(avail - pend - cost)}</b></td></tr></tbody></table>` : `<p class="secondary">Code <span class="mono">${esc(r.budgetCode) || "—"}</span> isn't in the budget.</p>`)}
              ${checkCard("wage", "3. Is the salary at least the minimum allowed?", "The lowest salary offered must be at or above the minimum.", `<dl class="dl"><dt>Wage floor</dt><dd class="num">${F.money(S.state.config.wageFloor)} per year ${UI.assumption("A-18", "Sample value; definition pending Q-013.")}</dd><dt>Salary range</dt><dd class="num">${F.money(r.salaryMin)} – ${F.money(r.salaryMax)}</dd><dt>Margin at minimum</dt><dd class="num" style="color:${r.salaryMin - S.state.config.wageFloor < 0 ? "var(--danger-text)" : "var(--success-text)"}">${F.money(r.salaryMin - S.state.config.wageFloor)}</dd></dl>`)}
            </div>
            <div class="stack">
              <div class="card" style="position:sticky;top:72px"><div class="card-head"><div class="card-title">Your result</div><span class="secondary">${done} of 3 answered</span></div><div class="card-body stack-sm">
                <div class="row-between"><span class="secondary">Yearly cost</span><b class="num">${F.money(cost)}</b></div>
                <div class="help">Includes ${Math.round(S.state.config.fringeRate * 100)}% for benefits ${UI.assumption("A-16")}</div>
                ${W.CHECKS.map(c => `<div class="row-between" style="font-size:var(--fs-13)"><span>${c[1]}</span>${W.resultBadge(wk.checks[c[0]].result)}</div>`).join("")}
                <div id="fv-err" class="error-text" hidden></div>
              </div>
              ${canDecide ? `<div class="card-foot stack-sm">
                <span title="${allV ? "" : "All three checks must be Verified"}"><button class="btn btn-primary btn-block" id="fv-verify" ${allV ? "" : "disabled"}>${icon("check")}Confirm budget and send to ${W.STAGE[W.next("finance")].label.split(" ")[0]}</button></span>
                ${!allV ? `<div class="help">${icon("info", "icon-sm")} ${anyN ? "One answer is No, so send it back to HR or reject it." : "Answer all three questions first."}</div>` : ""}
                <div class="row"><button class="btn btn-block" id="fv-return">${icon("arrowLeft")}Send back to HR</button><button class="btn btn-danger-ghost btn-block" id="fv-reject">${icon("x")}Reject</button></div>
                <button class="btn btn-ghost btn-block btn-sm" id="fv-save">Save and finish later</button></div>` : canEdit ? `<div class="card-foot"><button class="btn btn-block" id="fv-save">Save progress</button></div>` : ""}</div>
              ${UI.more("Why the position is needed", `<div class="card-body"><p>${esc(r.justification)}</p></div>`)}
              ${UI.more("Approval steps", `<div class="card-body">${W.timeline(r)}</div><div class="card-foot help">This order is proposed ${UI.assumption("A-07")}.</div>`)}
            </div></div>`;
        el.querySelectorAll("[data-chk]").forEach(bn => bn.onclick = () => { readNotes(); wk.checks[bn.dataset.chk].result = bn.dataset.v; draw(); });
        const readNotes = () => el.querySelectorAll("[data-note]").forEach(i => wk.checks[i.dataset.note].note = i.value.trim());
        const needNotes = () => { readNotes(); const miss = W.CHECKS.filter(c => wk.checks[c[0]].result === "not_verified" && !wk.checks[c[0]].note); const e = el.querySelector("#fv-err"); e.hidden = !miss.length; e.innerHTML = miss.length ? icon("alert", "icon-sm") + "Add a note for: " + miss.map(c => c[1]).join(", ") : ""; return !miss.length; };
        const checks = () => JSON.parse(JSON.stringify(wk.checks));
        const sv = el.querySelector("#fv-save"); if (sv) sv.onclick = () => { readNotes(); r.finance = { draft: true, by: me.id, at: S.now(), checks: checks() }; S.log("hr-req.finance_verification.saved", r.id, "Saved verification progress (" + W.CHECKS.filter(c => wk.checks[c[0]].result).length + "/3)."); S.save(); UI.toast("Saved", "Your answers are saved. Nothing is sent until you record a result."); };
        const vf = el.querySelector("#fv-verify"); if (vf) vf.onclick = async () => {
          readNotes(); const nx = W.next("finance");
          const ok = await UI.modal({ title: "Confirm the budget for " + r.title + "?", iconName: "check", tone: "success", sub: "You answered Yes to all three questions.", body: `<p>The request moves to <b>${W.STAGE[nx].label}</b> (${esc(F.name(W.approverFor(r, nx)))}). HR is notified. ${UI.assumption("A-07")}</p>`, actions: [{ label: "Cancel", value: null }, { label: "Yes, confirm budget", cls: "btn-primary", value: true }] });
          if (!ok) return; W.act(r, "verified", { checks: checks() }, me); delete work[r.id]; UI.toast("Budget confirmed", r.title + " has been sent to " + W.STAGE[nx].label + "."); R.go("#/finance/queue");
        };
        const act = async (kind) => {
          if (!needNotes()) return;
          const failed = W.CHECKS.filter(c => wk.checks[c[0]].result === "not_verified").map(c => c[1] + ": " + wk.checks[c[0]].note).join(" ");
          const res = await UI.modal({ title: (kind === "rejected" ? "Reject the " : "Send back the ") + r.title + " request?", iconName: "alert", tone: kind === "rejected" ? "danger" : "info",
            body: `<p>${kind === "rejected" ? "Rejection ends the request." : "HR can fix and resubmit; it comes back to Finance."}</p><div class="field mt-4"><label for="fv-reason">Reason for HR<span class="req">*</span></label><textarea class="textarea" id="fv-reason">${esc(failed)}</textarea><div class="error-text" id="fv-rerr" hidden>${icon("alert", "icon-sm")}A reason is required.</div></div>`,
            actions: [{ label: "Cancel", value: null }, { label: kind === "rejected" ? "Yes, reject" : "Yes, send back to HR", cls: kind === "rejected" ? "btn-danger" : "btn-primary", validate: m => { const ok = !!m.querySelector("#fv-reason").value.trim(); m.querySelector("#fv-rerr").hidden = ok; return ok; }, value: m => m.querySelector("#fv-reason").value.trim() }] });
          if (!res) return; W.act(r, kind, { reason: res, checks: checks() }, me); delete work[r.id]; UI.toast(r.id + (kind === "rejected" ? " rejected" : " returned to HR"), "HR has been notified."); R.go("#/finance/queue");
        };
        const rt = el.querySelector("#fv-return"); if (rt) rt.onclick = () => act("returned");
        const rj = el.querySelector("#fv-reject"); if (rj) rj.onclick = () => act("rejected");
      };
      draw();
    } };
  } });

  /* ---------------- SCR-045 Verification history ---------------- */
  let hf = { res: "", q: "" };
  R.add("/finance/history", { perm: "hr-req.finance-verification.view", render(p, q, me) {
    const all = finDecisions().filter(d => me.role !== "delegate" || window.HR.DL.linked(me, "paf", d.p.id));
    return { title: "My past checks", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Waiting for my check", "#/finance/queue"], ["Past checks"]], title: "Past budget checks", sub: "Every budget check Finance has recorded. Click a row to open the request.",
        actions: P.can("hr-req.finance-verification.export") ? `<button class="btn" id="h-export">${icon("download")}Export</button>` : "" })}
      <div class="card"><div class="toolbar"><div class="search">${icon("search")}<input class="input" id="h-q" aria-label="Search" placeholder="Search by job title" value="${esc(hf.q)}"></div>
        <div class="segmented" role="group" aria-label="Result">${[["", "All"], ["verified", "Confirmed"], ["returned", "Sent back"], ["rejected", "Rejected"]].map(x => `<button data-res="${x[0]}" class="${hf.res === x[0] ? "active" : ""}">${x[1]}</button>`).join("")}</div></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Job</th><th>Result</th><th>Checked by</th><th>Status now</th></tr></thead><tbody id="h-body"></tbody></table></div></div>`,
      mount(root) {
        const draw = () => {
          const rows = all.filter(d => (!hf.res || d.h.action === hf.res) && (!hf.q || (d.p.id + d.p.title).toLowerCase().includes(hf.q.toLowerCase())));
          root.querySelector("#h-body").innerHTML = rows.length ? rows.map(d => { const ch = (d.p.finance && d.p.finance.at === d.h.at && d.p.finance.checks) || {}; return `<tr class="clickable" data-id="${d.p.id}"><td class="num">${F.date(d.h.at)}</td><td><div style="font-weight:600">${esc(d.p.title)}</div><div class="help">${d.p.id}</div></td><td>${resBadge(d.h.action)}${d.h.reason ? `<div class="help" style="max-width:300px">${esc(d.h.reason)}</div>` : ""}</td>
            <td>${esc(F.name(S.user(d.h.actor)))}</td><td>${W.badge(d.p)}</td></tr>`; }).join("")
            : `<tr><td colspan="5">${UI.empty("search", "No decisions match", "Change the filter.")}</td></tr>`;
        };
        root.querySelector("#h-q").oninput = e => { hf.q = e.target.value; draw(); };
        root.querySelectorAll("[data-res]").forEach(b => b.onclick = () => { hf.res = b.dataset.res; root.querySelectorAll("[data-res]").forEach(x => x.classList.toggle("active", x === b)); draw(); });
        root.querySelector("#h-body").addEventListener("click", e => { const tr = e.target.closest("tr[data-id]"); if (tr) R.go("#/requests/" + tr.dataset.id); });
        const ex = root.querySelector("#h-export"); if (ex) ex.onclick = () => { UI.downloadCsv("finance-verification-history.csv", [["Decided", "Request", "Position", "Result", "Reason", "By"]].concat(all.map(d => [d.h.at, d.p.id, d.p.title, d.h.action, d.h.reason || "", F.name(S.user(d.h.actor))]))); S.log("hr-req.finance_verification.exported", "finance", "Exported verification history (CSV)."); S.save(); UI.toast("Export ready"); };
        draw();
      } };
  } });

  /* ---------------- SCR-046 Finance reports ---------------- */
  R.add("/finance/reports", { perm: "hr-core.report.view", render() {
    const bs = S.state.budgets;
    const tot = bs.reduce((a, b) => { const u = util(b); a.alloc += b.allocated; a.comm += b.committed; a.pend += u.pend; return a; }, { alloc: 0, comm: 0, pend: 0 });
    const byFund = {}; bs.forEach(b => { const f = byFund[b.fund] = byFund[b.fund] || { alloc: 0, comm: 0, pend: 0 }; f.alloc += b.allocated; f.comm += b.committed; f.pend += W.pendingCost(b.code); });
    const byStage = ["finance", "director", "coo", "hr", "approved", "returned", "rejected"].map(s => [s, S.state.paf.filter(p => p.stage === s)]);
    return { title: "Budget reports", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Budget reports"]], title: "Budget impact of position requests", sub: "FY2026 · sample budget figures. Pending = annual cost of requests still in the approval route.",
        actions: P.can("hr-core.report.export") ? `<button class="btn" id="rep-export">${icon("download")}Export CSV</button>` : "" })}
      <div class="grid g-4 mb-4">
        <div class="card kpi"><span class="kpi-label">Allocated</span><span class="kpi-value">${F.money(tot.alloc)}</span><span class="kpi-meta">${bs.length} salary lines</span></div>
        <div class="card kpi"><span class="kpi-label">Committed</span><span class="kpi-value">${F.money(tot.comm)}</span><span class="kpi-meta">${Math.round(tot.comm / tot.alloc * 100)}% of allocation</span></div>
        <div class="card kpi"><span class="kpi-label">Pending in approval</span><span class="kpi-value">${F.money(tot.pend)}</span><span class="kpi-meta">${S.state.paf.filter(p => W.IN_FLIGHT.includes(p.stage)).length} requests</span></div>
        <div class="card kpi"><span class="kpi-label">Available if all approved</span><span class="kpi-value">${F.money(tot.alloc - tot.comm - tot.pend)}</span><span class="kpi-meta">After pending requests</span></div>
      </div>
      <div class="card mb-4"><div class="card-head"><div class="card-title">By budget line</div></div><div class="table-wrap"><table class="table"><thead><tr><th>Budget code</th><th>Fund</th><th>Allocated</th><th>Committed</th><th>Pending</th><th>Available after pending</th><th style="width:22%">Utilization</th></tr></thead><tbody>
        ${bs.map(b => { const u = util(b); return `<tr><td><div class="mono">${b.code}</div><div class="help">${esc(b.name)}</div></td><td>${esc(b.fund)}${b.restricted ? ' <span class="tag">Restricted</span>' : ""}</td><td class="num">${F.money(b.allocated)}</td><td class="num">${F.money(b.committed)}</td><td class="num">${u.pend ? F.money(u.pend) : "—"}</td><td class="num" style="color:${u.after < 0 ? "var(--danger-text)" : "inherit"}">${F.money(u.after)}</td><td>${utilBar(b)}</td></tr>`; }).join("")}
      </tbody></table></div></div>
      <div class="grid g-2">
        <div class="card"><div class="card-head"><div class="card-title">By funding source</div></div><table class="table"><thead><tr><th>Source</th><th>Allocated</th><th>Committed + pending</th></tr></thead><tbody>${Object.entries(byFund).map(([f, v]) => `<tr><td>${esc(f)}</td><td class="num">${F.money(v.alloc)}</td><td class="num">${F.money(v.comm + v.pend)} <span class="muted">(${Math.round((v.comm + v.pend) / v.alloc * 100)}%)</span></td></tr>`).join("")}</tbody></table></div>
        <div class="card"><div class="card-head"><div class="card-title">Requests by status</div></div><table class="table"><thead><tr><th>Status</th><th>Requests</th><th>Positions</th><th>Annual cost</th></tr></thead><tbody>${byStage.map(([s, l]) => `<tr><td>${W.STAGE[s].label}</td><td class="num">${l.length}</td><td class="num">${l.reduce((a, p) => a + p.headcount, 0)}</td><td class="num">${F.money(l.reduce((a, p) => a + W.cost(p), 0))}</td></tr>`).join("")}</tbody></table></div>
      </div>
      <p class="help mt-4">Costs use the maximum salary and a ${Math.round(S.state.config.fringeRate * 100)}% fringe rate ${UI.assumption("A-16")}. Partial-year and grant indirect rates are not modelled (Q-014).</p>`,
      mount(root) { const ex = root.querySelector("#rep-export"); if (ex) ex.onclick = () => { UI.downloadCsv("budget-impact-fy2026.csv", [["Budget code", "Name", "Fund", "Allocated", "Committed", "Pending", "Available after pending"]].concat(bs.map(b => { const u = util(b); return [b.code, b.name, b.fund, b.allocated, b.committed, u.pend, u.after]; }))); S.log("hr-core.report.exported", "budget-report", "Exported FY2026 budget impact report (CSV)."); S.save(); UI.toast("Export ready"); }; } };
  } });
})();
