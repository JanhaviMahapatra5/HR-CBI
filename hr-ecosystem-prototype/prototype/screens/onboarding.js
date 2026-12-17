/* =========================================================================
   PHASE 6 — HR Manager dashboard and new-hire onboarding (ONBOARD, HR-PAY)
   SCR-050 HR Manager dashboard · SCR-063 Onboarding dashboard
   SCR-064 First-week checklist · SCR-065 13-week plan · SCR-066 30/60/90 reviews
   SCR-067 Paycom payroll setup (simulated; method pending Q-012)
   Reading of "HR Manager onboarding" assumed as new-hire onboarding (A-21, Q-011).
   ========================================================================= */
(function () {
  const { S, P, F, UI, R, ROLES, SEED, icon, esc } = window.HR;
  const W = window.HR.W, RC = window.HR.RC, HIRE = window.HR.HIRE;
  const DAY = 864e5, now = () => new Date(S.now());
  const PHASES13 = [[1, 2, "Orientation", "Policies, systems, team relationships"], [3, 4, "Shadowing", "Observe core work; small supervised tasks"], [5, 8, "Supported ownership", "Own part of the workload with weekly coaching"], [9, 13, "Full ownership", "Full workload; agree goals for the next quarter"]];
  const RATING = { exceeds: ["Exceeds expectations", "badge-success"], meets: ["Meets expectations", "badge-success"], developing: ["Developing", "badge-warning"], concern: ["Concern", "badge-danger"] };
  const PAYCOM_ITEMS = [["identity", "Legal name, address and date of birth confirmed", "Collected in Paycom onboarding; not stored here"], ["tax", "Federal and state tax forms (W-4, IL-W-4) completed", "Completed by the new hire"], ["deposit", "Direct-deposit form received", "Bank details are never entered in this system"], ["codes", "Job, location and pay-group codes assigned", "Codes pending client setup (HR-PAY-CODES)"]];

  const ONB = {
    get: (id) => S.state.onboarding.find(o => o.id === id),
    week(o) { return Math.floor((now() - new Date(o.start + "T00:00:00")) / (7 * DAY)) + 1; },
    reviewState(r) { if (r.status === "completed") return "completed"; const d = (new Date(r.due + "T23:59:00") - now()) / DAY; return d < 0 ? "overdue" : d <= 14 ? "due" : "upcoming"; },
    reviewBadge(r) { const s = ONB.reviewState(r); return { completed: '<span class="badge badge-success">Completed</span>', overdue: '<span class="badge badge-danger">Overdue</span>', due: '<span class="badge badge-warning">Due soon</span>', upcoming: '<span class="badge">Upcoming</span>' }[s]; },
    nextReview: (o) => o.reviews.find(r => r.status !== "completed"),
    phase(o) {
      const w = ONB.week(o);
      if (w <= 0) { const d = Math.ceil((new Date(o.start + "T00:00:00") - now()) / DAY); return ["Preboarding", "Starts in " + d + " day" + (d === 1 ? "" : "s"), "badge-info"]; }
      if (w === 1) return ["First week", "Day " + Math.min(5, Math.floor((now() - new Date(o.start + "T00:00:00")) / DAY) + 1), "badge-proposed"];
      if (w <= 13) return ["13-week plan", "Week " + w + " of 13", "badge-info"];
      return o.reviews.every(r => r.status === "completed") ? ["Completed", "All reviews done", "badge-success"] : ["Plan complete", "Final review pending", "badge-warning"];
    },
    w1pct: (o) => Math.round(o.week1.filter(x => x.done).length / o.week1.length * 100),
    create(c, offer, me) {
      const n = Math.max.apply(null, S.state.onboarding.map(x => +x.id.slice(4))) + 1;
      const add = (d) => new Date(new Date(offer.start + "T12:00:00").getTime() + d * DAY).toISOString().slice(0, 10);
      const j = RC.posting(offer.job);
      const o = { id: "ONB-" + String(n).padStart(3, "0"), cand: c.id, first: c.first, last: c.last, title: j.title, dept: j.dept, start: offer.start, manager: "Hiring manager (to confirm)", buddy: "", owner: me.id,
        week1: SEED.WEEK1.map((x, i) => ({ id: "w" + i, day: x[0], label: x[1], owner: x[2], done: false })),
        plan: Array.from({ length: 13 }, (_, i) => { const w = i + 1, ph = PHASES13.find(p => w >= p[0] && w <= p[1]); return { week: w, phase: ph[2], focus: ph[3], status: "upcoming", note: "" }; }),
        reviews: [30, 60, 90].map(d => ({ day: d, due: add(d), status: "upcoming" })),
        paycom: { status: "not_started", items: { identity: false, tax: false, deposit: false, codes: false } } };
      S.state.onboarding.unshift(o); S.log("onboard.plan.created", o.id, `Created onboarding plan for ${c.first} ${c.last} (${j.title}), starting ${F.date(offer.start)}.`);
      return o;
    },
    attention(o) {
      const out = [], nr = ONB.nextReview(o), wk = ONB.week(o);
      if (nr && ONB.reviewState(nr) === "overdue") out.push(["bad", `${nr.day}-day review overdue (due ${F.date(nr.due)})`, "#/onboarding/" + o.id + "?tab=reviews"]);
      else if (nr && ONB.reviewState(nr) === "due") out.push(["warn", `${nr.day}-day review due ${F.date(nr.due)}`, "#/onboarding/" + o.id + "?tab=reviews"]);
      if (wk >= 1 && o.week1.some(x => !x.done)) out.push([wk > 1 ? "warn" : "info", `${F.plural(o.week1.filter(x => !x.done).length, "first-week task")} open`, "#/onboarding/" + o.id]);
      if (o.paycom.status !== "handed_off" && (new Date(o.start) - now()) / DAY < 21) out.push(["warn", "Paycom payroll setup not recorded", "#/onboarding/" + o.id + "?tab=paycom"]);
      return out;
    }
  };
  window.HR.ONB = ONB;

  /* ======================= SCR-050 HR Manager dashboard ======================= */
  window.HR_SCREENS.hrDashboard = function (me) {
    const RCs = S.state.candidates, IV = HIRE.IV, OF = HIRE.OF;
    const openPost = S.state.postings.filter(j => j.status === "open" || j.status === "paused");
    const openSeats = openPost.reduce((a, j) => a + j.openings - RC.filled(j), 0);
    const active = RCs.filter(c => ["applied", "screening", "interview", "offer"].includes(c.stage));
    const wk = S.state.interviews.filter(i => i.status !== "cancelled" && new Date(i.at) > now() && new Date(i.at) - now() < 7 * DAY).sort((a, b) => a.at.localeCompare(b.at));
    const offers = S.state.offers.filter(o => ["pending", "authorized", "sent"].includes(o.status));
    const hires = S.state.onboarding.filter(o => ONB.phase(o)[0] !== "Completed");
    const myPaf = S.state.paf.filter(p => p.requestedBy === me.id);
    // attention items
    const att = [];
    myPaf.filter(p => p.stage === "returned").forEach(p => att.push(["warn", "arrowLeft", `Your ${p.title} request was sent back`, (W.last(p).reason || "").slice(0, 90), "#/requests/" + p.id, "Fix and send again"]));
    myPaf.filter(p => p.stage === "hr").forEach(p => att.push(["ok", "check", `Your ${p.title} request is fully approved`, "Release it so you can start hiring", "#/requests/" + p.id, "Release"]));
    RC.readyToPost().forEach(p => att.push(["info", "briefcase", `Advertise the ${p.title} job`, "Approved, but no job posting yet · " + F.plural(p.headcount, "position"), "#/postings/new?paf=" + p.id, "Create job posting"]));
    const toScreen = RCs.filter(c => c.stage === "applied").length; if (toScreen) att.push(["info", "clipboard", `Look at ${toScreen} new job application${toScreen === 1 ? "" : "s"}`, "Oldest waiting " + RC.days(RCs.filter(c => c.stage === "applied").sort((a, b) => a.appliedAt.localeCompare(b.appliedAt))[0].appliedAt) + " days", "#/screening", "Screen"]);
    S.state.interviews.filter(i => IV.state(i) === "feedback").forEach(i => { const m = IV.missing(i); att.push(["warn", "clipboard", `Interview feedback missing for ${RC.name(RC.cand(i.cand))}`, "Still waiting for " + m.map(u => F.name(S.user(u))).join(", "), "#/interviews/" + i.id, m.includes(me.id) ? "Give feedback" : "View"]); });
    S.state.offers.filter(o => o.status === "authorized").forEach(o => att.push(["ok", "send", `Send the job offer to ${RC.name(RC.cand(o.cand))}`, "The offer has been approved", "#/offers/" + o.id, "Open"]));
    S.state.offers.filter(o => o.status === "returned").forEach(o => att.push(["warn", "arrowLeft", `The job offer for ${RC.name(RC.cand(o.cand))} was sent back`, "Make the changes asked for", "#/offers/" + o.id, "Open"]));
    S.state.onboarding.forEach(o => ONB.attention(o).filter(a => a[0] !== "info").forEach(a => att.push([a[0], "clipboard", `${o.first} ${o.last}: ${a[1]}`, o.title, a[2], "Open"])));
    openPost.filter(j => (new Date(j.closesAt) - now()) / DAY < 7 && j.status === "open").forEach(j => att.push(["info", "clock", `The ${j.title} job advert closes ${F.date(j.closesAt)}`, RC.filled(j) + " of " + F.plural(j.openings, "position") + " filled", "#/postings/" + j.id, "Review"]));
    S.state.tasks.filter(t => t.assignedBy === me.id && t.status === "submitted").forEach(t => att.push(["info", "clipboard", `Review work from ${F.name(S.user(t.assignedTo))}`, t.title, "#/tasks/" + t.id, "Review"]));
    const todo = att.map(a => ({ tone: a[0], icon: a[1], title: esc(a[2]), sub: esc(a[3]), href: a[4], cta: a[5], primary: !["Open", "View", "Review"].includes(a[5]) }));
    return { title: "Dashboard", html: `
      ${UI.pageHeader({ title: `${window.HR.greet()}, ${esc(me.first)}`, sub: att.length ? `You have ${att.length} thing${att.length === 1 ? "" : "s"} to do. The most important are at the top.` : "Nothing needs your attention right now.",
        actions: `<a class="btn" href="#/requests/new">${icon("plus")}New position request</a>${P.can("hr-recruit.interview.create") ? `<button class="btn btn-primary" id="hd-sched">${icon("calendar")}Schedule an interview</button>` : ""}` })}
      <div class="stack">
        ${UI.todos(todo)}
        ${UI.stats([
          { label: "Jobs to fill", value: openSeats, meta: F.plural(openPost.length, "job advert") + " open", href: "#/postings", icon: "briefcase" },
          { label: "Interviews in the next 7 days", value: wk.length, meta: wk[0] ? "Next: " + esc(RC.name(RC.cand(wk[0].cand))) + ", " + new Date(wk[0].at).toLocaleDateString("en-US", { weekday: "long" }) + " " + F.time(wk[0].at) : "None booked", href: "#/interviews", icon: "calendar" },
          { label: "New employees settling in", value: hires.length, meta: F.plural(offers.length, "job offer") + " in progress", href: "#/onboarding", icon: "clipboard" }])}
        ${UI.more("More information", `
          <div class="card"><div class="card-head"><div class="card-title">Upcoming interviews</div><a class="btn btn-sm btn-ghost" href="#/interviews">See all interviews</a></div>
            ${wk.length ? `<ul class="list">${wk.slice(0, 5).map(i => `<li class="list-item clickable" onclick="location.hash='#/interviews/${i.id}'"><div style="width:130px"><b>${new Date(i.at).toLocaleDateString("en-US", { weekday: "long" })}</b><div class="secondary">${F.time(i.at)}</div></div><div class="grow"><b>${esc(RC.name(RC.cand(i.cand)))}</b><div class="secondary">Round ${i.round} · ${esc(i.type)}</div></div></li>`).join("")}</ul>` : UI.empty("calendar", "No interviews this week", "")}</div>
          <div class="card"><div class="card-head"><div class="card-title">Hiring progress for each job</div><a class="btn btn-sm btn-ghost" href="#/candidates">See all candidates</a></div><div class="card-body stack">
            ${openPost.map(j => { const cs = RC.forPosting(j.id); return `<a href="#/candidates?job=${j.id}" style="color:inherit;text-decoration:none;display:block"><div class="row-between"><b>${esc(j.title)}</b><span class="secondary">${RC.filled(j)} of ${j.openings} filled · closes ${F.date(j.closesAt)}</span></div>
              <div class="secondary mt-2">${RC.STAGES.map(s => `${s[1]}: <b>${cs.filter(c => c.stage === s[0]).length}</b>`).join(" · ")}</div></a>`; }).join("") || UI.empty("briefcase", "No open job adverts", "")}</div></div>
          <div class="card"><div class="card-head"><div class="card-title">New employees</div><a class="btn btn-sm btn-ghost" href="#/onboarding">See all new hires</a></div>
            <ul class="list">${S.state.onboarding.map(o => { const ph = ONB.phase(o), nr = ONB.nextReview(o); return `<li class="list-item clickable" onclick="location.hash='#/onboarding/${o.id}'"><div class="grow"><b>${esc(o.first + " " + o.last)}</b><div class="secondary">${esc(o.title)} · starts ${F.date(o.start)}</div></div><div style="text-align:right"><span class="badge ${ph[2]}">${ph[0]}</span><div class="help">${nr ? nr.day + "-day review " + F.date(nr.due) : ph[1]}</div></div></li>`; }).join("")}</ul></div>
          <div class="card"><div class="card-head"><div class="card-title">My position requests</div><a class="btn btn-sm btn-ghost" href="#/requests">See all requests</a></div>
            <table class="table"><tbody>${myPaf.filter(p => p.stage !== "approved" && p.stage !== "rejected" && p.stage !== "withdrawn").map(p => `<tr class="clickable" onclick="location.hash='#/requests/${p.id}'"><td><b>${esc(p.title)}</b><div class="help">${p.id}</div></td><td>${W.badge(p)}</td><td class="num secondary">${W.IN_FLIGHT.includes(p.stage) ? W.daysWaiting(p) + " days at this step" : ""}</td></tr>`).join("") || `<tr><td>${UI.empty("file", "No open requests", "")}</td></tr>`}</tbody></table></div>`)}
      </div>`,
      mount(root) { const b = root.querySelector("#hd-sched"); if (b) b.onclick = () => HIRE.schedule(me); } };
  };

  /* ======================= SCR-063 Onboarding dashboard ======================= */
  R.add("/onboarding", { perm: "onboard.plan.view", render(p, q, me) {
    const all = S.state.onboarding, ph = o => ONB.phase(o)[0];
    const revs = []; all.forEach(o => o.reviews.forEach(r => { if (r.status !== "completed") revs.push({ o, r }); }));
    revs.sort((a, b) => a.r.due.localeCompare(b.r.due));
    return { title: "Onboarding", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["New hires"]], title: "New hires", sub: "Everyone who has accepted a job offer. Click a person to see their first-week checklist, 13-week plan and reviews." })}
      ${UI.stats([{ label: "Not started yet", value: all.filter(o => ph(o) === "Preboarding").length, meta: "Offer accepted" }, { label: "In their first 13 weeks", value: all.filter(o => ["First week", "13-week plan"].includes(ph(o))).length, meta: "Plan in progress" }, { label: "Reviews that are late", value: revs.filter(x => ONB.reviewState(x.r) === "overdue").length, meta: revs.filter(x => ONB.reviewState(x.r) === "due").length + " more due in the next 14 days" }])}
      <div>
        <div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Person</th><th>Start date</th><th>Where they are</th><th>Next review</th></tr></thead><tbody>
          ${all.map(o => { const p = ONB.phase(o), nr = ONB.nextReview(o); return `<tr class="clickable" data-id="${o.id}"><td><div style="font-weight:500">${esc(o.first + " " + o.last)}</div><div class="help">${esc(o.title)} · ${esc(S.dept(o.dept).name)}</div></td><td class="num">${F.date(o.start)}</td><td><span class="badge ${p[2]}">${p[0]}</span><div class="help">${p[1]}</div></td>
            <td>${nr ? `${nr.day}-day · ${F.date(nr.due)}<div>${ONB.reviewBadge(nr)}</div>` : '<span class="badge badge-success">All done</span>'}</td></tr>`; }).join("")}
        </tbody></table></div></div>
      </div>
      <div class="stack mt-6">${UI.more("Upcoming reviews (30, 60 and 90 days)", `<ul class="list">${revs.slice(0, 8).map(x => `<li class="list-item clickable" onclick="location.hash='#/onboarding/${x.o.id}?tab=reviews'"><div class="grow"><b style="font-size:var(--fs-13)">${esc(x.o.first + " " + x.o.last)}</b> · ${x.r.day}-day<div class="help">Due ${F.date(x.r.due)}</div></div>${ONB.reviewBadge(x.r)}</li>`).join("") || '<li class="list-item muted">No reviews scheduled.</li>'}</ul>`)}
      ${UI.more("About this section", `<div class="card-body"><span class="banner-title">Design assumption ${UI.assumption("A-21")}.</span> “HR Manager onboarding” is read as onboarding of new hires, run by the HR Manager. If it means onboarding new HR Managers, the same checklist, plan and review screens apply with a different template (Q-011).</div>`)}
      </div>`,
      mount(root) { root.querySelectorAll("tr[data-id]").forEach(tr => tr.onclick = () => R.go("#/onboarding/" + tr.dataset.id)); } };
  } });

  /* ======================= SCR-064/065/066/067 Onboarding plan ======================= */
  R.add("/onboarding/:id", { perm: "onboard.plan.view", guard: (me, p) => ONB.get(p.id) ? false : "Onboarding plan not found.", render(p, q, me) {
    const o = ONB.get(p.id), tab = q.tab || "week1", ph = ONB.phase(o), canE = P.can("onboard.plan.edit"), wk = ONB.week(o);
    const tabs = [["week1", "First week", ONB.w1pct(o) + "%"], ["plan", "13-week plan", wk >= 1 && wk <= 13 ? "Week " + wk : ""], ["reviews", "30/60/90 reviews", o.reviews.filter(r => r.status === "completed").length + "/3"], ["paycom", "Paycom payroll setup", o.paycom.status === "handed_off" ? "✓" : ""]];
    let body = "";
    if (tab === "week1") {
      const days = [1, 2, 3, 4, 5];
      body = `<div class="card"><div class="card-head"><div class="card-title">First-week checklist</div><div class="row" style="gap:8px"><div class="bar-track" style="width:140px"><div class="bar-fill" style="width:${ONB.w1pct(o)}%;background:var(--success)"></div></div><span class="help">${o.week1.filter(x => x.done).length} of ${o.week1.length}</span></div></div>
        ${wk <= 0 ? `<div class="banner banner-info" style="margin:12px 16px">${icon("info")}<div>${esc(o.first)} starts ${F.date(o.start)}. IT and HR tasks can be prepared now.</div></div>` : ""}
        <div class="day-list">${days.map(d => `<div class="day">Day ${d}<div class="help" style="font-weight:400">${F.date(new Date(new Date(o.start + "T12:00:00").getTime() + (d - 1) * DAY).toISOString())}</div></div><div class="items">${o.week1.filter(x => x.day === d).map(x => `<label class="check-item ${x.done ? "done" : ""}"><input type="checkbox" data-w1="${x.id}" ${x.done ? "checked" : ""} ${canE ? "" : "disabled"}><span class="lbl">${esc(x.label)}</span><span class="tag">${esc(x.owner)}</span>${x.doneBy ? `<span class="help">${esc(F.name(S.user(x.doneBy)))}</span>` : ""}</label>`).join("")}</div>`).join("")}</div>
        <div class="card-foot help">Tasks owned by IT or the manager are tracked here by HR; those people don't need system accounts in this phase.</div></div>`;
    }
    if (tab === "plan") body = `<div class="card"><div class="card-head"><div class="card-title">13-week development plan</div><span class="help">${PHASES13.map(x => x[2]).join(" → ")}</span></div><div class="card-body">
        <div class="week-grid">${o.plan.map(w => `<button class="week ${w.status}" data-wk="${w.week}" ${canE ? "" : "disabled"}><span class="wk">Week ${w.week}${w.status === "done" ? " · done" : w.status === "current" ? " · now" : ""}</span><span class="ph">${esc(w.phase)}</span><span class="help" style="margin:0">${esc(w.note || w.focus)}</span></button>`).join("")}</div>
        <p class="help mt-4">${canE ? "Select a week to update its status or add a note." : "Read only."} Goals are agreed with the manager; the plan template is editable per role in a later phase.</p></div></div>`;
    if (tab === "reviews") body = `<div class="grid g-3">${o.reviews.map(r => { const st = ONB.reviewState(r), openFrom = new Date(new Date(r.due + "T12:00:00").getTime() - 14 * DAY);
        return `<div class="card"><div class="card-head"><div class="card-title">${r.day}-day review</div>${ONB.reviewBadge(r)}</div><div class="card-body stack-sm" style="font-size:var(--fs-13)">
          <div class="row-between"><span class="muted">Due</span><b>${F.date(r.due)}</b></div>
          ${r.status === "completed" ? `<div class="row-between"><span class="muted">Rating</span><span class="badge ${RATING[r.rating][1]}">${RATING[r.rating][0]}</span></div><div><span class="label">Goals and progress</span><div class="secondary">${esc(r.goals)}</div></div><div><span class="label">Notes</span><div class="secondary">${esc(r.notes || "—")}</div></div><div class="help">${esc(F.name(S.user(r.by)))} · ${F.dateTime(r.at)}</div>` : `<p class="secondary">Manager and HR review progress against the plan and agree next goals.</p>`}
          </div>${r.status !== "completed" && canE ? `<div class="card-foot">${now() < openFrom ? `<span title="Opens two weeks before the due date"><button class="btn btn-block" disabled>Complete review</button></span><div class="help mt-2">${icon("clock", "icon-sm")} Opens ${F.date(openFrom.toISOString())}</div>` : `<button class="btn btn-block ${st === "overdue" ? "btn-primary" : ""}" data-rev="${r.day}">${icon("clipboard")}Complete review</button>`}</div>` : ""}</div>`; }).join("")}</div>
      <p class="help mt-4">Reviewer feedback collection (ONBOARD-FEEDBACK) is proposed. Reviews are recorded by HR in this prototype.</p>`;
    if (tab === "paycom") { const pc = o.paycom, ready = PAYCOM_ITEMS.every(x => pc.items[x[0]]);
      body = `<div class="banner banner-warning mb-4">${icon("alert")}<div><span class="banner-title">Paycom payroll setup is pending (Q-012).</span> Whether it's an API connection, a file export or manual entry isn't decided; the Paycom account and API are unknown. Nothing is sent to Paycom from this prototype.</div></div>
        <div class="grid g-main-side"><div class="card"><div class="card-head"><div class="card-title">Payroll setup checklist</div>${pc.status === "handed_off" ? '<span class="badge badge-success">Recorded</span>' : ""}</div>
          ${PAYCOM_ITEMS.map(x => `<label class="check-item ${pc.items[x[0]] ? "done" : ""}"><input type="checkbox" data-pc="${x[0]}" ${pc.items[x[0]] ? "checked" : ""} ${canE && P.can("hr-pay.paycom-handoff.edit") && pc.status !== "handed_off" ? "" : "disabled"}><span class="lbl" style="text-decoration:none"><span style="display:block">${x[1]}</span><span class="help" style="margin:0">${x[2]}</span></span></label>`).join("")}
          <div class="card-foot">${pc.status === "handed_off" ? `<div class="row">${icon("check")}<span>Recorded by ${esc(F.name(S.user(pc.by)))} on ${F.dateTime(pc.at)} · ${esc(pc.method)}</span></div>`
            : P.can("hr-pay.paycom-handoff.create") ? `<span title="${ready ? "" : "Complete the checklist first"}"><button class="btn btn-primary" id="pc-rec" ${ready ? "" : "disabled"}>${icon("send")}Record payroll setup (simulated)</button></span>${ready ? "" : `<span class="help" style="margin-left:8px">Complete all four items first.</span>`}` : ""}</div></div>
          <div class="card"><div class="card-head"><div class="card-title">What would be handed off</div></div><div class="card-body"><dl class="dl" style="grid-template-columns:110px 1fr"><dt>Employee</dt><dd>${esc(o.first + " " + o.last)}</dd><dt>Position</dt><dd>${esc(o.title)}</dd><dt>Department</dt><dd>${esc(S.dept(o.dept).name)} <span class="mono muted">${S.dept(o.dept).costCenter}</span></dd><dt>Start date</dt><dd>${F.date(o.start)}</dd>
            ${(() => { const off = o.cand && S.state.offers.find(x => x.cand === o.cand && x.status === "accepted"); return off ? `<dt>Salary</dt><dd class="num">${F.money(off.salary)}</dd><dt>Offer</dt><dd><a href="#/offers/${off.id}">${off.id}</a></dd>` : ""; })()}
            <dt>Codes</dt><dd>${UI.modStatus("pending")}</dd></dl><p class="help mt-3">Sensitive data (SSN, bank details) is collected in Paycom, never in this system.</p></div></div></div>`; }
    return { title: o.first + " " + o.last, html: `
      ${UI.crumbs([["Home", "#/dashboard"], ["New hires", "#/onboarding"], [o.first + " " + o.last]])}
      <div class="page-header"><div class="titles"><div class="row wrap"><h1 class="page-title">${esc(o.first + " " + o.last)}</h1><span class="badge ${ph[2]}">${ph[0]}</span></div>
        <p class="page-sub">${esc(o.title)} · ${esc(S.dept(o.dept).name)} · starts ${F.date(o.start)} · ${ph[1]} ${o.cand ? `· <a href="#/candidates/${o.cand}">candidate record</a>` : "· hired before this system"}</p></div>
        <div class="page-actions">${canE ? `<button class="btn" id="ob-edit">${icon("edit")}Edit details</button>` : ""}</div></div>
      <div class="grid g-4 mb-4">
        <div class="card kpi"><span class="kpi-label">Manager</span><span style="font-weight:500">${esc(o.manager)}</span></div>
        <div class="card kpi"><span class="kpi-label">Buddy</span><span style="font-weight:500">${esc(o.buddy) || '<span class="muted">Not assigned</span>'}</span></div>
        <div class="card kpi"><span class="kpi-label">HR owner</span><span>${UI.person(S.user(o.owner), false)}</span></div>
        <div class="card kpi"><span class="kpi-label">Next review</span><span style="font-weight:500">${ONB.nextReview(o) ? ONB.nextReview(o).day + "-day · " + F.date(ONB.nextReview(o).due) + " " + ONB.reviewBadge(ONB.nextReview(o)) : "All complete"}</span></div>
      </div>
      <div class="tabs mb-4">${tabs.map(t => `<a class="tab ${tab === t[0] ? "active" : ""}" href="#/onboarding/${o.id}?tab=${t[0]}">${t[1]}${t[2] ? `<span class="count">${t[2]}</span>` : ""}</a>`).join("")}</div>
      ${body}`,
      mount(root) {
        root.querySelectorAll("[data-w1]").forEach(cb => cb.onchange = () => { const x = o.week1.find(i => i.id === cb.dataset.w1); x.done = cb.checked; x.doneBy = cb.checked ? me.id : null;
          S.log("onboard.plan.task_" + (cb.checked ? "completed" : "reopened"), o.id, `${o.first} ${o.last}: “${x.label}” ${cb.checked ? "done" : "reopened"}.`); S.save(); window.HR.render(); });
        root.querySelectorAll("[data-wk]").forEach(b => b.onclick = async () => { const w = o.plan.find(x => x.week === +b.dataset.wk);
          const r = await UI.modal({ title: "Week " + w.week + " · " + esc(w.phase), sub: esc(w.focus), body: `<div class="field"><span class="label">Status</span><div class="segmented" id="wk-st">${[["upcoming", "Upcoming"], ["current", "In progress"], ["done", "Done"]].map(s => `<button type="button" data-s="${s[0]}" class="${w.status === s[0] ? "active" : ""}">${s[1]}</button>`).join("")}</div></div><div class="field mt-3"><label for="wk-note">Goals or note</label><textarea class="textarea" id="wk-note" rows="3">${esc(w.note)}</textarea></div>`,
            actions: [{ label: "Cancel", value: null }, { label: "Save", cls: "btn-primary", value: m => ({ s: (m.querySelector("#wk-st .active") || {}).dataset.s || w.status, note: m.querySelector("#wk-note").value.trim() }) }] });
          if (!r) return; w.status = r.s; w.note = r.note; S.log("onboard.plan.updated", o.id, `${o.first} ${o.last}: week ${w.week} set to ${r.s}.`); S.save(); window.HR.render(); });
        root.querySelectorAll("[data-rev]").forEach(b => b.onclick = async () => { const rv = o.reviews.find(x => x.day === +b.dataset.rev);
          const r = await UI.modal({ title: rv.day + "-day review · " + esc(o.first + " " + o.last), sub: "Due " + F.date(rv.due), size: "lg", body: `<div class="field"><span class="label">Overall rating<span class="req">*</span></span><div class="segmented" id="rv-rate">${Object.entries(RATING).map(([k, v]) => `<button type="button" data-s="${k}">${v[0]}</button>`).join("")}</div></div>
            <div class="field mt-3"><label for="rv-goals">Goals and progress<span class="req">*</span></label><textarea class="textarea" id="rv-goals" rows="3" placeholder="What was agreed, what was achieved"></textarea></div><div class="field mt-3"><label for="rv-notes">Next steps and notes</label><textarea class="textarea" id="rv-notes" rows="2"></textarea></div>
            <div class="error-text mt-3" id="rv-err" hidden>${icon("alert", "icon-sm")}Choose a rating and describe progress.</div>`,
            actions: [{ label: "Cancel", value: null }, { label: "Complete review", cls: "btn-primary", validate: m => { const ok = !!m.querySelector("#rv-rate .active") && m.querySelector("#rv-goals").value.trim().length > 4; m.querySelector("#rv-err").hidden = ok; return ok; }, value: m => ({ rating: m.querySelector("#rv-rate .active").dataset.s, goals: m.querySelector("#rv-goals").value.trim(), notes: m.querySelector("#rv-notes").value.trim() }) }] });
          if (!r) return; Object.assign(rv, r, { status: "completed", by: me.id, at: S.now() });
          S.log("onboard.plan.review_completed", o.id, `Completed ${rv.day}-day review for ${o.first} ${o.last}: ${RATING[r.rating][0]}.`); S.save(); UI.toast(rv.day + "-day review completed"); window.HR.render(); });
        root.querySelectorAll("[data-pc]").forEach(cb => cb.onchange = () => { o.paycom.items[cb.dataset.pc] = cb.checked; if (o.paycom.status === "not_started") o.paycom.status = "in_progress"; S.save(); window.HR.render(); });
        const pr = root.querySelector("#pc-rec"); if (pr) pr.onclick = async () => {
          const r = await UI.modal({ title: "Record payroll setup", sub: "Simulated. No data leaves the prototype.", body: `<div class="field"><span class="label">Method used</span><div class="stack-sm" id="pc-m">${[["API connection", "unknown"], ["File export", "proposed"], ["Manual entry (backup)", "proposed"]].map((m, i) => `<label class="check-item" style="border:1px solid var(--border);border-radius:8px"><input type="radio" name="pcm" value="${m[0]}" ${i === 2 ? "checked" : ""}><span class="lbl" style="text-decoration:none">${m[0]}</span>${UI.modStatus(m[1])}</label>`).join("")}</div></div>`,
            actions: [{ label: "Cancel", value: null }, { label: "Record payroll setup", cls: "btn-primary", value: m => m.querySelector('input[name="pcm"]:checked').value }] });
          if (!r) return; Object.assign(o.paycom, { status: "handed_off", at: S.now(), by: me.id, method: r });
          S.log("hr-pay.paycom_handoff.recorded", o.id, `Recorded the Paycom payroll setup for ${o.first} ${o.last} (${r}, simulated).`); S.save(); UI.toast("Payroll setup recorded", "Simulated — nothing was sent to Paycom."); window.HR.render(); };
        const ed = root.querySelector("#ob-edit"); if (ed) ed.onclick = async () => {
          const r = await UI.modal({ title: "Edit onboarding details", body: `<div class="form-grid"><div class="field full"><label for="ob-m">Manager</label><input class="input" id="ob-m" value="${esc(o.manager)}"></div><div class="field full"><label for="ob-b">Buddy</label><input class="input" id="ob-b" value="${esc(o.buddy)}"></div>
            <div class="field"><label for="ob-s">Start date</label><input class="input" type="date" id="ob-s" value="${o.start}" ${ONB.week(o) > 0 ? "disabled" : ""}>${ONB.week(o) > 0 ? '<div class="help">Already started.</div>' : ""}</div></div>`,
            actions: [{ label: "Cancel", value: null }, { label: "Save", cls: "btn-primary", value: m => ({ manager: m.querySelector("#ob-m").value.trim(), buddy: m.querySelector("#ob-b").value.trim(), start: m.querySelector("#ob-s").value }) }] });
          if (!r) return; if (r.start !== o.start) { const shift = (new Date(r.start) - new Date(o.start)); o.reviews.forEach(x => { if (x.status !== "completed") x.due = new Date(new Date(x.due + "T12:00:00").getTime() + shift).toISOString().slice(0, 10); }); }
          Object.assign(o, r); S.log("onboard.plan.updated", o.id, `Updated onboarding details for ${o.first} ${o.last}.`); S.save(); UI.toast("Saved"); window.HR.render(); };
      } };
  } });
  /* segmented buttons inside modals (single-select) */
  function segHandler(e) { const b = e.target.closest(".modal .segmented button[data-s]"); if (!b) return; b.parentElement.querySelectorAll("button").forEach(x => x.classList.toggle("active", x === b)); }
  document.addEventListener("click", segHandler);
})();
