/* =========================================================================
   PHASE 6 — Interviews, offers and hire authorization (HR-RECRUIT)
   SCR-059 Interview scheduling · SCR-060 Interview feedback
   SCR-061 Offer management · SCR-062 Hire authorization (COO / Director)
   Calendar invites and offer emails are SIMULATED.
   ========================================================================= */
(function () {
  const { S, P, F, UI, R, ROLES, SEED, icon, esc } = window.HR;
  const W = window.HR.W, RC = window.HR.RC;
  const DAY = 864e5;
  const now = () => new Date(S.now());

  /* ======================= Interview engine ======================= */
  const IV = {
    get: (id) => S.state.interviews.find(i => i.id === id),
    missing: (i) => i.panel.filter(u => !i.feedback.some(f => f.by === u)),
    state(i) { if (i.status === "cancelled") return "cancelled"; if (new Date(i.at) > now()) return "scheduled"; return IV.missing(i).length ? "feedback" : "completed"; },
    badge(i) { const s = IV.state(i); return { cancelled: '<span class="badge">Cancelled</span>', scheduled: '<span class="badge badge-info">Scheduled</span>', feedback: `<span class="badge badge-warning">${IV.missing(i).length} feedback missing</span>`, completed: '<span class="badge badge-success">Feedback complete</span>' }[s]; },
    visible(me) { return me.role === "delegate" ? S.state.interviews.filter(i => i.panel.includes(me.id) || (RC.cand(i.cand) && RC.canSeeCand(me, RC.cand(i.cand)))) : S.state.interviews; },
    panelists: () => S.state.users.filter(u => u.status === "active" && ["hr", "delegate", "director"].includes(u.role) && P.has(u, "hr-recruit.interview.view")),
    conflicts(at, mins, panel, exceptId) {
      const s = new Date(at).getTime(), e = s + mins * 6e4;
      return S.state.interviews.filter(i => i.id !== exceptId && i.status !== "cancelled" && i.panel.some(u => panel.includes(u)) && (() => { const a = new Date(i.at).getTime(); return a < e && a + i.mins * 6e4 > s; })());
    },
    avgRec(i) { return i.feedback.map(f => RC.REC[f.rec][0]).join(", "); }
  };

  async function schedule(me, candId, existing) {
    const cands = RC.visibleCands(me).filter(c => c.stage === "interview" || c.stage === "screening" || c.id === candId);
    const pan = IV.panelists();
    const ex = existing || {};
    const tmr = new Date(now().getTime() + DAY).toISOString().slice(0, 10);
    const r = await UI.modal({ title: existing ? "Reschedule " + existing.id : "Schedule interview", size: "lg", sub: "Prototype: no calendar invites or emails are sent. Calendar integration (HR-RECRUIT-INT) is proposed.",
      body: `<div class="form-grid">
        <div class="field full"><label for="i-cand">Candidate<span class="req">*</span></label><select class="select" id="i-cand" ${existing ? "disabled" : ""}>${cands.map(c => `<option value="${c.id}" ${(ex.cand || candId) === c.id ? "selected" : ""}>${esc(RC.name(c))} — ${esc(RC.posting(c.job).title)}</option>`).join("")}</select></div>
        <div class="field"><label for="i-type">Interview type<span class="req">*</span></label><select class="select" id="i-type">${["Phone screen", "Panel interview", "Final interview"].map(t => `<option ${ex.type === t ? "selected" : ""}>${t}</option>`).join("")}</select></div>
        <div class="field"><label for="i-mode">Format<span class="req">*</span></label><select class="select" id="i-mode">${["Video", "Phone", "On-site · Naperville office", "On-site · Aurora centre", "On-site · Chicago HQ"].map(t => `<option ${ex.mode === t ? "selected" : ""}>${t}</option>`).join("")}</select></div>
        <div class="field"><label for="i-date">Date<span class="req">*</span></label><input class="input" type="date" id="i-date" value="${ex.at ? ex.at.slice(0, 10) : tmr}"></div>
        <div class="field"><label for="i-time">Start time<span class="req">*</span></label><input class="input" type="time" id="i-time" step="900" value="${ex.at ? ex.at.slice(11, 16) : "10:00"}"></div>
        <div class="field"><label for="i-mins">Duration<span class="req">*</span></label><select class="select" id="i-mins">${[30, 45, 60, 90].map(m => `<option value="${m}" ${(ex.mins || 45) === m ? "selected" : ""}>${m} minutes</option>`).join("")}</select></div>
        <div class="field full"><span class="label">Interview panel<span class="req">*</span></span><div class="stack-sm" id="i-panel">${pan.map(u => `<label class="check-item" style="border:1px solid var(--border);border-radius:8px"><input type="checkbox" value="${u.id}" ${(ex.panel || [me.id]).includes(u.id) ? "checked" : ""}>${UI.person(u, ROLES[u.role].name + (u.role === "delegate" ? " · for " + F.name(S.user(u.createdBy)) : ""))}</label>`).join("")}</div></div>
      </div><div class="banner banner-warning mt-3" id="i-conf" hidden></div><div class="error-text mt-3" id="i-err" hidden>${icon("alert", "icon-sm")}<span></span></div>`,
      onMount: null,
      actions: [{ label: "Cancel", value: null }, { label: existing ? "Save new time" : "Schedule", cls: "btn-primary",
        validate: m => { const v = read(m); const msg = !v.cand ? "Choose a candidate." : !v.date || !v.time ? "Choose a date and time." : new Date(v.at) <= now() ? "Choose a time in the future." : !v.panel.length ? "Add at least one panel member." : ""; m.querySelector("#i-err span").textContent = msg; m.querySelector("#i-err").hidden = !msg; return !msg; },
        value: m => read(m) }] });
    function read(m) { const v = { cand: m.querySelector("#i-cand").value, type: m.querySelector("#i-type").value, mode: m.querySelector("#i-mode").value, date: m.querySelector("#i-date").value, time: m.querySelector("#i-time").value, mins: +m.querySelector("#i-mins").value, panel: [...m.querySelectorAll("#i-panel input:checked")].map(x => x.value) }; v.at = v.date + "T" + v.time + ":00"; return v; }
    if (!r) return null;
    const c = RC.cand(r.cand);
    let iv;
    if (existing) {
      const before = existing.at; Object.assign(existing, { type: r.type, mode: r.mode, at: r.at, mins: r.mins, panel: r.panel });
      S.log("hr-recruit.interview.rescheduled", existing.id, `Rescheduled ${RC.name(c)} interview from ${F.dateTime(before)} to ${F.dateTime(r.at)}.`); iv = existing;
    } else {
      const n = Math.max.apply(null, S.state.interviews.map(i => +i.id.slice(4))) + 1;
      iv = { id: "INT-" + n, cand: c.id, round: RC.interviewsFor(c).filter(i => i.status !== "cancelled").length + 1, type: r.type, at: r.at, mins: r.mins, mode: r.mode, panel: r.panel, status: "scheduled", createdBy: me.id, feedback: [] };
      S.state.interviews.unshift(iv);
      if (c.stage === "screening") RC.move(c, "interview", me, "Interview scheduled");
      c.history.push({ at: S.now(), actor: me.id, action: "stage", to: "interview", note: "Round " + iv.round + " scheduled for " + F.dateTime(iv.at) });
      S.log("hr-recruit.interview.scheduled", c.id, `Scheduled round ${iv.round} (${iv.type}) for ${RC.name(c)} on ${F.dateTime(iv.at)}.`);
    }
    r.panel.filter(u => u !== me.id).forEach(u => S.notify(u, existing ? "Interview moved" : "Interview scheduled", `${RC.name(c)} · ${iv.type} · ${F.dateTime(iv.at)}`, "#/interviews/" + iv.id));
    S.save();
    const conf = IV.conflicts(iv.at, iv.mins, iv.panel, iv.id);
    UI.toast(existing ? "Interview rescheduled" : "Interview scheduled", conf.length ? "Note: overlaps " + conf.map(x => x.id).join(", ") + "." : "No calendar invites sent (prototype).", conf.length ? "info" : undefined);
    window.HR.render();
    return iv;
  }
  /* live conflict hint inside the schedule modal */
  document.addEventListener("input", e => wireConflict(e.target), true);
  document.addEventListener("change", e => wireConflict(e.target), true);
  function wireConflict(t) {
    const m = t.closest && t.closest(".modal"); if (!m || !m.querySelector("#i-panel")) return;
    const panel = [...m.querySelectorAll("#i-panel input:checked")].map(x => x.value), at = m.querySelector("#i-date").value + "T" + m.querySelector("#i-time").value + ":00";
    const title = (m.querySelector("#m-title") || {}).textContent || "", exId = (title.match(/INT-\d+/) || [])[0];
    const c = IV.conflicts(at, +m.querySelector("#i-mins").value, panel, exId), box = m.querySelector("#i-conf");
    box.hidden = !c.length; box.innerHTML = c.length ? icon("alert") + `<div><span class="banner-title">Panel conflict.</span> ${c.map(i => `${esc(i.panel.filter(u => panel.includes(u)).map(u => F.name(S.user(u))).join(", "))} booked: ${i.id} (${esc(RC.name(RC.cand(i.cand)))}) at ${F.time(i.at)}.`).join(" ")} You can still schedule.</div>` : "";
  }
  window.HR.HIRE = { schedule, IV };

  /* ======================= SCR-059 Interview scheduling ======================= */
  let ivTab = "upcoming";
  R.add("/interviews", { perm: "hr-recruit.interview.view", render(p, q, me) {
    const all = IV.visible(me);
    const tabs = [["upcoming", "Upcoming", all.filter(i => IV.state(i) === "scheduled").sort((a, b) => a.at.localeCompare(b.at))],
      ["feedback", "Awaiting feedback", all.filter(i => IV.state(i) === "feedback").sort((a, b) => a.at.localeCompare(b.at))],
      ["past", "Completed and cancelled", all.filter(i => ["completed", "cancelled"].includes(IV.state(i))).sort((a, b) => b.at.localeCompare(a.at))]];
    if (q.tab) ivTab = q.tab;
    const set = (tabs.find(t => t[0] === ivTab) || tabs[0])[2];
    const myMissing = all.filter(i => IV.state(i) === "feedback" && IV.missing(i).includes(me.id));
    const canC = P.can("hr-recruit.interview.create"), canE = P.can("hr-recruit.interview.edit");
    const days = {}; set.forEach(i => { const d = i.at.slice(0, 10); (days[d] = days[d] || []).push(i); });
    const row = i => { const c = RC.cand(i.cand); return `<li class="list-item clickable" data-id="${i.id}"><div style="width:90px" class="num"><b>${F.time(i.at)}</b><div class="help">${i.mins} min</div></div>
      <div class="grow"><b>${esc(RC.name(c))}</b> <span class="muted">· ${esc(RC.posting(c.job).title)}</span><div class="help">Round ${i.round} · ${esc(i.type)} · ${esc(i.mode)}</div></div>
      <div class="row" style="gap:2px">${i.panel.map(u => `<span title="${esc(F.name(S.user(u)))}${i.feedback.some(f => f.by === u) ? " · submitted" : ""}">${UI.avatar(S.user(u), "sm")}</span>`).join("")}</div>${IV.badge(i)}
      ${canE && IV.state(i) === "scheduled" ? `<button class="btn btn-sm" data-menu="${i.id}">Options ${icon("chevronDown", "icon-sm")}</button>` : IV.state(i) === "feedback" && IV.missing(i).includes(me.id) && canE ? `<a class="btn btn-sm btn-primary" href="#/interviews/${i.id}">Give feedback</a>` : ""}</li>`; };
    return { title: "Interviews", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Interviews"]], title: "Interviews", sub: me.role === "delegate" ? "Interviews you're on, or for candidates assigned to you." : "All interview rounds. Invites and reminders are simulated.",
        actions: canC ? `<button class="btn btn-primary" id="iv-new">${icon("plus")}Schedule interview</button>` : "" })}
      ${myMissing.length ? `<div class="banner banner-warning mb-4">${icon("clipboard")}<div class="grow"><span class="banner-title">${F.plural(myMissing.length, "feedback form")} waiting for you.</span> ${myMissing.map(i => `<a href="#/interviews/${i.id}">${esc(RC.name(RC.cand(i.cand)))} (${F.date(i.at)})</a>`).join(", ")}</div></div>` : ""}
      <div class="card"><div class="tabs">${tabs.map(t => `<a class="tab ${ivTab === t[0] ? "active" : ""}" href="#/interviews?tab=${t[0]}">${t[1]}<span class="count">${t[2].length}</span></a>`).join("")}</div>
        ${set.length ? Object.entries(days).map(([d, l]) => `<div class="nav-section" style="padding:12px 16px 4px">${new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}${d === S.now().slice(0, 10) ? " · Today" : ""}</div><ul class="list">${l.map(row).join("")}</ul>`).join("")
          : UI.empty("calendar", ivTab === "upcoming" ? "No upcoming interviews" : ivTab === "feedback" ? "All feedback is in" : "Nothing here yet", ivTab === "upcoming" && canC ? "Schedule one from here or from a candidate's profile." : "")}
      </div>`,
      mount(root) {
        const nb = root.querySelector("#iv-new"); if (nb) nb.onclick = () => schedule(me);
        root.querySelectorAll("li[data-id]").forEach(li => li.onclick = e => { if (e.target.closest("button,a")) return; R.go("#/interviews/" + li.dataset.id); });
        root.querySelectorAll("[data-menu]").forEach(b => b.onclick = () => { const i = IV.get(b.dataset.menu); UI.menu(b, [
          { label: "Reschedule", icon: "calendar", onClick: () => schedule(me, i.cand, i) },
          { label: "Cancel interview", icon: "x", danger: true, onClick: async () => { const r = await UI.confirm({ title: "Cancel this interview?", body: "The interviewers will see a message in the app.", confirmLabel: "Yes, cancel interview", danger: true, reason: true }); if (!r) return; i.status = "cancelled"; i.cancelReason = r.reason;
            S.log("hr-recruit.interview.cancelled", i.cand, `Cancelled ${i.id} for ${RC.name(RC.cand(i.cand))}.`, { reason: r.reason }); i.panel.filter(u => u !== me.id).forEach(u => S.notify(u, "Interview cancelled", RC.name(RC.cand(i.cand)) + " · " + F.dateTime(i.at), "#/interviews/" + i.id)); S.save(); UI.toast("Interview cancelled"); window.HR.render(); } }]); });
      } };
  } });

  /* ======================= SCR-060 Interview feedback ======================= */
  R.add("/interviews/:id", { perm: "hr-recruit.interview.view", guard: (me, p) => { const i = IV.get(p.id); if (!i) return "Interview not found."; return IV.visible(me).includes(i) ? false : "You're not on this interview panel."; }, render(p, q, me) {
    const i = IV.get(p.id), c = RC.cand(i.cand), j = RC.posting(c.job), st = IV.state(i);
    const onPanel = i.panel.includes(me.id), mine = i.feedback.find(f => f.by === me.id);
    const canWrite = onPanel && !mine && P.can("hr-recruit.interview.edit") && st !== "cancelled" && st !== "scheduled";
    const blind = S.state.config.blindFeedback && onPanel && !mine;
    const others = i.feedback.filter(f => f.by !== me.id);
    const card = f => `<div class="card"><div class="card-head">${UI.person(S.user(f.by), F.dateTime(f.at))}<span style="flex:1"></span><span class="badge ${RC.REC[f.rec][1]}">${RC.REC[f.rec][0]}</span></div><div class="card-body stack-sm">
      ${RC.COMP.map((k, x) => `<div class="bar-row" style="grid-template-columns:140px 1fr 40px"><span>${k}</span><div class="bar-track"><div class="bar-fill" style="width:${f.ratings[x] * 25}%;background:var(--primary)"></div></div><span class="num" style="text-align:right">${f.ratings[x]}/4</span></div>`).join("")}
      <div><span class="label">Strengths</span><div class="secondary">${esc(f.strengths) || "—"}</div></div><div><span class="label">Concerns</span><div class="secondary">${esc(f.concerns) || "—"}</div></div></div></div>`;
    return { title: "Interview " + i.id, html: `
      ${UI.crumbs([["Home", "#/dashboard"], ["Interviews", "#/interviews"], [i.id]])}
      <div class="page-header"><div class="titles"><div class="row wrap"><h1 class="page-title">${esc(RC.name(c))} · Round ${i.round}</h1>${IV.badge(i)}</div><p class="page-sub">${esc(i.type)} for <a href="#/postings/${j.id}">${esc(j.title)}</a> · ${F.dateTime(i.at)} · ${i.mins} min · ${esc(i.mode)}</p></div>
        <div class="page-actions"><a class="btn" href="#/candidates/${c.id}">${icon("user")}Candidate profile</a></div></div>
      ${st === "scheduled" && onPanel ? `<div class="banner banner-info mb-4">${icon("clock")}<div>The feedback form opens once the interview has started (${F.dateTime(i.at)}).</div></div>` : ""}
      ${i.status === "cancelled" ? `<div class="banner banner-warning mb-4">${icon("x")}<div><span class="banner-title">Cancelled.</span> ${esc(i.cancelReason || "")}</div></div>` : ""}
      <div class="grid g-main-side">
        <div class="stack">
          ${canWrite ? `<form class="card" id="fbf" novalidate><div class="card-head"><div class="card-title">Your feedback form</div><span class="help">1 = concern · 4 = strong</span></div><div class="card-body stack">
            ${RC.COMP.map((k, x) => `<div class="row-between wrap"><span class="label" style="margin:0">${k}<span class="req">*</span></span><div class="segmented" role="radiogroup" aria-label="${k}">${[1, 2, 3, 4].map(n => `<button type="button" data-r="${x}" data-v="${n}">${n}</button>`).join("")}</div></div>`).join("")}
            <div><span class="label">Recommendation<span class="req">*</span></span><div class="segmented" role="radiogroup" aria-label="Recommendation">${Object.entries(RC.REC).map(([k, v]) => `<button type="button" data-rec="${k}">${v[0]}</button>`).join("")}</div></div>
            <div class="field"><label for="fb-s">Strengths<span class="req">*</span></label><textarea class="textarea" id="fb-s" rows="2"></textarea></div>
            <div class="field"><label for="fb-c">Concerns</label><textarea class="textarea" id="fb-c" rows="2"></textarea></div>
            <div class="error-text" id="fb-err" hidden></div></div><div class="card-foot row" style="justify-content:flex-end"><button class="btn btn-primary" type="submit">${icon("check")}Submit feedback</button></div></form>` : ""}
          ${mine ? `<div class="label">Your feedback form</div>${card(mine)}` : ""}
          ${others.length ? (blind ? `<div class="card"><div class="card-body row">${icon("eyeOff")}<span class="grow">${F.plural(others.length, "other feedback form")} ${others.length === 1 ? "is" : "are"} hidden until you submit yours ${UI.assumption("A-23")}.</span></div></div>` : `<div class="label">${onPanel ? "Other panel members" : "Panel feedback"}</div>${others.map(card).join("")}`) : (!canWrite && !mine ? `<div class="card">${UI.empty("clipboard", "No feedback yet", st === "scheduled" ? "Feedback forms open when the interview starts." : "Panel members haven't submitted feedback forms.")}</div>` : "")}
        </div>
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Panel</div></div><ul class="list">${i.panel.map(u => { const f = i.feedback.find(x => x.by === u); return `<li class="list-item">${UI.person(S.user(u), ROLES[S.user(u).role].name)}<span style="flex:1"></span>${f ? '<span class="badge badge-success">Submitted</span>' : st === "feedback" ? `<span class="badge badge-warning">Missing</span>` : '<span class="badge">Pending</span>'}</li>`; }).join("")}</ul>
            ${st === "feedback" && P.can("hr-recruit.interview.edit") && me.role !== "delegate" && IV.missing(i).some(u => u !== me.id) ? `<div class="card-foot"><button class="btn btn-sm" id="fb-remind">${icon("bell")}Send reminder (in-app)</button></div>` : ""}</div>
          <div class="card"><div class="card-head"><div class="card-title">Candidate</div></div><div class="card-body"><div class="row">${RC.avatar(c)}<div><b>${esc(RC.name(c))}</b><div class="help">${esc(c.current)}</div></div></div>
            <div class="mt-3">${RC.scoreHtml(c.screening && c.screening.score)} <span class="help">${c.screening ? "Screening " + c.screening.score + "/5" : "Not screened"}</span></div>
            <div class="help mt-2">Previous rounds: ${RC.interviewsFor(c).filter(x => x.id !== i.id && x.feedback.length).map(x => "R" + x.round + " " + IV.avgRec(x)).join(" · ") || "none"}</div></div></div>
        </div></div>`,
      mount(root) {
        const rm = root.querySelector("#fb-remind"); if (rm) rm.onclick = () => { IV.missing(i).filter(u => u !== me.id).forEach(u => S.notify(u, "Feedback overdue", `Please submit feedback for ${RC.name(c)} (${i.id}).`, "#/interviews/" + i.id)); S.log("hr-recruit.interview.reminded", c.id, "Sent feedback reminder for " + i.id + "."); S.save(); UI.toast("Reminder sent", "In-app notification only."); };
        const form = root.querySelector("#fbf"); if (!form) return;
        const v = { r: [0, 0, 0, 0], rec: "" };
        form.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { v.r[+b.dataset.r] = +b.dataset.v; form.querySelectorAll(`[data-r="${b.dataset.r}"]`).forEach(x => x.classList.toggle("active", x === b)); });
        form.querySelectorAll("[data-rec]").forEach(b => b.onclick = () => { v.rec = b.dataset.rec; form.querySelectorAll("[data-rec]").forEach(x => x.classList.toggle("active", x === b)); });
        form.onsubmit = e => {
          e.preventDefault(); const s = form.querySelector("#fb-s").value.trim();
          const msg = v.r.some(x => !x) ? "Rate all four areas." : !v.rec ? "Choose a recommendation." : !s ? "Add at least one strength." : "";
          const er = form.querySelector("#fb-err"); er.hidden = !msg; er.innerHTML = msg ? icon("alert", "icon-sm") + msg : ""; if (msg) return;
          i.feedback.push({ by: me.id, ratings: v.r.slice(), rec: v.rec, strengths: s, concerns: form.querySelector("#fb-c").value.trim(), at: S.now() });
          if (!IV.missing(i).length) i.status = "completed";
          S.log("hr-recruit.interview.feedback_submitted", c.id, `Submitted ${RC.REC[v.rec][0].toLowerCase()} feedback form for ${RC.name(c)} (${i.id}).`);
          if (i.createdBy !== me.id) S.notify(i.createdBy, "Feedback submitted", `${F.name(me)}: ${RC.REC[v.rec][0]} for ${RC.name(c)}.`, "#/interviews/" + i.id);
          S.save(); UI.toast("Feedback submitted", IV.missing(i).length ? F.plural(IV.missing(i).length, "panel member") + " still to submit." : "All feedback is in."); window.HR.render();
        };
      } };
  } });

  /* ======================= Offer engine ======================= */
  const OST = { draft: ["Draft", ""], pending: ["Waiting for approval", "badge-info"], returned: ["Sent back", "badge-warning"], authorized: ["Approved, not sent yet", "badge-proposed"], sent: ["Sent", "badge-info"], accepted: ["Accepted", "badge-success"], declined: ["Declined", "badge-danger"], withdrawn: ["Withdrawn", ""] };
  const OF = {
    get: (id) => S.state.offers.find(o => o.id === id),
    badge: (o) => `<span class="badge ${OST[o.status][1]}">${OST[o.status][0]}</span>`,
    authorizers: () => S.state.users.filter(u => u.status === "active" && (u.role === "coo" || u.role === "director") && P.has(u, "hr-recruit.offer.approve")),
    flags(o) { const j = RC.posting(o.job), out = []; if (o.salary > j.salaryMax) out.push(["warn", `Above the posted range by ${F.money(o.salary - j.salaryMax)}.`]); if (o.salary < j.salaryMin) out.push(["fail", "Below the posted range."]); if (o.salary < S.state.config.wageFloor) out.push(["fail", "Below the wage floor."]); return out; },
    log(o, action, me, note) { o.history.push({ at: S.now(), actor: me.id, action, note: note || "" }); },
    queue: () => S.state.offers.filter(o => o.status === "pending")
  };
  window.HR.HIRE.OF = OF;

  /* ======================= SCR-061 Offer management ======================= */
  let oTab = null;
  R.add("/offers", { perm: "hr-recruit.offer.view", render(p, q, me) {
    const all = S.state.offers;
    const tabs = [["pending", "Waiting for approval", all.filter(o => o.status === "pending")], ["draft", "Draft or returned", all.filter(o => o.status === "draft" || o.status === "returned")],
      ["out", "Approved and sent", all.filter(o => o.status === "authorized" || o.status === "sent")], ["accepted", "Accepted", all.filter(o => o.status === "accepted")], ["closed", "Declined or withdrawn", all.filter(o => o.status === "declined" || o.status === "withdrawn")]];
    if (q.tab) oTab = q.tab; if (!oTab) oTab = P.can("hr-recruit.offer.approve") && me.role !== "hr" ? "pending" : "draft";
    if (oTab === "draft" && !tabs[1][2].length && me.role === "hr") oTab = "pending";
    const set = (tabs.find(t => t[0] === oTab) || tabs[0])[2];
    const ready = RC.visibleCands(me).filter(c => c.stage === "interview" && RC.interviewsFor(c).some(i => i.feedback.length && i.feedback.every(f => f.rec.indexOf("yes") >= 0) && IV.state(i) === "completed"));
    const ttl = P.has(me, "hr-recruit.offer.approve") && me.role !== "hr" ? "Hire approvals" : me.role === "hr" ? "Job offers" : "Job offers";
    return { title: ttl, html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], [ttl]], title: me.role === "hr" ? "Job offers" : ttl,
        sub: "Every job offer must be approved before it is sent " + UI.assumption("A-20", "COO by default; the Director may also approve (Q-017).") + ". Offer letters are not emailed by the prototype.",
        actions: P.can("hr-recruit.offer.export") ? `<button class="btn" id="o-export">${icon("download")}Export</button>` : "" })}
      ${ready.length && P.can("hr-recruit.offer.create") ? `<div class="card mb-4" style="border-color:var(--primary-border)"><div class="card-head"><div class="card-title">${icon("sparkle")} Ready for an offer</div><span class="help">All completed rounds recommend hire</span></div><ul class="list">${ready.map(c => `<li class="list-item"><div class="grow"><b>${esc(RC.name(c))}</b><div class="help">${esc(RC.posting(c.job).title)} · ${RC.interviewsFor(c).filter(i => i.feedback.length).map(i => "R" + i.round + ": " + IV.avgRec(i)).join(" · ")}</div></div><a class="btn btn-sm btn-primary" href="#/offers/new?cand=${c.id}">Make offer</a></li>`).join("")}</ul></div>` : ""}
      <div class="card"><div class="tabs">${tabs.map(t => `<a class="tab ${oTab === t[0] ? "active" : ""}" href="#/offers?tab=${t[0]}">${t[1]}<span class="count">${t[2].length}</span></a>`).join("")}</div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Offer</th><th>Candidate</th><th>Position</th><th>Salary</th><th>Start</th><th>Prepared by</th><th>Status</th><th></th></tr></thead><tbody>
        ${set.length ? set.map(o => { const c = RC.cand(o.cand), j = RC.posting(o.job), fl = OF.flags(o); return `<tr class="clickable" data-id="${o.id}"><td class="mono">${o.id}</td><td>${esc(RC.name(c))}</td><td>${esc(j.title)}<div class="help">${esc(S.dept(j.dept).name)}</div></td>
          <td class="num">${F.money(o.salary)}${fl.length ? `<div class="help" style="color:var(--warning-text)">${esc(fl[0][1])}</div>` : `<div class="help">Range ${F.money(j.salaryMin)}–${F.money(j.salaryMax)}</div>`}</td><td class="num">${F.date(o.start)}</td><td>${esc(F.name(S.user(o.createdBy)))}</td><td>${OF.badge(o)}</td>
          <td class="actions">${o.status === "pending" && P.can("hr-recruit.offer.approve") && o.createdBy !== me.id ? `<a class="btn btn-sm btn-primary" href="#/offers/${o.id}">Review</a>` : ""}</td></tr>`; }).join("")
          : `<tr><td colspan="8">${UI.empty("fileCheck", "No offers here", oTab === "pending" ? "Job offers from HR appear here for your approval." : "")}</td></tr>`}
        </tbody></table></div></div>`,
      mount(root) {
        root.querySelector("tbody").addEventListener("click", e => { if (e.target.closest("a")) return; const tr = e.target.closest("tr[data-id]"); if (tr) R.go("#/offers/" + tr.dataset.id); });
        const ex = root.querySelector("#o-export"); if (ex) ex.onclick = () => { UI.downloadCsv("offers.csv", [["Offer", "Candidate", "Position", "Salary", "Start", "Status"]].concat(all.map(o => [o.id, RC.name(RC.cand(o.cand)), RC.posting(o.job).title, o.salary, o.start, OST[o.status][0]]))); S.log("hr-recruit.offer.exported", "offers", "Exported offers (CSV)."); S.save(); UI.toast("Export ready"); };
      } };
  } });

  /* offer create / edit */
  function offerForm(me, o, c) {
    c = c || RC.cand(o.cand); const j = RC.posting(c.job), paf = W.get(j.paf);
    const d = o || { salary: Math.round((j.salaryMin + j.salaryMax) / 2 / 500) * 500, start: new Date(now().getTime() + 21 * DAY).toISOString().slice(0, 10), expiryDays: 5, note: "" };
    const ret = o && o.status === "returned" ? o.history.filter(h => h.action === "returned").pop() : null;
    return { title: o ? "Edit " + o.id : "New offer", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Offers", "#/offers"], [o ? o.id : "New offer"]], title: (o ? "Edit offer · " : "Offer for ") + esc(RC.name(c)), sub: `${esc(j.title)} · ${j.id} · from ${paf.id}`, actions: `<a class="btn btn-ghost" href="${o ? "#/offers/" + o.id : "#/candidates/" + c.id}">Cancel</a>` })}
      ${ret ? `<div class="banner banner-warning mb-4">${icon("arrowLeft")}<div><span class="banner-title">Returned by ${esc(F.name(S.user(ret.actor)))}.</span> ${esc(ret.note)}</div></div>` : ""}
      <form id="of" novalidate><div class="grid g-main-side"><div class="card"><div class="card-body"><div class="form-grid">
        <div class="field"><label for="o-sal">Annual salary (USD)<span class="req">*</span></label><input class="input" type="number" step="500" id="o-sal" value="${d.salary}"><div class="help">Posted range ${F.money(j.salaryMin)} – ${F.money(j.salaryMax)}</div></div>
        <div class="field"><label for="o-start">Start date<span class="req">*</span></label><input class="input" type="date" id="o-start" value="${d.start}"></div>
        <div class="field"><label for="o-exp">Offer valid for<span class="req">*</span></label><select class="select" id="o-exp">${[3, 5, 7, 10].map(n => `<option value="${n}" ${d.expiryDays === n ? "selected" : ""}>${n} days after sending</option>`).join("")}</select></div>
        <div class="field"><label>Employment</label><input class="input" value="${esc(j.employment)}" disabled></div>
        <div class="field full" id="o-just-f"><label for="o-note">Note for the approver<span class="req" id="o-req" hidden>*</span></label><textarea class="textarea" id="o-note" rows="3" placeholder="Negotiation context, why this salary">${esc(d.note || "")}</textarea><div class="help" id="o-just-h"></div></div>
      </div><div class="error-text mt-3" id="o-err" hidden></div></div>
      <div class="card-foot row" style="justify-content:flex-end;gap:8px"><button type="button" class="btn" id="o-draft">Save draft</button><button type="submit" class="btn btn-primary">${icon("send")}Send for approval</button></div></div>
      <div class="stack"><div class="card"><div class="card-head"><div class="card-title">Check</div></div><div class="card-body stack-sm" id="o-check"></div></div>
        <div class="card"><div class="card-head"><div class="card-title">Interview summary</div></div><ul class="list">${RC.interviewsFor(c).filter(i => i.feedback.length).map(i => `<li class="list-item"><div class="grow">R${i.round} · ${esc(i.type)}<div class="help">${F.date(i.at)}</div></div>${i.feedback.map(f => `<span class="badge ${RC.REC[f.rec][1]}">${RC.REC[f.rec][0]}</span>`).join(" ")}</li>`).join("") || '<li class="list-item muted">No feedback yet.</li>'}</ul></div></div>
      </div></form>`,
      mount(root) {
        const $ = s => root.querySelector(s);
        const read = () => ({ salary: +$("#o-sal").value, start: $("#o-start").value, expiryDays: +$("#o-exp").value, note: $("#o-note").value.trim() });
        const chk = () => { const v = read(), above = v.salary > j.salaryMax, cost = Math.round(v.salary * (1 + S.state.config.fringeRate));
          $("#o-req").hidden = !above; $("#o-just-h").textContent = above ? "Required: the salary is above the posted range." : "";
          const row = (ok, t) => `<div class="row" style="align-items:flex-start"><span style="color:${ok === true ? "var(--success)" : ok === "warn" ? "var(--warning)" : "var(--danger)"}">${icon(ok === true ? "check" : "alert")}</span><span>${t}</span></div>`;
          $("#o-check").innerHTML = row(v.salary >= j.salaryMin && v.salary <= j.salaryMax ? true : v.salary > j.salaryMax ? "warn" : false, v.salary > j.salaryMax ? `Above posted range by ${F.money(v.salary - j.salaryMax)}; authorizer will see a flag.` : v.salary < j.salaryMin ? "Below the posted range." : "Within the posted range.")
            + row(v.salary >= S.state.config.wageFloor, `Wage floor ${F.money(S.state.config.wageFloor)} ${v.salary >= S.state.config.wageFloor ? "met" : "not met"}.`)
            + row(v.salary <= paf.salaryMax ? true : "warn", `Approved request maximum ${F.money(paf.salaryMax)} (${paf.id}).`)
            + `<div class="help">Annual cost with fringe: ${F.money(cost)} · budget ${esc(paf.budgetCode)}</div>`; };
        root.querySelectorAll("input,select,textarea").forEach(i => i.addEventListener("input", chk)); chk();
        const validate = (v) => { const msg = !v.salary ? "Enter a salary." : v.salary < S.state.config.wageFloor ? "Salary is below the wage floor." : v.salary < j.salaryMin ? "Salary is below the posted range." : !v.start || v.start <= S.now().slice(0, 10) ? "Start date must be in the future." : v.salary > j.salaryMax && v.note.length < 10 ? "Explain why the salary is above the posted range." : "";
          const er = $("#o-err"); er.hidden = !msg; er.innerHTML = msg ? icon("alert", "icon-sm") + msg : ""; return !msg; };
        const save = (v) => { let rec = o;
          if (!rec) { const n = Math.max.apply(null, S.state.offers.map(x => +x.id.slice(4))) + 1; rec = Object.assign({ id: "OFF-" + String(n).padStart(4, "0"), cand: c.id, job: j.id, employment: j.employment, status: "draft", createdBy: me.id, createdAt: S.now(), history: [] }, v); S.state.offers.unshift(rec); OF.log(rec, "created", me); S.log("hr-recruit.offer.created", c.id, `Drafted offer ${rec.id} for ${RC.name(c)} at ${F.money(v.salary)}.`); }
          else { Object.assign(rec, v); OF.log(rec, "edited", me); S.log("hr-recruit.offer.updated", c.id, `Updated offer ${rec.id}.`); }
          S.save(); return rec; };
        $("#o-draft").onclick = () => { const v = read(); if (!v.salary) return validate(v); const rec = save(v); UI.toast("Draft saved", rec.id); R.go("#/offers/" + rec.id); };
        $("#of").onsubmit = async (e) => { e.preventDefault(); const v = read(); if (!validate(v)) return;
          const au = OF.authorizers().filter(u => u.id !== me.id);
          const ok = await UI.modal({ title: "Send for approval?", iconName: "send", tone: "info", body: `<p>${au.map(u => esc(F.name(u)) + " (" + ROLES[u.role].name + ")").join(" or ")} can approve it. You can't send the offer until it's approved.</p>`, actions: [{ label: "Cancel", value: null }, { label: "Submit", cls: "btn-primary", value: true }] });
          if (!ok) return; const rec = save(v); submit(rec, me); R.go("#/offers/" + rec.id); };
      } };
  }
  function submit(o, me) {
    const c = RC.cand(o.cand); o.status = "pending"; OF.log(o, "submitted", me, "Sent for approval");
    if (c.stage !== "offer") RC.move(c, "offer", me, "Offer " + o.id + " submitted");
    S.log("hr-recruit.offer.submitted", c.id, `Submitted offer ${o.id} (${F.money(o.salary)}) for hire authorization.`);
    OF.authorizers().filter(u => u.role === "coo").forEach(u => S.notify(u.id, "Job offer needs your approval", `${RC.name(c)} · ${RC.posting(o.job).title} · ${F.money(o.salary)}`, "#/offers/" + o.id));
    S.save(); UI.toast("Sent for approval", o.id);
  }
  R.add("/offers/new", { perm: "hr-recruit.offer.create", guard: (me, p, q) => { const c = RC.cand(q.cand || ""); if (!c) return "Choose a candidate first."; if (c.stage !== "interview") return RC.name(c) + " is not at the interview stage."; return RC.offerFor(c) && !["declined", "withdrawn"].includes(RC.offerFor(c).status) ? RC.name(c) + " already has an offer." : false; },
    render(p, q, me) { return offerForm(me, null, RC.cand(q.cand)); } });
  R.add("/offers/:id/edit", { perm: "hr-recruit.offer.edit", guard: (me, p) => { const o = OF.get(p.id); return !o ? "Offer not found." : ["draft", "returned"].includes(o.status) ? false : "Only draft or returned offers can be edited."; },
    render(p, q, me) { return offerForm(me, OF.get(p.id)); } });

  /* ======================= SCR-062 Hire authorization / offer detail ======================= */
  const ACT_TXT = { created: "drafted the offer", edited: "edited the offer", submitted: "sent the offer for approval", authorized: "approved the offer", returned: "returned the offer", sent: "recorded the offer as sent", accepted: "recorded acceptance", declined: "recorded a decline", withdrawn: "withdrew the offer" };
  R.add("/offers/:id", { perm: "hr-recruit.offer.view", guard: (me, p) => OF.get(p.id) ? false : "Offer not found.", render(p, q, me) {
    const o = OF.get(p.id), c = RC.cand(o.cand), j = RC.posting(o.job), paf = W.get(j.paf), fl = OF.flags(o);
    const canAuth = P.has(me, "hr-recruit.offer.approve"), canEd = P.has(me, "hr-recruit.offer.edit");
    const acts = [];
    if (canAuth && o.status === "pending") { if (o.createdBy === me.id) acts.push(`<span title="Separation of duties"><button class="btn btn-primary" disabled>${icon("check")}Approve offer</button></span><span class="help" style="align-self:center">You can't approve an offer you prepared</span>`); else acts.push(`<button class="btn" data-a="return">${icon("arrowLeft")}Return to HR</button>`, `<button class="btn btn-primary" data-a="authorize">${icon("check")}Approve offer</button>`); }
    if (canEd) {
      if (o.status === "draft" || o.status === "returned") acts.push(`<a class="btn" href="#/offers/${o.id}/edit">${icon("edit")}Edit</a>`, `<button class="btn btn-primary" data-a="submit">${icon("send")}Send for approval</button>`);
      if (o.status === "pending" && !canAuth) acts.push(`<span title="Waiting for approval"><button class="btn btn-primary" disabled>${icon("send")}Mark as sent</button></span><span class="help" style="align-self:center">${icon("clock", "icon-sm")} Waiting for the offer to be approved</span>`);
      if (o.status === "authorized") acts.push(`<button class="btn btn-primary" data-a="send">${icon("send")}Mark as sent</button>`);
      if (o.status === "sent") acts.push(`<button class="btn" data-a="decline">${icon("x")}Candidate said no</button>`, `<button class="btn btn-primary" data-a="accept">${icon("check")}Candidate accepted</button>`);
      if (["draft", "returned", "pending", "authorized", "sent"].includes(o.status)) acts.push(`<button class="btn btn-ghost" data-a="withdraw">Withdraw</button>`);
    }
    const pos = Math.max(0, Math.min(100, (o.salary - j.salaryMin) / (j.salaryMax - j.salaryMin) * 100));
    const steps = [["Prepared", ["created", "submitted"]], ["Approved", ["authorized"]], ["Sent", ["sent"]], ["Accepted", ["accepted"]]];
    const onb = S.state.onboarding.find(x => x.cand === c.id);
    return { title: o.id, html: `
      ${UI.crumbs([["Home", "#/dashboard"], [me.role === "hr" ? "Job offers" : P.has(me, "hr-recruit.offer.approve") ? "Hire approvals" : "Job offers", "#/offers"], ["Offer for " + esc(RC.name(c))]])}
      <div class="page-header"><div class="titles"><div class="row wrap"><h1 class="page-title">Job offer for ${esc(RC.name(c))}</h1>${OF.badge(o)}</div><p class="page-sub">${esc(j.title)} · ${esc(S.dept(j.dept).name)} · offer ${o.id} · prepared by ${esc(F.name(S.user(o.createdBy)))} ${F.rel(o.createdAt)}</p></div><div class="page-actions">${acts.join("")}</div></div>
      ${o.status === "pending" ? `<div class="banner banner-info mb-4">${icon("shield")}<div class="grow"><span class="banner-title">This job offer needs approval ${UI.assumption("A-20")}.</span> ${OF.authorizers().filter(u => u.id !== o.createdBy).map(u => esc(F.name(u))).join(" or ")} can approve it. Waiting ${F.plural(RC.days(o.history.filter(h => h.action === "submitted").pop().at), "day")}.</div></div>` : ""}
      ${o.status === "accepted" && onb ? `<div class="banner banner-success mb-4">${icon("check")}<div class="grow">Accepted. ${esc(c.first)} starts ${F.date(o.start)}. <a href="#/onboarding/${onb.id}">Open onboarding plan ${onb.id}</a></div></div>` : ""}
      ${o.status === "authorized" ? `<div class="banner banner-info mb-4">${icon("send")}<div>Approved. Send the offer letter to the candidate yourself (by email or post), then click Mark as sent. The prototype does not send emails.</div></div>` : ""}
      <div class="grid g-main-side">
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Offer</div></div><div class="card-body"><dl class="dl">
            <dt>Candidate</dt><dd><a href="#/candidates/${c.id}">${esc(RC.name(c))}</a> · ${esc(c.current)}</dd><dt>Position</dt><dd><a href="#/postings/${j.id}">${esc(j.title)}</a> · ${esc(o.employment)}</dd>
            <dt>Salary</dt><dd class="num"><b>${F.money(o.salary)}</b> per year</dd><dt>Start date</dt><dd>${F.date(o.start)}</dd><dt>Valid for</dt><dd>${o.expiryDays || 5} days after sending${o.expiresAt ? " (expires " + F.date(o.expiresAt) + ")" : ""}</dd>
            <dt>Note</dt><dd>${esc(o.note) || '<span class="muted">—</span>'}</dd></dl></div></div>
          <div class="card"><div class="card-head"><div class="card-title">Is the salary right?</div></div><div class="card-body stack-sm">
            <div class="row-between help"><span>${F.money(j.salaryMin)}</span><span>Salary range in the job advert</span><span>${F.money(j.salaryMax)}</span></div>
            <div style="position:relative;height:10px;background:var(--bg-muted);border-radius:99px"><span style="position:absolute;left:calc(${pos}% - 7px);top:-3px;width:14px;height:16px;border-radius:4px;background:${fl.length ? "var(--warning)" : "var(--primary)"}" title="${F.money(o.salary)}"></span></div>
            ${fl.length ? fl.map(f => `<div class="banner ${f[0] === "warn" ? "banner-warning" : "banner-danger"}">${icon("alert")}<div>${esc(f[1])}</div></div>`).join("") : `<div class="row" style="color:var(--success-text)">${icon("check")} Within the posted range and above the wage floor (${F.money(S.state.config.wageFloor)}).</div>`}
            <dl class="dl" style="grid-template-columns:180px 1fr"><dt>Approved request</dt><dd><a href="#/requests/${paf.id}">${paf.id}</a> · ${F.money(paf.salaryMin)}–${F.money(paf.salaryMax)}</dd><dt>Annual cost with fringe</dt><dd class="num">${F.money(Math.round(o.salary * (1 + S.state.config.fringeRate)))} ${UI.assumption("A-16")}</dd><dt>Budget code</dt><dd class="mono">${esc(paf.budgetCode)}</dd><dt>Openings</dt><dd>${RC.filled(j)} of ${j.openings} filled</dd></dl></div></div>
          ${UI.more("Interview feedback", `<ul class="list">${RC.interviewsFor(c).filter(i => i.feedback.length).map(i => `<li class="list-item"><div class="grow"><b>R${i.round} · ${esc(i.type)}</b><div class="help">${F.date(i.at)} · ${i.feedback.map(f => esc(F.name(S.user(f.by))) + ": “" + esc(f.strengths) + "”").join(" ")}</div></div>${i.feedback.map(f => `<span class="badge ${RC.REC[f.rec][1]}">${RC.REC[f.rec][0]}</span>`).join(" ")}</li>`).join("") || '<li class="list-item muted">No feedback.</li>'}</ul>`)}
        </div>
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Progress</div></div><div class="card-body"><ul class="timeline">${steps.map(s => { const h = o.history.filter(x => s[1].includes(x.action)).pop(); const stop = ["declined", "withdrawn"].includes(o.status) && !h; return `<li><span class="tl-dot ${h ? "done" : stop ? "" : "proposed"}">${h ? icon("check", "icon-sm") : ""}</span><b>${s[0]}</b><div class="help">${h ? esc(F.name(S.user(h.actor))) + " · " + F.dateTime(h.at) : "—"}</div></li>`; }).join("")}</ul></div></div>
          ${UI.more("History of this offer", `<ul class="list">${o.history.slice().reverse().map(h => `<li class="list-item"><div class="grow"><b>${esc(F.name(S.user(h.actor)))}</b> ${ACT_TXT[h.action] || h.action}${h.note ? `<div class="secondary">${esc(h.note)}</div>` : ""}</div><span class="time">${F.dateTime(h.at)}</span></li>`).join("")}</ul>`)}
        </div></div>`,
      mount(root) {
        root.querySelectorAll("[data-a]").forEach(b => b.onclick = async () => {
          const a = b.dataset.a;
          if (a === "submit") { submit(o, me); return window.HR.render(); }
          if (a === "authorize") {
            const ok = await UI.modal({ title: "Approve the job offer for " + esc(RC.name(c)) + "?", iconName: "check", tone: "success", body: `<p>${esc(j.title)} at ${F.money(o.salary)}, starting ${F.date(o.start)}.</p>${fl.length ? `<div class="banner banner-warning mt-3">${icon("alert")}<div>${fl.map(f => esc(f[1])).join(" ")} HR note: ${esc(o.note || "none")}</div></div>` : ""}<div class="field mt-4"><label for="au-note">Comment <span class="muted">(optional)</span></label><textarea class="textarea" id="au-note"></textarea></div>`,
              actions: [{ label: "Cancel", value: null }, { label: "Yes, approve offer", cls: "btn-primary", value: m => ({ note: m.querySelector("#au-note").value.trim() }) }] });
            if (!ok) return; o.status = "authorized"; OF.log(o, "authorized", me, ok.note); S.log("hr-recruit.offer.authorized", c.id, `Authorized hire of ${RC.name(c)} (${o.id}, ${F.money(o.salary)}).`);
            S.notify(o.createdBy, "Offer approved", `${F.name(me)} authorized ${o.id} for ${RC.name(c)}. You can send the offer.`, "#/offers/" + o.id); UI.toast("Offer approved", "HR has been notified.");
          } else if (a === "return") {
            const r = await UI.confirm({ title: "Send this job offer back to HR?", body: "HR can change the offer and send it again.", confirmLabel: "Yes, send back to HR", reason: true }); if (!r) return;
            o.status = "returned"; OF.log(o, "returned", me, r.reason); S.log("hr-recruit.offer.returned", c.id, `Returned offer ${o.id}.`, { reason: r.reason }); S.notify(o.createdBy, "Offer returned", `${o.id}: ${r.reason}`, "#/offers/" + o.id); UI.toast("Returned to HR");
          } else if (a === "send") {
            const ok = await UI.modal({ title: "Mark the offer as sent?", iconName: "send", tone: "info", body: `<p>Click Yes once you have sent the offer letter to ${esc(c.email)} yourself. The candidate has ${o.expiryDays || 5} days to reply.</p>`, actions: [{ label: "Cancel", value: null }, { label: "Yes, it was sent", cls: "btn-primary", value: true }] }); if (!ok) return;
            o.status = "sent"; o.expiresAt = new Date(now().getTime() + (o.expiryDays || 5) * DAY).toISOString().slice(0, 10); OF.log(o, "sent", me); S.log("hr-recruit.offer.sent", c.id, `Offer ${o.id} recorded as sent (simulated).`); UI.toast("Offer recorded as sent", "No email was sent by the prototype.");
          } else if (a === "accept") {
            const ok = await UI.modal({ title: "Did " + esc(c.first) + " accept the offer?", iconName: "check", tone: "success", body: `<p>${esc(RC.name(c))} will be marked as hired, and a new-hire plan will be created for their start date, ${F.date(o.start)}.</p>`, actions: [{ label: "Cancel", value: null }, { label: "Yes, offer accepted", cls: "btn-primary", value: true }] }); if (!ok) return;
            o.status = "accepted"; OF.log(o, "accepted", me); RC.move(c, "hired", me, "Accepted offer " + o.id); S.log("hr-recruit.offer.accepted", c.id, `${RC.name(c)} accepted ${o.id}.`);
            if (RC.filled(j) >= j.openings && j.status !== "filled") { j.status = "filled"; j.closedAt = S.now(); S.log("hr-post.job_posting.filled", j.id, `${j.title}: all ${F.plural(j.openings, "opening")} filled.`); }
            const plan = window.HR.ONB.create(c, o, me);
            OF.authorizers().forEach(u => S.notify(u.id, "Offer accepted", `${RC.name(c)} accepted ${j.title}; starts ${F.date(o.start)}.`, "#/offers/" + o.id));
            S.save(); UI.toast("Offer accepted", "Onboarding plan " + plan.id + " created."); return window.HR.render();
          } else if (a === "decline" || a === "withdraw") {
            const r = await UI.confirm({ title: a === "decline" ? "Did " + esc(c.first) + " turn down the offer?" : "Withdraw this job offer?", body: a === "decline" ? "The candidate will be marked as withdrawn." : "The candidate goes back to the interview stage.", confirmLabel: a === "decline" ? "Yes, offer declined" : "Yes, withdraw offer", danger: true, reason: true }); if (!r) return;
            o.status = a === "decline" ? "declined" : "withdrawn"; OF.log(o, o.status, me, r.reason); S.log("hr-recruit.offer." + o.status, c.id, `Offer ${o.id} ${o.status}.`, { reason: r.reason });
            if (a === "decline") RC.move(c, "withdrawn", me, "Declined offer: " + r.reason); else if (c.stage === "offer") RC.move(c, "interview", me, "Offer withdrawn"); UI.toast("Offer " + o.status);
          }
          S.save(); window.HR.render();
        });
      } };
  } });
})();
