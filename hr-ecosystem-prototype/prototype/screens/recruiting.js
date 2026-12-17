/* =========================================================================
   PHASE 6 — Recruitment (HR-POST, HR-RECRUIT)
   SCR-054 Job publishing · SCR-055 Posting management · SCR-056 Candidates
   SCR-057 Candidate profile · SCR-058 Resume screening
   (Interviews, offers and hire authorization: screens/hiring.js)
   Publishing, calendars and email are SIMULATED — nothing leaves the browser.
   ========================================================================= */
(function () {
  const { S, P, F, UI, R, ROLES, SEED, icon, esc } = window.HR;
  const W = window.HR.W;

  /* ======================= ENGINE ======================= */
  const STAGES = [["applied", "Applied"], ["screening", "Screening"], ["interview", "Interview"], ["offer", "Offer"], ["hired", "Hired"]];
  const STAGE_LABEL = { applied: "Applied", screening: "Screening", interview: "Interview", offer: "Offer", hired: "Hired", rejected: "Rejected", withdrawn: "Withdrawn" };
  const STAGE_CLS = { applied: "badge-info", screening: "badge-info", interview: "badge-info", offer: "badge-proposed", hired: "badge-success", rejected: "badge-danger", withdrawn: "" };
  const POST_STATUS = { draft: ["Draft", ""], open: ["Open", "badge-success"], paused: ["Paused", "badge-warning"], closed: ["Closed", ""], filled: ["Filled", "badge-info"] };
  const REC = { strong_yes: ["Strong yes", "badge-success"], yes: ["Yes", "badge-success"], no: ["No", "badge-danger"], strong_no: ["Strong no", "badge-danger"] };
  const COMP = ["Role knowledge", "Communication", "Problem solving", "Values and fit"];
  const DAY = 864e5;

  const RC = {
    STAGES, STAGE_LABEL, REC, COMP, POST_STATUS,
    posting: (id) => S.state.postings.find(p => p.id === id),
    cand: (id) => S.state.candidates.find(c => c.id === id),
    name: (c) => c ? c.first + " " + c.last : "—",
    initials: (c) => (c.first[0] + c.last[0]).toUpperCase(),
    avatar: (c, size) => `<span class="avatar ${size ? "avatar-" + size : ""}" style="background:var(--slate-500)" aria-hidden="true">${RC.initials(c)}</span>`,
    stageBadge: (c) => `<span class="badge ${STAGE_CLS[c.stage]}">${STAGE_LABEL[c.stage]}</span>`,
    postBadge: (p) => `<span class="badge ${POST_STATUS[p.status][1]}">${POST_STATUS[p.status][0]}</span>`,
    open: (c) => !["hired", "rejected", "withdrawn"].includes(c.stage),
    forPosting: (id) => S.state.candidates.filter(c => c.job === id),
    filled: (p) => S.state.candidates.filter(c => c.job === p.id && c.stage === "hired").length,
    interviewsFor: (c) => S.state.interviews.filter(i => i.cand === c.id).sort((a, b) => b.at.localeCompare(a.at)),
    offerFor: (c) => S.state.offers.filter(o => o.cand === c.id && o.status !== "withdrawn").sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0],
    readyToPost: () => S.state.paf.filter(p => p.stage === "approved" && !S.state.postings.some(j => j.paf === p.id)),
    /* Delegates see only the candidates assigned to them (Phase 7 extends this) */
    visibleCands(me) { return me.role === "delegate" ? S.state.candidates.filter(c => RC.canSeeCand(me, c)) : S.state.candidates; },
    canSeeCand(me, c) { return me.role !== "delegate" || c.assignedTo === me.id || (window.HR.DL && window.HR.DL.linked(me, "candidate", c.id)); },
    days: (iso) => Math.max(0, Math.floor((new Date(S.now()) - new Date(iso)) / DAY)),
    scoreHtml: (n) => n ? `<span class="score" title="Screening score ${n}/5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>` : "",
    move(c, to, me, note) {
      const from = c.stage; c.stage = to;
      c.history.push({ at: S.now(), actor: me.id, action: "stage", from, to, note: note || "" });
      if (to === "rejected" || to === "withdrawn") c.rejectReason = note;
      S.log("hr-recruit.candidate." + (to === "rejected" ? "rejected" : to === "withdrawn" ? "withdrawn" : "stage_changed"), c.id, `${RC.name(c)}: ${STAGE_LABEL[from]} → ${STAGE_LABEL[to]}.`, { reason: note, before: { stage: from }, after: { stage: to } });
      S.save();
    },
    /* actions on a candidate for the current user */
    async reject(c, me, after) {
      const r = await UI.confirm({ title: "Reject " + esc(RC.name(c)) + "?", body: "The candidate leaves the hiring process. Candidate emails are not sent by the prototype (a rejection template is proposed).", confirmLabel: "Reject candidate", danger: true, reason: true });
      if (!r) return; RC.move(c, "rejected", me, r.reason); UI.toast(RC.name(c) + " rejected"); after ? after() : window.HR.render();
    },
    async assign(c, me) {
      const dels = P.visibleUsers(me).filter(u => u.role === "delegate" && u.status === "active");
      const r = await UI.modal({ title: "Assign " + esc(RC.name(c)) + " to a Delegate", sub: "The Delegate sees only the candidates assigned to them, with the actions their permissions allow.",
        body: dels.length ? `<div class="stack-sm">${dels.map(u => `<label class="choice" style="display:flex;gap:10px;align-items:center;padding:10px;border:1px solid var(--border);border-radius:8px;cursor:pointer"><input type="radio" name="dl" value="${u.id}" ${c.assignedTo === u.id ? "checked" : ""}>${UI.person(u, P.has(u, "hr-recruit.candidate.view") ? "Can view candidates" + (P.has(u, "hr-recruit.interview.create") ? " · schedule interviews" : "") : "No candidate access — grant it first")}</label>`).join("")}
          <label style="display:flex;gap:10px;align-items:center;padding:10px;cursor:pointer"><input type="radio" name="dl" value="" ${c.assignedTo ? "" : "checked"}>Not assigned</label></div>` : UI.empty("userPlus", "No Delegates", "Create a Delegate first."),
        actions: [{ label: "Cancel", value: null }, { label: "Save", cls: "btn-primary", value: m => { const x = m.querySelector('input[name="dl"]:checked'); return { id: x ? x.value : "" }; } }] });
      if (!r) return;
      const u = r.id ? S.user(r.id) : null;
      if (u && !P.has(u, "hr-recruit.candidate.view")) { UI.toast("Not assigned", F.name(u) + " has no candidate access.", "error"); return; }
      c.assignedTo = r.id || null; c.history.push({ at: S.now(), actor: me.id, action: "assigned", note: u ? "Assigned to " + F.name(u) : "Unassigned" });
      S.log("hr-recruit.candidate.assigned", c.id, (u ? "Assigned " + RC.name(c) + " to " + F.name(u) : "Unassigned " + RC.name(c)) + ".");
      if (u) S.notify(u.id, "Candidate assigned", RC.name(c) + " (" + RC.posting(c.job).title + ") was assigned to you.", "#/candidates/" + c.id);
      S.save(); UI.toast(u ? "Assigned to " + F.name(u) : "Unassigned"); window.HR.render();
    }
  };
  window.HR.RC = RC;

  /* ======================= SCR-055 Job posting management ======================= */
  let pTab = "open";
  R.add("/postings", { perm: "hr-post.job-posting.view", render(p, q, me) {
    const all = S.state.postings;
    const tabs = [["open", "Open", all.filter(x => x.status === "open" || x.status === "paused")], ["draft", "Drafts", all.filter(x => x.status === "draft")], ["closed", "Closed and filled", all.filter(x => x.status === "closed" || x.status === "filled")], ["all", "All", all]];
    const set = (tabs.find(t => t[0] === pTab) || tabs[0])[2];
    const ready = RC.readyToPost();
    const canC = P.can("hr-post.job-posting.create");
    return { title: "Job postings", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Job postings"]], title: "Job postings", sub: "Postings are created from approved position requests. Publishing to the careers website and Indeed is simulated " + UI.assumption("A-22") + "." })}
      ${ready.length && canC ? `<div class="card mb-4" style="border-color:var(--primary-border)"><div class="card-head"><div class="card-title">${icon("sparkle")} Approved and ready to post</div><span class="help">${F.plural(ready.length, "request")}</span></div><ul class="list">${ready.map(r => `<li class="list-item"><div class="grow"><b>${r.id} · ${esc(r.title)}</b><div class="help">${esc(S.dept(r.dept).name)} · ${F.plural(r.headcount, "position")} · ${F.money(r.salaryMin)}–${F.money(r.salaryMax)} · approved ${F.date(W.last(r).at)}</div></div><a class="btn btn-primary btn-sm" href="#/postings/new?paf=${r.id}">${icon("plus")}Create posting</a></li>`).join("")}</ul></div>` : ""}
      <div class="card"><div class="tabs">${tabs.map(t => `<button class="tab ${pTab === t[0] ? "active" : ""}" data-tab="${t[0]}">${t[1]}<span class="count">${t[2].length}</span></button>`).join("")}</div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Posting</th><th>Department</th><th>Filled</th><th>Applicants</th><th>In progress</th><th>Channels</th><th>Closes</th><th>Status</th></tr></thead><tbody>
        ${set.length ? set.map(j => { const cs = RC.forPosting(j.id); return `<tr class="clickable" data-id="${j.id}"><td><div style="font-weight:500">${esc(j.title)}</div><div class="help mono">${j.id} · ${j.paf}</div></td><td>${esc(S.dept(j.dept).name)}<div class="help">${esc(j.location)}</div></td>
          <td class="num">${RC.filled(j)} / ${j.openings}</td><td class="num">${cs.length}</td><td class="num">${cs.filter(RC.open).length}</td>
          <td>${j.channels.careers ? '<span class="tag">Careers site</span> ' : ""}${j.channels.indeed ? '<span class="tag">Indeed</span>' : ""}</td><td class="num">${j.status === "open" && new Date(j.closesAt) - new Date(S.now()) < 7 * DAY ? `<span style="color:var(--warning-text)">${F.date(j.closesAt)}</span>` : F.date(j.closesAt)}</td><td>${RC.postBadge(j)}</td></tr>`; }).join("")
          : `<tr><td colspan="8">${UI.empty("briefcase", "No postings here", pTab === "draft" ? "Drafts you save appear here." : "Create a posting from an approved request.")}</td></tr>`}
        </tbody></table></div></div>`,
      mount(root) {
        root.querySelectorAll("[data-tab]").forEach(t => t.onclick = () => { pTab = t.dataset.tab; window.HR.render(); });
        root.querySelector("tbody").addEventListener("click", e => { const tr = e.target.closest("tr[data-id]"); if (tr) R.go("#/postings/" + tr.dataset.id); });
      } };
  } });

  /* ======================= SCR-054 Job publishing ======================= */
  function postingForm(me, j, paf) {
    const isNew = !j;
    const d = j || { title: paf.title, dept: paf.dept, location: paf.location, employment: paf.employment, openings: paf.headcount, salaryMin: paf.salaryMin, salaryMax: paf.salaryMax,
      summary: "", requirements: [], benefits: "Medical, dental and vision · 403(b) with 4% match · 15 days PTO", closesAt: new Date(new Date(S.now()).getTime() + 30 * DAY).toISOString().slice(0, 10), channels: { careers: true, indeed: true } };
    paf = paf || W.get(j.paf);
    const live = j && j.status !== "draft";
    return { title: isNew ? "New job posting" : "Edit " + j.id, html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Job postings", "#/postings"], [isNew ? "New posting" : j.id]], title: isNew ? "Publish a job posting" : "Edit " + esc(j.title),
        sub: `From <a href="#/requests/${paf.id}">${paf.id}</a> · approved ${F.plural(paf.headcount, "position")}, ${F.money(paf.salaryMin)}–${F.money(paf.salaryMax)}`, actions: `<a class="btn btn-ghost" href="${isNew ? "#/postings" : "#/postings/" + j.id}">Cancel</a>` })}
      <form id="jp" novalidate><div class="grid g-2">
        <div class="card"><div class="card-body">
          <div class="form-section"><div class="form-section-title">Position</div><div class="form-grid">
            <div class="field full"><label for="j-title">Job title<span class="req">*</span></label><input class="input" id="j-title" value="${esc(d.title)}"></div>
            <div class="field"><label for="j-loc">Location<span class="req">*</span></label><input class="input" id="j-loc" value="${esc(d.location)}"></div>
            <div class="field"><label for="j-open">Openings<span class="req">*</span></label><input class="input" id="j-open" type="number" min="1" max="${paf.headcount}" value="${d.openings}"><div class="help">Up to ${paf.headcount} (approved headcount).</div></div>
            <div class="field"><label for="j-min">Pay range from<span class="req">*</span></label><input class="input" id="j-min" type="number" step="500" value="${d.salaryMin}"></div>
            <div class="field"><label for="j-max">Pay range to<span class="req">*</span></label><input class="input" id="j-max" type="number" step="500" value="${d.salaryMax}"></div>
          </div><div class="help mt-2">The pay range must stay inside the approved range and above the wage floor.</div></div>
          <div class="form-section"><div class="form-section-title">Description</div><div class="form-grid">
            <div class="field full"><label for="j-sum">Summary<span class="req">*</span></label><textarea class="textarea" id="j-sum" placeholder="What the person will do and why it matters">${esc(d.summary)}</textarea></div>
            <div class="field full"><label for="j-req">Requirements<span class="req">*</span></label><textarea class="textarea" id="j-req" rows="4" placeholder="One per line">${esc(d.requirements.join("\n"))}</textarea><div class="help">One per line. These become the screening checklist.</div></div>
            <div class="field full"><label for="j-ben">Benefits</label><input class="input" id="j-ben" value="${esc(d.benefits)}"></div>
          </div></div>
          <div class="form-section"><div class="form-section-title">Publishing</div><div class="form-grid">
            <div class="field"><label for="j-close">Closing date<span class="req">*</span></label><input class="input" id="j-close" type="date" value="${d.closesAt}"></div>
            <div class="field full"><span class="label">Channels<span class="req">*</span></span>
              <label class="check-item" style="border:1px solid var(--border);border-radius:8px;margin-bottom:6px"><input type="checkbox" id="j-careers" ${d.channels.careers ? "checked" : ""}><span class="lbl">Careers website</span>${UI.modStatus("unknown")}</label>
              <label class="check-item" style="border:1px solid var(--border);border-radius:8px"><input type="checkbox" id="j-indeed" ${d.channels.indeed ? "checked" : ""}><span class="lbl">Indeed employer account</span>${UI.modStatus("unknown")}</label>
              <div class="help">Account details are unknown (HR-POST-WEB, HR-POST-INDEED). Publishing here is simulated.</div></div>
          </div></div>
          <div class="error-text" id="j-err" hidden></div>
        </div><div class="card-foot row" style="justify-content:flex-end;gap:8px">${live ? "" : `<button type="button" class="btn" id="j-draft">Save draft</button>`}<button type="submit" class="btn btn-primary">${icon(live ? "check" : "send")}${live ? "Save changes" : "Publish (simulated)"}</button></div></div>
        <div><div class="label mb-2">Candidate preview</div><div id="j-prev" style="position:sticky;top:72px"></div></div>
      </div></form>`,
      mount(root) {
        const $ = s => root.querySelector(s);
        const read = () => ({ title: $("#j-title").value.trim(), location: $("#j-loc").value.trim(), openings: +$("#j-open").value, salaryMin: +$("#j-min").value, salaryMax: +$("#j-max").value,
          summary: $("#j-sum").value.trim(), requirements: $("#j-req").value.split("\n").map(x => x.trim()).filter(Boolean), benefits: $("#j-ben").value.trim(), closesAt: $("#j-close").value,
          channels: { careers: $("#j-careers").checked, indeed: $("#j-indeed").checked } });
        const prev = () => { const v = read(); $("#j-prev").innerHTML = `<div class="posting-preview"><div class="help">Harborview Services · ${esc(v.location)} · ${esc(d.employment)}</div><h2>${esc(v.title || "Job title")}</h2>
          <div style="font-weight:600;margin-bottom:12px">${F.money(v.salaryMin)} – ${F.money(v.salaryMax)} per year</div><p>${esc(v.summary) || '<span class="muted">Summary</span>'}</p>
          <b>Requirements</b><ul>${v.requirements.map(r => `<li>${esc(r)}</li>`).join("") || '<li class="muted">Requirements</li>'}</ul>${v.benefits ? `<b>Benefits</b><p>${esc(v.benefits)}</p>` : ""}
          <div class="row" style="justify-content:space-between"><span class="help">Apply by ${F.date(v.closesAt)}</span><button type="button" class="btn btn-primary btn-sm" disabled>Apply</button></div></div><p class="help mt-2">Preview only. The apply form is part of HR-RECRUIT-APPS (proposed).</p>`; };
        root.querySelectorAll("input,textarea").forEach(i => i.addEventListener("input", prev)); prev();
        const validate = (v, full) => {
          const bad = [];
          if (!v.title) bad.push(["#j-title", "Enter a job title."]);
          if (full) {
            if (!v.location) bad.push(["#j-loc", "Enter a location."]);
            if (!(v.openings >= 1 && v.openings <= paf.headcount)) bad.push(["#j-open", "Openings must be 1–" + paf.headcount + "."]);
            if (v.salaryMin < paf.salaryMin || v.salaryMin < S.state.config.wageFloor) bad.push(["#j-min", "Pay range can't start below the approved minimum (" + F.money(Math.max(paf.salaryMin, S.state.config.wageFloor)) + ")."]);
            if (v.salaryMax > paf.salaryMax) bad.push(["#j-max", "Pay range can't exceed the approved maximum (" + F.money(paf.salaryMax) + ")."]);
            if (v.salaryMax < v.salaryMin) bad.push(["#j-max", "Range end must be at least the start."]);
            if (v.summary.length < 30) bad.push(["#j-sum", "Summary needs at least 30 characters."]);
            if (!v.requirements.length) bad.push(["#j-req", "Add at least one requirement."]);
            if (!v.closesAt || v.closesAt <= S.now().slice(0, 10)) bad.push(["#j-close", "Closing date must be in the future."]);
            if (!v.channels.careers && !v.channels.indeed) bad.push(["#j-careers", "Choose at least one channel."]);
          }
          root.querySelectorAll(".invalid").forEach(i => i.classList.remove("invalid")); bad.forEach(b => $(b[0]).classList.add("invalid"));
          $("#j-err").hidden = !bad.length; $("#j-err").innerHTML = bad.length ? icon("alert", "icon-sm") + bad.map(b => b[1]).join(" ") : "";
          if (bad.length) $(bad[0][0]).focus(); return !bad.length;
        };
        const save = (v, publish) => {
          let rec = j;
          if (!rec) {
            const n = Math.max.apply(null, S.state.postings.map(x => +x.id.slice(-3))) + 1;
            rec = Object.assign({ id: "JOB-2026-" + String(n).padStart(3, "0"), paf: paf.id, dept: paf.dept, employment: paf.employment, status: "draft", createdBy: me.id, createdAt: S.now(), views: 0 }, v);
            S.state.postings.unshift(rec); S.log("hr-post.job_posting.created", rec.id, "Created posting " + rec.title + " from " + paf.id + ".");
          } else { Object.assign(rec, v); S.log("hr-post.job_posting.updated", rec.id, "Updated posting " + rec.title + "."); }
          if (publish && rec.status === "draft") {
            rec.status = "open"; rec.publishedAt = S.now(); paf.recruiting = true;
            S.log("hr-post.job_posting.published", rec.id, "Published " + rec.title + " to " + [v.channels.careers && "careers website", v.channels.indeed && "Indeed"].filter(Boolean).join(" and ") + " (simulated).");
          }
          S.save(); return rec;
        };
        const dr = $("#j-draft"); if (dr) dr.onclick = () => { const v = read(); if (!validate(v, false)) return; const rec = save(v, false); UI.toast("Draft saved", rec.id); R.go("#/postings/" + rec.id); };
        $("#jp").onsubmit = async (e) => {
          e.preventDefault(); const v = read(); if (!validate(v, true)) return;
          if (!live) { const ok = await UI.modal({ title: "Publish " + esc(v.title) + "?", iconName: "send", tone: "info", body: `<p>The posting opens for applications until ${F.date(v.closesAt)}.</p><div class="banner banner-info mt-3">${icon("info")}<div>Prototype: nothing is sent to the careers website or Indeed. Channel accounts are unknown.</div></div>`, actions: [{ label: "Cancel", value: null }, { label: "Publish", cls: "btn-primary", value: true }] }); if (!ok) return; }
          const rec = save(v, true); UI.toast(live ? "Posting saved" : "Posting published (simulated)", rec.id); R.go("#/postings/" + rec.id);
        };
      } };
  }
  R.add("/postings/new", { perm: "hr-post.job-posting.create", guard: (me, p, q) => { const r = W.get(q.paf || ""); if (!r) return "Choose an approved position request to post."; if (r.stage !== "approved") return r.id + " isn't fully approved yet."; return S.state.postings.some(j => j.paf === r.id) ? r.id + " already has a posting." : false; },
    render(p, q, me) { return postingForm(me, null, W.get(q.paf)); } });
  R.add("/postings/:id/edit", { perm: "hr-post.job-posting.edit", guard: (me, p) => { const j = RC.posting(p.id); return !j ? "Posting not found." : ["closed", "filled"].includes(j.status) ? "Closed postings can't be edited. Reopen it first." : false; },
    render(p, q, me) { return postingForm(me, RC.posting(p.id)); } });

  R.add("/postings/:id", { perm: "hr-post.job-posting.view", guard: (me, p) => RC.posting(p.id) ? false : "Posting not found.", render(p, q, me) {
    const j = RC.posting(p.id), paf = W.get(j.paf), cs = RC.forPosting(j.id), canE = P.can("hr-post.job-posting.edit");
    const counts = STAGES.map(s => [s, cs.filter(c => c.stage === s[0]).length]), max = Math.max.apply(null, counts.map(c => c[1]).concat([1]));
    const acts = [];
    if (canE && ["draft", "open", "paused"].includes(j.status)) acts.push(`<a class="btn" href="#/postings/${j.id}/edit">${icon("edit")}Edit</a>`);
    if (canE && j.status === "open") acts.push(`<button class="btn" data-st="paused">${icon("pause")}Pause</button>`, `<button class="btn btn-danger-ghost" data-st="closed">${icon("x")}Close</button>`);
    if (canE && j.status === "paused") acts.push(`<button class="btn btn-primary" data-st="open">${icon("play")}Resume</button>`);
    if (canE && j.status === "closed") acts.push(`<button class="btn" data-st="open">${icon("refresh")}Reopen</button>`);
    if (j.status === "draft" && canE) acts.push(`<a class="btn btn-primary" href="#/postings/${j.id}/edit">${icon("send")}Review and publish</a>`);
    return { title: j.title, html: `
      ${UI.crumbs([["Home", "#/dashboard"], ["Job postings", "#/postings"], [j.id]])}
      <div class="page-header"><div class="titles"><div class="row wrap"><h1 class="page-title">${esc(j.title)}</h1>${RC.postBadge(j)}</div><p class="page-sub">${j.id} · ${esc(S.dept(j.dept).name)} · ${esc(j.location)} · ${RC.filled(j)} of ${j.openings} filled</p></div><div class="page-actions">${acts.join("")}</div></div>
      <div class="grid g-main-side">
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Pipeline</div><a class="btn btn-sm btn-ghost" href="#/candidates?job=${j.id}">Open candidate board</a></div><div class="card-body">
            ${counts.map(([s, n]) => `<div class="bar-row"><span>${s[1]}</span><div class="bar-track"><div class="bar-fill" style="width:${n / max * 100}%;background:var(--role-hr)"></div></div><span class="num" style="text-align:right">${n}</span></div>`).join("")}
            <div class="help mt-2">${cs.filter(c => c.stage === "rejected").length} rejected · ${cs.filter(c => c.stage === "withdrawn").length} withdrawn</div></div></div>
          <div class="card"><div class="card-head"><div class="card-title">Candidates</div><span class="help">${cs.length}</span></div>
            <table class="table"><thead><tr><th>Candidate</th><th>Source</th><th>Applied</th><th>Score</th><th>Stage</th></tr></thead><tbody>${cs.filter(c => RC.canSeeCand(me, c)).map(c => `<tr class="clickable" onclick="location.hash='#/candidates/${c.id}'"><td><div class="person">${RC.avatar(c, "sm")}<div><div class="person-name">${esc(RC.name(c))}</div><div class="person-meta">${esc(c.current)}</div></div></div></td><td>${esc(c.source)}</td><td class="num">${F.date(c.appliedAt)}</td><td>${RC.scoreHtml(c.screening && c.screening.score)}</td><td>${RC.stageBadge(c)}</td></tr>`).join("") || `<tr><td colspan="5">${UI.empty("users", "No applicants yet", "Applications arrive once the posting is live.")}</td></tr>`}</tbody></table></div>
        </div>
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Details</div></div><div class="card-body"><dl class="dl" style="grid-template-columns:110px 1fr">
            <dt>Request</dt><dd><a href="#/requests/${paf.id}">${paf.id}</a></dd><dt>Pay range</dt><dd class="num">${F.money(j.salaryMin)} – ${F.money(j.salaryMax)}</dd><dt>Budget code</dt><dd class="mono">${esc(paf.budgetCode)}</dd>
            <dt>Published</dt><dd>${F.date(j.publishedAt)}</dd><dt>Closes</dt><dd>${F.date(j.closesAt)}</dd><dt>Views</dt><dd class="num">${j.views.toLocaleString()} <span class="help">sample</span></dd></dl></div></div>
          <div class="card"><div class="card-head"><div class="card-title">Channels</div></div><ul class="list">
            <li class="list-item"><span class="grow">Careers website</span>${j.channels.careers ? '<span class="badge">Simulated</span>' : '<span class="muted">Off</span>'}</li>
            <li class="list-item"><span class="grow">Indeed</span>${j.channels.indeed ? '<span class="badge">Simulated</span>' : '<span class="muted">Off</span>'}</li></ul><div class="card-foot help">Channel accounts unknown (HR-POST-WEB, HR-POST-INDEED).</div></div>
          <div class="card"><div class="card-head"><div class="card-title">Posting</div></div><div class="card-body" style="font-size:var(--fs-13)"><p>${esc(j.summary)}</p><b>Requirements</b><ul style="padding-left:18px">${j.requirements.map(r => `<li>${esc(r)}</li>`).join("")}</ul></div></div>
        </div></div>`,
      mount(root) {
        root.querySelectorAll("[data-st]").forEach(b => b.onclick = async () => {
          const to = b.dataset.st;
          if (to === "closed") { const r = await UI.confirm({ title: "Close " + esc(j.title) + "?", body: "No new applications. Candidates already in the hiring process stay.", confirmLabel: "Close posting", danger: true }); if (!r) return; }
          const from = j.status; j.status = to; if (to === "closed") j.closedAt = S.now();
          S.log("hr-post.job_posting." + (to === "open" ? (from === "paused" ? "resumed" : "reopened") : to), j.id, `Posting ${j.title}: ${POST_STATUS[from][0]} → ${POST_STATUS[to][0]}.`); S.save(); UI.toast("Posting " + POST_STATUS[to][0].toLowerCase()); window.HR.render();
        });
      } };
  } });

  /* ======================= SCR-056 Candidate management ======================= */
  const cf = { view: "board", q: "", job: "", source: "", closed: false };
  R.add("/candidates", { perm: "hr-recruit.candidate.view", render(p, q, me) {
    if (q.job !== undefined) cf.job = q.job;
    const base = RC.visibleCands(me);
    const canE = P.can("hr-recruit.candidate.edit");
    return { title: "Candidates", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Candidates"]], title: "Candidates", sub: me.role === "delegate" ? "Candidates assigned to you." : "Everyone who applied, across open postings.",
        actions: `${P.can("hr-recruit.candidate.export") ? `<button class="btn" id="c-export">${icon("download")}Export</button>` : ""}${canE ? `<a class="btn" href="#/screening">${icon("clipboard")}Screening queue</a>` : ""}${P.can("hr-recruit.candidate.create") ? `<button class="btn btn-primary" id="c-add">${icon("plus")}Add candidate</button>` : ""}` })}
      <div class="card mb-4"><div class="toolbar">
        <div class="search">${icon("search")}<input class="input" id="c-q" aria-label="Search candidates" placeholder="Search name, role or ID" value="${esc(cf.q)}"></div>
        <select class="select" id="c-job" aria-label="Posting"><option value="">All postings</option>${S.state.postings.filter(j => j.status !== "draft").map(j => `<option value="${j.id}" ${cf.job === j.id ? "selected" : ""}>${esc(j.title)}</option>`).join("")}</select>
        <select class="select" id="c-src" aria-label="Source"><option value="">All sources</option>${["Careers website", "Indeed", "Referral", "Added by HR"].map(s => `<option ${cf.source === s ? "selected" : ""}>${s}</option>`).join("")}</select>
        <label class="row" style="gap:6px;font-size:var(--fs-13)"><input type="checkbox" id="c-closed" ${cf.closed ? "checked" : ""}>Show rejected/withdrawn</label>
        <span style="flex:1"></span><div class="segmented" role="group" aria-label="View"><button data-view="board" class="${cf.view === "board" ? "active" : ""}">${icon("grid", "icon-sm")} Board</button><button data-view="table" class="${cf.view === "table" ? "active" : ""}">${icon("list", "icon-sm")} Table</button></div></div></div>
      <div id="c-out"></div>
      ${canE && cf.view === "board" ? `<p class="help mt-2">${icon("info", "icon-sm")} Drag a card to the next column, or open the candidate. Moving to Offer or Hired happens through the offer flow.</p>` : ""}`,
      mount(root) {
        const out = root.querySelector("#c-out");
        const filtered = () => base.filter(c => (!cf.job || c.job === cf.job) && (!cf.source || c.source === cf.source) && (!cf.q || (RC.name(c) + c.id + c.current).toLowerCase().includes(cf.q.toLowerCase())));
        const card = c => { const iv = RC.interviewsFor(c).find(i => i.status === "scheduled"); const a = c.assignedTo ? S.user(c.assignedTo) : null; return `<div class="cand-card" tabindex="0" draggable="${canE}" data-id="${c.id}">
          <div class="row-between"><b>${esc(RC.name(c))}</b>${RC.scoreHtml(c.screening && c.screening.score)}</div><div class="help" style="margin:0">${esc(RC.posting(c.job).title)}</div>
          <div class="meta"><span>${icon("clock", "icon-sm")} ${RC.days(c.appliedAt)} d</span><span>${esc(c.source)}</span>${iv ? `<span class="badge badge-info">${icon("calendar", "icon-sm")} ${F.date(iv.at)}</span>` : ""}${a ? `<span title="Assigned to ${esc(F.name(a))}">${UI.avatar(a, "xs")}</span>` : ""}</div></div>`; };
        const draw = () => {
          const rows = filtered();
          if (cf.view === "board") {
            out.innerHTML = `<div class="board">${STAGES.map(s => { const l = rows.filter(c => c.stage === s[0]); return `<div class="board-col" data-col="${s[0]}"><div class="board-col-head"><span>${s[1]}</span><span class="count">${l.length}</span></div><div class="board-col-body">${l.map(card).join("") || '<div class="help" style="padding:8px">None</div>'}</div></div>`; }).join("")}</div>
              ${cf.closed ? `<div class="card mt-4"><div class="card-head"><div class="card-title">Rejected and withdrawn</div></div><ul class="list">${rows.filter(c => !RC.open(c) && c.stage !== "hired").map(c => `<li class="list-item clickable" onclick="location.hash='#/candidates/${c.id}'">${RC.avatar(c, "sm")}<div class="grow"><b>${esc(RC.name(c))}</b><div class="help">${esc(RC.posting(c.job).title)} · ${esc(c.rejectReason || "")}</div></div>${RC.stageBadge(c)}</li>`).join("") || '<li class="list-item muted">None</li>'}</ul></div>` : ""}`;
          } else {
            const list = rows.filter(c => cf.closed || RC.open(c) || c.stage === "hired");
            out.innerHTML = `<div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Candidate</th><th>Posting</th><th>Source</th><th>Applied</th><th>Score</th><th>Assigned</th><th>Stage</th></tr></thead><tbody>
              ${list.map(c => `<tr class="clickable" data-id="${c.id}"><td><div class="person">${RC.avatar(c, "sm")}<div><div class="person-name">${esc(RC.name(c))}</div><div class="person-meta">${esc(c.current)}</div></div></div></td><td>${esc(RC.posting(c.job).title)}</td><td>${esc(c.source)}</td><td class="num">${F.date(c.appliedAt)}</td><td>${RC.scoreHtml(c.screening && c.screening.score)}</td><td>${c.assignedTo ? esc(F.name(S.user(c.assignedTo))) : '<span class="muted">—</span>'}</td><td>${RC.stageBadge(c)}</td></tr>`).join("") || `<tr><td colspan="7">${UI.empty("users", "No candidates match", "Change the filters.")}</td></tr>`}</tbody></table></div></div>`;
          }
          out.querySelectorAll("[data-id]").forEach(el => { el.onclick = () => R.go("#/candidates/" + el.dataset.id); el.onkeydown = e => { if (e.key === "Enter") R.go("#/candidates/" + el.dataset.id); }; });
          if (canE && cf.view === "board") {
            out.querySelectorAll(".cand-card").forEach(el => el.ondragstart = e => e.dataTransfer.setData("text", el.dataset.id));
            out.querySelectorAll(".board-col").forEach(col => {
              col.ondragover = e => { e.preventDefault(); col.classList.add("drop"); }; col.ondragleave = () => col.classList.remove("drop");
              col.ondrop = e => { e.preventDefault(); col.classList.remove("drop"); const c = RC.cand(e.dataTransfer.getData("text")), to = col.dataset.col; if (!c || c.stage === to) return;
                if (to === "offer" || to === "hired") { UI.toast("Use the offer flow", "Job offers must be approved before a candidate moves to " + STAGE_LABEL[to] + ".", "info"); return; }
                if (c.stage === "offer" || c.stage === "hired") { UI.toast("Not moved", "This candidate has an offer in progress.", "info"); return; }
                RC.move(c, to, me, "Moved on board"); UI.toast(RC.name(c) + " → " + STAGE_LABEL[to]); draw(); };
            });
          }
        };
        root.querySelector("#c-q").oninput = e => { cf.q = e.target.value; draw(); };
        root.querySelector("#c-job").onchange = e => { cf.job = e.target.value; draw(); };
        root.querySelector("#c-src").onchange = e => { cf.source = e.target.value; draw(); };
        root.querySelector("#c-closed").onchange = e => { cf.closed = e.target.checked; draw(); };
        root.querySelectorAll("[data-view]").forEach(b => b.onclick = () => { cf.view = b.dataset.view; window.HR.render(); });
        const ex = root.querySelector("#c-export"); if (ex) ex.onclick = () => { const l = filtered(); UI.downloadCsv("candidates.csv", [["ID", "Name", "Email", "Posting", "Source", "Applied", "Stage", "Score"]].concat(l.map(c => [c.id, RC.name(c), c.email, RC.posting(c.job).title, c.source, c.appliedAt, STAGE_LABEL[c.stage], c.screening ? c.screening.score : ""]))); S.log("hr-recruit.candidate.exported", "candidates", "Exported " + l.length + " candidates (CSV)."); S.save(); UI.toast("Export ready"); };
        const add = root.querySelector("#c-add"); if (add) add.onclick = async () => {
          const open = S.state.postings.filter(j => j.status === "open");
          const r = await UI.modal({ title: "Add candidate", sub: "For referrals or applications received outside the careers site.", body: `<div class="form-grid">
            <div class="field"><label for="a-first">First name<span class="req">*</span></label><input class="input" id="a-first"></div><div class="field"><label for="a-last">Last name<span class="req">*</span></label><input class="input" id="a-last"></div>
            <div class="field"><label for="a-email">Email<span class="req">*</span></label><input class="input" id="a-email" type="email"></div><div class="field"><label for="a-job">Posting<span class="req">*</span></label><select class="select" id="a-job">${open.map(j => `<option value="${j.id}" ${cf.job === j.id ? "selected" : ""}>${esc(j.title)}</option>`).join("")}</select></div>
            <div class="field"><label for="a-src">Source</label><select class="select" id="a-src"><option>Referral</option><option>Added by HR</option></select></div><div class="field"><label for="a-cur">Current role</label><input class="input" id="a-cur" placeholder="Title, organization"></div>
            </div><div class="error-text mt-3" id="a-err" hidden>${icon("alert", "icon-sm")}<span></span></div>`,
            actions: [{ label: "Cancel", value: null }, { label: "Add candidate", cls: "btn-primary", validate: m => { const v = id => m.querySelector(id).value.trim(); const msg = !v("#a-first") || !v("#a-last") ? "Enter first and last name." : !/^\S+@\S+\.\S+$/.test(v("#a-email")) ? "Enter a valid email." : S.state.candidates.some(c => c.email === v("#a-email").toLowerCase() && c.job === v("#a-job")) ? "This person already applied to that posting." : ""; m.querySelector("#a-err span").textContent = msg; m.querySelector("#a-err").hidden = !msg; return !msg; },
              value: m => { const v = id => m.querySelector(id).value.trim(); return { first: v("#a-first"), last: v("#a-last"), email: v("#a-email").toLowerCase(), job: v("#a-job"), source: v("#a-src"), current: v("#a-cur") || "Not provided" }; } }] });
          if (!r) return;
          const n = Math.max.apply(null, S.state.candidates.map(c => +c.id.slice(5))) + 1;
          const c = Object.assign({ id: "CAND-" + n, stage: "applied", appliedAt: S.now(), phone: "—", years: null, education: "—", highlights: [], screening: null, assignedTo: null, history: [{ at: S.now(), actor: me.id, action: "applied", note: "Added by " + F.name(me) + " (" + r.source + ")" }] }, r);
          S.state.candidates.unshift(c); S.log("hr-recruit.candidate.created", c.id, "Added candidate " + RC.name(c) + " to " + RC.posting(c.job).title + "."); S.save(); UI.toast("Candidate added", RC.name(c)); R.go("#/candidates/" + c.id);
        };
        draw();
      } };
  } });

  /* ======================= SCR-057 Candidate profile ======================= */
  R.add("/candidates/:id", { perm: "hr-recruit.candidate.view", guard: (me, p) => { const c = RC.cand(p.id); if (!c) return "Candidate not found."; return RC.canSeeCand(me, c) ? false : "This candidate isn't assigned to you."; }, render(p, q, me) {
    const c = RC.cand(p.id), j = RC.posting(c.job), tab = q.tab || "overview", ivs = RC.interviewsFor(c), off = RC.offerFor(c);
    const canE = P.can("hr-recruit.candidate.edit"), acts = [];
    if (canE && (c.stage === "applied" || c.stage === "screening")) acts.push(`<a class="btn btn-primary" href="#/screening?cand=${c.id}">${icon("clipboard")}Screen</a>`);
    if (c.stage === "interview" && P.can("hr-recruit.interview.create")) acts.push(`<button class="btn ${P.can("hr-recruit.offer.create") ? "" : "btn-primary"}" id="cp-sched">${icon("calendar")}Schedule interview</button>`);
    if (c.stage === "interview" && P.can("hr-recruit.offer.create")) acts.push(`<a class="btn btn-primary" href="#/offers/new?cand=${c.id}">${icon("fileCheck")}Make offer</a>`);
    if (off && P.can("hr-recruit.offer.view")) acts.push(`<a class="btn ${c.stage === "offer" ? "btn-primary" : ""}" href="#/offers/${off.id}">${icon("fileCheck")}View offer</a>`);
    const more = canE && RC.open(c) && c.stage !== "offer";
    const stageIdx = STAGES.findIndex(s => s[0] === c.stage);
    const tabs = [["overview", "Overview"], ["screening", "Screening"], ["interviews", "Interviews (" + ivs.length + ")"], ["activity", "Activity"]];
    let body = "";
    if (tab === "overview") body = `<div class="grid g-2">
      <div class="card"><div class="card-head"><div class="card-title">Resume summary</div><span class="help">Parsed from resume (sample)</span></div><div class="card-body"><dl class="dl" style="grid-template-columns:120px 1fr">
        <dt>Current role</dt><dd>${esc(c.current)}</dd><dt>Experience</dt><dd>${c.years != null ? c.years + " years relevant" : "—"}</dd><dt>Education</dt><dd>${esc(c.education)}</dd>
        <dt>Highlights</dt><dd>${c.highlights.length ? `<ul style="margin:0;padding-left:18px">${c.highlights.map(h => `<li>${esc(h)}</li>`).join("")}</ul>` : "—"}</dd></dl></div>
        <div class="card-foot row">${icon("file")}<span class="grow">${esc(c.last)}_resume.pdf</span><span class="help">Sample file</span></div></div>
      <div class="stack"><div class="card"><div class="card-head"><div class="card-title">Application</div></div><div class="card-body"><dl class="dl" style="grid-template-columns:120px 1fr">
        <dt>Posting</dt><dd><a href="#/postings/${j.id}">${esc(j.title)}</a> <span class="mono muted">${j.id}</span></dd><dt>Applied</dt><dd>${F.dateTime(c.appliedAt)}</dd><dt>Source</dt><dd>${esc(c.source)}</dd>
        <dt>Email</dt><dd>${esc(c.email)}</dd><dt>Phone</dt><dd>${esc(c.phone)}</dd><dt>Assigned to</dt><dd>${c.assignedTo ? UI.person(S.user(c.assignedTo), "Delegate") : '<span class="muted">Not assigned</span>'}</dd></dl></div></div>
        ${c.rejectReason ? `<div class="banner ${c.stage === "rejected" ? "banner-danger" : "banner-warning"}">${icon("info")}<div><span class="banner-title">${STAGE_LABEL[c.stage]}.</span> ${esc(c.rejectReason)}</div></div>` : ""}
        <p class="help">Contact details are sample data. Emails to candidates are not sent by the prototype.</p></div></div>`;
    if (tab === "screening") { const s = c.screening; body = s ? `<div class="card"><div class="card-head"><div class="card-title">Screening by ${esc(F.name(S.user(s.by)))}</div><span class="help">${F.dateTime(s.at)}</span></div><div class="card-body stack-sm">
        <div class="row">${RC.scoreHtml(s.score)}<b>${s.score}/5</b><span class="badge ${s.decision === "advance" ? "badge-success" : s.decision === "reject" ? "badge-danger" : "badge-warning"}">${s.decision === "advance" ? "Advanced" : s.decision === "reject" ? "Rejected" : "On hold"}</span></div>
        ${j.requirements.map((r, i) => `<div class="row">${s.criteria[i] ? `<span style="color:var(--success)">${icon("check")}</span>` : `<span style="color:var(--text-muted)">${icon("minus")}</span>`}<span>${esc(r)}</span></div>`).join("")}
        ${s.notes ? `<div class="secondary">“${esc(s.notes)}”</div>` : ""}</div>${canE && RC.open(c) && c.stage !== "offer" ? `<div class="card-foot"><a class="btn btn-sm" href="#/screening?cand=${c.id}">Re-screen</a></div>` : ""}</div>`
      : UI.empty("clipboard", "Not screened yet", canE ? "Open the screening queue to score this candidate against the posting's requirements." : "Screening hasn't happened yet."); }
    if (tab === "interviews") body = `<div class="card">${ivs.length ? `<ul class="list">${ivs.map(i => { const missing = i.panel.filter(u => !i.feedback.some(f => f.by === u)); return `<li class="list-item clickable" onclick="location.hash='#/interviews/${i.id}'"><span class="feed-icon ${i.status === "completed" ? "ok" : "info"}">${icon("calendar", "icon-sm")}</span><div class="grow"><b>Round ${i.round} · ${esc(i.type)}</b><div class="help">${F.dateTime(i.at)} · ${i.mins} min · ${esc(i.mode)} · ${i.panel.map(u => esc(F.name(S.user(u)))).join(", ")}</div></div>
        ${i.feedback.length ? i.feedback.map(f => `<span class="badge ${REC[f.rec][1]}" title="${esc(F.name(S.user(f.by)))}">${REC[f.rec][0]}</span>`).join(" ") : ""}${i.status === "cancelled" ? '<span class="badge">Cancelled</span>' : missing.length && new Date(i.at) < new Date(S.now()) ? `<span class="badge badge-warning">${missing.length} feedback missing</span>` : i.status === "scheduled" ? '<span class="badge badge-info">Scheduled</span>' : ""}</li>`; }).join("")}</ul>` : UI.empty("calendar", "No interviews", c.stage === "interview" ? "Schedule the first round." : "Interviews start once the candidate passes screening.")}</div>`;
    if (tab === "activity") body = `<div class="card"><ul class="list">${c.history.slice().reverse().map(h => `<li class="list-item"><span class="feed-icon">${icon(h.action === "applied" ? "file" : h.action === "assigned" ? "user" : "arrowRight", "icon-sm")}</span><div class="grow"><div><b>${h.actor === "system" ? "Candidate" : esc(F.name(S.user(h.actor)))}</b> ${h.action === "stage" ? "moved to " + STAGE_LABEL[h.to] : h.action === "screened" ? "screened the application" : h.action === "assigned" ? "changed the assignment" : h.action === "applied" ? "applied" : esc(h.action)}</div>${h.note ? `<div class="secondary">${esc(h.note)}</div>` : ""}</div><span class="time">${F.dateTime(h.at)}</span></li>`).join("")}</ul></div>`;
    return { title: RC.name(c), html: `
      ${UI.crumbs([["Home", "#/dashboard"], ["Candidates", "#/candidates"], [RC.name(c)]])}
      <div class="page-header"><div class="titles"><div class="row wrap">${RC.avatar(c, "lg")}<div><div class="row wrap"><h1 class="page-title">${esc(RC.name(c))}</h1>${RC.stageBadge(c)}${RC.scoreHtml(c.screening && c.screening.score)}</div><p class="page-sub">${esc(c.current)} · applied for <a href="#/postings/${j.id}">${esc(j.title)}</a> ${F.rel(c.appliedAt)}</p></div></div></div>
        <div class="page-actions">${acts.join("")}${more ? `<button class="btn" id="cp-more">More options ${icon("chevronDown", "icon-sm")}</button>` : ""}</div></div>
      ${RC.open(c) || c.stage === "hired" ? `<div class="stepper">${STAGES.map((s, i) => `<div class="step ${i < stageIdx ? "done" : i === stageIdx ? "current" : ""}" style="cursor:default"><span class="step-num">${i < stageIdx ? icon("check", "icon-sm") : i + 1}</span><span class="step-label">${s[1]}</span></div>`).join("")}</div>` : ""}
      <div class="tabs mb-4">${tabs.map(t => `<a class="tab ${tab === t[0] ? "active" : ""}" href="#/candidates/${c.id}?tab=${t[0]}">${t[1]}</a>`).join("")}</div>
      ${body}`,
      mount(root) {
        const sc = root.querySelector("#cp-sched"); if (sc) sc.onclick = () => window.HR.HIRE.schedule(me, c.id);
        const mo = root.querySelector("#cp-more"); if (mo) mo.onclick = () => UI.menu(mo, [
          ...(c.stage === "screening" ? [{ label: "Advance to interview", icon: "arrowRight", onClick: () => { RC.move(c, "interview", me, "Advanced from profile"); UI.toast(RC.name(c) + " → Interview"); window.HR.render(); } }] : []),
          ...(P.can("hr-core.user.view") && me.role !== "delegate" ? [{ label: "Assign to a Delegate", icon: "userPlus", onClick: () => RC.assign(c, me) }] : []),
          { label: "Mark as withdrawn", icon: "arrowLeft", onClick: async () => { const r = await UI.confirm({ title: "Mark " + esc(RC.name(c)) + " as withdrawn?", body: "Use when the candidate pulls out.", confirmLabel: "Mark withdrawn", reason: true }); if (!r) return; RC.move(c, "withdrawn", me, r.reason); window.HR.render(); } },
          { label: "Reject candidate", icon: "x", danger: true, onClick: () => RC.reject(c, me) }]);
      } };
  } });

  /* ======================= SCR-058 Resume screening ======================= */
  const sw = {};
  R.add("/screening", { perm: "hr-recruit.candidate.edit", render(p, q, me) {
    const queue = RC.visibleCands(me).filter(c => c.stage === "applied" || (c.stage === "screening" && (!c.screening || c.screening.decision === "hold"))).sort((a, b) => a.appliedAt.localeCompare(b.appliedAt));
    const extra = q.cand && !queue.some(c => c.id === q.cand) ? RC.cand(q.cand) : null;
    const list = extra && RC.canSeeCand(me, extra) ? [extra].concat(queue) : queue;
    const cur = list.find(c => c.id === q.cand) || list[0];
    if (!cur) return { title: "Screening", html: `${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Screening"]], title: "Resume screening" })}<div class="card">${UI.empty("check", "Screening queue is empty", "New applications appear here.", `<a class="btn" href="#/candidates">Go to candidates</a>`)}</div>` };
    const j = RC.posting(cur.job);
    const w = sw[cur.id] = sw[cur.id] || { score: cur.screening ? cur.screening.score : 0, criteria: cur.screening ? cur.screening.criteria.slice() : j.requirements.map(() => false), notes: cur.screening ? cur.screening.notes : "" };
    return { title: "Screening", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Candidates", "#/candidates"], ["Screening"]], title: "Resume screening", sub: `${queue.length} waiting. Score each application against the posting's requirements.` })}
      <div class="grid" style="grid-template-columns:260px minmax(0,1fr) 340px;align-items:start">
        <div class="card"><div class="card-head"><div class="card-title">Queue</div></div><ul class="list" style="max-height:640px;overflow:auto">${list.map(c => `<li class="list-item clickable" style="${c.id === cur.id ? "background:var(--bg-selected)" : ""}" onclick="location.hash='#/screening?cand=${c.id}'"><div class="grow"><b style="font-size:var(--fs-13)">${esc(RC.name(c))}</b><div class="help">${esc(RC.posting(c.job).title)} · ${RC.days(c.appliedAt)} d</div></div>${c.screening && c.screening.decision === "hold" ? '<span class="badge badge-warning">Hold</span>' : c.stage === "applied" ? '<span class="badge badge-info">New</span>' : ""}</li>`).join("")}</ul></div>
        <div class="card"><div class="card-head">${RC.avatar(cur)}<div style="flex:1"><div class="card-title"><a href="#/candidates/${cur.id}">${esc(RC.name(cur))}</a></div><div class="help">${esc(cur.current)} · ${esc(cur.source)} · applied ${F.rel(cur.appliedAt)}</div></div>${RC.stageBadge(cur)}</div>
          <div class="card-body"><dl class="dl" style="grid-template-columns:120px 1fr"><dt>Posting</dt><dd>${esc(j.title)} <span class="mono muted">${j.id}</span></dd><dt>Experience</dt><dd>${cur.years != null ? cur.years + " years relevant" : "—"}</dd><dt>Education</dt><dd>${esc(cur.education)}</dd>
            <dt>Highlights</dt><dd>${cur.highlights.length ? `<ul style="margin:0;padding-left:18px">${cur.highlights.map(h => `<li>${esc(h)}</li>`).join("")}</ul>` : "—"}</dd></dl>
            <div class="posting-preview mt-4" style="background:var(--bg-subtle)"><div class="row">${icon("file")}<b class="grow">${esc(cur.last)}_resume.pdf</b><span class="help">Sample · resume viewer is proposed</span></div></div></div></div>
        <div class="card" style="position:sticky;top:72px"><div class="card-head"><div class="card-title">Your screening</div></div><div class="card-body stack-sm">
          <div class="label">Requirements met</div>
          ${j.requirements.map((r, i) => `<label class="check-item" style="padding:6px 0"><input type="checkbox" data-crit="${i}" ${w.criteria[i] ? "checked" : ""}><span class="lbl" style="text-decoration:none;color:var(--text)">${esc(r)}</span></label>`).join("")}
          <div class="label mt-2">Overall score<span class="req">*</span></div><div class="segmented" role="radiogroup" aria-label="Score">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-score="${n}" class="${w.score === n ? "active" : ""}">${n}</button>`).join("")}</div>
          <div class="field"><label for="s-notes">Notes</label><textarea class="textarea" id="s-notes" rows="3" placeholder="Visible to HR and the hiring panel">${esc(w.notes)}</textarea></div>
          <div class="error-text" id="s-err" hidden>${icon("alert", "icon-sm")}Choose an overall score.</div></div>
          <div class="card-foot stack-sm"><button class="btn btn-primary btn-block" data-dec="advance">${icon("arrowRight")}Advance to interview</button>
            <div class="row"><button class="btn btn-block" data-dec="hold">${icon("pause")}Hold</button><button class="btn btn-danger-ghost btn-block" data-dec="reject">${icon("x")}Reject</button></div></div></div>
      </div>`,
      mount(root) {
        root.querySelectorAll("[data-crit]").forEach(i => i.onchange = () => { w.criteria[+i.dataset.crit] = i.checked; });
        root.querySelectorAll("[data-score]").forEach(b => b.onclick = () => { w.score = +b.dataset.score; root.querySelectorAll("[data-score]").forEach(x => x.classList.toggle("active", x === b)); root.querySelector("#s-err").hidden = true; });
        root.querySelector("#s-notes").oninput = e => { w.notes = e.target.value; };
        root.querySelectorAll("[data-dec]").forEach(b => b.onclick = async () => {
          if (!w.score) { root.querySelector("#s-err").hidden = false; return; }
          const dec = b.dataset.dec; let reason = "";
          if (dec === "reject") { const r = await UI.confirm({ title: "Reject " + esc(RC.name(cur)) + "?", body: "Recorded with the screening feedback form.", confirmLabel: "Reject", danger: true, reason: true }); if (!r) return; reason = r.reason; }
          cur.screening = { score: w.score, criteria: w.criteria.slice(), notes: w.notes.trim(), by: me.id, at: S.now(), decision: dec };
          cur.history.push({ at: S.now(), actor: me.id, action: "screened", note: "Score " + w.score + "/5 · " + dec });
          S.log("hr-recruit.candidate.screened", cur.id, `Screened ${RC.name(cur)}: ${w.score}/5, ${dec}.`);
          if (dec === "advance") RC.move(cur, "interview", me, "Passed screening"); else if (dec === "reject") RC.move(cur, "rejected", me, reason); else { if (cur.stage === "applied") RC.move(cur, "screening", me, "On hold after screening"); else S.save(); }
          delete sw[cur.id];
          UI.toast(RC.name(cur) + (dec === "advance" ? " advanced to interview" : dec === "reject" ? " rejected" : " on hold"));
          const nxt = queue.filter(c => c.id !== cur.id && RC.open(c) && (c.stage === "applied" || c.stage === "screening"))[0];
          R.go("#/screening" + (nxt ? "?cand=" + nxt.id : ""));
        });
      } };
  } });
})();
