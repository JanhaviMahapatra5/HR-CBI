/* =========================================================================
   PHASE 8 — Shared administration (every signed-in user)
   SCR-080 Notifications · SCR-081 User profile · SCR-082 Account settings
   SCR-083 Access history · SCR-084 Help and documentation
   ========================================================================= */
(function () {
  const { S, P, F, UI, R, ROLES, SEED, icon, esc } = window.HR;
  const DAY = 864e5;

  /* ---------------- notification categories ---------------- */
  const CATS = [
    ["requests", "Position requests", "file", /#\/(requests|approvals)/, true],
    ["finance", "Budget checks", "dollar", /#\/finance/, true],
    ["recruit", "Recruitment and offers", "briefcase", /#\/(postings|candidates|interviews|offers|screening)/, false],
    ["onboard", "Onboarding", "clipboard", /#\/onboarding/, false],
    ["tasks", "Delegated tasks", "check", /#\/tasks/, true],
    ["access", "Users and access", "key", /#\/(users|roles|org|audit)/, true]];
  const catOf = (n) => (CATS.find(c => c[3].test(n.link || "")) || ["other", "Other", "bell"]);
  const prefs = (me) => { me.prefs = me.prefs || {}; me.prefs.notify = me.prefs.notify || {}; CATS.forEach(c => { me.prefs.notify[c[0]] = me.prefs.notify[c[0]] || { inapp: true, email: false }; }); return me.prefs; };
  const dayLabel = (iso) => { const d = Math.floor((new Date(S.now().slice(0, 10)) - new Date(iso.slice(0, 10))) / DAY); return d <= 0 ? "Today" : d === 1 ? "Yesterday" : d < 7 ? "Earlier this week" : "Older"; };

  /* ======================= SCR-080 Notifications ======================= */
  const nf = { unread: false, cat: "" };
  R.add("/notifications", { render(p, q, me) {
    const pr = prefs(me);
    const all = S.state.notifications.filter(n => n.to === me.id).sort((a, b) => b.at.localeCompare(a.at));
    return { title: "Notifications", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Notifications"]], title: "Notifications", sub: "Approvals, access changes, tasks and hiring updates for you. In-app only; email delivery is proposed, not active.",
        actions: `<a class="btn" href="#/settings?tab=notifications">${icon("settings")}Preferences</a><button class="btn" id="n-all">${icon("check")}Mark all read</button>` })}
      <div class="grid g-main-side">
        <div class="card"><div class="toolbar"><div class="segmented" role="group" aria-label="Filter"><button data-u="0" class="${nf.unread ? "" : "active"}">All</button><button data-u="1" class="${nf.unread ? "active" : ""}">Unread <span class="count" style="margin-left:4px">${all.filter(n => !n.read).length}</span></button></div>
          <select class="select" id="n-cat" aria-label="Category"><option value="">All categories</option>${CATS.map(c => `<option value="${c[0]}" ${nf.cat === c[0] ? "selected" : ""}>${c[1]}</option>`).join("")}</select><span style="flex:1"></span><span class="help" id="n-count"></span></div>
          <div id="n-list"></div></div>
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">By category</div></div><ul class="list">${CATS.map(c => { const l = all.filter(n => catOf(n)[0] === c[0]); return `<li class="list-item clickable" data-c="${c[0]}">${icon(c[2])}<span class="grow">${c[1]}</span>${l.filter(n => !n.read).length ? `<span class="badge badge-info">${l.filter(n => !n.read).length} new</span>` : ""}<span class="help">${l.length}</span>${pr.notify[c[0]].inapp ? "" : '<span class="tag" title="Muted in preferences">Muted</span>'}</li>`; }).join("")}</ul></div>
          <div class="card"><div class="card-body help" style="margin:0">Required notifications (approvals waiting for you, access changes to your account) can't be muted. Email and digest delivery depend on an email service that hasn't been chosen (DOCS / OPS).</div></div>
        </div></div>`,
      mount(root) {
        const draw = () => {
          const l = all.filter(n => (!nf.unread || !n.read) && (!nf.cat || catOf(n)[0] === nf.cat));
          root.querySelector("#n-count").textContent = l.length + " notification" + (l.length === 1 ? "" : "s");
          const groups = {}; l.forEach(n => { const g = dayLabel(n.at); (groups[g] = groups[g] || []).push(n); });
          root.querySelector("#n-list").innerHTML = l.length ? Object.entries(groups).map(([g, ns]) => `<div class="nav-section" style="padding:12px 16px 4px">${g}</div><ul class="list">${ns.map(n => { const c = catOf(n); return `<li class="list-item" style="${n.read ? "" : "background:var(--bg-selected)"}">
            <span class="feed-icon ${n.read ? "" : "info"}">${icon(c[2], "icon-sm")}</span><div class="grow clickable" data-go="${n.id}"><div style="font-weight:${n.read ? 500 : 600}">${esc(n.title)}</div><div class="secondary">${esc(n.body)}</div><div class="help" style="margin:2px 0 0">${c[1]} · ${F.dateTime(n.at)}</div></div>
            <button class="btn btn-ghost btn-sm" data-t="${n.id}" aria-label="Mark ${n.read ? "unread" : "read"}">${n.read ? "Mark unread" : "Mark read"}</button></li>`; }).join("")}</ul>`).join("")
            : UI.empty("bell", nf.unread ? "No unread notifications" : "No notifications", "You're all caught up.");
          root.querySelectorAll("[data-go]").forEach(el => el.onclick = () => { const n = all.find(x => x.id === el.dataset.go); n.read = true; S.save(); if (n.link) R.go(n.link); else window.HR.render(); });
          root.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { const n = all.find(x => x.id === b.dataset.t); n.read = !n.read; S.save(); window.HR.render(); });
        };
        root.querySelectorAll("[data-u]").forEach(b => b.onclick = () => { nf.unread = b.dataset.u === "1"; window.HR.render(); });
        root.querySelector("#n-cat").onchange = e => { nf.cat = e.target.value; draw(); };
        root.querySelectorAll("[data-c]").forEach(li => li.onclick = () => { nf.cat = li.dataset.c; window.HR.render(); });
        root.querySelector("#n-all").onclick = () => { all.forEach(n => n.read = true); S.save(); UI.toast("All marked read"); window.HR.render(); };
        draw();
      } };
  } });

  /* ======================= SCR-081 User profile ======================= */
  R.add("/profile", { render(p, q, me) {
    const creator = S.user(me.createdBy), dept = S.dept(me.dept), eff = P.effective(me);
    const mods = {}; SEED.CATALOG.forEach(c => { const keys = c.actions.map(a => c.key + "." + a).filter(k => eff.has(k)); if (keys.length) (mods[c.group] = mods[c.group] || []).push([c.name, keys.map(k => [k.split(".").pop(), P.source(me, k)])]); });
    const removed = Object.entries(me.overrides || {}).filter(([, o]) => o.type === "revoke");
    const pr = prefs(me);
    return { title: "My profile", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["My profile"]], title: "My profile", sub: "Your details and what your account can do.", actions: `<button class="btn" id="pf-edit">${icon("edit")}Edit contact details</button>` })}
      <div class="grid g-main-side">
        <div class="stack">
          <div class="card"><div class="card-body row" style="gap:16px;align-items:center">${UI.avatar(me, "lg")}<div class="grow"><div class="row wrap"><h2 style="margin:0;font-size:var(--fs-20)">${esc(F.name(me))}</h2>${UI.roleChip(me.role)}${UI.userStatus(me.status)}</div><div class="secondary">${esc(me.title)} · ${esc(dept ? dept.name : "—")}</div></div></div></div>
          <div class="card"><div class="card-head"><div class="card-title">Details</div></div><div class="card-body"><dl class="dl">
            <dt>Work email</dt><dd>${esc(me.email)} <span class="help">Sign-in identity; changed by an administrator</span></dd>
            <dt>Phone</dt><dd>${esc(me.phone) || '<span class="muted">Not set</span>'}</dd>
            <dt>Office location</dt><dd>${esc(pr.location || (dept && dept.location) || "—")}</dd>
            <dt>Working hours</dt><dd>${esc(pr.hours || "—")}</dd>
            <dt>Title and department</dt><dd>${esc(me.title)} · ${esc(dept ? dept.name : "—")} <span class="help">Managed by ${creator ? esc(F.name(creator)) : "the Superadmin"}</span></dd>
            <dt>Account created by</dt><dd>${creator ? `${esc(F.name(creator))} (${ROLES[creator.role].name}) · ${F.date(me.createdAt)}` : "System (first account)"}</dd>
            <dt>Reports to</dt><dd><span class="muted">Not defined</span> ${UI.assumption("A-10", "Reporting lines are pending (Q-006); the creation chain is shown instead.")}</dd>
            <dt>Last active</dt><dd>${F.rel(me.lastActive)}</dd></dl></div></div>
          ${me.delegation ? `<div class="card"><div class="card-head"><div class="card-title">Delegation</div></div><div class="card-body"><dl class="dl"><dt>Acting on behalf of</dt><dd>${esc(F.name(S.user(me.delegation.actingFor)))}</dd><dt>What they can work on</dt><dd>${esc(me.delegation.scope)}</dd><dt>Access expires</dt><dd>${F.date(me.delegation.expiresAt)} ${UI.assumption("A-03")}</dd></dl></div></div>` : ""}
        </div>
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">What I can do</div><span class="help">${eff.size} permissions</span></div><div class="card-body stack-sm" style="font-size:var(--fs-13);max-height:520px;overflow:auto">
            ${Object.entries(mods).map(([g, rows]) => `<div><div class="label">${esc(g)}</div>${rows.map(([n, acts]) => `<div class="row-between" style="padding:3px 0"><span>${esc(n)}</span><span>${acts.map(([a, src]) => `<span class="tag" style="${src === "grant" ? "border-color:var(--perm-grant-fg);color:var(--perm-grant-fg)" : ""}" title="${src === "grant" ? "Added for you" : "From the " + ROLES[me.role].name + " template"}">${SEED.ACTION_LABEL[a]}</span>`).join(" ")}</span></div>`).join("")}</div>`).join("") || '<span class="muted">No permissions.</span>'}
            ${removed.length ? `<div class="help" style="border-top:1px solid var(--border-subtle);padding-top:8px">Removed from your role: ${removed.map(([k]) => esc(P.label(k))).join(", ")}</div>` : ""}</div>
            <div class="card-foot row"><a class="btn btn-sm" href="#/access-history">${icon("clock")}Access history</a>${me.role !== "superadmin" ? `<button class="btn btn-sm btn-ghost" id="pf-req">Request more access</button>` : ""}</div></div>
          <p class="help">You can't change your own permissions ${UI.assumption("A-04")}. Highlighted actions were added for you individually.</p>
        </div></div>`,
      mount(root) {
        root.querySelector("#pf-edit").onclick = async () => {
          const r = await UI.modal({ title: "Edit contact details", sub: "Name, email, title and department are managed by whoever created your account.", body: `<div class="form-grid">
            <div class="field"><label for="pf-ph">Phone</label><input class="input" id="pf-ph" value="${esc(me.phone || "")}" placeholder="(312) 555-0100"></div>
            <div class="field"><label for="pf-loc">Office location</label><input class="input" id="pf-loc" value="${esc(pr.location || (dept && dept.location) || "")}"></div>
            <div class="field full"><label for="pf-hr">Working hours</label><input class="input" id="pf-hr" value="${esc(pr.hours || "")}" placeholder="e.g. Mon–Fri, 8:30–5:00 CT"></div></div><div class="error-text mt-3" id="pf-err" hidden>${icon("alert", "icon-sm")}Phone can contain digits, spaces, ( ) + and - only.</div>`,
            actions: [{ label: "Cancel", value: null }, { label: "Save", cls: "btn-primary", validate: m => { const ok = /^[\d\s()+-]*$/.test(m.querySelector("#pf-ph").value); m.querySelector("#pf-err").hidden = ok; return ok; }, value: m => ({ phone: m.querySelector("#pf-ph").value.trim(), location: m.querySelector("#pf-loc").value.trim(), hours: m.querySelector("#pf-hr").value.trim() }) }] });
          if (!r) return; me.phone = r.phone; pr.location = r.location; pr.hours = r.hours; S.log("hr-core.user.profile_updated", me.id, "Updated own contact details."); S.save(); UI.toast("Profile saved"); window.HR.render();
        };
        const rq = root.querySelector("#pf-req"); if (rq) rq.onclick = async () => {
          const to = S.user(me.createdBy);
          const r = await UI.modal({ title: "Request more access", sub: "Sent in-app to " + (to ? F.name(to) : "your administrator") + ". They decide; nothing changes until they do.", body: `<div class="field"><label for="rq-t">What do you need, and why?<span class="req">*</span></label><textarea class="textarea" id="rq-t" rows="3"></textarea><div class="error-text" id="rq-e" hidden>${icon("alert", "icon-sm")}Describe what you need.</div></div>`,
            actions: [{ label: "Cancel", value: null }, { label: "Send request", cls: "btn-primary", validate: m => { const ok = m.querySelector("#rq-t").value.trim().length > 5; m.querySelector("#rq-e").hidden = ok; return ok; }, value: m => m.querySelector("#rq-t").value.trim() }] });
          if (!r) return; if (to) S.notify(to.id, "Access request", `${F.name(me)}: ${r}`, "#/users/" + me.id + "/permissions"); S.log("hr-core.permission.access_requested", me.id, "Requested more access: " + r); S.save(); UI.toast("Request sent", to ? "To " + F.name(to) : "");
        };
      } };
  } });

  /* ======================= SCR-082 Account settings ======================= */
  R.add("/settings", { render(p, q, me) {
    const tab = q.tab || "notifications", pr = prefs(me), ui = S.state.ui;
    const tabs = [["notifications", "Notifications"], ["display", "Display"], ["security", "Security"]];
    const sessions = [["This browser", "Chicago, IL · 10.20.6.40", S.now(), true], ["Chrome on Windows", "Chicago, IL · 10.20.1.88", new Date(new Date(S.now()).getTime() - 2 * DAY).toISOString(), false], ["Safari on iPhone", "Naperville, IL · mobile", new Date(new Date(S.now()).getTime() - 6 * DAY).toISOString(), false]];
    let body = "";
    if (tab === "notifications") body = `<div class="card"><div class="card-head"><div class="card-title">What you're notified about</div></div><div class="table-wrap"><table class="table"><thead><tr><th>Category</th><th>In-app</th><th>Email</th></tr></thead><tbody>
        ${CATS.map(c => `<tr><td><div class="row">${icon(c[2])}<div><div style="font-weight:500">${c[1]}</div>${c[4] ? '<div class="help" style="margin:0">Items that need your action are always shown</div>' : ""}</div></div></td>
          <td><label class="row" style="gap:6px"><input type="checkbox" data-n="${c[0]}" ${pr.notify[c[0]].inapp ? "checked" : ""}>${pr.notify[c[0]].inapp ? "On" : "Muted"}</label></td>
          <td><span title="Email delivery is proposed, not active"><input type="checkbox" disabled> ${UI.modStatus("proposed")}</span></td></tr>`).join("")}</tbody></table></div>
        <div class="card-foot help">Muting hides a category from the bell badge and drawer; everything stays on the Notifications page. Required items (approvals waiting for you, returned work) still reach the bell. Email needs an email service (not chosen).</div></div>`;
    if (tab === "display") body = `<div class="card"><div class="card-body stack">
        <div class="row-between wrap"><div><b>Theme</b><div class="help">Applies on this device.</div></div><div class="segmented" role="radiogroup" aria-label="Theme"><button data-th="light" class="${ui.theme === "light" ? "active" : ""}">${icon("sun", "icon-sm")} Light</button><button data-th="dark" class="${ui.theme === "dark" ? "active" : ""}">${icon("moon", "icon-sm")} Dark</button></div></div>
        <div class="row-between wrap"><div><b>Sidebar</b><div class="help">Collapsed shows icons only.</div></div><div class="segmented" role="radiogroup" aria-label="Sidebar"><button data-sb="0" class="${ui.collapsed ? "" : "active"}">Expanded</button><button data-sb="1" class="${ui.collapsed ? "active" : ""}">Collapsed</button></div></div>
        <div class="row-between wrap"><div><b>Language and formats</b><div class="help">Dates, numbers and currency.</div></div><span>English (US) · MM/DD/YYYY · USD ${UI.assumption("A-08")}</span></div>
        <div class="row-between wrap"><div><b>Time zone</b><div class="help">Used for interviews and due dates.</div></div><span>Central Time (Chicago) <span class="help">set by the organization</span></span></div></div></div>`;
    if (tab === "security") body = `<div class="grid g-2">
        <form class="card" id="pw" novalidate><div class="card-head"><div class="card-title">Change password</div></div><div class="card-body stack-sm">
          <div class="field"><label for="pw-cur">Current password<span class="req">*</span></label><input class="input" type="password" id="pw-cur" autocomplete="current-password"></div>
          <div class="field"><label for="pw-new">New password<span class="req">*</span></label><input class="input" type="password" id="pw-new" autocomplete="new-password"></div>
          <ul class="help" id="pw-rules" style="margin:0;padding-left:18px;list-style:none"></ul>
          <div class="field"><label for="pw-rep">Repeat new password<span class="req">*</span></label><input class="input" type="password" id="pw-rep" autocomplete="new-password"></div>
          <div class="error-text" id="pw-err" hidden></div></div>
          <div class="card-foot row-between"><span class="help">Prototype: no password is stored ${UI.assumption("A-13")}.</span><button class="btn btn-primary" type="submit">Update password</button></div></form>
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Two-step verification</div>${UI.modStatus("unknown")}</div><div class="card-body"><p class="secondary" style="margin:0">Depends on the authentication provider, which isn't chosen (HR-CORE-AUTH). Shown here so the client can see where it would live.</p></div><div class="card-foot"><span title="Authentication provider not chosen"><button class="btn btn-sm" disabled>Set up</button></span></div></div>
          <div class="card"><div class="card-head"><div class="card-title">Active sessions</div><span class="help">Sample</span></div><ul class="list">${sessions.map(s => `<li class="list-item">${icon(s[3] ? "check" : "lock")}<div class="grow"><b style="font-size:var(--fs-13)">${s[0]}</b>${s[3] ? ' <span class="badge badge-success">Current</span>' : ""}<div class="help">${s[1]} · ${F.rel(s[2])}</div></div></li>`).join("")}</ul>
            <div class="card-foot"><button class="btn btn-sm" id="so-all">${icon("logout")}Sign out other sessions</button></div></div>
        </div></div>`;
    return { title: "Account settings", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Account settings"]], title: "Account settings", sub: "Preferences for your account only." })}
      <div class="tabs mb-4">${tabs.map(t => `<a class="tab ${tab === t[0] ? "active" : ""}" href="#/settings?tab=${t[0]}">${t[1]}</a>`).join("")}</div>${body}`,
      mount(root) {
        root.querySelectorAll("[data-n]").forEach(cb => cb.onchange = () => { pr.notify[cb.dataset.n].inapp = cb.checked; S.log("hr-core.user.preferences_updated", me.id, `${cb.checked ? "Unmuted" : "Muted"} ${CATS.find(c => c[0] === cb.dataset.n)[1]} notifications.`); S.save(); UI.toast("Preference saved"); window.HR.render(); });
        root.querySelectorAll("[data-th]").forEach(b => b.onclick = () => { ui.theme = b.dataset.th; S.save(); document.documentElement.setAttribute("data-theme", ui.theme); window.HR.render(); });
        root.querySelectorAll("[data-sb]").forEach(b => b.onclick = () => { ui.collapsed = b.dataset.sb === "1"; S.save(); window.HR.render(); });
        const so = root.querySelector("#so-all"); if (so) so.onclick = async () => { const r = await UI.confirm({ title: "Sign out other sessions?", body: "Other devices will need to sign in again. (Demo only.)", confirmLabel: "Sign out others" }); if (!r) return; S.log("hr-core.auth.sessions_revoked", me.id, "Signed out other sessions."); S.save(); UI.toast("Other sessions signed out", "Simulated."); };
        const f = root.querySelector("#pw"); if (!f) return;
        const rules = v => [["At least 12 characters", v.length >= 12], ["Upper- and lower-case letters", /[a-z]/.test(v) && /[A-Z]/.test(v)], ["At least one number", /\d/.test(v)], ["At least one symbol", /[^A-Za-z0-9]/.test(v)]];
        const show = () => { root.querySelector("#pw-rules").innerHTML = rules(root.querySelector("#pw-new").value).map(r => `<li style="color:${r[1] ? "var(--success-text)" : "inherit"}">${icon(r[1] ? "check" : "minus", "icon-sm")} ${r[0]}</li>`).join(""); };
        root.querySelector("#pw-new").oninput = show; show();
        f.onsubmit = e => { e.preventDefault(); const cur = root.querySelector("#pw-cur").value, nw = root.querySelector("#pw-new").value, rep = root.querySelector("#pw-rep").value;
          const msg = !cur ? "Enter your current password." : rules(nw).some(r => !r[1]) ? "The new password doesn't meet all the rules." : nw === cur ? "Choose a password you haven't just used." : nw !== rep ? "The new passwords don't match." : "";
          const er = root.querySelector("#pw-err"); er.hidden = !msg; er.innerHTML = msg ? icon("alert", "icon-sm") + msg : ""; if (msg) return;
          f.reset(); show(); S.log("hr-core.auth.password_changed", me.id, "Changed password."); S.save(); UI.toast("Password updated", "Prototype: nothing was stored."); };
      } };
  } });

  /* ======================= SCR-083 Access history ======================= */
  R.add("/access-history", { render(p, q, me) {
    const tab = q.tab || "access";
    const ev = S.state.audit;
    const access = ev.filter(e => (e.target === me.id && /permission|user\.(created|invited|activated|suspended|reactivated|deactivated|updated)/.test(e.event)) || (e.event === "hr-core.role_template.updated" && e.target === "role:" + me.role));
    const signins = ev.filter(e => e.actor === me.id && /\.auth\./.test(e.event));
    const mine = ev.filter(e => e.actor === me.id && !/\.auth\./.test(e.event));
    const tabs = [["access", "Changes to my access", access], ["signin", "Sign-ins and security", signins], ["actions", "My actions", mine]];
    const set = (tabs.find(t => t[0] === tab) || tabs[0])[2];
    const grants = Object.entries(me.overrides || {});
    return { title: "Access history", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Access history"]], title: "My access history", sub: "Who changed what you can do, when you signed in, and what you've done. Taken from the activity log.",
        actions: `<button class="btn" id="ah-exp">${icon("download")}Download my history</button>` })}
      <div class="grid g-4 mb-4">
        <div class="card kpi"><span class="kpi-label">Role</span><span>${UI.roleChip(me.role)}</span><span class="kpi-meta">Role last changed ${F.date((S.state.templateMeta[me.role] || {}).updatedAt)}</span></div>
        <div class="card kpi"><span class="kpi-label">Individual adjustments</span><span class="kpi-value">${grants.length}</span><span class="kpi-meta">${grants.filter(g => g[1].type === "grant").length} added · ${grants.filter(g => g[1].type === "revoke").length} removed</span></div>
        <div class="card kpi"><span class="kpi-label">Last sign-in</span><span class="kpi-value" style="font-size:var(--fs-16)">${signins[0] ? F.dateTime(signins[0].at) : "—"}</span><span class="kpi-meta">${signins[0] && signins[0].ip ? "IP " + signins[0].ip : ""}</span></div>
        <div class="card kpi"><span class="kpi-label">Actions recorded</span><span class="kpi-value">${mine.length}</span><span class="kpi-meta">${me.delegation ? "On behalf of " + esc(F.name(S.user(me.delegation.actingFor))) : "In this prototype session and seed data"}</span></div>
      </div>
      ${grants.length ? `<div class="card mb-4"><div class="card-head"><div class="card-title">Changes made to your standard ${ROLES[me.role].name} access</div></div><ul class="list">${grants.map(([k, o]) => `<li class="list-item"><span class="badge ${o.type === "grant" ? "badge-success" : "badge-danger"}">${o.type === "grant" ? "Added" : "Removed"}</span><div class="grow"><b style="font-size:var(--fs-13)">${esc(P.label(k))}</b><div class="help">${esc(o.reason || "")}</div></div><span class="help">${esc(F.name(S.user(o.by)))} · ${F.date(o.at)}${o.expires ? " · until " + F.date(o.expires) : ""}</span></li>`).join("")}</ul></div>` : ""}
      <div class="card"><div class="tabs">${tabs.map(t => `<a class="tab ${tab === t[0] ? "active" : ""}" href="#/access-history?tab=${t[0]}">${t[1]}<span class="count">${t[2].length}</span></a>`).join("")}</div>
        <ul class="list">${set.slice(0, 50).map(e => `<li class="list-item"><span class="feed-icon ${/revoked|suspended|deactivated/.test(e.event) ? "warn" : /granted|activated|created/.test(e.event) ? "ok" : ""}">${icon(/auth/.test(e.event) ? "lock" : /permission|template/.test(e.event) ? "key" : "activity", "icon-sm")}</span>
          <div class="grow"><div>${e.actor !== me.id ? `<b>${esc(F.name(S.user(e.actor)))}</b> · ` : ""}${esc(e.detail)}</div>${e.reason ? `<div class="secondary">Reason: ${esc(e.reason)}</div>` : ""}${e.onBehalfOf ? `<div class="secondary">On behalf of ${esc(F.name(S.user(e.onBehalfOf)))}</div>` : ""}</div><span class="time">${F.dateTime(e.at)}</span></li>`).join("") || `<li>${UI.empty("clock", "Nothing recorded", tab === "access" ? "Your access hasn't changed since your account was created." : "")}</li>`}</ul></div>`,
      mount(root) { root.querySelector("#ah-exp").onclick = () => { UI.downloadCsv("my-access-history.csv", [["When", "Event", "Detail", "By"]].concat(access.concat(signins, mine).map(e => [e.at, e.event, e.detail, F.name(S.user(e.actor))]))); S.log("hr-core.user.history_exported", me.id, "Downloaded own access history (CSV)."); S.save(); UI.toast("Download ready"); }; } };
  } });

  /* ======================= SCR-084 Help and documentation ======================= */
  const GUIDES = {
    superadmin: [["Create a Director account", "#/users/new?role=director&fresh=1"], ["Review roles and access", "#/roles"], ["Check the activity log", "#/audit"], ["Review assumptions and settings", "#/org?tab=settings"]],
    director: [["Approve a position request", "#/approvals"], ["Create a Finance or HR user", "#/users/new?fresh=1"], ["Adjust someone's permissions", "#/users"], ["Approve a job offer", "#/offers?tab=pending"]],
    coo: [["Approve a position request", "#/approvals"], ["Approve a job offer", "#/offers?tab=pending"], ["Create a Delegate", "#/users/new?role=delegate&fresh=1"]],
    finance: [["Verify a request's funding", "#/finance/queue"], ["Read the budget impact report", "#/finance/reports"], ["Assign work to your Delegate", "#/tasks"]],
    hr: [["Raise a position request", "#/requests/new"], ["Publish a job posting", "#/postings"], ["Screen applicants", "#/screening"], ["Make an offer", "#/offers"], ["Run onboarding", "#/onboarding"]],
    delegate: [["See what's assigned to you", "#/tasks"], ["Submit a task for review", "#/tasks"], ["Check what you can access", "#/profile"]]
  };
  const ARTICLES = [
    ["How the position request route works", "Requests", "HR fills in a position request. Finance checks that the money is there and the pay meets the minimum. Then the Director and the COO approve, and HR releases it for recruiting. The order is proposed until the client confirms it (Q-005). A returned request restarts at Finance when resubmitted (A-17)."],
    ["What Finance checks", "Requests", "Three checks: is the funding source real and allowed to pay salaries; does the budget code exist, belong to the department and have room for the annual cost (max salary × headcount × 1.28); and does the minimum salary meet the wage floor. Each check shows an automatic pre-check; Finance records the binding result."],
    ["Role access vs individual changes", "Access", "Everyone starts with their role's standard access. An authorized person can add or remove individual permissions, with a reason. So what you can do is your role's standard access, plus anything added, minus anything removed. Nobody can grant a permission they don't hold themselves."],
    ["Who can create which accounts", "Access", "The Superadmin creates Directors. Directors create COO, Finance, HR Manager and Delegate accounts. COO, Finance and HR Managers create Delegates. You manage only accounts you created, directly or through your team (A-10)."],
    ["What Delegates can see", "Access", "Delegates see only records assigned to them, linked to their open tasks, or interviews they're on. A task never grants access by itself; the manager may need to adjust the Delegate's permissions (A-24)."],
    ["Job offer approval", "Hiring", "Every offer needs authorization from the COO or Director before it is sent (A-20). The person who prepared an offer can't authorize it. Offers above the posted range must explain why."],
    ["Blind interview feedback", "Hiring", "Panel members see each other's feedback forms only after submitting their own (A-23). HR can send reminders for missing feedback forms."],
    ["Onboarding: first week, 13 weeks, 30/60/90", "Onboarding", "Each new hire gets a first-week checklist, a 13-week plan in four phases and three reviews. Reviews open two weeks before they are due. 'HR Manager onboarding' is read as new-hire onboarding (A-21, Q-011)."],
    ["Status labels: proposed, pending, unknown", "Prototype", "Implemented = works in this prototype. Proposed = designed, awaiting client approval. Pending = waiting on a client decision or input. Unknown = information not yet available (for example the Paycom account). Not live = exists but not turned on (Time and Attendance)."],
    ["What this prototype doesn't do", "Prototype", "No real backend, sign-in, email, calendar invites, job-board publishing or Paycom connection. Everything is stored in this browser and can be reset from the top bar."]];
  const GLOSSARY = [["PAF", "Position Authorization Form: the request to create or refill a position."], ["Wage floor", "Minimum annual salary the organization will pay; sample value $50,440 (A-18)."], ["Fringe rate", "Benefits and payroll costs on top of salary; 28% sample (A-16)."], ["Delegate", "Someone acting on a manager's behalf with limited, assigned access."], ["Template", "The default permission set for a role."], ["Override", "A permission added or removed for one person only."], ["Job offer approval", "Approval to make a specific offer to a specific candidate."]];
  R.add("/help", { render(p, q, me) {
    return { title: "Help", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Help"]], title: "Help", sub: "Start with the steps for your job below. You can also search for a topic." })}
      <div class="card mb-4"><div class="card-body"><div class="search" style="max-width:none">${icon("search")}<input class="input" id="h-q" aria-label="Search help" placeholder="Type a topic, for example 'approve' or 'assistant'" value="${esc(q.q || "")}"></div></div></div>
      <div class="grid g-main-side">
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Start here: what a ${ROLES[me.role].name} usually does</div></div><ul class="list">${(GUIDES[me.role] || []).map((g, i) => `<li class="list-item clickable" onclick="location.hash='${g[1]}'"><span class="step-num">${i + 1}</span><span class="grow">${g[0]}</span>${icon("chevronRight")}</li>`).join("")}</ul></div>
          <div class="card"><div class="card-head"><div class="card-title">Help topics</div><span class="help" id="h-n"></span></div><ul class="list" id="h-list"></ul></div>
          ${UI.more("Word list (what the terms mean)", `<div class="card-body"><dl class="dl" style="grid-template-columns:150px 1fr">${GLOSSARY.map(g => `<dt>${g[0]}</dt><dd>${g[1]}</dd>`).join("")}</dl></div>`)}
        </div>
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Get help</div></div><div class="card-body stack-sm" style="font-size:var(--fs-13)">
            <div class="row">${icon("user")}<span class="grow">Questions about your access: ${me.createdBy ? esc(F.name(S.user(me.createdBy))) : "your administrator"}</span></div>
            <div class="row">${icon("mail")}<span class="grow">Support channel</span>${UI.modStatus("unknown")}</div>
            <div class="row">${icon("file")}<span class="grow">Training Studio (practice site)</span>${UI.modStatus("proposed")}</div></div></div>
        </div></div>`,
      mount(root) {
        const list = root.querySelector("#h-list");
        const draw = () => { const ql = root.querySelector("#h-q").value.trim().toLowerCase();
          const l = ARTICLES.filter(a => !ql || (a[0] + " " + a[1] + " " + a[2]).toLowerCase().includes(ql));
          root.querySelector("#h-n").textContent = l.length + " of " + ARTICLES.length;
          list.innerHTML = l.length ? l.map(a => `<li class="list-item clickable" data-a="${ARTICLES.indexOf(a)}">${icon("file")}<div class="grow"><b style="font-size:var(--fs-13)">${esc(a[0])}</b></div>${icon("chevronRight")}</li>`).join("") : `<li>${UI.empty("search", "No articles match", "Try another word, or check the glossary.")}</li>`;
          list.querySelectorAll("[data-a]").forEach(li => li.onclick = () => { const a = ARTICLES[+li.dataset.a]; UI.drawer({ title: a[0], body: `<span class="tag">${a[1]}</span><p style="font-size:var(--fs-14);line-height:1.6">${esc(a[2])}</p>`, foot: `<span class="help">Was this helpful? Sending feedback is not part of this prototype.</span>` }); });
        };
        root.querySelector("#h-q").oninput = draw; draw();
      } };
  } });

  /* respect muted categories in the bell (required items always shown) */
  window.HR.notifVisible = (me, n) => { const c = catOf(n); if (c[0] === "other") return true; const pr = prefs(me); return pr.notify[c[0]].inapp || /needed|waiting|returned|Ready/i.test(n.title + n.body) && c[4]; };
})();
