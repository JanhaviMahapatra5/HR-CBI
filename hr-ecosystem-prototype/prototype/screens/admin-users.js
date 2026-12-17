/* =========================================================================
   PHASE 2 — Users and permissions (shared by Superadmin, Director and managers)
   SCR-011 User management · SCR-012 Create user wizard · SCR-013 Edit user
   SCR-016 Individual permission editor · Permission matrix component
   ========================================================================= */
(function () {
  const { S, P, F, UI, R, ROLES, SEED, icon, esc } = window.HR;
  const ACT = SEED.ACTIONS;
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const DELEGATE_LOCKED = (k) => /^hr-core\.(user\.(create|manage|delete)|role-template\.)/.test(k);

  /* ================= Permission matrix component ================= */
  const M = {
    legend(extra, readonly) {
      return `<div class="pm-legend">
        <span><span class="pm-swatch" style="border-width:1.5px;background:var(--bg-surface)"></span>${readonly ? "Not given" : "Not given (click to add)"}</span>
        <span><span class="pm-swatch pm-cell on readonly" style="width:18px;height:18px">${icon("check")}</span>From the role</span>
        <span><span class="pm-swatch pm-cell grant readonly" style="width:18px;height:18px">${icon("plus")}</span>Added for this person</span>
        <span><span class="pm-swatch pm-cell revoke readonly" style="width:18px;height:18px">${icon("minus")}</span>Removed for this person</span>
        <span><span class="pm-swatch pm-cell locked readonly" style="width:18px;height:18px">${icon("lock")}</span>Locked (beyond your own access)</span>
        <span><span class="pm-swatch" style="color:var(--text-disabled)">—</span>Not applicable</span>
        ${extra || ""}</div>`;
    },
    cell(key, st, opts) {
      opts = opts || {};
      const map = { on: ["on", "check"], grant: ["grant", "plus"], revoke: ["revoke", "minus"], off: ["", null], lockedOn: ["locked", "check"], lockedOff: ["locked", "lock"] };
      const [cls, ic] = map[st] || ["", null];
      const ro = opts.readonly || st.startsWith("locked");
      return `<button type="button" class="pm-cell ${cls} ${opts.changed ? "changed" : ""} ${opts.readonly ? "readonly" : ""}" data-key="${key}" title="${esc(opts.title || P.label(key))}" aria-label="${esc(P.label(key))}: ${esc(opts.title || st)}" ${ro ? 'aria-disabled="true"' : ""}>${ic ? icon(ic) : ""}</button>`;
    },
    table(cellFn, opts) {
      opts = opts || {};
      let lastGroup = null;
      const rows = SEED.CATALOG.map(r => {
        let g = "";
        if (r.group !== lastGroup) { lastGroup = r.group; g = `<tr class="pm-group"><td colspan="${ACT.length + 1}">${r.group}</td></tr>`; }
        return g + `<tr><td><div class="res-name">${esc(r.name)}</div><div class="res-key">${r.key} · ${r.module}</div></td>${ACT.map(a => `<td>${r.actions.includes(a) ? cellFn(r.key + "." + a) : `<span class="pm-cell na" title="Not applicable">—</span>`}</td>`).join("")}</tr>`;
      }).join("");
      return `<div class="table-wrap" style="${opts.maxH ? "max-height:" + opts.maxH + ";overflow:auto" : ""}"><table class="pm"><thead><tr><th>Area</th>${ACT.map(a => `<th>${SEED.ACTION_LABEL[a].replace(" permissions", "")}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
    },
    /* state for a user-level editor: base template + working override map */
    userCellState(actor, role, overrides, key, target) {
      const inT = P.template(role).has(key);
      const o = overrides[key];
      const eff = o ? o.type === "grant" : inT;
      const lockedByDelegate = role === "delegate" && DELEGATE_LOCKED(key);
      const locked = !P.grantable(actor, key) || lockedByDelegate;
      if (locked) return { st: eff ? "lockedOn" : "lockedOff", title: lockedByDelegate ? "Delegates cannot create users or manage permissions" : (eff ? "Included · " : "") + "Exceeds your authority — you don't hold this permission" };
      if (o) return { st: o.type, title: (o.type === "grant" ? "Granted" : "Removed") + " for this person (role standard: " + (inT ? "included" : "not included") + ")" };
      return { st: inT ? "on" : "off", title: inT ? "Included by the " + ROLES[role].name + " template" : "Not included" };
    },
    toggleOverride(role, overrides, key, meta) {
      const inT = P.template(role).has(key);
      const o = overrides[key];
      const eff = o ? o.type === "grant" : inT;
      const next = !eff;
      if (next === inT) delete overrides[key];
      else overrides[key] = Object.assign({ type: next ? "grant" : "revoke" }, meta || {});
    },
    diff(beforeSet, afterSet) {
      const add = [...afterSet].filter(k => !beforeSet.has(k)), del = [...beforeSet].filter(k => !afterSet.has(k));
      return { add, del, count: add.length + del.length };
    },
    diffList(d) {
      if (!d.count) return `<p class="muted">No changes.</p>`;
      return `<ul class="diff-list">${d.add.map(k => `<li><span class="diff-add">+ Add</span><span style="flex:1">${esc(P.label(k))}</span><span class="mono">${k}</span></li>`).join("")}${d.del.map(k => `<li><span class="diff-del">− Remove</span><span style="flex:1">${esc(P.label(k))}</span><span class="mono">${k}</span></li>`).join("")}</ul>`;
    },
    effFrom(role, overrides) {
      const s = P.template(role);
      Object.entries(overrides).forEach(([k, o]) => o.type === "grant" ? s.add(k) : s.delete(k));
      return s;
    }
  };
  window.HR_SCREENS.matrix = M;

  /* ================= SCR-011 User management ================= */
  let listState = { tab: "all", q: "", role: "", dept: "", sort: "name", dir: 1 };
  R.add("/users", { perm: "hr-core.user.view", render(p, q, me) {
    if (q.q) listState.q = q.q;
    const scoped = me.role !== "superadmin";
    const creatable = P.creatableRoles(me);
    const all = P.visibleUsers(me).filter(u => u.id !== me.id || me.role === "superadmin");
    const counts = { all: all.length, active: 0, invited: 0, suspended: 0, deactivated: 0 };
    all.forEach(u => counts[u.status]++);
    const tabs = [["all", "Everyone"], ["active", "Active"], ["invited", "Invitation sent"], ["suspended", "Suspended"], ["deactivated", "Deactivated"]];
    return { title: "Users", html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Users"]], title: me.role === "superadmin" || me.role === "director" ? "Users" : "Delegates and team",
        sub: scoped ? `People you created, or who were created by someone on your team ${UI.assumption("A-10", "Users are scoped by creation chain until data scoping (Q-010) is confirmed.")}. Click a person to see or change their details.` : "Everyone who has an account. Click a person to see or change their details.",
        actions: `${P.can("hr-core.user.export") ? `<button class="btn" id="export-users">${icon("download")}Export</button>` : ""}${creatable.length ? `<a class="btn btn-primary" href="#/users/new${creatable.length === 1 ? "?role=" + creatable[0] : ""}">${icon("userPlus")}${creatable.length === 1 && creatable[0] === "director" ? "Create Director account" : creatable.length === 1 ? "Create " + ROLES[creatable[0]].name : "Create user"}</a>` : ""}` })}
      <div class="card">
        <div class="tabs" role="tablist">${tabs.map(t => `<button class="tab ${listState.tab === t[0] ? "active" : ""}" role="tab" aria-selected="${listState.tab === t[0]}" data-tab="${t[0]}">${t[1]}<span class="count">${counts[t[0]]}</span></button>`).join("")}</div>
        <div class="toolbar">
          <div class="search">${icon("search")}<label class="sr-only" for="u-q">Search users</label><input class="input" id="u-q" placeholder="Search by name or job title" value="${esc(listState.q)}"></div>
          <label class="sr-only" for="u-role">Role</label><select class="select" id="u-role"><option value="">All roles</option>${SEED.ROLE_ORDER.map(r => `<option value="${r}" ${listState.role === r ? "selected" : ""}>${ROLES[r].name}</option>`).join("")}</select>
          <label class="sr-only" for="u-dept">Department</label><select class="select" id="u-dept"><option value="">All departments</option>${S.state.departments.map(d => `<option value="${d.id}" ${listState.dept === d.id ? "selected" : ""}>${esc(d.name)}</option>`).join("")}</select>
          <button class="btn btn-ghost btn-sm" id="u-clear">Clear filters</button>
          <span class="grow" style="flex:1"></span><span class="help" id="u-count"></span>
        </div>
        <div class="table-wrap"><table class="table"><thead><tr>
          <th class="sortable" data-sort="name">Person ${icon("chevronDown", "icon-sm")}</th><th>Role</th><th>Status</th><th class="sortable" data-sort="last">Last signed in</th><th><span class="sr-only">Options</span></th>
        </tr></thead><tbody id="u-body"></tbody></table></div>
        <div class="table-foot"><span>Accounts are never fully deleted, only deactivated, so the history stays complete ${UI.assumption("A-14", "Soft delete only — retention policy to confirm.")}.</span></div>
      </div>`,
      mount(root) {
        const body = root.querySelector("#u-body");
        const draw = () => {
          const ql = listState.q.toLowerCase();
          let rows = all.filter(u => (listState.tab === "all" || u.status === listState.tab) && (!listState.role || u.role === listState.role) && (!listState.dept || u.dept === listState.dept)
            && (!ql || (F.name(u) + " " + u.email + " " + u.title).toLowerCase().includes(ql)));
          rows.sort((a, b) => listState.sort === "last" ? ((b.lastActive || "") > (a.lastActive || "") ? 1 : -1) * listState.dir : F.name(a).localeCompare(F.name(b)) * listState.dir);
          root.querySelector("#u-count").textContent = rows.length + " of " + all.length + " users";
          if (!rows.length) {
            const filtered = listState.q || listState.role || listState.dept;
            body.innerHTML = `<tr><td colspan="5">${filtered ? UI.empty("search", "No users match your filters", "Try a different name or clear the filters.", `<button class="btn btn-sm" data-clear>Clear filters</button>`)
              : UI.empty("users", "No " + (listState.tab === "all" ? "" : listState.tab + " ") + "users", listState.tab === "invited" ? "Pending invitations appear here until the person activates their account." : "Nothing here yet.")}</td></tr>`;
            const c = body.querySelector("[data-clear]"); if (c) c.onclick = clear;
            return;
          }
          body.innerHTML = rows.map(u => {
            const d = S.dept(u.dept), cr = u.createdBy ? S.user(u.createdBy) : null, n = Object.keys(u.overrides || {}).length;
            return `<tr class="clickable" data-id="${u.id}">
              <td>${UI.person(u, u.title + (d ? " · " + d.name : ""))}</td><td>${UI.roleChip(u.role)}${n ? `<div class="help">${n} individual change${n > 1 ? "s" : ""}</div>` : ""}</td>
              <td>${UI.userStatus(u.status)}${u.delegation ? `<div class="help">Until ${F.date(u.delegation.expiresAt)}</div>` : ""}</td>
              <td class="num">${u.status === "invited" ? '<span class="secondary">Not yet</span>' : F.rel(u.lastActive)}</td>
              <td class="actions"><button class="btn btn-sm" data-menu="${u.id}" aria-label="Options for ${esc(F.name(u))}">Options ${icon("chevronDown", "icon-sm")}</button></td></tr>`;
          }).join("");
        };
        const clear = () => { listState = Object.assign(listState, { q: "", role: "", dept: "" }); root.querySelector("#u-q").value = ""; root.querySelector("#u-role").value = ""; root.querySelector("#u-dept").value = ""; draw(); };
        root.querySelectorAll("[data-tab]").forEach(t => t.onclick = () => { listState.tab = t.dataset.tab; root.querySelectorAll("[data-tab]").forEach(x => { x.classList.toggle("active", x === t); x.setAttribute("aria-selected", x === t); }); draw(); });
        root.querySelector("#u-q").oninput = (e) => { listState.q = e.target.value; draw(); };
        root.querySelector("#u-role").onchange = (e) => { listState.role = e.target.value; draw(); };
        root.querySelector("#u-dept").onchange = (e) => { listState.dept = e.target.value; draw(); };
        root.querySelector("#u-clear").onclick = clear;
        root.querySelectorAll("[data-sort]").forEach(th => th.onclick = () => { if (listState.sort === th.dataset.sort) listState.dir *= -1; else { listState.sort = th.dataset.sort; listState.dir = 1; } draw(); });
        body.addEventListener("click", (e) => {
          const mb = e.target.closest("[data-menu]");
          if (mb) { e.stopPropagation(); rowMenu(mb, S.user(mb.dataset.menu), me, draw); return; }
          const tr = e.target.closest("tr[data-id]"); if (tr) R.go("#/users/" + tr.dataset.id);
        });
        const ex = root.querySelector("#export-users");
        if (ex) ex.onclick = () => {
          UI.downloadCsv("users-export.csv", [["Name", "Email", "Title", "Role", "Department", "Status", "Managed by", "Adjustments", "Last active"]].concat(all.map(u => [F.name(u), u.email, u.title, ROLES[u.role].name, (S.dept(u.dept) || {}).name, u.status, u.createdBy ? F.name(S.user(u.createdBy)) : "", Object.keys(u.overrides || {}).length, u.lastActive || ""])));
          S.log("hr-core.user.exported", "users", "Exported " + all.length + " user records (CSV)."); S.save();
          UI.toast("Export ready", all.length + " users saved as CSV in your browser downloads.");
        };
        draw();
      } };
  } });

  function rowMenu(anchor, u, me, redraw) {
    const items = [{ label: "View details", icon: "eye", onClick: () => R.go("#/users/" + u.id) }];
    if (P.canEditUser(me, u)) items.push({ label: "Edit profile", icon: "edit", onClick: () => R.go("#/users/" + u.id) });
    if (P.canManagePerms(me, u)) items.push({ label: "Customize permissions", icon: "key", onClick: () => R.go("#/users/" + u.id + "/permissions") });
    if (P.canEditUser(me, u)) {
      items.push("-");
      if (u.status === "invited") items.push({ label: "Resend invitation", icon: "send", onClick: () => resend(u, redraw) });
      if (u.status === "active") items.push({ label: "Suspend access", icon: "pause", onClick: () => setStatus(u, "suspended", redraw) });
      if (u.status === "suspended" || u.status === "deactivated") items.push({ label: "Reactivate", icon: "play", onClick: () => setStatus(u, "active", redraw) });
      if (u.status !== "deactivated" && P.has(me, "hr-core.user.delete")) items.push({ label: "Deactivate account", icon: "ban", danger: true, onClick: () => setStatus(u, "deactivated", redraw) });
    }
    UI.menu(anchor, items);
  }
  async function resend(u, after) {
    u.invite = { token: u.invite ? u.invite.token : "INV-" + Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + u.last.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6), sentAt: S.now(), expiresAt: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 19) };
    S.log("hr-core.user.invitation_resent", u.id, "Invitation re-issued, valid 7 days."); S.save();
    UI.toast("Invitation re-issued", "Prototype only — no email sent. Valid until " + F.date(u.invite.expiresAt) + ".");
    if (after) after();
  }
  async function setStatus(u, status, after) {
    const words = { suspended: ["Suspend " + F.name(u) + "?", "They will be signed out and can't sign in until reactivated. Their permissions and records are kept.", "Suspend access", true],
      active: ["Reactivate " + F.name(u) + "?", "They will regain the access they had before.", "Reactivate", false],
      deactivated: ["Deactivate " + F.name(u) + "?", "The account is closed and can't sign in. It stays in the activity log and can be reactivated by an administrator. Downstream accounts they created are flagged for review " + UI.assumption("RBAC-6", "Proposed: mark the permissions they gave to others for review, instead of removing them automatically.") + ".", "Deactivate account", true] }[status];
    const r = await UI.confirm({ title: words[0], body: words[1], confirmLabel: words[2], danger: words[3], reason: S.state.config.reasonRequired && status !== "active" });
    if (!r) return;
    const before = u.status; u.status = status;
    if (status === "active") delete u.invite;
    S.log("hr-core.user." + (status === "active" ? "reactivated" : status), u.id, `Status ${before} → ${status}.`, { reason: r.reason, before: { status: before }, after: { status } });
    S.save(); UI.toast("Status updated", F.name(u) + " is now " + status + ".");
    if (after) after(); else window.HR.render();
  }

  /* ================= SCR-012 Create user wizard ================= */
  let wiz = null;
  const STEPS = [["Role", "What job do they do?"], ["Details", "Name and department"], ["Permissions", "What they can do"], ["Review", "Check and send invitation"]];
  function newWiz(me, role) {
    const creatable = P.creatableRoles(me);
    const r = creatable.includes(role) ? role : (creatable.length === 1 ? creatable[0] : null);
    const deptDefault = r === "director" ? "d-exe" : (me.role !== "superadmin" && me.role !== "director" ? me.dept : "");
    return { step: r ? (role ? 2 : 1) : 1, role: r, d: { first: "", last: "", email: "", title: "", dept: deptDefault, phone: "", actingFor: me.id, scope: "", expires: new Date(Date.now() + S.state.config.delegateExpiryDays * 864e5).toISOString().slice(0, 10) }, overrides: {}, invite: true, errors: {}, done: null };
  }
  R.add("/users/new", { perm: "hr-core.user.create", guard: (me) => P.creatableRoles(me).length ? false : "Your role can't create accounts with the current settings.", render(p, q, me) {
    if (!wiz || wiz.owner !== me.id || wiz.done || q.fresh || (q.role && q.role !== wiz.role)) { wiz = newWiz(me, q.role); wiz.owner = me.id; }
    return { title: "Create user", html: `<div id="wiz"></div>`, mount(root) { drawWiz(root.querySelector("#wiz"), me); } };
  } });

  function roleBlockReason(me, r) {
    if (r === "director") return me.role === "superadmin" ? null : "Only Superadmin creates Director accounts (confirmed).";
    if (me.role === "superadmin" && !S.state.config.superadminCreatesAllRoles) return "Director creates this role. Superadmin creating it is off (assumption A-01).";
    if (["coo", "finance", "hr"].includes(me.role) && r !== "delegate") return "Your role can create Delegates only (assumption A-02).";
    return "Not permitted for your role.";
  }

  function drawWiz(el, me) {
    const w = wiz, creatable = P.creatableRoles(me);
    if (w.done) return drawDone(el, me);
    const title = w.role === "director" ? "Create Director account" : w.role ? "Create " + ROLES[w.role].name + " account" : "Create user";
    const stepper = `<div class="stepper">${STEPS.map((s, i) => { const n = i + 1, st = n < w.step ? "done" : n === w.step ? "current" : ""; return `<button type="button" class="step ${st}" ${st === "done" ? `data-goto="${n}"` : "disabled"}><span class="step-num">${st === "done" ? icon("check", "icon-sm") : n}</span><span><span class="step-label">${s[0]}</span><span class="step-sub" style="display:block">${s[1]}</span></span></button>`; }).join("")}</div>`;
    let body = "";
    if (w.step === 1) {
      body = `<div class="card"><div class="card-head"><div class="card-title">Which role will this person have?</div></div><div class="card-body">
        <div class="choice-grid">${SEED.ROLE_ORDER.filter(r => r !== "superadmin").map(r => { const ok = creatable.includes(r); const why = ok ? "" : roleBlockReason(me, r); const edge = SEED.CREATION.find(c => c.from === me.role && c.to === r);
          return `<button type="button" class="choice ${w.role === r ? "selected" : ""} ${ok ? "" : "disabled"}" data-role="${r}" ${ok ? "" : 'aria-disabled="true"'} title="${esc(why || "")}">
            <span class="choice-title"><i style="width:10px;height:10px;border-radius:3px;background:${ROLES[r].color};display:inline-block"></i>${ROLES[r].name}${edge && edge.status === "proposed" ? UI.assumption(edge.ref, "Creation authority proposed — pending client confirmation.") : ""}</span>
            <span class="choice-desc">${esc(ROLES[r].desc)}</span>
            <span class="help">${ok ? P.template(r).size + " default permissions" : icon("lock", "icon-sm") + " " + esc(why)}</span></button>`; }).join("")}</div>
        ${w.errors.role ? `<div class="error-text mt-3">${icon("alert", "icon-sm")}Choose a role to continue.</div>` : ""}
      </div></div>`;
    }
    if (w.step === 2) {
      const d = w.d, e = w.errors, lockDept = me.role !== "superadmin" && me.role !== "director";
      const fld = (id, label, val, opts) => `<div class="field ${opts && opts.full ? "full" : ""}"><label for="w-${id}">${label}${opts && opts.opt ? ' <span class="muted">(optional)</span>' : '<span class="req">*</span>'}</label><input class="input ${e[id] ? "invalid" : ""}" id="w-${id}" data-f="${id}" value="${esc(val)}" ${opts && opts.type ? `type="${opts.type}"` : ""} placeholder="${opts && opts.ph || ""}">${e[id] ? `<div class="error-text">${icon("alert", "icon-sm")}${e[id]}</div>` : opts && opts.help ? `<div class="help">${opts.help}</div>` : ""}</div>`;
      const managers = P.visibleUsers(me).filter(u => ["director", "coo", "finance", "hr"].includes(u.role) && u.status === "active");
      body = `<div class="card"><div class="card-body">
        <div class="form-section"><div class="form-section-title">Person</div><div class="form-section-sub">They'll receive an invitation at this address to set their own password.</div>
          <div class="form-grid">${fld("first", "First name", d.first, { ph: "e.g. Aisha" })}${fld("last", "Last name", d.last, { ph: "e.g. Okafor" })}
          ${fld("email", "Work email", d.email, { type: "email", ph: "name@harborview-demo.org", help: "Must be unique across the platform." })}${fld("phone", "Phone", d.phone, { opt: true, ph: "(312) 555-0100" })}</div></div>
        <div class="form-section"><div class="form-section-title">Position</div><div class="form-section-sub">Department determines where the user appears in the organization.</div>
          <div class="form-grid">${fld("title", "Job title", d.title, { ph: w.role === "director" ? "e.g. Executive Director" : "e.g. Budget Analyst" })}
          <div class="field"><label for="w-dept">Department<span class="req">*</span></label><select class="select ${e.dept ? "invalid" : ""}" id="w-dept" data-f="dept" ${lockDept ? "disabled" : ""}><option value="">Select department</option>${S.state.departments.map(x => `<option value="${x.id}" ${d.dept === x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>
            ${e.dept ? `<div class="error-text">${icon("alert", "icon-sm")}${e.dept}</div>` : lockDept ? `<div class="help">${icon("lock", "icon-sm")} Delegates are created in your own department ${UI.assumption("A-02")}</div>` : ""}</div>
          <div class="field"><label>Managed by</label><input class="input" value="${esc(F.name(me))} (you)" disabled><div class="help">Creation authority — not necessarily the reporting line ${UI.assumption("Q-006", "Reporting lines are not yet confirmed.")}</div></div></div></div>
        ${w.role === "delegate" ? `<div class="form-section"><div class="form-section-title">Delegation</div><div class="form-section-sub">An assistant (Delegate) works on behalf of one manager, only on the work you list, until the end date.</div>
          <div class="form-grid">
            <div class="field"><label for="w-actingFor">Acting on behalf of<span class="req">*</span></label><select class="select" id="w-actingFor" data-f="actingFor">${managers.map(u => `<option value="${u.id}" ${d.actingFor === u.id ? "selected" : ""}>${esc(F.name(u))} — ${ROLES[u.role].name}</option>`).join("")}</select></div>
            ${fld("expires", "Access expires", d.expires, { type: "date", help: "Default " + S.state.config.delegateExpiryDays + " days " + UI.assumption("A-03") })}
            <div class="field full"><label for="w-scope">Assigned responsibilities<span class="req">*</span></label><textarea class="textarea ${e.scope ? "invalid" : ""}" id="w-scope" data-f="scope" placeholder="For example: Schedule interviews for the Program Coordinator job">${esc(d.scope)}</textarea>${e.scope ? `<div class="error-text">${icon("alert", "icon-sm")}${e.scope}</div>` : `<div class="help">Shown on every screen the Delegate opens.</div>`}</div>
          </div></div>` : ""}
      </div></div>`;
    }
    if (w.step === 3) {
      const eff = M.effFrom(w.role, w.overrides), base = P.template(w.role), d = M.diff(base, eff);
      const lockedCount = SEED.ALL.filter(k => !P.grantable(me, k)).length;
      body = `<div class="banner banner-info mb-4">${icon("info")}<div class="grow"><span class="banner-title">Loaded ${base.size} default permissions from the ${ROLES[w.role].name} template.</span> Click a cell to grant or remove a permission for this person only. The template itself doesn't change.</div></div>
        ${w.role === "delegate" ? `<div class="banner banner-proposed mb-4">${icon("flag")}<div>Delegate access is assignment-based: grant only what the assigned responsibilities need. Delegates can never create users or manage permissions. ${UI.assumption("A-09")}</div></div>` : ""}
        <div class="card"><div class="card-head"><div class="card-title">Permissions for ${esc(w.d.first || "new user")} <span class="muted" style="font-weight:400">· ${eff.size} effective · ${d.count} adjusted</span></div>
          <button class="btn btn-sm" id="w-reset" ${d.count ? "" : "disabled"}>${icon("refresh", "icon-sm")}Reset to the role's standard access</button></div>
          <div class="card-body" style="padding-bottom:8px">${M.legend()}${lockedCount && me.role !== "superadmin" ? `<p class="help mt-2">${icon("lock", "icon-sm")} ${lockedCount} permissions are locked because you don't hold them yourself — nobody can grant more than they have.</p>` : ""}</div>
          <div id="w-matrix">${M.table(k => { const c = M.userCellState(me, w.role, w.overrides, k); return M.cell(k, c.st, { title: c.title }); }, { maxH: "560px" })}</div>
        </div>`;
    }
    if (w.step === 4) {
      const eff = M.effFrom(w.role, w.overrides), d = M.diff(P.template(w.role), eff), dept = S.dept(w.d.dept);
      body = `<div class="grid g-main-side">
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Account</div><button class="btn btn-sm btn-ghost" data-goto="2">${icon("edit", "icon-sm")}Edit</button></div><div class="card-body"><dl class="dl">
            <dt>Name</dt><dd>${esc(w.d.first + " " + w.d.last)}</dd><dt>Email</dt><dd>${esc(w.d.email)}</dd><dt>Role</dt><dd>${UI.roleChip(w.role)}</dd>
            <dt>Job title</dt><dd>${esc(w.d.title)}</dd><dt>Department</dt><dd>${esc(dept ? dept.name : "—")}</dd><dt>Managed by</dt><dd>${esc(F.name(me))}</dd>
            ${w.role === "delegate" ? `<dt>Acting for</dt><dd>${esc(F.name(S.user(w.d.actingFor)))}</dd><dt>Responsibilities</dt><dd>${esc(w.d.scope)}</dd><dt>Access expires</dt><dd>${F.date(w.d.expires)}</dd>` : ""}
          </dl></div></div>
          <div class="card"><div class="card-head"><div class="card-title">Permission adjustments</div><button class="btn btn-sm btn-ghost" data-goto="3">${icon("edit", "icon-sm")}Edit</button></div><div class="card-body">
            <p class="secondary mb-2">${eff.size} effective permissions: ${P.template(w.role).size} from the ${ROLES[w.role].name} template${d.count ? `, ${d.add.length} added, ${d.del.length} removed` : ", no adjustments"}.</p>${d.count ? M.diffList(d) : ""}
          </div></div>
        </div>
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Invitation</div></div><div class="card-body stack-sm">
            <label class="switch"><input type="checkbox" id="w-invite" ${w.invite ? "checked" : ""}> Send invitation now</label>
            <p class="help">The person sets their own password from the invitation link, valid 7 days ${UI.assumption("A-12")}. Prototype: an invitation link is generated on screen; no email is sent.</p>
          </div></div>
          ${d.count && S.state.config.reasonRequired ? `<div class="card"><div class="card-body"><div class="field"><label for="w-reason">Reason for adjustments<span class="req">*</span></label><textarea class="textarea ${w.errors.reason ? "invalid" : ""}" id="w-reason" placeholder="Recorded in the activity log">${esc(w.reason || "")}</textarea>${w.errors.reason ? `<div class="error-text">${icon("alert", "icon-sm")}${w.errors.reason}</div>` : `<div class="help">Needed because this person's access is different from the role's standard ${UI.assumption("A-05")}</div>`}</div></div></div>` : ""}
          <div class="banner banner-info">${icon("activity")}<div>Creating this account writes ${1 + d.count} audit ${d.count ? "entries" : "entry"} attributed to you.</div></div>
        </div></div>`;
    }
    const next = w.step < 4 ? `<button class="btn btn-primary" id="w-next">Continue${icon("arrowRight")}</button>` : `<button class="btn btn-primary" id="w-create">${icon("check")}Create account</button>`;
    el.innerHTML = `${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Users", "#/users"], [title]], title, sub: w.role ? `${ROLES[w.role].name} accounts are created by ${SEED.CREATION.filter(c => c.to === w.role).map(c => ROLES[c.from].name).join(", ")}. You can only grant permissions you hold yourself.` : "Accounts are created top-down. Choose a role you're authorized to create.",
      actions: `<a class="btn btn-ghost" href="#/users">Cancel</a>` })}
      ${stepper}${body}
      <div class="row-between mt-4"><button class="btn" id="w-back" ${w.step === 1 ? "disabled" : ""}>${icon("arrowLeft")}Back</button><div class="row">${next}</div></div>`;
    bindWiz(el, me);
  }

  function readFields(el) {
    el.querySelectorAll("[data-f]").forEach(i => { if (!i.disabled) wiz.d[i.dataset.f] = i.value.trim(); });
    const r = el.querySelector("#w-reason"); if (r) wiz.reason = r.value.trim();
    const inv = el.querySelector("#w-invite"); if (inv) wiz.invite = inv.checked;
  }
  function validate(step) {
    const w = wiz, d = w.d, e = {};
    if (step === 1 && !w.role) e.role = true;
    if (step === 2) {
      if (!d.first) e.first = "Enter a first name.";
      if (!d.last) e.last = "Enter a last name.";
      if (!d.email) e.email = "Enter a work email.";
      else if (!emailOk(d.email)) e.email = "Enter a valid email address.";
      else if (S.state.users.some(u => u.email.toLowerCase() === d.email.toLowerCase())) e.email = "An account with this email already exists.";
      if (!d.title) e.title = "Enter a job title.";
      if (!d.dept) e.dept = "Select a department.";
      if (w.role === "delegate" && !d.scope) e.scope = "Describe what this Delegate is responsible for.";
    }
    if (step === 4) {
      const dd = M.diff(P.template(w.role), M.effFrom(w.role, w.overrides));
      if (dd.count && S.state.config.reasonRequired && !w.reason) e.reason = "Add a reason for the permission adjustments.";
    }
    w.errors = e;
    return !Object.keys(e).length;
  }
  function bindWiz(el, me) {
    const w = wiz;
    el.querySelectorAll("[data-goto]").forEach(b => b.onclick = () => { readFields(el); w.step = +b.dataset.goto; w.errors = {}; drawWiz(el, me); });
    el.querySelectorAll("[data-role]").forEach(b => b.onclick = () => {
      if (b.classList.contains("disabled")) { UI.toast("Not available", b.title, "info"); return; }
      if (w.role !== b.dataset.role) { w.overrides = {}; if (b.dataset.role === "director") w.d.dept = w.d.dept || "d-exe"; }
      w.role = b.dataset.role; w.errors = {}; drawWiz(el, me);
    });
    const back = el.querySelector("#w-back"); back.onclick = () => { readFields(el); w.step--; w.errors = {}; drawWiz(el, me); };
    const next = el.querySelector("#w-next");
    if (next) next.onclick = () => { readFields(el); if (!validate(w.step)) { drawWiz(el, me); const f = el.querySelector(".invalid"); if (f) f.focus(); return; } w.step++; drawWiz(el, me); window.scrollTo(0, 0); };
    const mx = el.querySelector("#w-matrix");
    if (mx) mx.addEventListener("click", (e) => {
      const c = e.target.closest(".pm-cell[data-key]"); if (!c) return;
      const k = c.dataset.key, st = M.userCellState(me, w.role, w.overrides, k);
      if (st.st.startsWith("locked")) { UI.toast("Not grantable", st.title, "info"); return; }
      M.toggleOverride(w.role, w.overrides, k, { by: me.id });
      drawWiz(el, me);
    });
    const rs = el.querySelector("#w-reset"); if (rs) rs.onclick = () => { w.overrides = {}; drawWiz(el, me); };
    const cr = el.querySelector("#w-create");
    if (cr) cr.onclick = () => { readFields(el); if (!validate(4)) { drawWiz(el, me); return; } createUser(me); drawWiz(el, me); window.scrollTo(0, 0); };
  }
  function createUser(me) {
    const w = wiz, d = w.d, now = S.now();
    const id = "u-" + S.nextId("user");
    const token = "INV-" + Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + d.last.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6);
    const ov = {};
    Object.entries(w.overrides).forEach(([k, o]) => ov[k] = { type: o.type, by: me.id, at: now, reason: w.reason || "" });
    const u = { id, first: d.first, last: d.last, email: d.email, title: d.title, role: w.role, dept: d.dept, phone: d.phone, status: "invited", createdBy: me.id, createdAt: now, lastActive: null, overrides: ov,
      invite: { token, sentAt: now, expiresAt: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 19), sent: w.invite } };
    if (w.role === "delegate") u.delegation = { actingFor: d.actingFor, scope: d.scope, expiresAt: d.expires };
    S.state.users.push(u);
    S.log("hr-core.user.invited", id, `Created ${ROLES[w.role].name} account (${(S.dept(d.dept) || {}).name}). ${w.invite ? "Invitation issued." : "Invitation not yet sent."}`, { after: { role: w.role, dept: d.dept, permissions: M.effFrom(w.role, w.overrides).size } });
    Object.entries(ov).forEach(([k, o]) => S.log("hr-core.permission.override_" + (o.type === "grant" ? "granted" : "revoked"), id, (o.type === "grant" ? "Granted " : "Revoked ") + P.label(k) + ".", { reason: o.reason, key: k }));
    if (me.role !== "superadmin") S.notify("u-001", "New " + ROLES[w.role].name + " account", F.name(me) + " created " + d.first + " " + d.last + ".", "#/users/" + id);
    S.save();
    w.done = id;
  }
  function drawDone(el, me) {
    const u = S.user(wiz.done);
    const link = location.href.split("#")[0] + "#/invite/" + u.invite.token;
    el.innerHTML = `<div class="card" style="max-width:720px;margin:24px auto 0"><div class="card-body" style="padding:32px">
      <div class="modal-icon success mb-4">${icon("check")}</div>
      <h1 class="page-title">${ROLES[u.role].name} account created</h1>
      <p class="secondary mt-2">${esc(F.name(u))} has been added as <b>${esc(u.title)}</b> with ${P.effective(u).size} permissions${Object.keys(u.overrides).length ? " (" + Object.keys(u.overrides).length + " changed from the role)" : ""}. Status: ${UI.userStatus("invited")}</p>
      <div class="field mt-6"><label for="inv-link">Invitation link ${wiz.invite ? "" : '<span class="muted">(not sent yet)</span>'}</label>
        <div class="row"><input class="input mono" id="inv-link" value="${esc(link)}" readonly><button class="btn" id="copy-link">${icon("copy")}Copy</button></div>
        <div class="help">${icon("info", "icon-sm")} Prototype: ${wiz.invite ? "in production this link is emailed to " + esc(u.email) + ". No email was sent." : "send the invitation from the user's page when ready."}</div></div>
      <div class="banner banner-info mt-4">${icon("activity")}<div>This has been saved in the activity log.</div></div>
      <div class="row wrap mt-6">
        <a class="btn btn-primary" href="#/users/${u.id}">${icon("user")}View user</a>
        <a class="btn" href="#/invite/${u.invite.token}" title="Opens the invitation page as the new user would see it">${icon("mail")}Preview invitation as ${esc(u.first)}</a>
        <a class="btn btn-ghost" href="#/users/new?fresh=1">${icon("userPlus")}Create another</a>
        <a class="btn btn-ghost" href="#/users">Back to users</a>
      </div></div></div>`;
    el.querySelector("#copy-link").onclick = () => { const i = el.querySelector("#inv-link"); i.select(); (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.resolve()).then(() => UI.toast("Link copied")); };
  }

  /* ================= SCR-013 Edit user ================= */
  R.add("/users/:id", { perm: "hr-core.user.view",
    guard: (me, p) => { const u = S.user(p.id); if (!u) return "This user doesn't exist or was removed."; return P.inScope(me, u) ? false : "This user is outside the group of people you manage."; },
    render(p, q, me) {
      const u = S.user(p.id), tab = q.tab || "profile";
      const canEdit = P.canEditUser(me, u), canPerm = P.canManagePerms(me, u);
      const dept = S.dept(u.dept), creator = u.createdBy ? S.user(u.createdBy) : null;
      const eff = P.effective(u), nOv = Object.keys(u.overrides || {}).length;
      const tabs = [["profile", "Profile"], ["access", "Access", eff.size], ["activity", "Activity"]];
      const head = `${UI.crumbs([["Home", "#/dashboard"], ["Users", "#/users"], [F.name(u)]])}
        <div class="card mb-4"><div class="card-body row wrap" style="gap:16px">
          ${UI.avatar(u, "lg")}
          <div style="flex:1;min-width:220px"><div class="row wrap"><h1 class="page-title">${esc(F.name(u))}</h1>${UI.userStatus(u.status)}${me.id === u.id ? '<span class="tag">You</span>' : ""}</div>
            <div class="secondary" style="font-size:var(--fs-13)">${esc(u.title)} · ${UI.roleChip(u.role)} · ${esc(dept ? dept.name : "—")}</div></div>
          <div class="row wrap">
            ${canPerm ? `<a class="btn" href="#/users/${u.id}/permissions">${icon("key")}Customize permissions</a>` : ""}
            ${canEdit ? `<button class="btn" id="u-more">More options ${icon("chevronDown", "icon-sm")}</button>` : ""}
          </div></div>
          ${u.status === "invited" ? `<div class="banner banner-info" style="margin:0 16px 16px">${icon("mail")}<div class="grow">Invitation sent ${F.rel(u.invite.sentAt)} · expires ${F.dateTime(u.invite.expiresAt)}. <a href="#/invite/${u.invite.token}">Preview invitation</a></div>${canEdit ? `<button class="btn btn-sm" id="u-resend">Resend</button>` : ""}</div>` : ""}
          ${u.status === "suspended" || u.status === "deactivated" ? `<div class="banner banner-warning" style="margin:0 16px 16px">${icon("lock")}<div>This account is ${u.status} and can't sign in.</div></div>` : ""}
        </div>
        <div class="tabs" role="tablist">${tabs.map(t => `<a class="tab ${tab === t[0] ? "active" : ""}" role="tab" href="#/users/${u.id}?tab=${t[0]}">${t[1]}${t[2] ? `<span class="count">${t[2]}</span>` : ""}</a>`).join("")}</div>`;
      let body = "";
      if (tab === "profile") {
        const dis = canEdit ? "" : "disabled";
        body = `<div class="grid g-main-side"><form class="card" id="u-form" novalidate><div class="card-head"><div class="card-title">Profile</div>${canEdit ? "" : `<span class="help">${icon("lock", "icon-sm")} Read only${me.id === u.id ? " — you can't edit your own account here" : ""}</span>`}</div><div class="card-body">
          <div class="form-grid">
            <div class="field"><label for="e-first">First name<span class="req">*</span></label><input class="input" id="e-first" value="${esc(u.first)}" ${dis}></div>
            <div class="field"><label for="e-last">Last name<span class="req">*</span></label><input class="input" id="e-last" value="${esc(u.last)}" ${dis}></div>
            <div class="field"><label for="e-email">Work email<span class="req">*</span></label><input class="input" id="e-email" type="email" value="${esc(u.email)}" ${dis}></div>
            <div class="field"><label for="e-phone">Phone <span class="muted">(optional)</span></label><input class="input" id="e-phone" value="${esc(u.phone || "")}" ${dis}></div>
            <div class="field"><label for="e-title">Job title<span class="req">*</span></label><input class="input" id="e-title" value="${esc(u.title)}" ${dis}></div>
            <div class="field"><label for="e-dept">Department<span class="req">*</span></label><select class="select" id="e-dept" ${dis}>${S.state.departments.map(d => `<option value="${d.id}" ${u.dept === d.id ? "selected" : ""}>${esc(d.name)}</option>`).join("")}</select></div>
            <div class="field"><label>Role</label><input class="input" value="${ROLES[u.role].name}" disabled><div class="help">Role can't be changed in place. Deactivate and create a new account ${UI.assumption("A-15", "Proposed: avoids silent permission jumps; confirm.")}</div></div>
          </div>
          <div class="error-text mt-3" id="e-err" hidden></div>
        </div>${canEdit ? `<div class="card-foot row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" id="e-cancel">Discard changes</button><button class="btn btn-primary" type="submit">Save changes</button></div>` : ""}</form>
        <div class="stack">
          <div class="card"><div class="card-head"><div class="card-title">Account</div></div><div class="card-body"><dl class="dl" style="grid-template-columns:120px 1fr">
            <dt>Managed by</dt><dd>${creator ? `<a href="#/users/${creator.id}">${esc(F.name(creator))}</a>` : "System bootstrap"}</dd>
            <dt>Created</dt><dd>${F.dateTime(u.createdAt)}</dd><dt>Last active</dt><dd>${u.lastActive ? F.dateTime(u.lastActive) : "Never"}</dd>
            <dt>Permissions</dt><dd>${eff.size} effective${nOv ? ` · <a href="#/users/${u.id}/permissions">${nOv} adjusted</a>` : ""}</dd>
          </dl></div></div>
          ${u.delegation ? `<div class="card"><div class="card-head"><div class="card-title">Delegation</div>${UI.assumption("A-03")}</div><div class="card-body"><dl class="dl" style="grid-template-columns:120px 1fr">
            <dt>Acting for</dt><dd>${esc(F.name(S.user(u.delegation.actingFor)))}</dd><dt>What they can work on</dt><dd>${esc(u.delegation.scope)}</dd><dt>Expires</dt><dd>${F.date(u.delegation.expiresAt)}</dd></dl></div></div>` : ""}
          <div class="card"><div class="card-head"><div class="card-title">Accounts created by ${esc(u.first)}</div></div>${(() => { const kids = S.state.users.filter(x => x.createdBy === u.id); return kids.length ? `<ul class="list">${kids.map(k => `<li class="list-item"><div class="grow">${UI.person(k, ROLES[k.role].name)}</div>${UI.userStatus(k.status)}</li>`).join("")}</ul>` : `<div class="card-body muted" style="font-size:var(--fs-13)">None.</div>`; })()}</div>
        </div></div>`;
      }
      if (tab === "access") {
        body = `<div class="card"><div class="card-head"><div class="card-title">What this person can do</div>${canPerm ? `<a class="btn btn-sm btn-primary" href="#/users/${u.id}/permissions">${icon("edit", "icon-sm")}Customize</a>` : ""}</div>
          <div class="card-body" style="padding-bottom:8px">${M.legend("", true)}</div>
          ${M.table(k => { const o = (u.overrides || {})[k]; const inT = P.template(u.role).has(k); const st = o ? o.type : inT ? "on" : "off"; return M.cell(k, st, { readonly: true, title: o ? (o.type === "grant" ? "Granted" : "Removed") + " by " + F.name(S.user(o.by)) + (o.reason ? " — " + o.reason : "") : inT ? "From the role" : "Not included" }); })}</div>`;
      }
      if (tab === "activity") {
        const evs = S.state.audit.filter(e => e.target === u.id || e.actor === u.id).slice(0, 30);
        body = `<div class="card"><div class="card-head"><div class="card-title">Activity and access history</div>${P.can("hr-core.audit-log.view") ? `<a class="btn btn-sm btn-ghost" href="#/audit">Open the activity log</a>` : ""}</div>
          ${evs.length ? `<ul class="list">${evs.map(e => `<li class="list-item"><span class="feed-icon ${/revoked|suspended|deactivated|returned/.test(e.event) ? "warn" : /granted|created|invited|activated/.test(e.event) ? "ok" : ""}">${icon(/permission|template/.test(e.event) ? "key" : /auth/.test(e.event) ? "lock" : "user", "icon-sm")}</span><div class="grow"><div><b>${esc(F.name(S.user(e.actor)))}</b> ${esc(e.detail)}</div>${e.reason ? `<div class="help">Reason: ${esc(e.reason)}</div>` : ""}</div><span class="time">${F.dateTime(e.at)}</span></li>`).join("")}</ul>` : UI.empty("activity", "No activity yet", "Sign-ins and changes for this user will appear here.")}</div>`;
      }
      return { title: F.name(u), html: head + body, mount(root) {
        const more = root.querySelector("#u-more"); if (more) more.onclick = (e) => rowMenu(e.currentTarget, u, me, null);
        const rs = root.querySelector("#u-resend"); if (rs) rs.onclick = () => resend(u, () => window.HR.render());
        const form = root.querySelector("#u-form");
        if (form && canEdit) {
          root.querySelector("#e-cancel").onclick = () => window.HR.render();
          form.onsubmit = (e) => {
            e.preventDefault();
            const v = (id) => root.querySelector(id).value.trim();
            const nv = { first: v("#e-first"), last: v("#e-last"), email: v("#e-email"), phone: v("#e-phone"), title: v("#e-title"), dept: v("#e-dept") };
            const err = root.querySelector("#e-err");
            root.querySelectorAll(".invalid").forEach(i => i.classList.remove("invalid"));
            const bad = [];
            if (!nv.first) bad.push(["#e-first", "First name is required."]);
            if (!nv.last) bad.push(["#e-last", "Last name is required."]);
            if (!emailOk(nv.email)) bad.push(["#e-email", "Enter a valid email address."]);
            else if (S.state.users.some(x => x.id !== u.id && x.email.toLowerCase() === nv.email.toLowerCase())) bad.push(["#e-email", "Another account uses this email."]);
            if (!nv.title) bad.push(["#e-title", "Job title is required."]);
            if (bad.length) { bad.forEach(b => root.querySelector(b[0]).classList.add("invalid")); err.innerHTML = icon("alert", "icon-sm") + bad.map(b => b[1]).join(" "); err.hidden = false; return; }
            const before = {}, after = {};
            Object.keys(nv).forEach(k => { if ((u[k] || "") !== nv[k]) { before[k] = u[k]; after[k] = nv[k]; u[k] = nv[k]; } });
            if (!Object.keys(after).length) { UI.toast("No changes to save", "", "info"); return; }
            S.log("hr-core.user.updated", u.id, "Updated " + Object.keys(after).join(", ") + ".", { before, after }); S.save();
            UI.toast("Profile saved", F.name(u) + " · " + F.plural(Object.keys(after).length, "field") + " updated.");
            window.HR.render();
          };
        }
      } };
    } });

  /* ================= SCR-016 Individual permission editor ================= */
  let pe = null;
  R.add("/users/:id/permissions", { perm: "hr-core.user.manage",
    guard: (me, p) => {
      const u = S.user(p.id); if (!u) return "This user doesn't exist.";
      if (S.state.config.selfProtection && u.id === me.id) return "You can't change your own permissions. Ask the person who manages your account (self-protection rule, assumption A-04).";
      if (u.role === "superadmin") return "Superadmin permissions are platform-owned and can't be customized.";
      return P.inScope(me, u) ? false : "This user is outside the group of people you manage.";
    },
    render(p, q, me) {
      const u = S.user(p.id);
      if (!pe || pe.id !== u.id) pe = { id: u.id, work: JSON.parse(JSON.stringify(u.overrides || {})) };
      return { title: "Permissions · " + F.name(u), html: `<div id="pe"></div>`, mount(root) { drawPe(root.querySelector("#pe"), me, u); } };
    } });

  function drawPe(el, me, u) {
    const before = P.effective(u), after = M.effFrom(u.role, pe.work), d = M.diff(before, after);
    const nOv = Object.keys(pe.work).length;
    const affectedKids = S.state.users.filter(x => x.createdBy === u.id);
    el.innerHTML = `${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], ["Users", "#/users"], [F.name(u), "#/users/" + u.id], ["Permissions"]],
      title: "Change what " + esc(u.first) + " can do", sub: `${esc(F.name(u))} has the <a href="#/roles/${u.role}">${ROLES[u.role].name}</a> role. Click a box to add or remove one permission for this person only, then click Review changes.`,
      actions: `<button class="btn" id="pe-reset" ${nOv ? "" : "disabled"}>${icon("refresh")}Reset to the role's standard access</button><button class="btn btn-primary" id="pe-save" ${d.count ? "" : "disabled"}>Review ${d.count || ""} change${d.count === 1 ? "" : "s"}</button>` })}
      <div class="card mb-4"><div class="card-body row wrap" style="gap:var(--sp-8)">
        <div><div class="secondary">Permissions now</div><div style="font-size:var(--fs-16);font-weight:600">${after.size} of ${SEED.ALL.length}</div></div>
        <div><div class="secondary">Changed for this person</div><div style="font-size:var(--fs-16);font-weight:600">${nOv ? `${Object.values(pe.work).filter(o => o.type === "grant").length} added, ${Object.values(pe.work).filter(o => o.type === "revoke").length} removed` : "None"}</div></div>
        <div><div class="secondary">Not saved yet</div><div style="font-size:var(--fs-16);font-weight:600;color:${d.count ? "var(--primary-text)" : "inherit"}">${d.count ? d.count + " change" + (d.count === 1 ? "" : "s") + " (outlined in blue)" : "Nothing"}</div></div>
      </div></div>
      ${me.role !== "superadmin" ? `<div class="banner banner-warning mb-4">${icon("lock")}<div>You can only give permissions that you have yourself. Boxes with stripes and a lock are beyond your own access, so you can't change them.</div></div>` : ""}
      ${u.role === "delegate" ? `<div class="banner banner-proposed mb-4">${icon("flag")}<div>Delegate: ${esc(u.delegation ? u.delegation.scope : "")}. Delegates can't create users or manage permissions.</div></div>` : ""}
      ${affectedKids.length ? `<div class="banner banner-info mb-4">${icon("info")}<div>${esc(u.first)} manages ${F.plural(affectedKids.length, "account")}. Removing a permission they've granted to others flags those grants for review ${UI.assumption("RBAC-6", "Proposed: mark the permissions they gave to others for review, instead of removing them automatically.")}.</div></div>` : ""}
      <div class="card"><div class="card-body" style="padding-bottom:8px">${M.legend(`<span><span class="pm-swatch" style="box-shadow:0 0 0 2px var(--primary)"></span>Unsaved change</span>`)}</div>
        <div id="pe-matrix">${M.table(k => { const c = M.userCellState(me, u.role, pe.work, k); return M.cell(k, c.st, { title: c.title, changed: before.has(k) !== after.has(k) }); })}</div></div>`;
    el.querySelector("#pe-matrix").addEventListener("click", (e) => {
      const c = e.target.closest(".pm-cell[data-key]"); if (!c) return;
      const st = M.userCellState(me, u.role, pe.work, c.dataset.key);
      if (st.st.startsWith("locked")) { UI.toast("Not grantable", st.title, "info"); return; }
      M.toggleOverride(u.role, pe.work, c.dataset.key, { by: me.id });
      drawPe(el, me, u);
    });
    el.querySelector("#pe-reset").onclick = () => { pe.work = {}; drawPe(el, me, u); };
    el.querySelector("#pe-save").onclick = async () => {
      const r = await UI.modal({ title: "Check your changes before saving", sub: `${esc(F.name(u))} will go from ${before.size} to ${after.size} permissions.`, size: "lg",
        body: `${M.diffList(d)}<div class="field mt-4"><label for="pe-reason">Why are you making this change?${S.state.config.reasonRequired ? '<span class="req">*</span>' : ""}</label><textarea class="textarea" id="pe-reason" placeholder="For example: Covering budget approvals during year-end"></textarea><div class="error-text" id="pe-err" hidden>${icon("alert", "icon-sm")}Please write a reason ${UI.assumption("A-05")}.</div></div>
          <div class="field mt-3"><label for="pe-exp">End this change on <span class="muted">(optional)</span></label><input class="input" type="date" id="pe-exp" style="max-width:200px"><div class="help">Leave empty to keep the change until someone removes it.</div></div>
          <label class="check mt-3"><input type="checkbox" id="pe-notify" checked> Notify ${esc(u.first)} in-app</label>`,
        actions: [{ label: "Keep editing", value: null }, { label: "Save " + d.count + " change" + (d.count === 1 ? "" : "s"), cls: "btn-primary",
          validate: (m) => { const v = m.querySelector("#pe-reason").value.trim(); const ok = !S.state.config.reasonRequired || !!v; m.querySelector("#pe-err").hidden = ok; m.querySelector("#pe-reason").classList.toggle("invalid", !ok); return ok; },
          value: (m) => ({ reason: m.querySelector("#pe-reason").value.trim(), exp: m.querySelector("#pe-exp").value, notify: m.querySelector("#pe-notify").checked }) }] });
      if (!r) return;
      const now = S.now();
      Object.keys(pe.work).forEach(k => { const prev = (u.overrides || {})[k]; if (!prev || prev.type !== pe.work[k].type) pe.work[k] = { type: pe.work[k].type, by: me.id, at: now, reason: r.reason, expires: r.exp || undefined }; else pe.work[k] = prev; });
      u.overrides = pe.work;
      d.add.forEach(k => S.log(P.template(u.role).has(k) ? "hr-core.permission.override_cleared" : "hr-core.permission.override_granted", u.id, (P.template(u.role).has(k) ? "Restored " : "Granted ") + P.label(k) + ".", { reason: r.reason, key: k, before: { [k]: false }, after: { [k]: true } }));
      d.del.forEach(k => S.log(P.template(u.role).has(k) ? "hr-core.permission.override_revoked" : "hr-core.permission.override_cleared", u.id, (P.template(u.role).has(k) ? "Revoked " : "Removed added permission ") + P.label(k) + ".", { reason: r.reason, key: k, before: { [k]: true }, after: { [k]: false } }));
      if (r.notify) S.notify(u.id, "Your permissions changed", F.name(me) + " updated " + F.plural(d.count, "permission") + ": " + r.reason, "#/access-history");
      S.save(); pe = null;
      UI.toast("Permissions saved", F.name(u) + " now has the new access. This is saved in the activity log.");
      R.go("#/users/" + u.id + "?tab=access");
    };
  }
})();
