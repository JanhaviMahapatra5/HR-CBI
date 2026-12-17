/* =========================================================================
   PHASE 7 — Delegate workspace + manager task review
   SCR-070 Delegate dashboard · SCR-071 Assigned tasks · SCR-072 Task details
   SCR-073 Assigned records · SCR-074 Submission history
   SCR-075 Delegated tasks (manager: assign, review, accept/return)
   Tasks never grant access (A-24): a linked record opens only if the
   Delegate already holds the permission.
   ========================================================================= */
(function () {
  const { S, P, F, UI, R, ROLES, SEED, icon, esc } = window.HR;
  const W = window.HR.W, RC = window.HR.RC, HIRE = window.HR.HIRE, ONB = window.HR.ONB;
  const DAY = 864e5, today = () => S.now().slice(0, 10);

  const ST = { open: ["To do", ""], in_progress: ["In progress", "badge-info"], submitted: ["Awaiting review", "badge-proposed"], returned: ["Returned", "badge-warning"], accepted: ["Done", "badge-success"], overdue: ["Overdue", "badge-danger"], cancelled: ["Cancelled", ""] };
  const KIND = { candidate: ["Candidate", "users"], interview: ["Interview", "calendar"], paf: ["Position request", "file"], budget: ["Budget line", "dollar"], none: ["No record", "clipboard"] };
  const ACT = { assigned: "assigned the task", started: "started work", submitted: "submitted for review", returned: "returned the task", accepted: "accepted the work", note: "updated notes", file: "added a file", cancelled: "cancelled the task", checklist: "updated the checklist" };

  const DL = {
    get: (id) => S.state.tasks.find(t => t.id === id),
    mine: (me) => S.state.tasks.filter(t => t.assignedTo === me.id && t.status !== "cancelled"),
    assignedByMe: (me) => S.state.tasks.filter(t => t.assignedBy === me.id && t.status !== "cancelled"),
    active: (t) => ["open", "in_progress", "returned", "submitted"].includes(t.status),
    overdue: (t) => ["open", "in_progress", "returned"].includes(t.status) && t.due < today(),
    state: (t) => DL.overdue(t) ? "overdue" : t.status,
    badge: (t) => { const s = DL.state(t); return `<span class="badge ${ST[s][1]}">${ST[s][0]}</span>`; },
    dueTxt(t) { if (!DL.active(t) || t.status === "submitted") return F.date(t.due); const d = Math.round((new Date(t.due + "T12:00:00") - new Date(today() + "T12:00:00")) / DAY); return d < 0 ? `<span style="color:var(--danger-text)">${-d} day${d === -1 ? "" : "s"} overdue</span>` : d === 0 ? `<span style="color:var(--warning-text)">Due today</span>` : d === 1 ? "Tomorrow" : F.date(t.due); },
    /* records linked to a Delegate's active tasks extend what they can see (never what they can do) */
    linked(me, kind, id) { return me.role === "delegate" && S.state.tasks.some(t => t.assignedTo === me.id && DL.active(t) && t.record && t.record.kind === kind && t.record.id === id); },
    linkedIds(me, kind) { return S.state.tasks.filter(t => t.assignedTo === me.id && DL.active(t) && t.record && t.record.kind === kind).map(t => t.record.id); },
    /* what the user can do with a record: { label, sub, href|null, reason } */
    record(me, r) {
      if (!r || r.kind === "none") return { label: "No linked record", sub: "", href: null };
      if (r.kind === "candidate") { const c = RC.cand(r.id); if (!c) return { label: r.id, href: null, reason: "Record not found" }; const ok = P.has(me, "hr-recruit.candidate.view") && RC.canSeeCand(me, c); return { label: RC.name(c), sub: RC.posting(c.job).title + " · " + RC.STAGE_LABEL[c.stage], href: ok ? "#/candidates/" + c.id : null, reason: ok ? "" : "No candidate access" }; }
      if (r.kind === "interview") { const i = HIRE.IV.get(r.id); if (!i) return { label: r.id, href: null }; const ok = P.has(me, "hr-recruit.interview.view") && HIRE.IV.visible(me).includes(i); return { label: i.id + " · " + RC.name(RC.cand(i.cand)), sub: "Round " + i.round + " · " + F.dateTime(i.at), href: ok ? "#/interviews/" + i.id : null, reason: ok ? "" : "No interview access" }; }
      if (r.kind === "paf") { const p = W.get(r.id); if (!p) return { label: r.id, href: null }; const fin = P.has(me, "hr-req.finance-verification.view"), req = P.has(me, "hr-req.position-request.view"); return { label: p.id + " · " + p.title, sub: W.STAGE[p.stage].label, href: fin ? "#/finance/verify/" + p.id : req ? "#/requests/" + p.id : null, reason: fin || req ? "" : "No position-request access" }; }
      if (r.kind === "budget") { const b = W.budget(r.id); return { label: r.id, sub: b ? b.name : "", href: P.has(me, "hr-core.report.view") ? "#/finance/reports" : null, reason: P.has(me, "hr-core.report.view") ? "" : "Budget reports not in your access — work from the attached files" }; }
      return { label: r.id, href: null };
    },
    recordCard(me, t) { const r = DL.record(me, t.record), k = KIND[(t.record || { kind: "none" }).kind]; return `<div class="row" style="align-items:flex-start">${icon(k[1])}<div class="grow"><div class="help" style="margin:0">${k[0]}</div><b>${esc(r.label)}</b>${r.sub ? `<div class="help" style="margin:0">${esc(r.sub)}</div>` : ""}</div>${r.href ? `<a class="btn btn-sm" href="${r.href}">Open</a>` : r.reason ? `<span class="badge" title="${esc(r.reason)}">${icon("lock", "icon-sm")} ${esc(r.reason)}</span>` : ""}</div>`; },
    /* auto-tick checklist items the system can verify */
    sync(t) {
      if (t.type === "feedback" && t.record && t.record.kind === "interview") { const i = HIRE.IV.get(t.record.id); if (i && i.feedback.some(f => f.by === t.assignedTo) && !t.checklist[0].done) { t.checklist[0].done = true; t.checklist[0].auto = true; if (t.status === "open") t.status = "in_progress"; } }
    },
    push(t, me, action, note) { t.history.push({ at: S.now(), actor: me.id, action, note: note || "" }); },
    managers: (me) => P.visibleUsers(me).filter(u => u.role === "delegate" && u.createdBy === me.id)
  };
  window.HR.DL = DL;

  const taskRow = (t, me, showWho) => { const r = DL.record(me, t.record); const who = showWho === "to" ? S.user(t.assignedTo) : S.user(t.assignedBy);
    return `<tr class="clickable" data-id="${t.id}"><td><div style="font-weight:500">${esc(t.title)}</div><div class="help mono">${t.id}${t.priority === "high" ? ' · <span style="color:var(--danger-text)">High priority</span>' : ""}</div></td>
      <td><span class="help" style="margin:0">${KIND[(t.record || { kind: "none" }).kind][0]}</span><div style="font-size:var(--fs-13)">${esc(r.label)}</div></td>
      <td>${UI.person(who, showWho === "to" ? "Delegate" : ROLES[who.role].name)}</td><td class="num">${DL.dueTxt(t)}</td>
      <td><div class="bar-track" style="width:70px"><div class="bar-fill" style="width:${t.checklist.length ? t.checklist.filter(c => c.done).length / t.checklist.length * 100 : 0}%;background:var(--success)"></div></div><div class="help" style="margin:0">${t.checklist.filter(c => c.done).length}/${t.checklist.length}</div></td><td>${DL.badge(t)}</td></tr>`; };
  const bindRows = (root) => root.querySelectorAll("tr[data-id]").forEach(tr => tr.onclick = () => R.go("#/tasks/" + tr.dataset.id));

  /* ======================= SCR-070 Delegate dashboard ======================= */
  window.HR_SCREENS.delegateDashboard = function (me) {
    const ts = DL.mine(me); ts.forEach(DL.sync);
    /* most urgent first: earliest due date (so overdue, then due today…); on the same day, sent-back tasks first */
    const sentBack = (t) => t.status === "returned" ? 0 : 1;
    const todo = ts.filter(t => ["open", "in_progress", "returned"].includes(t.status)).sort((a, b) => a.due.localeCompare(b.due) || sentBack(a) - sentBack(b));
    const by = S.user(me.delegation.actingFor);
    const eff = [...P.effective(me)].sort();
    const grants = Object.entries(me.overrides || {}).filter(([, o]) => o.type === "grant").map(([k]) => k);
    const ivs = P.has(me, "hr-recruit.interview.view") ? HIRE.IV.visible(me).filter(i => i.panel.includes(me.id) && i.status !== "cancelled" && new Date(i.at) > new Date(S.now())).sort((a, b) => a.at.localeCompare(b.at)) : [];
    const recs = myRecords(me);
    const daysLeft = Math.ceil((new Date(me.delegation.expiresAt + "T23:59:00") - new Date(S.now())) / DAY);
    const todoItems = todo.map(t => ({ tone: DL.overdue(t) ? "bad" : t.status === "returned" ? "warn" : "info", icon: KIND[(t.record || { kind: "none" }).kind][1], title: esc(t.title), sub: (t.status === "returned" ? "Sent back to you: " + esc(t.review.note) : esc(DL.record(me, t.record).label)) + " · " + DL.dueTxt(t), href: "#/tasks/" + t.id, cta: t.status === "open" ? "Start" : "Continue" }));
    return { title: "Dashboard", html: `
      ${UI.pageHeader({ title: `${window.HR.greet()}, ${esc(me.first)}`, sub: todo.length ? `${esc(F.name(by))} has given you ${todo.length} task${todo.length === 1 ? "" : "s"}. Start with the first one.` : "You have no tasks to do right now." })}
      <div class="stack">
        ${UI.todos(todoItems, { title: "My tasks", emptyText: "New tasks from " + F.name(by) + " will appear here." })}
        ${UI.stats([
          { label: "Late", value: ts.filter(DL.overdue).length, meta: ts.filter(t => DL.active(t) && t.due === today()).length + " due today", href: "#/tasks", icon: "alert" },
          { label: "Waiting for " + by.first + " to check", value: ts.filter(t => t.status === "submitted").length, meta: "Sent for review", href: "#/tasks?tab=review", icon: "clock" },
          { label: "Finished", value: ts.filter(t => t.status === "accepted").length, meta: "Accepted by " + esc(by.first), href: "#/tasks/history", icon: "check" }])}
        ${UI.more("What I can see and do", `<div class="card"><div class="card-body stack-sm">
          ${eff.length ? eff.map(k => `<div class="row">${icon("check", "icon-sm")}<span class="grow">${esc(P.label(k))}</span>${grants.includes(k) ? '<span class="tag">Added for me</span>' : ""}</div>`).join("") : '<span class="muted">Nothing.</span>'}
          <p class="help" style="border-top:1px solid var(--border-subtle);padding-top:12px;margin-top:8px">My access ${daysLeft > 0 ? "ends in " + daysLeft + " days" : "has ended"}. To ask for more, speak to ${esc(F.name(by))}.</p></div></div>`)}
        ${UI.more("My records", `<ul class="list">${recs.slice(0, 6).map(r => `<li class="list-item" style="align-items:center">${icon(KIND[r.kind][1])}<div class="grow"><b>${esc(r.info.label)}</b><div class="secondary">${esc(r.info.sub || "")}</div></div>${r.info.href ? `<a class="btn btn-sm" href="${r.info.href}">Open</a>` : `<span class="badge">${icon("lock", "icon-sm")} Can't open</span>`}</li>`).join("") || '<li class="list-item muted">No records.</li>'}</ul><div class="card-foot"><a href="#/my-records">See all my records</a></div>`)}
        ${ivs.length ? UI.more("My upcoming interviews", `<ul class="list">${ivs.map(i => `<li class="list-item clickable" onclick="location.hash='#/interviews/${i.id}'"><div style="width:130px"><b>${new Date(i.at).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}</b><div class="secondary">${F.time(i.at)}</div></div><div class="grow"><b>${esc(RC.name(RC.cand(i.cand)))}</b><div class="secondary">${esc(i.type)} · ${esc(i.mode)}</div></div></li>`).join("")}</ul>`) : ""}
      </div>` };
  };

  /* ======================= SCR-071 Assigned tasks / SCR-075 Delegated tasks ======================= */
  let tTab = null;
  R.add("/tasks", { guard: (me) => me.role === "delegate" || DL.managers(me).length || DL.assignedByMe(me).length ? false : "Delegated tasks are for managers who have created Delegates.", render(p, q, me) {
    const isDel = me.role === "delegate";
    const ts = isDel ? DL.mine(me) : DL.assignedByMe(me); ts.forEach(DL.sync);
    const tabs = isDel ? [["todo", "To do", ts.filter(t => ["open", "in_progress", "returned"].includes(t.status))], ["review", "Awaiting review", ts.filter(t => t.status === "submitted")], ["done", "Done", ts.filter(t => t.status === "accepted")]]
      : [["review", "To review", ts.filter(t => t.status === "submitted")], ["todo", "In progress", ts.filter(t => ["open", "in_progress", "returned"].includes(t.status))], ["done", "Completed", ts.filter(t => t.status === "accepted")]];
    if (q.tab) tTab = q.tab; if (!tabs.some(t => t[0] === tTab)) tTab = tabs[0][0];
    const set = tabs.find(t => t[0] === tTab)[2].slice().sort((a, b) => a.due.localeCompare(b.due));
    const dels = isDel ? [] : DL.managers(me);
    return { title: isDel ? "Assigned tasks" : "Delegated tasks", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], [isDel ? "Assigned tasks" : "Delegated tasks"]], title: isDel ? "Assigned tasks" : "Delegated tasks",
        sub: isDel ? "Work assigned to you. Submit each task for review when it's done." : "Work you've assigned to your Delegates. Review submissions and accept or return them " + UI.assumption("A-24") + ".",
        actions: isDel ? `<a class="btn" href="#/tasks/history">${icon("clock")}Submission history</a>` : dels.length ? `<button class="btn btn-primary" id="t-new">${icon("plus")}Assign task</button>` : "" })}
      ${!isDel ? `<div class="grid g-${Math.min(4, Math.max(2, dels.length))} mb-4">${dels.map(u => { const l = ts.filter(t => t.assignedTo === u.id); return `<div class="card kpi"><span class="kpi-label">${UI.person(u, u.status === "active" ? (u.delegation ? "Until " + F.date(u.delegation.expiresAt) : "") : u.status)}</span><span class="kpi-meta">${l.filter(t => ["open", "in_progress", "returned"].includes(t.status)).length} open · ${l.filter(t => t.status === "submitted").length} to review · ${l.filter(DL.overdue).length} overdue</span></div>`; }).join("")}</div>` : ""}
      <div class="card"><div class="tabs">${tabs.map(t => `<a class="tab ${tTab === t[0] ? "active" : ""}" href="#/tasks?tab=${t[0]}">${t[1]}<span class="count">${t[2].length}</span></a>`).join("")}</div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Task</th><th>Record</th><th>${isDel ? "From" : "Delegate"}</th><th>Due</th><th>Checklist</th><th>Status</th></tr></thead><tbody>
        ${set.length ? set.map(t => taskRow(t, isDel ? me : S.user(t.assignedTo), isDel ? "by" : "to")).join("") : `<tr><td colspan="6">${UI.empty("check", tTab === "review" ? (isDel ? "Nothing awaiting review" : "Nothing to review") : tTab === "done" ? "No completed tasks yet" : "No open tasks", "")}</td></tr>`}
        </tbody></table></div></div>`,
      mount(root) { bindRows(root); const nb = root.querySelector("#t-new"); if (nb) nb.onclick = () => assignTask(me); } };
  } });

  /* ---------------- manager: assign a task ---------------- */
  async function assignTask(me, preset) {
    preset = preset || {};
    const dels = DL.managers(me).filter(u => u.status === "active");
    if (!dels.length) { UI.toast("No active Delegates", "Create or reactivate a Delegate first.", "error"); return; }
    const opts = {
      candidate: P.has(me, "hr-recruit.candidate.view") ? RC.visibleCands(me).filter(RC.open).map(c => [c.id, RC.name(c) + " — " + RC.posting(c.job).title]) : [],
      interview: P.has(me, "hr-recruit.interview.view") ? HIRE.IV.visible(me).filter(i => i.status !== "cancelled").map(i => [i.id, i.id + " · " + RC.name(RC.cand(i.cand)) + " · " + F.date(i.at)]) : [],
      paf: P.has(me, "hr-req.position-request.view") || P.has(me, "hr-req.finance-verification.view") ? S.state.paf.filter(p => W.IN_FLIGHT.includes(p.stage) || p.stage === "returned").map(p => [p.id, p.id + " · " + p.title]) : [],
      budget: me.role === "finance" ? S.state.budgets.map(b => [b.code, b.code + " · " + b.name]) : []
    };
    const NEED = { candidate: "hr-recruit.candidate.view", interview: "hr-recruit.interview.view", paf: "hr-req.finance-verification.view" };
    const kinds = Object.keys(opts).filter(k => opts[k].length);
    const tmr = new Date(new Date(S.now()).getTime() + 2 * DAY).toISOString().slice(0, 10);
    const r = await UI.modal({ title: "Assign a task", size: "lg", sub: "Tasks don't grant access. If the Delegate lacks the permission for the linked record, change their permissions first.",
      body: `<div class="form-grid">
        <div class="field"><label for="ta-to">Delegate<span class="req">*</span></label><select class="select" id="ta-to">${dels.map(u => `<option value="${u.id}" ${preset.to === u.id ? "selected" : ""}>${esc(F.name(u))}</option>`).join("")}</select></div>
        <div class="field"><label for="ta-due">Due date<span class="req">*</span></label><input class="input" type="date" id="ta-due" value="${tmr}"></div>
        <div class="field full"><label for="ta-title">Task<span class="req">*</span></label><input class="input" id="ta-title" placeholder="e.g. Call references for Luis Ferrer"></div>
        <div class="field full"><label for="ta-desc">Instructions</label><textarea class="textarea" id="ta-desc" rows="2"></textarea></div>
        <div class="field"><label for="ta-kind">Linked record</label><select class="select" id="ta-kind"><option value="none">None</option>${kinds.map(k => `<option value="${k}" ${preset.kind === k ? "selected" : ""}>${KIND[k][0]}</option>`).join("")}</select></div>
        <div class="field"><label for="ta-rec">Record</label><select class="select" id="ta-rec" disabled></select></div>
        <div class="field full" id="ta-warn"></div>
        <div class="field full" id="ta-also" hidden><label class="row" style="gap:8px;font-size:var(--fs-13)"><input type="checkbox" id="ta-assign" checked>Also assign this candidate to the Delegate (so it appears in their records)</label></div>
        <div class="field full"><label for="ta-chk">Checklist<span class="req">*</span></label><textarea class="textarea" id="ta-chk" rows="3" placeholder="One step per line"></textarea><div class="help">The Delegate ticks these off before submitting.</div></div>
        <div class="field"><label for="ta-pri">Priority</label><select class="select" id="ta-pri"><option value="normal">Normal</option><option value="high">High</option></select></div>
      </div><div class="error-text mt-3" id="ta-err" hidden>${icon("alert", "icon-sm")}<span></span></div>`,
      onMount: (m) => {
        const kind = m.querySelector("#ta-kind"), rec = m.querySelector("#ta-rec"), to = m.querySelector("#ta-to");
        const upd = () => { const k = kind.value; rec.disabled = k === "none"; rec.innerHTML = k === "none" ? "" : opts[k].map(o => `<option value="${o[0]}" ${preset.id === o[0] ? "selected" : ""}>${esc(o[1])}</option>`).join("");
          const u = S.user(to.value), need = NEED[k], lacks = need && !P.has(u, need);
          m.querySelector("#ta-warn").innerHTML = lacks ? `<div class="banner banner-warning">${icon("lock")}<div>${esc(F.name(u))} can't open ${KIND[k][0].toLowerCase()} records (<span class="mono">${need}</span>). The task will show “No access”. <a href="#/users/${u.id}/permissions">Change permissions</a></div></div>` : k === "budget" ? `<div class="banner banner-info">${icon("info")}<div>Budget reports aren't in Delegate access; attach what they need.</div></div>` : "";
          m.querySelector("#ta-also").hidden = k !== "candidate" || lacks; };
        kind.onchange = upd; to.onchange = upd; upd();
      },
      actions: [{ label: "Cancel", value: null }, { label: "Assign task", cls: "btn-primary",
        validate: m => { const v = id => m.querySelector(id).value.trim(); const msg = v("#ta-title").length < 5 ? "Describe the task (at least 5 characters)." : !v("#ta-due") || v("#ta-due") < today() ? "Choose a due date from today on." : !v("#ta-chk") ? "Add at least one checklist step." : ""; m.querySelector("#ta-err span").textContent = msg; m.querySelector("#ta-err").hidden = !msg; return !msg; },
        value: m => { const v = id => m.querySelector(id).value.trim(); return { to: v("#ta-to"), due: v("#ta-due"), title: v("#ta-title"), desc: v("#ta-desc"), kind: v("#ta-kind"), rec: v("#ta-rec"), chk: v("#ta-chk").split("\n").map(x => x.trim()).filter(Boolean), pri: v("#ta-pri"), also: !m.querySelector("#ta-also").hidden && m.querySelector("#ta-assign").checked }; } }] });
    if (!r) return;
    const n = Math.max.apply(null, S.state.tasks.map(t => +t.id.slice(4))) + 1;
    const t = { id: "TSK-" + n, assignedTo: r.to, assignedBy: me.id, type: r.kind === "paf" || r.kind === "budget" ? "finance" : r.kind, title: r.title, desc: r.desc, record: r.kind === "none" ? null : { kind: r.kind, id: r.rec }, due: r.due, priority: r.pri, status: "open", createdAt: S.now(),
      checklist: r.chk.map((l, i) => ({ id: "c" + i, label: l, done: false })), notes: "", files: [], history: [] };
    DL.push(t, me, "assigned"); S.state.tasks.unshift(t);
    if (r.also) { const c = RC.cand(r.rec); if (c && c.assignedTo !== r.to) { c.assignedTo = r.to; c.history.push({ at: S.now(), actor: me.id, action: "assigned", note: "Assigned to " + F.name(S.user(r.to)) + " with " + t.id }); } }
    S.log("hr-core.delegate_task.assigned", r.to, `Assigned ${t.id} “${t.title}” to ${F.name(S.user(r.to))}.`);
    S.notify(r.to, "New task", `${F.name(me)}: ${t.title} (due ${F.date(t.due)})`, "#/tasks/" + t.id); S.save();
    UI.toast("Task assigned", t.id + " · " + F.name(S.user(r.to))); R.go("#/tasks/" + t.id);
  }
  window.HR.DL.assignTask = assignTask;

  /* ======================= SCR-074 Submission history ======================= */
  R.add("/tasks/history", { roles: ["delegate"], render(p, q, me) {
    const subs = []; DL.mine(me).forEach(t => t.history.forEach((h, i) => { if (h.action === "submitted") { const rev = t.history.slice(i + 1).find(x => x.action === "accepted" || x.action === "returned"); subs.push({ t, h, rev }); } }));
    subs.sort((a, b) => b.h.at.localeCompare(a.h.at));
    const acts = S.state.audit.filter(e => e.actor === me.id).slice(0, 40);
    return { title: "Submission history", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Assigned tasks", "#/tasks"], ["Submission history"]], title: "Task completion and submission history", sub: `Everything you submitted and how ${esc(F.name(S.user(me.delegation.actingFor)))} responded. Your actions are recorded as “on behalf of” in the activity log.` })}
      <div class="grid g-3 mb-4"><div class="card kpi"><span class="kpi-label">Submissions</span><span class="kpi-value">${subs.length}</span></div><div class="card kpi"><span class="kpi-label">Accepted</span><span class="kpi-value">${subs.filter(s => s.rev && s.rev.action === "accepted").length}</span></div><div class="card kpi"><span class="kpi-label">Returned</span><span class="kpi-value">${subs.filter(s => s.rev && s.rev.action === "returned").length}</span><span class="kpi-meta">${subs.filter(s => !s.rev).length} awaiting review</span></div></div>
      <div class="card mb-4"><div class="card-head"><div class="card-title">Submissions</div></div><div class="table-wrap"><table class="table"><thead><tr><th>Submitted</th><th>Task</th><th>Your note</th><th>Outcome</th><th>Reviewer note</th></tr></thead><tbody>
        ${subs.map(s => `<tr class="clickable" data-id="${s.t.id}"><td class="num">${F.dateTime(s.h.at)}</td><td><div style="font-weight:500">${esc(s.t.title)}</div><div class="help mono">${s.t.id}</div></td><td class="secondary" style="max-width:260px">${esc(s.h.note)}</td>
          <td>${s.rev ? (s.rev.action === "accepted" ? '<span class="badge badge-success">Accepted</span>' : '<span class="badge badge-warning">Returned</span>') + `<div class="help">${F.date(s.rev.at)}</div>` : '<span class="badge badge-proposed">Awaiting review</span>'}</td><td class="secondary" style="max-width:260px">${s.rev ? esc(s.rev.note) : "—"}</td></tr>`).join("") || `<tr><td colspan="5">${UI.empty("clock", "No submissions yet", "")}</td></tr>`}
      </tbody></table></div></div>
      <div class="card"><div class="card-head"><div class="card-title">Actions recorded on behalf of ${esc(F.name(S.user(me.delegation.actingFor)))}</div><span class="help">From the activity log</span></div><ul class="list">${acts.map(e => `<li class="list-item"><span class="feed-icon">${icon("activity", "icon-sm")}</span><div class="grow"><div>${esc(e.detail)}</div>${e.onBehalfOf ? `<div class="secondary">On behalf of ${esc(F.name(S.user(e.onBehalfOf)))}</div>` : ""}</div><span class="time">${F.dateTime(e.at)}</span></li>`).join("") || '<li class="list-item muted">No actions yet.</li>'}</ul></div>`,
      mount: bindRows };
  } });

  /* ======================= SCR-072 Task details ======================= */
  R.add("/tasks/:id", { guard: (me, p) => { const t = DL.get(p.id); if (!t) return "Task not found."; if (t.assignedTo === me.id || t.assignedBy === me.id) return false; return P.inScope(me, S.user(t.assignedTo)) && me.role === "superadmin" ? false : "This task isn't assigned to you or by you."; }, render(p, q, me) {
    const t = DL.get(p.id); DL.sync(t);
    const isAssignee = t.assignedTo === me.id, isMgr = t.assignedBy === me.id;
    const editable = isAssignee && ["open", "in_progress", "returned"].includes(t.status);
    const allDone = t.checklist.every(c => c.done);
    const del = S.user(t.assignedTo), mgr = S.user(t.assignedBy);
    return { title: t.id, html: `
      ${UI.crumbs([["Home", "#/dashboard"], [isAssignee ? "Assigned tasks" : "Delegated tasks", "#/tasks"], [t.id]])}
      <div class="page-header"><div class="titles"><div class="row wrap"><h1 class="page-title">${esc(t.title)}</h1>${DL.badge(t)}${t.priority === "high" ? '<span class="badge badge-danger">High priority</span>' : ""}</div>
        <p class="page-sub">${t.id} · ${isAssignee ? "from " + esc(F.name(mgr)) : "assigned to " + esc(F.name(del))} · due ${DL.dueTxt(t)}</p></div>
        <div class="page-actions">${isMgr && t.status === "submitted" ? `<button class="btn" data-a="return">${icon("arrowLeft")}Send back</button><button class="btn btn-primary" data-a="accept">${icon("check")}Accept as finished</button>` : ""}${isMgr && DL.active(t) ? `<button class="btn btn-ghost" data-a="cancel">Cancel task</button>` : ""}</div></div>
      ${t.status === "returned" && t.review ? `<div class="banner banner-warning mb-4">${icon("arrowLeft")}<div><span class="banner-title">Returned by ${esc(F.name(S.user(t.review.by)))} · ${F.dateTime(t.review.at)}.</span> ${esc(t.review.note)}</div></div>` : ""}
      ${t.status === "submitted" ? `<div class="banner banner-info mb-4">${icon("clock")}<div>${isAssignee ? "Submitted " + F.rel(t.submission.at) + ". Waiting for " + esc(F.name(mgr)) + " to review." : esc(F.name(del)) + " submitted this " + F.rel(t.submission.at) + ". Accept it or return it with a note."}</div></div>` : ""}
      ${t.status === "accepted" ? `<div class="banner banner-success mb-4">${icon("check")}<div>Accepted by ${esc(F.name(S.user(t.review.by)))} · ${F.dateTime(t.review.at)}${t.review.note ? ": " + esc(t.review.note) : ""}</div></div>` : ""}
      <div class="grid g-main-side">
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Instructions</div></div><div class="card-body"><p style="margin:0;font-size:var(--fs-14)">${esc(t.desc) || '<span class="muted">No instructions.</span>'}</p></div></div>
          <div class="card"><div class="card-head"><div class="card-title">Checklist</div><span class="help">${t.checklist.filter(c => c.done).length} of ${t.checklist.length}</span></div>
            ${t.checklist.map(c => `<label class="check-item ${c.done ? "done" : ""}"><input type="checkbox" data-c="${c.id}" ${c.done ? "checked" : ""} ${editable && !c.auto ? "" : "disabled"}><span class="lbl">${esc(c.label)}</span>${c.auto ? '<span class="tag" title="Ticked automatically when the system saw the work">Detected</span>' : ""}</label>`).join("")}
            ${t.type === "feedback" && editable && !t.checklist[0].done ? `<div class="card-foot">${(() => { const r = DL.record(me, t.record); return r.href ? `<a class="btn btn-sm btn-primary" href="${r.href}">${icon("clipboard")}Open the feedback form</a> <span class="help">The checklist ticks itself once your feedback form is in.</span>` : ""; })()}</div>` : ""}</div>
          <div class="card"><div class="card-head"><div class="card-title">Work notes</div>${editable ? `<button class="btn btn-sm btn-ghost" id="t-save">Save notes</button>` : ""}</div><div class="card-body">
            ${editable ? `<textarea class="textarea" id="t-notes" rows="4" placeholder="What you did, who you spoke to, anything ${esc(mgr.first)} should know">${esc(t.notes)}</textarea>` : `<p class="secondary" style="margin:0">${esc(t.notes) || "—"}</p>`}</div>
            <div class="card-foot"><div class="label">Files</div>${t.files.map(f => `<div class="row" style="font-size:var(--fs-13)">${icon("file")}<span class="grow">${esc(f)}</span><span class="help">Sample file</span></div>`).join("") || '<div class="help">No files.</div>'}${editable ? `<button class="btn btn-sm mt-2" id="t-file">${icon("plus")}Add file</button>` : ""}</div></div>
          ${editable ? `<div class="card"><div class="card-body row-between wrap"><div><b>Finished?</b><div class="help">${esc(mgr.first)} will check your work and accept it or send it back.</div></div>${allDone ? `<button class="btn btn-primary" id="t-submit">${icon("send")}Send to ${esc(mgr.first)} to check</button>` : `<span title="Complete the checklist first"><button class="btn btn-primary" disabled>${icon("send")}Send to ${esc(mgr.first)} to check</button></span><span class="help">${icon("info", "icon-sm")} Complete the checklist first (${t.checklist.filter(c => !c.done).length} left)</span>`}</div></div>` : ""}
          ${t.submission ? `<div class="card"><div class="card-head"><div class="card-title">Latest submission</div><span class="help">${F.dateTime(t.submission.at)}</span></div><div class="card-body"><p style="margin:0">${esc(t.submission.note)}</p></div></div>` : ""}
        </div>
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Linked record</div></div><div class="card-body">${DL.recordCard(isAssignee ? me : del, t)}${!isAssignee ? `<div class="help mt-2">Shown as ${esc(del.first)} sees it.</div>` : ""}</div></div>
          <div class="card"><div class="card-body"><dl class="dl" style="grid-template-columns:90px 1fr"><dt>Assigned by</dt><dd>${esc(F.name(mgr))}</dd><dt>Delegate</dt><dd>${esc(F.name(del))}</dd><dt>Created</dt><dd>${F.date(t.createdAt)}</dd><dt>Due</dt><dd>${F.date(t.due)}</dd></dl></div></div>
          ${UI.more("History of this task", `<ul class="list">${t.history.slice().reverse().map(h => `<li class="list-item"><div class="grow"><b>${esc(F.name(S.user(h.actor)))}</b> ${ACT[h.action] || h.action}${h.note ? `<div class="secondary">${esc(h.note)}</div>` : ""}</div><span class="time">${F.dateTime(h.at)}</span></li>`).join("")}</ul>`)}
        </div></div>`,
      mount(root) {
        const start = () => { if (t.status === "open") { t.status = "in_progress"; DL.push(t, me, "started"); S.log("hr-core.delegate_task.started", t.id, `Started ${t.id}.`); } };
        root.querySelectorAll("[data-c]").forEach(cb => cb.onchange = () => { const c = t.checklist.find(x => x.id === cb.dataset.c); c.done = cb.checked; start(); if (t.status === "returned") t.status = "in_progress"; S.save(); window.HR.render(); });
        const sv = root.querySelector("#t-save"); if (sv) sv.onclick = () => { t.notes = root.querySelector("#t-notes").value.trim(); start(); DL.push(t, me, "note"); S.save(); UI.toast("Notes saved"); window.HR.render(); };
        const fl = root.querySelector("#t-file"); if (fl) fl.onclick = async () => { const r = await UI.modal({ title: "Add a file", sub: "Prototype: only the file name is recorded; nothing is uploaded.", body: `<div class="field"><label for="f-n">File name<span class="req">*</span></label><input class="input" id="f-n" placeholder="e.g. Award_letter_CSBG.pdf"></div>`, actions: [{ label: "Cancel", value: null }, { label: "Add", cls: "btn-primary", validate: m => !!m.querySelector("#f-n").value.trim(), value: m => m.querySelector("#f-n").value.trim() }] });
          if (!r) return; t.files.push(r); start(); DL.push(t, me, "file", r); S.save(); window.HR.render(); };
        const sb = root.querySelector("#t-submit"); if (sb) sb.onclick = async () => {
          const r = await UI.modal({ title: "Send this task to " + esc(mgr.first) + " to check?", iconName: "send", tone: "info", body: `<div class="field"><label for="s-n">What did you do? (a short note for ${esc(mgr.first)})<span class="req">*</span></label><textarea class="textarea" id="s-n" rows="3">${esc(t.notes)}</textarea><div class="error-text" id="s-e" hidden>${icon("alert", "icon-sm")}Add a short summary.</div></div>`,
            actions: [{ label: "Cancel", value: null }, { label: "Yes, send it", cls: "btn-primary", validate: m => { const ok = m.querySelector("#s-n").value.trim().length > 3; m.querySelector("#s-e").hidden = ok; return ok; }, value: m => m.querySelector("#s-n").value.trim() }] });
          if (!r) return; const nt = root.querySelector("#t-notes"); if (nt) t.notes = nt.value.trim();
          t.status = "submitted"; t.submission = { at: S.now(), note: r }; DL.push(t, me, "submitted", r);
          S.log("hr-core.delegate_task.submitted", t.id, `Submitted ${t.id} “${t.title}” for review.`); S.notify(mgr.id, "Task submitted", `${F.name(me)}: ${t.title}`, "#/tasks/" + t.id); S.save();
          UI.toast("Task sent", F.name(mgr) + " will check your work."); window.HR.render(); };
        root.querySelectorAll("[data-a]").forEach(b => b.onclick = async () => {
          const a = b.dataset.a;
          if (a === "accept") { const r = await UI.modal({ title: "Accept this task as finished?", iconName: "check", tone: "success", body: `<div class="field"><label for="a-n">Note for ${esc(del.first)} <span class="muted">(optional)</span></label><textarea class="textarea" id="a-n" rows="2"></textarea></div>`, actions: [{ label: "Cancel", value: null }, { label: "Yes, accept", cls: "btn-primary", value: m => m.querySelector("#a-n").value.trim() }] });
            if (r === null) return; t.status = "accepted"; t.review = { by: me.id, at: S.now(), decision: "accepted", note: r }; DL.push(t, me, "accepted", r); S.log("hr-core.delegate_task.accepted", t.id, `Accepted ${t.id} from ${F.name(del)}.`); S.notify(del.id, "Task accepted", `${t.title}${r ? ": " + r : ""}`, "#/tasks/" + t.id); UI.toast("Task accepted"); }
          if (a === "return") { const r = await UI.confirm({ title: "Send this task back to " + esc(del.first) + "?", body: "They can change their work and send it to you again.", confirmLabel: "Yes, send it back", reason: true }); if (!r) return;
            t.status = "returned"; t.review = { by: me.id, at: S.now(), decision: "returned", note: r.reason }; DL.push(t, me, "returned", r.reason); S.log("hr-core.delegate_task.returned", t.id, `Returned ${t.id} to ${F.name(del)}.`, { reason: r.reason }); S.notify(del.id, "Task returned", `${t.title}: ${r.reason}`, "#/tasks/" + t.id); UI.toast("Task returned"); }
          if (a === "cancel") { const r = await UI.confirm({ title: "Cancel this task?", body: "The assistant will no longer see this task, or any records they could only see because of it.", confirmLabel: "Yes, cancel task", danger: true, reason: true }); if (!r) return;
            t.status = "cancelled"; DL.push(t, me, "cancelled", r.reason); S.log("hr-core.delegate_task.cancelled", t.id, `Cancelled ${t.id}.`, { reason: r.reason }); S.notify(del.id, "Task cancelled", t.title, "#/tasks"); S.save(); UI.toast("Task cancelled"); return R.go("#/tasks"); }
          S.save(); window.HR.render();
        });
      } };
  } });

  /* ======================= SCR-073 Assigned records ======================= */
  function myRecords(me) {
    const out = [], seen = new Set();
    const add = (kind, id, via) => { const k = kind + ":" + id; if (seen.has(k)) { out.find(o => o.key === k).via.push(via); return; } seen.add(k); out.push({ key: k, kind, id, via: [via], info: DL.record(me, { kind, id }) }); };
    S.state.candidates.filter(c => c.assignedTo === me.id).forEach(c => add("candidate", c.id, "Assigned to you"));
    S.state.tasks.filter(t => t.assignedTo === me.id && DL.active(t) && t.record).forEach(t => add(t.record.kind, t.record.id, t.id));
    if (P.has(me, "hr-recruit.interview.view")) S.state.interviews.filter(i => i.panel.includes(me.id) && i.status !== "cancelled" && new Date(i.at) > new Date(new Date(S.now()).getTime() - 14 * DAY)).forEach(i => add("interview", i.id, "On the panel"));
    return out;
  }
  R.add("/my-records", { roles: ["delegate"], render(p, q, me) {
    const recs = myRecords(me);
    const caps = (kind) => { const m = { candidate: "hr-recruit.candidate", interview: "hr-recruit.interview", paf: "hr-req.finance-verification" }[kind]; if (!m) return ""; return ["view", "create", "edit"].filter(a => P.has(me, m + "." + a)).map(a => `<span class="tag">${a}</span>`).join(" ") || '<span class="muted">none</span>'; };
    return { title: "Assigned records", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Assigned records"]], title: "Assigned candidate and HR records", sub: "Only records assigned to you, linked to your open tasks, or interviews you're on. Access to a record ends when its task is accepted or cancelled " + UI.assumption("A-24") + "." })}
      <div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Record</th><th>Type</th><th>Why you see it</th><th>What you can do</th><th></th></tr></thead><tbody>
        ${recs.map(r => `<tr><td><div style="font-weight:500">${esc(r.info.label)}</div><div class="help">${esc(r.info.sub || "")}</div></td><td>${KIND[r.kind][0]}</td><td>${r.via.map(v => v.startsWith("TSK-") ? `<a class="tag" href="#/tasks/${v}">${v}</a>` : `<span class="tag">${esc(v)}</span>`).join(" ")}</td><td>${caps(r.kind)}</td>
          <td class="actions">${r.info.href ? `<a class="btn btn-sm" href="${r.info.href}">Open</a>` : `<span class="badge" title="${esc(r.info.reason || "")}">${icon("lock", "icon-sm")} ${esc(r.info.reason || "No access")}</span>`}</td></tr>`).join("") || `<tr><td colspan="5">${UI.empty("users", "No records", "Records appear when tasks or candidates are assigned to you.")}</td></tr>`}
      </tbody></table></div><div class="table-foot"><span>Delegates can't export, delete or approve records.</span></div></div>` };
  } });
})();
