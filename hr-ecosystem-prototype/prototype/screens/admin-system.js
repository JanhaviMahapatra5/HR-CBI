/* =========================================================================
   PHASE 2 — Superadmin workspace (platform screens)
   SCR-010 Dashboard · SCR-014 Role management · SCR-015 Template editor
   SCR-017 Audit logs · SCR-018 Organization · SCR-019 System overview
   ========================================================================= */
(function () {
  const { S, P, F, UI, R, ROLES, SEED, icon, esc } = window.HR;
  const M = window.HR_SCREENS.matrix;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const NUM = { delegateExpiryDays: [7, 365, 1, "days"], fringeRate: [0, 1, 0.01, "fraction of salary"], wageFloor: [0, 500000, 10, "USD per year"] };
  const evLabel = (e) => cap(e.event.split(".").slice(1).join(" ").replace(/_/g, " ").replace(/-/g, " "));
  const evCat = (e) => /\.auth\./.test(e.event) ? "auth" : /permission|role_template|config/.test(e.event) ? "access" : /hr-core\.user/.test(e.event) ? "user" : "workflow";
  const evTone = (e) => /revoked|suspended|deactivated|returned|rejected/.test(e.event) ? "warn" : /granted|created|invited|activated|verified|approved/.test(e.event) ? "ok" : /updated|override|template/.test(e.event) ? "info" : "";
  const evIcon = (e) => ({ auth: "lock", access: "key", user: "user", workflow: "file" })[evCat(e)];
  const targetLabel = (t) => { if (!t) return "—"; if (t.startsWith("u-")) { const u = S.user(t); return u ? F.name(u) : t; } if (t.startsWith("role:")) return ROLES[t.slice(5)].name + " template"; return t; };
  const targetLink = (t) => t && t.startsWith("u-") && S.user(t) ? `<a href="#/users/${t}">${esc(targetLabel(t))}</a>` : t && t.startsWith("role:") ? `<a href="#/roles/${t.slice(5)}">${esc(targetLabel(t))}</a>` : esc(targetLabel(t));
  const actorHtml = (e) => { const a = S.user(e.actor); return `${esc(F.name(a))}${e.onBehalfOf ? `<div class="help">on behalf of ${esc(F.name(S.user(e.onBehalfOf)))}</div>` : ""}`; };
  const feedItem = (e) => `<li class="list-item"><span class="feed-icon ${evTone(e)}">${icon(evIcon(e), "icon-sm")}</span><div class="grow"><div><b>${esc(F.name(S.user(e.actor)))}</b> · ${esc(evLabel(e))} · ${targetLink(e.target)}</div><div class="secondary">${esc(e.detail)}</div></div><span class="time">${F.rel(e.at)}</span></li>`;

  /* ================= SCR-010 Superadmin dashboard ================= */
  window.HR_SCREENS.saDashboard = function (me) {
    const us = S.state.users;
    const live = us.filter(u => u.status !== "deactivated");
    const c = (s) => us.filter(u => u.status === s).length;
    const roleCounts = SEED.ROLE_ORDER.map(r => [r, live.filter(u => u.role === r).length]);
    const maxRole = Math.max.apply(null, roleCounts.map(x => x[1]));
    const access = S.state.audit.filter(e => /hr-core\.(user|permission|role_template|config)/.test(e.event)).slice(0, 6);
    const subs = []; SEED.MODULES.forEach(m => m.subs.forEach(s => subs.push(s[2])));
    const sc = ["implemented", "proposed", "pending", "unknown", "notlive"].map(k => [k, subs.filter(s => s === k).length]);
    const scColor = { implemented: "var(--success)", proposed: "var(--proposed)", pending: "var(--warning)", unknown: "var(--slate-400)", notlive: "var(--danger)" };
    const soon = (iso, days) => iso && (new Date(iso) - new Date(S.now())) / 864e5 <= days && new Date(iso) >= new Date(S.now());
    const attention = [];
    us.filter(u => u.status === "invited" && soon(u.invite.expiresAt, 7)).forEach(u => attention.push(["mail", "warn", `Invitation for ${F.name(u)} expires ${F.date(u.invite.expiresAt)}`, "#/users/" + u.id]));
    us.filter(u => u.delegation && u.status === "active" && soon(u.delegation.expiresAt, 60)).forEach(u => attention.push(["clock", "info", `Delegate access for ${F.name(u)} ends ${F.date(u.delegation.expiresAt)}`, "#/users/" + u.id]));
    us.filter(u => u.status === "suspended").forEach(u => attention.push(["pause", "warn", `${F.name(u)} is suspended`, "#/users/" + u.id]));
    attention.push(["help", "", `${SEED.QUESTIONS.length} open client decisions affect access and routing`, "#/org?tab=settings"]);
    const withOv = us.filter(u => Object.keys(u.overrides || {}).length && u.status !== "deactivated").length;

    const todo = attention.map(a => ({ tone: a[1], icon: a[0], title: esc(a[2]), href: a[3], cta: a[3].includes("org") ? "See decisions" : "Open", primary: a[1] === "warn" }));
    return { title: "Dashboard", html: `
      ${UI.pageHeader({ title: `${window.HR.greet()}, ${esc(me.first)}`, sub: "You look after user accounts and access for the whole organization.",
        actions: `<a class="btn btn-primary" href="#/users/new?role=director">${icon("userPlus")}Create a Director account</a>` })}
      <div class="stack">
        ${UI.todos(todo)}
        ${UI.stats([
          { label: "Active accounts", value: c("active"), meta: us.filter(u => u.lastActive && (new Date(S.now()) - new Date(u.lastActive)) < 864e5).length + " signed in today", href: "#/users", icon: "check" },
          { label: "Invitations not yet accepted", value: c("invited"), meta: "Waiting for the person to sign in", href: "#/users", icon: "mail" },
          { label: "People with individual changes", value: withOv, meta: "Access differs from their role", href: "#/users", icon: "key" }])}
        <div class="row wrap"><a class="btn" href="#/users">${icon("users")}See all users</a><a class="btn" href="#/roles">${icon("shield")}Roles and access</a><a class="btn" href="#/audit">${icon("activity")}Activity log</a></div>
        ${UI.more("More information", `
          <div class="card"><div class="card-head"><div class="card-title">Recent changes to access</div><a class="btn btn-sm btn-ghost" href="#/audit">See the activity log</a></div><ul class="list">${access.slice(0, 5).map(feedItem).join("")}</ul></div>
          <div class="card"><div class="card-head"><div class="card-title">How many people have each role</div><span class="help">${live.length} people in total</span></div><div class="card-body">
            ${roleCounts.map(([r, n]) => `<div class="bar-row"><span>${UI.roleChip(r)}</span><div class="bar-track"><div class="bar-fill" style="width:${maxRole ? n / maxRole * 100 : 0}%;background:${ROLES[r].color}"></div></div><span class="num" style="text-align:right">${n}</span></div>`).join("")}
            <p class="help mt-3">Who creates whom: Superadmin → Director → COO, Finance and HR Manager → Delegates. <a href="#/org">See the full structure</a></p></div></div>
          <div class="card"><div class="card-head"><div class="card-title">What each role can do by default</div><a class="btn btn-sm btn-ghost" href="#/roles">Open roles and access</a></div>
            <table class="table"><thead><tr><th>Role</th><th>People</th><th>Permissions</th></tr></thead><tbody>${SEED.ROLE_ORDER.map(r => `<tr class="clickable" onclick="location.hash='#/roles/${r}'"><td>${UI.roleChip(r)}</td><td class="num">${P.usersOnTemplate(r).length}</td><td class="num">${P.template(r).size} of ${SEED.ALL.length}</td></tr>`).join("")}</tbody></table></div>
          <div class="card"><div class="card-head"><div class="card-title">Which parts of the system are ready</div><a class="btn btn-sm btn-ghost" href="#/modules">See details</a></div><div class="card-body">
            <div class="stacked mb-2">${sc.filter(x => x[1]).map(([k, n]) => `<span style="flex:${n};background:${scColor[k]}" title="${SEED.STATUS[k].label}: ${n}"></span>`).join("")}</div>
            <div class="row wrap" style="gap:16px">${sc.filter(x => x[1]).map(([k, n]) => `<span class="row" style="gap:6px"><i style="width:12px;height:12px;border-radius:3px;background:${scColor[k]};display:inline-block"></i>${SEED.STATUS[k].label}: <b class="num">${n}</b></span>`).join("")}</div></div></div>`)}
      </div>` };
  };

  /* ================= SCR-014 Role management ================= */
  R.add("/roles", { perm: "hr-core.role-template.view", render(p, q, me) {
    const tab = q.tab || "roles";
    const rows = SEED.ROLE_ORDER.map(r => {
      const meta = S.state.templateMeta[r], n = P.template(r).size, editors = P.templateEditors(r), can = P.canEditTemplate(me, r);
      return `<tr class="clickable" data-role="${r}"><td><div class="row">${UI.roleChip(r)}${r === "superadmin" ? '<span class="tag">Locked</span>' : ""}</div><div class="help" style="max-width:360px">${esc(ROLES[r].desc)}</div></td>
        <td class="num">${P.usersOnTemplate(r).length}</td>
        <td class="num">${n} of ${SEED.ALL.length}</td>
        <td>${editors.length ? editors.map(e => ROLES[e].name).join(", ") : '<span class="secondary">No one (fixed)</span>'}${r !== "superadmin" && editors.includes("director") ? " " + UI.assumption("A-06") : ""}</td>
        <td class="actions"><a class="btn ${can ? "btn-primary" : "btn-sm"}" href="#/roles/${r}">${can ? "Change" : "View"}</a></td></tr>`;
    }).join("");
    const letters = { view: "V", create: "C", edit: "E", delete: "D", approve: "A", export: "X", manage: "M" };
    const compare = `<div class="card"><div class="card-body" style="padding-bottom:8px"><div class="pm-legend"><span><b>V</b> View</span><span><b>C</b> Create</span><span><b>E</b> Edit</span><span><b>D</b> Delete</span><span><b>A</b> Approve</span><span><b>X</b> Export</span><span><b>M</b> Manage permissions</span><span><span class="tag">V</span> = included</span><span><span class="tag" style="opacity:.35;border-style:dashed">V</span> = not included</span></div></div>
      <div class="table-wrap"><table class="table dense"><thead><tr><th>Area</th>${SEED.ROLE_ORDER.map(r => `<th>${UI.roleChip(r)}</th>`).join("")}</tr></thead><tbody>
      ${SEED.CATALOG.map(c => `<tr><td><div style="font-weight:500">${esc(c.name)}</div></td>${SEED.ROLE_ORDER.map(r => { const t = P.template(r); return `<td><div class="row" style="gap:3px">${c.actions.map(a => `<span class="tag" title="${esc(P.label(c.key + "." + a))}" style="${t.has(c.key + "." + a) ? `border-color:${ROLES[r].color};color:${ROLES[r].color}` : "opacity:.3;border-style:dashed"}">${letters[a]}</span>`).join("")}</div></td>`; }).join("")}</tr>`).join("")}
      </tbody></table></div><div class="table-foot"><span>These standard packages are proposed until the client signs them off.</span></div></div>`;
    return { title: "Roles and access", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Roles and access"]], title: "Roles and access", sub: "Each role has a standard set of permissions. New people get their role's set. To change one person only, go to Users." })}
      ${UI.more("How access works (3 points)", `<ol class="card-body" style="margin:0;padding-left:var(--sp-8);line-height:1.8"><li>Each role has a <b>standard set</b> of permissions.</li><li>The Superadmin can change any role's set; the Director can change the roles they create ${UI.assumption("A-06")}. A change applies to everyone with that role.</li><li>You can <b>add or remove</b> a permission for one person from <a href="#/users">Users</a>. That stays even if the role's set changes.</li></ol>`)}
      <div class="mb-4"></div>
      <div class="tabs"><a class="tab ${tab === "roles" ? "active" : ""}" href="#/roles">Roles</a><a class="tab ${tab === "compare" ? "active" : ""}" href="#/roles?tab=compare">Compare roles side by side</a><a class="tab ${tab === "creation" ? "active" : ""}" href="#/roles?tab=creation">Who can create which accounts</a></div>
      ${tab === "roles" ? `<div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Role</th><th>People</th><th>Permissions</th><th>Who can change it</th><th></th></tr></thead><tbody id="roles-body">${rows}</tbody></table></div></div>` : ""}
      ${tab === "compare" ? compare : ""}
      ${tab === "creation" ? `<div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>This role</th><th></th><th>can create</th><th>Status</th></tr></thead><tbody>
        ${SEED.CREATION.map(c => `<tr><td>${UI.roleChip(c.from)}</td><td class="muted">${icon("arrowRight")}</td><td>${UI.roleChip(c.to)}</td><td>${c.status === "confirmed" ? '<span class="badge badge-success">Confirmed</span>' : '<span class="badge badge-proposed">Proposed</span>'}</td></tr>`).join("")}
        </tbody></table></div><div class="table-foot"><span>Who can create an account is separate from who reports to whom (Q-006). Change this in <a href="#/org?tab=settings">Organization › Items to confirm</a>.</span></div></div>` : ""}`,
      mount(root) { const b = root.querySelector("#roles-body"); if (b) b.addEventListener("click", e => { if (e.target.closest("a")) return; const tr = e.target.closest("tr[data-role]"); if (tr) R.go("#/roles/" + tr.dataset.role); }); } };
  } });

  /* ================= SCR-015 Role permission template editor ================= */
  let te = null;
  R.add("/roles/:role", { perm: "hr-core.role-template.view", guard: (me, p) => ROLES[p.role] ? false : "Unknown role.", render(p, q, me) {
    if (!te || te.role !== p.role) te = { role: p.role, work: P.template(p.role), editing: false };
    return { title: ROLES[p.role].name + " template", html: `<div id="te"></div>`, mount(root) { drawTe(root.querySelector("#te"), me); } };
  } });

  function drawTe(el, me) {
    const role = te.role, orig = P.template(role), d = M.diff(orig, te.work), can = P.canEditTemplate(me, role);
    const users = P.usersOnTemplate(role), meta = S.state.templateMeta[role];
    const history = S.state.audit.filter(e => e.target === "role:" + role).slice(0, 5);
    const changedKeys = d.add.concat(d.del);
    const keep = users.filter(u => changedKeys.some(k => (u.overrides || {})[k])).length;
    const editorNames = P.templateEditors(role).map(r => ROLES[r].name).join(" or ");
    el.innerHTML = `${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Roles and access", "#/roles"], [ROLES[role].name]],
      title: `${ROLES[role].name} role template`, sub: esc(ROLES[role].desc) + " · Status: " + '<span class="badge badge-proposed">Proposed</span>',
      actions: can ? (te.editing ? `<button class="btn btn-ghost" id="te-cancel">Cancel</button><button class="btn btn-primary" id="te-review" ${d.count ? "" : "disabled"}>Review ${d.count || ""} change${d.count === 1 ? "" : "s"}</button>` : `<button class="btn btn-primary" id="te-edit">${icon("edit")}Edit role access</button>`) : "" })}
      ${role === "superadmin" ? `<div class="banner banner-info mb-4">${icon("lock")}<div><span class="banner-title">This role's access is fixed.</span> Superadmin holds every permission so the platform can always be recovered. Whether Superadmin should also see business data is open (Q-001).</div></div>`
        : !can ? `<div class="banner banner-warning mb-4">${icon("eye")}<div><span class="banner-title">Read only.</span> This role's standard access can be changed by ${editorNames || "the platform"}.</div></div>`
        : te.editing ? `<div class="banner banner-info mb-4">${icon("edit")}<div class="grow"><span class="banner-title">Editing.</span> Click cells to add or remove defaults. Changes apply to ${F.plural(users.length, ROLES[role].name + " user")} when saved. ${me.role !== "superadmin" ? "Striped cells exceed your own authority." : ""}</div></div>` : ""}
      <div class="grid g-main-side">
        <div class="card"><div class="card-head"><div class="card-title">Default permissions <span class="muted" style="font-weight:400">· ${te.work.size} of ${SEED.ALL.length}</span></div></div>
          <div class="card-body" style="padding-bottom:8px"><div class="pm-legend">
            <span><span class="pm-swatch pm-cell on readonly" style="width:18px;height:18px">${icon("check")}</span>Included</span><span><span class="pm-swatch"></span>Not included</span>
            <span><span class="pm-swatch pm-cell locked readonly" style="width:18px;height:18px">${icon("lock")}</span>Not grantable by you</span><span><span class="pm-swatch" style="box-shadow:0 0 0 2px var(--primary)"></span>Unsaved change</span></div></div>
          <div id="te-matrix">${M.table(k => {
            const on = te.work.has(k), locked = te.editing && !P.grantable(me, k);
            return M.cell(k, locked ? (on ? "lockedOn" : "lockedOff") : on ? "on" : "off", { readonly: !te.editing, changed: orig.has(k) !== on, title: locked ? "Exceeds your authority" : on ? "Included in the role" : "Not included" });
          })}</div></div>
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Who this affects</div><span class="num muted">${users.length}</span></div>
            ${users.length ? `<ul class="list">${users.slice(0, 6).map(u => `<li class="list-item"><div class="grow">${UI.person(u, Object.keys(u.overrides || {}).length ? F.plural(Object.keys(u.overrides).length, "individual adjustment") : "Role only")}</div></li>`).join("")}</ul>` : `<div class="card-body muted" style="font-size:var(--fs-13)">No users on this role yet.</div>`}
            <div class="card-foot help">Changes made for one person stay in place, so these people keep them.</div></div>
          <div class="card"><div class="card-head"><div class="card-title">Change history</div></div>
            ${history.length ? `<ul class="list">${history.map(e => `<li class="list-item"><div class="grow"><div>${esc(e.detail)}</div>${e.reason ? `<div class="help">${esc(e.reason)}</div>` : ""}<div class="help">${esc(F.name(S.user(e.actor)))} · ${F.dateTime(e.at)}</div></div></li>`).join("")}</ul>` : `<div class="card-body muted" style="font-size:var(--fs-13)">Created ${F.date(meta.updatedAt)} by ${esc(F.name(S.user(meta.updatedBy)))}. No edits since.</div>`}</div>
        </div></div>`;
    const $ = (s) => el.querySelector(s);
    if ($("#te-edit")) $("#te-edit").onclick = () => { te.editing = true; drawTe(el, me); };
    if ($("#te-cancel")) $("#te-cancel").onclick = () => { te = { role, work: P.template(role), editing: false }; drawTe(el, me); };
    $("#te-matrix").addEventListener("click", (e) => {
      const c = e.target.closest(".pm-cell[data-key]"); if (!c || !te.editing) return;
      const k = c.dataset.key;
      if (!P.grantable(me, k)) { UI.toast("Not grantable", "You can't add a permission you don't hold yourself.", "info"); return; }
      if (te.work.has(k)) te.work.delete(k); else te.work.add(k);
      drawTe(el, me);
    });
    if ($("#te-review")) $("#te-review").onclick = async () => {
      const r = await UI.modal({ title: "Review your changes", sub: `${ROLES[role].name} template · ${orig.size} → ${te.work.size} default permissions`, size: "lg",
        body: `${M.diffList(d)}
          <div class="banner banner-info mt-4">${icon("users")}<div><b>${F.plural(users.length, "user")}</b> on this role will be updated${keep ? `; <b>${keep}</b> have an individual adjustment on a changed permission and keep it` : ""}. New ${ROLES[role].name} accounts will get the new standard access.</div></div>
          <div class="field mt-4"><label for="te-reason">Reason${S.state.config.reasonRequired ? '<span class="req">*</span>' : ""}</label><textarea class="textarea" id="te-reason" placeholder="e.g. Finance team now exports verification reports for the board"></textarea><div class="error-text" id="te-err" hidden>${icon("alert", "icon-sm")}A reason is required.</div></div>`,
        actions: [{ label: "Keep editing", value: null }, { label: "Save changes", cls: "btn-primary",
          validate: (m) => { const ok = !S.state.config.reasonRequired || !!m.querySelector("#te-reason").value.trim(); m.querySelector("#te-err").hidden = ok; return ok; },
          value: (m) => m.querySelector("#te-reason").value.trim() || "—" }] });
      if (r === null) return;
      S.state.templates[role] = [...te.work];
      S.state.templateMeta[role] = { updatedAt: S.now(), updatedBy: me.id };
      const parts = []; if (d.add.length) parts.push("Added " + d.add.map(k => P.label(k)).join(", ")); if (d.del.length) parts.push("Removed " + d.del.map(k => P.label(k)).join(", "));
      S.log("hr-core.role_template.updated", "role:" + role, parts.join(". ") + ".", { reason: r, before: { count: orig.size }, after: { count: te.work.size }, keys: changedKeys });
      users.forEach(u => S.notify(u.id, "Your role's access changed", "The " + ROLES[role].name + " standard access was changed by " + F.name(me) + ".", "#/access-history"));
      if (me.role !== "superadmin") S.notify("u-001", "Role access updated", F.name(me) + " changed the " + ROLES[role].name + " template (" + F.plural(d.count, "change") + ").", "#/roles/" + role);
      S.save(); te = { role, work: P.template(role), editing: false };
      UI.toast("Role access saved", F.plural(d.count, "change") + " applied to " + F.plural(users.length, "user") + ".");
      drawTe(el, me);
    };
  }

  /* ================= SCR-017 Audit logs ================= */
  let au = { q: "", cat: "", actor: "", range: "all", page: 0 };
  R.add("/audit", { perm: "hr-core.audit-log.view", render(p, q, me) {
    const actors = [...new Set(S.state.audit.map(e => e.actor))].map(id => S.user(id)).filter(Boolean);
    return { title: "Activity log", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Activity log"]], title: "Activity log", sub: "Permanent record of who did what and when. Entries can't be edited or deleted.",
        actions: P.can("hr-core.audit-log.export") ? `<button class="btn" id="au-export">${icon("download")}Export CSV</button>` : "" })}
      <div class="card">
        <div class="toolbar">
          <div class="search">${icon("search")}<label class="sr-only" for="au-q">Search</label><input class="input" id="au-q" placeholder="Search event, target, detail or ID" value="${esc(au.q)}"></div>
          <select class="select" id="au-cat" aria-label="Category"><option value="">All categories</option><option value="user">Accounts</option><option value="access">Permissions and roles</option><option value="auth">Sign-in</option><option value="workflow">Requests and hiring</option></select>
          <select class="select" id="au-actor" aria-label="Actor"><option value="">Anyone</option>${actors.map(a => `<option value="${a.id}">${esc(F.name(a))}</option>`).join("")}</select>
          <div class="segmented" role="group" aria-label="Date range">${[["1", "24 h"], ["7", "7 days"], ["30", "30 days"], ["all", "All"]].map(r => `<button data-range="${r[0]}" class="${au.range === r[0] ? "active" : ""}">${r[1]}</button>`).join("")}</div>
          <span style="flex:1"></span><span class="help" id="au-count"></span>
        </div>
        <div class="table-wrap"><table class="table"><thead><tr><th>Time</th><th>Actor</th><th>Event</th><th>Target</th><th>Detail</th><th>ID</th></tr></thead><tbody id="au-body"></tbody></table></div>
        <div class="table-foot"><span id="au-page"></span><div class="row"><button class="btn btn-sm" id="au-prev">${icon("chevronLeft", "icon-sm")}Previous</button><button class="btn btn-sm" id="au-next">Next${icon("chevronRight", "icon-sm")}</button></div></div>
      </div>`,
      mount(root) {
        const $ = (s) => root.querySelector(s);
        $("#au-cat").value = au.cat; $("#au-actor").value = au.actor;
        const PAGE = 12;
        let rows = [];
        const draw = () => {
          const ql = au.q.toLowerCase(), now = new Date(S.now());
          rows = S.state.audit.filter(e => (!au.cat || evCat(e) === au.cat) && (!au.actor || e.actor === au.actor)
            && (au.range === "all" || (now - new Date(e.at)) / 864e5 <= +au.range)
            && (!ql || [e.id, e.event, e.detail, targetLabel(e.target), e.target, F.name(S.user(e.actor))].join(" ").toLowerCase().includes(ql)));
          const pages = Math.max(1, Math.ceil(rows.length / PAGE)); au.page = Math.min(au.page, pages - 1);
          const slice = rows.slice(au.page * PAGE, au.page * PAGE + PAGE);
          $("#au-count").textContent = rows.length + " events";
          $("#au-page").textContent = rows.length ? `Showing ${au.page * PAGE + 1}–${au.page * PAGE + slice.length} of ${rows.length}` : "";
          $("#au-prev").disabled = au.page === 0; $("#au-next").disabled = au.page >= pages - 1;
          $("#au-body").innerHTML = slice.length ? slice.map(e => `<tr class="clickable" data-id="${e.id}"><td class="num" style="white-space:nowrap">${F.dateTime(e.at)}</td><td>${actorHtml(e)}</td>
            <td><div class="row" style="gap:6px"><span class="feed-icon ${evTone(e)}" style="width:22px;height:22px">${icon(evIcon(e), "icon-sm")}</span>${esc(evLabel(e))}</div></td>
            <td>${targetLink(e.target)}</td><td class="secondary" style="max-width:340px">${esc(e.detail)}${e.reason ? `<div class="help">Reason: ${esc(e.reason)}</div>` : ""}</td><td class="mono">${e.id}</td></tr>`).join("")
            : `<tr><td colspan="6">${UI.empty("search", "No events match", "Change the filters or date range.", `<button class="btn btn-sm" id="au-clear">Clear filters</button>`)}</td></tr>`;
          const c = $("#au-clear"); if (c) c.onclick = () => { au = { q: "", cat: "", actor: "", range: "all", page: 0 }; window.HR.render(); };
        };
        $("#au-q").oninput = (e) => { au.q = e.target.value; au.page = 0; draw(); };
        $("#au-cat").onchange = (e) => { au.cat = e.target.value; au.page = 0; draw(); };
        $("#au-actor").onchange = (e) => { au.actor = e.target.value; au.page = 0; draw(); };
        root.querySelectorAll("[data-range]").forEach(b => b.onclick = () => { au.range = b.dataset.range; au.page = 0; root.querySelectorAll("[data-range]").forEach(x => x.classList.toggle("active", x === b)); draw(); });
        $("#au-prev").onclick = () => { au.page--; draw(); };
        $("#au-next").onclick = () => { au.page++; draw(); };
        $("#au-body").addEventListener("click", (e) => {
          if (e.target.closest("a")) return;
          const tr = e.target.closest("tr[data-id]"); if (!tr) return;
          const ev = S.state.audit.find(x => x.id === tr.dataset.id);
          const kv = (o) => o ? Object.entries(o).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`).join("<br>") : "—";
          UI.drawer({ title: "Event " + ev.id, body: `
            <div class="row mb-4"><span class="feed-icon ${evTone(ev)}">${icon(evIcon(ev), "icon-sm")}</span><div><div style="font-weight:600">${esc(evLabel(ev))}</div><div class="help">Technical name: <span class="tech">${ev.event}</span></div></div></div>
            <dl class="dl" style="grid-template-columns:120px 1fr">
              <dt>When</dt><dd>${F.dateTime(ev.at)}</dd><dt>Actor</dt><dd>${actorHtml(ev)}</dd><dt>Role</dt><dd>${S.user(ev.actor) ? ROLES[S.user(ev.actor).role].name : "System"}</dd>
              <dt>Target</dt><dd>${targetLink(ev.target)}</dd><dt>Module</dt><dd>${esc(ev.module)}</dd><dt>Detail</dt><dd>${esc(ev.detail)}</dd>
              <dt>Reason</dt><dd>${esc(ev.reason || "—")}</dd><dt>Before</dt><dd class="mono">${kv(ev.before)}</dd><dt>After</dt><dd class="mono">${kv(ev.after)}</dd>
              <dt>Source IP</dt><dd class="mono">${esc(ev.ip)}</dd></dl>
            <div class="banner banner-info mt-6">${icon("lock")}<div>Audit entries are append-only. Retention period is to be confirmed (HR-CORE-AUDIT).</div></div>` });
        });
        const ex = $("#au-export");
        if (ex) ex.onclick = () => {
          UI.downloadCsv("audit-trail.csv", [["ID", "Time", "Actor", "On behalf of", "Event", "Target", "Detail", "Reason"]].concat(rows.map(e => [e.id, e.at, F.name(S.user(e.actor)), e.onBehalfOf ? F.name(S.user(e.onBehalfOf)) : "", e.event, targetLabel(e.target), e.detail, e.reason || ""])));
          S.log("hr-core.audit_log.exported", "audit", "Exported " + rows.length + " audit events (CSV)."); S.save(); draw();
          UI.toast("Export ready", rows.length + " events saved as CSV. The export itself was logged.");
        };
        draw();
      } };
  } });

  /* ================= SCR-018 Organization and departments ================= */
  R.add("/org", { perm: "hr-core.department.view", render(p, q, me) {
    const tab = q.tab || "hierarchy";
    const us = S.state.users.filter(u => u.status !== "deactivated");
    const nodeUsers = (list) => list.length ? list.map(u => `<div class="row" style="gap:6px;margin-top:4px">${UI.avatar(u, "sm")}<a href="#/users/${u.id}" style="font-size:var(--fs-12);color:var(--text)">${esc(F.name(u))}</a>${u.status !== "active" ? `<span class="help">(${u.status})</span>` : ""}</div>`).join("") : `<div class="help mt-2">No accounts yet</div>`;
    const node = (role, list, opts) => `<div class="tree-node ${opts && opts.proposed ? "proposed" : ""}" style="${opts && opts.wide ? "max-width:none;min-width:220px" : ""}"><div class="tn-role" style="color:${ROLES[role].color}">${ROLES[role].name}</div><div class="tn-meta">${opts && opts.meta || F.plural(list.length, "account")}</div>${nodeUsers(list)}</div>`;
    const link = (label, dashed) => `<div class="tree-link" style="flex-direction:column;align-items:center"><div class="line ${dashed ? "dashed" : ""}"></div><span>${label}</span><div class="line ${dashed ? "dashed" : ""}"></div></div>`;
    const of = (role) => us.filter(u => u.role === role);
    const delegatesBy = (ids) => us.filter(u => u.role === "delegate" && ids.includes(u.createdBy));
    const col = (role) => { const owners = of(role); return `<div style="display:flex;flex-direction:column;align-items:center">${node(role, owners, { proposed: true })}${link("may create Delegates · A-02", true)}${node("delegate", delegatesBy(owners.map(o => o.id)), { proposed: true })}</div>`; };
    const hierarchy = `<div class="card"><div class="card-head"><div class="card-title">Account creation hierarchy</div>
        <div class="pm-legend"><span><span style="width:24px;height:2px;background:var(--border-strong);display:inline-block"></span>Confirmed</span><span><span style="width:24px;height:2px;background:repeating-linear-gradient(90deg,var(--proposed) 0 4px,transparent 4px 8px);display:inline-block"></span>Proposed — pending confirmation</span></div></div>
      <div class="tree">
        <div class="tree-level">${node("superadmin", of("superadmin"), { meta: "Platform owner" })}</div>
        ${link("creates · confirmed (RBAC-C1)", false)}
        <div class="tree-level">${node("director", of("director"), { meta: "Organization owner", wide: true })}</div>
        ${link("creates authorized subordinates · roles proposed (Q-002)", true)}
        <div class="tree-level" style="align-items:flex-start;gap:24px">${col("coo")}${col("finance")}${col("hr")}
          <div style="display:flex;flex-direction:column;align-items:center">${node("delegate", delegatesBy(of("director").map(d => d.id)), { proposed: true, meta: "Created by Director" })}</div></div>
      </div>
      <div class="card-foot row wrap" style="gap:8px">${icon("info", "icon-sm")}<span class="secondary">This shows <b>who creates whom</b>, not reporting lines. Reporting lines between COO, Finance and HR Manager are unconfirmed (Q-006).</span></div></div>`;
    const deptRows = S.state.departments.map(d => { const head = d.head ? S.user(d.head) : null; const n = us.filter(u => u.dept === d.id).length;
      return `<tr class="clickable" data-dept="${d.id}"><td class="mono">${d.code}</td><td style="font-weight:500">${esc(d.name)}</td><td>${head ? UI.person(head, head.title) : '<span class="badge badge-warning">No head assigned</span>'}</td><td class="mono">${d.costCenter}</td><td>${esc(d.location)}</td><td class="num">${n}</td><td>${UI.userStatus(d.status)}</td></tr>`; }).join("");
    const depts = `<div class="card"><div class="card-head"><div class="card-title">Departments <span class="muted" style="font-weight:400">· ${S.state.departments.length}</span></div>${P.can("hr-core.department.create") ? `<button class="btn btn-sm btn-primary" id="add-dept">${icon("plus", "icon-sm")}Add department</button>` : ""}</div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Code</th><th>Department</th><th>Head</th><th>Cost centre</th><th>Location</th><th>Users</th><th>Status</th></tr></thead><tbody id="dept-body">${deptRows}</tbody></table></div>
      <div class="table-foot"><span>Whether access is scoped by department, location or cost centre is open (Q-010).</span></div></div>`;
    const isSA = me.role === "superadmin";
    const cfg = S.state.config;
    const control = (a) => {
      if (a.setting === null) return '<span class="muted">Fixed in prototype</span>';
      const v = cfg[a.setting];
      if (typeof v === "boolean") return `<label class="switch"><input type="checkbox" data-cfg="${a.setting}" ${v ? "checked" : ""} ${isSA ? "" : "disabled"}><span>${v ? "On" : "Off"}</span></label>`;
      if (typeof v === "number") { const m = NUM[a.setting]; return `<div class="row"><input class="input input-sm" type="number" min="${m[0]}" max="${m[1]}" step="${m[2]}" style="width:110px" data-cfg="${a.setting}" value="${v}" ${isSA ? "" : "disabled"}><span class="help">${m[3]}</span></div>`; }
      if (Array.isArray(v)) return `<div class="row wrap" style="gap:4px"><span class="tag">HR submits</span>${v.map((r, i) => `${icon("chevronRight", "icon-sm")}<span class="tag" style="border-style:dashed">${ROLES[r].name}${i === v.length - 1 ? " (release)" : ""}</span>`).join("")}</div>`;
      return esc(String(v));
    };
    const settings = `<div class="banner banner-proposed mb-4">${icon("flag")}<div class="grow"><span class="banner-title">Design assumptions are configurable.</span> These keep the prototype working while the client decides. ${isSA ? "Changing a switch updates the prototype immediately and is audited." : "Only Superadmin can change them."}</div></div>
      <div class="card mb-4"><div class="card-head"><div class="card-title">Assumptions and settings</div></div><div class="table-wrap"><table class="table"><thead><tr><th>ID</th><th>Assumption</th><th>Setting</th><th>Decision needed</th></tr></thead><tbody>
        ${SEED.ASSUMPTIONS.map(a => `<tr><td>${UI.assumption(a.id, a.text)}</td><td style="max-width:420px">${esc(a.text)}</td><td>${control(a)}</td><td class="mono">${a.q || "—"}</td></tr>`).join("")}</tbody></table></div></div>
      <div class="card"><div class="card-head"><div class="card-title">Open client decisions</div><span class="tag">${SEED.QUESTIONS.length}</span></div><div class="table-wrap"><table class="table"><thead><tr><th>ID</th><th>Area</th><th>Question</th><th>Why it matters</th></tr></thead><tbody>
        ${SEED.QUESTIONS.map(x => `<tr><td class="mono">${x.id}</td><td class="mono">${x.module}</td><td style="max-width:380px">${esc(x.q)}</td><td class="secondary">${esc(x.why)}</td></tr>`).join("")}</tbody></table></div></div>`;
    return { title: "Organization", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Organization"]], title: "Organization", sub: "Harborview Services (sample) · " + S.state.departments.length + " departments · " + us.length + " active or pending accounts" })}
      <div class="tabs"><a class="tab ${tab === "hierarchy" ? "active" : ""}" href="#/org">Creation hierarchy</a><a class="tab ${tab === "departments" ? "active" : ""}" href="#/org?tab=departments">Departments</a><a class="tab ${tab === "settings" ? "active" : ""}" href="#/org?tab=settings">Assumptions and decisions</a></div>
      ${tab === "hierarchy" ? hierarchy : tab === "departments" ? depts : settings}`,
      mount(root) {
        root.querySelectorAll("[data-cfg]").forEach(inp => inp.onchange = () => {
          const k = inp.dataset.cfg, before = cfg[k];
          const m = NUM[k]; cfg[k] = inp.type === "checkbox" ? inp.checked : Math.max(m[0], Math.min(m[1], isNaN(+inp.value) ? before : +inp.value));
          S.log("hr-core.config.updated", "config:" + k, `Setting ${k}: ${before} → ${cfg[k]}.`, { before: { [k]: before }, after: { [k]: cfg[k] } }); S.save();
          UI.toast("Setting updated", k + " is now " + cfg[k] + ". Recorded in the activity log.");
          window.HR.render();
        });
        const body = root.querySelector("#dept-body");
        if (body) body.addEventListener("click", e => {
          const tr = e.target.closest("tr[data-dept]"); if (!tr) return;
          const d = S.dept(tr.dataset.dept), people = us.filter(u => u.dept === d.id);
          UI.drawer({ title: d.name, body: `<dl class="dl" style="grid-template-columns:110px 1fr"><dt>Code</dt><dd class="mono">${d.code}</dd><dt>Cost centre</dt><dd class="mono">${d.costCenter}</dd><dt>Location</dt><dd>${esc(d.location)}</dd><dt>Head</dt><dd>${d.head ? esc(F.name(S.user(d.head))) : "Not assigned"}</dd></dl>
            <h3 class="mt-6 mb-2" style="font-size:var(--fs-14)">People (${people.length})</h3>${people.length ? `<ul class="list" style="border:1px solid var(--border);border-radius:8px">${people.map(u => `<li class="list-item"><div class="grow">${UI.person(u, u.title)}</div>${UI.roleChip(u.role)}</li>`).join("")}</ul>` : UI.empty("users", "No people yet", "Users assigned to this department will appear here.")}` });
        });
        const add = root.querySelector("#add-dept");
        if (add) add.onclick = async () => {
          const heads = us.filter(u => u.status === "active" && u.role !== "delegate");
          const r = await UI.modal({ title: "Add department", body: `<div class="form-grid">
              <div class="field full"><label for="nd-name">Name<span class="req">*</span></label><input class="input" id="nd-name" placeholder="e.g. Community Outreach"></div>
              <div class="field"><label for="nd-code">Code<span class="req">*</span></label><input class="input" id="nd-code" maxlength="4" placeholder="e.g. OUT"></div>
              <div class="field"><label for="nd-cc">Cost centre</label><input class="input" id="nd-cc" placeholder="CC-6000"></div>
              <div class="field"><label for="nd-loc">Location</label><input class="input" id="nd-loc" placeholder="Chicago, IL"></div>
              <div class="field"><label for="nd-head">Department head</label><select class="select" id="nd-head"><option value="">Assign later</option>${heads.map(u => `<option value="${u.id}">${esc(F.name(u))}</option>`).join("")}</select></div>
            </div><div class="error-text mt-3" id="nd-err" hidden>${icon("alert", "icon-sm")}<span></span></div>`,
            actions: [{ label: "Cancel", value: null }, { label: "Add department", cls: "btn-primary",
              validate: (m) => { const n = m.querySelector("#nd-name").value.trim(), c = m.querySelector("#nd-code").value.trim().toUpperCase(); let msg = !n ? "Enter a department name." : !c ? "Enter a short code." : S.state.departments.some(d => d.code === c) ? "That code is already used." : ""; m.querySelector("#nd-err span").textContent = msg; m.querySelector("#nd-err").hidden = !msg; return !msg; },
              value: (m) => ({ name: m.querySelector("#nd-name").value.trim(), code: m.querySelector("#nd-code").value.trim().toUpperCase(), cc: m.querySelector("#nd-cc").value.trim() || "—", loc: m.querySelector("#nd-loc").value.trim() || "—", head: m.querySelector("#nd-head").value || null }) }] });
          if (!r) return;
          const id = "d-" + r.code.toLowerCase();
          S.state.departments.push({ id, code: r.code, name: r.name, head: r.head, costCenter: r.cc, location: r.loc, status: "active" });
          S.log("hr-core.department.created", id, "Created department " + r.name + " (" + r.code + ")."); S.save();
          UI.toast("Department added", r.name); window.HR.render();
        };
      } };
  } });

  /* ================= SCR-019 System overview (module register) ================= */
  R.add("/modules", { perm: "hr-core.user.view", roles: ["superadmin", "director"], render() {
    const layers = ["Hiring", "People", "Foundation"];
    const all = []; SEED.MODULES.forEach(m => m.subs.forEach(s => all.push(s[2])));
    const counts = Object.keys(SEED.STATUS).map(k => [k, all.filter(x => x === k).length]);
    return { title: "System overview", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["System overview"]], title: "System overview", sub: "The parts of the HR system and how far each one has been confirmed. Click a part to see its pieces." })}
      <div class="card mb-6"><div class="card-body row wrap" style="gap:var(--sp-8)">${counts.map(([k, n]) => `<div><div style="font-size:var(--fs-20);font-weight:600">${n}</div>${UI.modStatus(k)}</div>`).join("")}</div></div>
      ${layers.map(l => `<h2 class="section-title mt-6 mb-3">${l === "Hiring" ? "Hiring" : l === "People" ? "People and payroll" : "Shared foundation (used by every part)"}</h2>
        <div class="stack-sm">${SEED.MODULES.filter(m => m.layer === l).map(m => UI.more(`${esc(m.name)}&nbsp; ${UI.modStatus(m.status)}`,
          `<ul class="list">${m.subs.map(s => `<li class="list-item"><div class="grow">${esc(s[1])}</div>${UI.modStatus(s[2])}</li>`).join("")}</ul>`, { hint: m.subs.length + (m.subs.length === 1 ? " part" : " parts"), rawTitle: true })).join("")}</div>`).join("")}
      <div class="mt-6">${UI.more("What still needs to be confirmed with the client", `<div class="card-body"><p>What \"onboarding\" covers (Q-011), how payroll setup in Paycom works (Q-012), whether time keeping is in this system or Paycom, and the order of approvals (Q-005).</p><p class="help">Status meanings: ${Object.keys(SEED.STATUS).map(k => UI.modStatus(k) + " " + esc(SEED.STATUS[k].note)).join(" · ")}</p></div>`)}</div>` };
  } });
})();
