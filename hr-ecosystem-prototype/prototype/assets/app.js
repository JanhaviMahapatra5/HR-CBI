/* =========================================================================
   HR Ecosystem — core: store, permission engine, UI kit, router, shell.
   Prototype only: all data lives in the browser (localStorage).
   Nothing here sends email, calls Paycom or authenticates for real.
   ========================================================================= */
(function () {
  const SEED = window.HR_SEED;
  const LS_KEY = "hr-eco-prototype-v1";
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ======================= STORE ======================= */
  const S = {
    state: null,
    init() {
      try { this.state = JSON.parse(localStorage.getItem(LS_KEY)); } catch (e) { this.state = null; }
      if (!this.state || this.state.v !== 5) this.state = this.fresh();
    },
    fresh() {
      return {
        v: 5,
        users: clone(SEED.USERS),
        departments: clone(SEED.DEPARTMENTS),
        templates: clone(SEED.TEMPLATES),
        templateMeta: clone(SEED.TEMPLATE_META),
        audit: clone(SEED.AUDIT),
        notifications: clone(SEED.NOTIFICATIONS),
        config: clone(SEED.CONFIG),
        paf: clone(SEED.POSITION_REQUESTS),
        budgets: clone(SEED.BUDGETS),
        postings: clone(SEED.POSTINGS), candidates: clone(SEED.CANDIDATES), interviews: clone(SEED.INTERVIEWS), offers: clone(SEED.OFFERS), onboarding: clone(SEED.ONBOARDING), tasks: clone(SEED.TASKS),
        session: null,
        ui: { theme: "light", collapsed: false, inspector: false },
        seq: { user: 100, ev: 10500, n: 100 }
      };
    },
    save() { localStorage.setItem(LS_KEY, JSON.stringify(this.state)); },
    reset() { const ui = this.state.ui; this.state = this.fresh(); this.state.ui = ui; this.save(); },
    user(id) { return this.state.users.find(u => u.id === id); },
    dept(id) { return this.state.departments.find(d => d.id === id); },
    me() { return this.state.session ? this.user(this.state.session.userId) : null; },
    now() { const real = new Date(); const demo = new Date(SEED.TODAY); return (real > demo ? real : demo).toISOString().slice(0, 19); },
    nextId(kind) { this.state.seq[kind] += 1; return this.state.seq[kind]; },
    log(event, target, detail, extra) {
      const me = this.me();
      const ev = Object.assign({ id: "EV-" + this.nextId("ev"), at: this.now(), actor: me ? me.id : "system", event, module: event.split(".")[0].toUpperCase(),
        target, detail, ip: "10.20.0.1 (prototype)" }, extra || {});
      if (me && me.delegation) ev.onBehalfOf = me.delegation.actingFor;
      this.state.audit.unshift(ev);
      return ev;
    },
    notify(to, title, body, link) {
      this.state.notifications.unshift({ id: "n-" + this.nextId("n"), to, at: this.now(), title, body, link, read: false });
    }
  };

  /* ======================= PERMISSION ENGINE =======================
     effective(user) = (template(role) + grants - revokes)
     ceiling: a grantor can only grant keys in their own effective set.
  =================================================================== */
  const P = {
    catalog: SEED.CATALOG,
    template(role) { return new Set(S.state.templates[role] || []); },
    effective(user) {
      if (!user) return new Set();
      const set = this.template(user.role);
      Object.entries(user.overrides || {}).forEach(([k, o]) => { if (o.type === "grant") set.add(k); else set.delete(k); });
      return set;
    },
    has(user, key) { return this.effective(user).has(key); },
    can(key) { return this.has(S.me(), key); },
    source(user, key) {
      const o = (user.overrides || {})[key];
      if (o) return o.type;
      return this.template(user.role).has(key) ? "template" : "none";
    },
    label(key) {
      const parts = key.split("."); const action = parts.pop(); const res = parts.join(".");
      const r = SEED.CATALOG.find(c => c.key === res);
      return (r ? r.name : res) + " · " + (SEED.ACTION_LABEL[action] || action);
    },
    creatableRoles(actor) {
      if (!actor || !this.has(actor, "hr-core.user.create")) return [];
      const cfg = S.state.config;
      if (actor.role === "superadmin") return cfg.superadminCreatesAllRoles ? ["director", "coo", "finance", "hr", "delegate"] : ["director"];
      if (actor.role === "director") return ["coo", "finance", "hr", "delegate"];
      if (["coo", "finance", "hr"].includes(actor.role)) return cfg.managersCreateDelegates ? ["delegate"] : [];
      return [];
    },
    /* creation-chain scope (assumption A-10) */
    inScope(actor, target) {
      if (!actor || !target) return false;
      if (actor.role === "superadmin") return true;
      if (actor.id === target.id) return true;
      let cur = target, guard = 0;
      while (cur && cur.createdBy && guard++ < 20) { if (cur.createdBy === actor.id) return true; cur = S.user(cur.createdBy); }
      return false;
    },
    visibleUsers(actor) { return S.state.users.filter(u => this.inScope(actor, u)); },
    canEditUser(actor, target) {
      if (actor.id === target.id || target.role === "superadmin") return false;
      return this.inScope(actor, target) && this.has(actor, "hr-core.user.edit");
    },
    canManagePerms(actor, target) {
      if (S.state.config.selfProtection && actor.id === target.id) return false;
      if (target.role === "superadmin") return false;
      return this.inScope(actor, target) && this.has(actor, "hr-core.user.manage");
    },
    templateEditors(role) {
      if (role === "superadmin") return [];
      const r = ["superadmin"]; if (S.state.config.directorEditsSubordinateTemplates && role !== "director") r.push("director"); return r;
    },
    canEditTemplate(actor, role) {
      if (!actor || role === "superadmin") return false;
      if (!this.has(actor, "hr-core.role-template.edit")) return false;
      return this.templateEditors(role).includes(actor.role);
    },
    /* Can actor put `key` on someone? (no escalation) */
    grantable(actor, key) { return actor.role === "superadmin" || this.has(actor, key); },
    usersOnTemplate(role) { return S.state.users.filter(u => u.role === role && u.status !== "deactivated"); }
  };

  /* ======================= FORMAT ======================= */
  const L = SEED.LOCALE;
  const F = {
    date(iso) { if (!iso) return "—"; return new Date(iso).toLocaleDateString(L.lang, { month: "short", day: "numeric", year: "numeric" }); },
    dateTime(iso) { if (!iso) return "—"; return new Date(iso).toLocaleString(L.lang, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }); },
    time(iso) { return new Date(iso).toLocaleTimeString(L.lang, { hour: "numeric", minute: "2-digit" }); },
    money(n) { return n == null || n === "" ? "—" : Number(n).toLocaleString(L.lang, { style: "currency", currency: L.currency, maximumFractionDigits: 0 }); },
    rel(iso) {
      if (!iso) return "Never";
      const diff = (new Date(S.now()) - new Date(iso)) / 1000;
      if (diff < 60) return "Just now";
      if (diff < 3600) return Math.floor(diff / 60) + " min ago";
      if (diff < 86400) return Math.floor(diff / 3600) + " h ago";
      if (diff < 86400 * 7) return Math.floor(diff / 86400) + " d ago";
      return F.date(iso);
    },
    /* "1 position", "3 positions": the last word of the phrase takes the plural */
    plural(n, phrase, many) { return n + " " + (n === 1 ? phrase : (many || phrase + "s")); },
    name(u) { return u ? u.first + " " + u.last : "System"; },
    initials(u) { return u ? (u.first[0] + u.last[0]).toUpperCase() : "SY"; }
  };

  /* ======================= ICONS (single line-icon set) ======================= */
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.3 2.9-6 6.5-6s6.5 2.7 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.3c2.1.8 3.5 2.9 3.5 5.7"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    userPlus: '<circle cx="10" cy="8" r="4"/><path d="M2 21c0-4.4 3.6-7 8-7 1.6 0 3.1.3 4.3 1"/><path d="M19 14v6M16 17h6"/>',
    shield: '<path d="M12 3 4 6v6c0 4.8 3.4 8.4 8 9 4.6-.6 8-4.2 8-9V6l-8-3z"/><path d="m9 12 2 2 4-4"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
    activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    fileCheck: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5"/><path d="m9 15 2 2 4-4"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    minus: '<path d="M6 12h12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    chevronLeft: '<path d="m15 6-6 6 6 6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="m3.5 6 8.5 7 8.5-7"/>',
    send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
    filter: '<path d="M4 5h16l-6 8v6l-4-2v-4z"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    sidebar: '<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M9 4v16"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    branch: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="9" r="2"/><path d="M6 7v10M18 11c0 4-6 3-11 6"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="1.5"/><path d="M9 7V5h6v2M3 12h18"/>',
    dollar: '<path d="M12 3v18M16.5 7.5c-.6-1.5-2.4-2.5-4.5-2.5-2.5 0-4.5 1.3-4.5 3.3 0 4.7 9 2.4 9 7.2 0 2-2 3.5-4.5 3.5-2.3 0-4.2-1.1-4.8-2.8"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="1.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="1.5"/><path d="M9 4V3h6v1M9 11h6M9 15h4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.3 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.5 4.5-1.2M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.9-3.5M4 4v4h4M4 13a8 8 0 0 0 14.9 3.5M20 20v-4h-4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="1.5"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    sparkle: '<path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
  };
  const icon = (name, cls) => `<svg class="icon ${cls || ""}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;

  /* ======================= UI KIT ======================= */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ROLES = SEED.ROLES;
  const UI = {
    esc, icon,
    avatar(u, size) { const r = ROLES[u ? u.role : "superadmin"]; return `<span class="avatar ${size ? "avatar-" + size : ""}" style="background:${r.color}" aria-hidden="true">${F.initials(u)}</span>`; },
    person(u, meta) {
      if (!u) return `<span class="muted">System</span>`;
      return `<div class="person">${UI.avatar(u, "sm")}<div style="min-width:0"><div class="person-name">${esc(F.name(u))}</div>${meta !== false ? `<div class="person-meta">${esc(meta || u.email)}</div>` : ""}</div></div>`;
    },
    roleChip(role) { const r = ROLES[role]; return `<span class="role-chip"><i style="background:${r.color}"></i>${r.name}</span>`; },
    userStatus(s) {
      const m = { active: ["badge-success", "Active"], invited: ["badge-info", "Invitation sent"], suspended: ["badge-warning", "Suspended"], deactivated: ["", "Deactivated"] }[s] || ["", s];
      return `<span class="badge ${m[0]}">${m[1]}</span>`;
    },
    modStatus(s) { const m = SEED.STATUS[s] || SEED.STATUS.unknown; return `<span class="badge ${m.cls}" title="${esc(m.note)}">${m.label}</span>`; },
    assumption(id, text) { const a = (SEED.ASSUMPTIONS || []).find(x => x.id === id); const t = text || (a && (a.text || a.title)) || "Design assumption — configurable, pending client confirmation"; return `<span class="tag tag-assumption" tabindex="0" role="note" title="${esc(id + ": " + t)}" aria-label="${esc("To confirm with the client (" + id + "): " + t)}">To confirm</span>`; },
    /* "What needs your attention": items {tone, icon, title, sub, href, cta, primary}; shows the first `max`, the rest behind "Show all" */
    todos(items, opts) {
      opts = opts || {}; const max = opts.max || 5, id = "td" + Math.random().toString(36).slice(2, 7);
      const row = (t, i) => `<li class="list-item" ${i >= max ? `data-more="${id}" hidden` : ""} style="align-items:center"><span class="feed-icon ${t.tone || "info"}">${icon(t.icon || "arrowRight", "icon-sm")}</span><div class="grow"><div style="font-weight:600;font-size:var(--fs-14)">${t.title}</div>${t.sub ? `<div class="secondary" style="font-size:var(--fs-13)">${t.sub}</div>` : ""}</div>${t.href ? `<a class="btn ${t.primary === false ? "" : "btn-primary"}" href="${t.href}">${esc(t.cta || "Open")}</a>` : ""}</li>`;
      return `<div class="card"><div class="card-head"><div class="card-title">${esc(opts.title || "What needs your attention")}</div>${items.length ? `<span class="badge ${items.length ? "badge-info" : ""} no-dot">${items.length} to do</span>` : ""}</div>
        ${items.length ? `<ul class="list">${items.map(row).join("")}</ul>${items.length > max ? `<button class="btn btn-ghost show-more-btn" onclick="document.querySelectorAll('[data-more=${id}]').forEach(e=>e.hidden=false);this.remove()">Show all ${items.length} items</button>` : ""}`
          : UI.empty("check", opts.emptyTitle || "You're all caught up", opts.emptyText || "Nothing needs your attention right now.")}</div>`;
    },
    /* up to 4 summary numbers: [{label, value, meta, href, icon}] */
    stats(list) { return `<div class="grid g-${Math.min(list.length, 4)}">${list.map(k => { const inner = `<span class="kpi-label">${k.icon ? icon(k.icon, "icon-sm") : ""}${esc(k.label)}</span><span class="kpi-value">${k.value}</span>${k.meta ? `<span class="kpi-meta">${k.meta}</span>` : ""}`; return k.href ? `<a class="card kpi clickable" href="${k.href}" style="color:inherit;text-decoration:none">${inner}</a>` : `<div class="card kpi">${inner}</div>`; }).join("")}</div>`; },
    /* secondary information, closed by default */
    more(title, html, opts) { opts = opts || {}; return `<details class="more"${opts.open ? " open" : ""}${opts.id ? ` id="${opts.id}"` : ""}><summary>${opts.rawTitle ? title : esc(title)}${opts.hint ? `<span class="more-hint">${esc(opts.hint)}</span>` : `<span class="more-hint">Click to show</span>`}</summary><div class="more-body">${html}</div></details>`; },
    invStatus(s) {
      const m = { "Completed": "badge-success", "In progress": "badge-info", "Needs review": "badge-warning", "Blocked": "badge-danger", "Not started": "" }[s];
      return `<span class="badge ${m}">${s}</span>`;
    },
    empty(ic, title, text, action) { return `<div class="empty"><div class="empty-icon">${icon(ic, "icon-lg")}</div><h3>${esc(title)}</h3><p>${esc(text)}</p>${action || ""}</div>`; },
    crumbs(list) {
      return `<nav class="breadcrumbs" aria-label="Breadcrumb">${list.map((c, i) => (i ? icon("chevronRight") : "") + (c[1] && i < list.length - 1 ? `<a href="${c[1]}">${esc(c[0])}</a>` : `<span>${esc(c[0])}</span>`)).join("")}</nav>`;
    },
    pageHeader({ crumbs, title, sub, actions }) {
      return `${crumbs ? UI.crumbs(crumbs) : ""}<div class="page-header"><div class="titles"><h1 class="page-title">${title}</h1>${sub ? `<p class="page-sub">${sub}</p>` : ""}</div>${actions ? `<div class="page-actions">${actions}</div>` : ""}</div>`;
    },

    /* ---- Toasts ---- */
    toast(title, body, type) {
      let host = document.querySelector(".toasts");
      if (!host) { host = document.createElement("div"); host.className = "toasts"; host.setAttribute("role", "status"); host.setAttribute("aria-live", "polite"); document.body.appendChild(host); }
      const el = document.createElement("div");
      el.className = "toast " + (type || "success");
      el.innerHTML = `${icon(type === "error" ? "alert" : type === "info" ? "info" : "check")}<div><div class="t-title">${esc(title)}</div>${body ? `<div class="t-body">${esc(body)}</div>` : ""}</div>`;
      host.appendChild(el);
      setTimeout(() => { el.style.transition = "opacity .2s"; el.style.opacity = "0"; setTimeout(() => el.remove(), 220); }, 6500);
    },

    /* ---- Modal: returns Promise resolving to the clicked action value (or null) ---- */
    modal({ title, sub, body, actions, size, iconName, tone, onMount }) {
      return new Promise(resolve => {
        const scrim = document.createElement("div");
        scrim.className = "scrim";
        scrim.innerHTML = `<div class="modal ${size || ""}" role="dialog" aria-modal="true" aria-labelledby="m-title">
          <div class="modal-head">${iconName ? `<div class="modal-icon ${tone || "info"}">${icon(iconName)}</div>` : ""}<div style="flex:1"><h2 id="m-title">${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ""}</div>
          <button class="btn btn-ghost btn-icon btn-sm" data-close aria-label="Close">${icon("x")}</button></div>
          <div class="modal-body">${body || ""}</div>
          <div class="modal-foot">${(actions || [{ label: "Close", value: null }]).map((a, i) => `<button class="btn ${a.cls || ""}" data-i="${i}">${a.label}</button>`).join("")}</div></div>`;
        const close = (v) => { document.removeEventListener("keydown", onKey); scrim.remove(); resolve(v); };
        const onKey = (e) => { if (e.key === "Escape") close(null); };
        document.addEventListener("keydown", onKey);
        scrim.addEventListener("click", e => { if (e.target === scrim || e.target.closest("[data-close]")) close(null); });
        scrim.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => {
          const a = actions[+b.dataset.i];
          if (a.validate && !a.validate(scrim)) return;
          close(a.value === undefined ? a.label : (typeof a.value === "function" ? a.value(scrim) : a.value));
        }));
        document.body.appendChild(scrim);
        const first = scrim.querySelector("input, textarea, select") || scrim.querySelector(".modal-foot .btn:last-child");
        if (first) first.focus();
        if (onMount) onMount(scrim);
      });
    },
    confirm({ title, body, confirmLabel, danger, reason }) {
      const reasonField = reason ? `<div class="field mt-4"><label for="m-reason">Reason<span class="req">*</span></label><textarea class="textarea" id="m-reason" placeholder="Write a short reason. It is saved with the record."></textarea><div class="error-text" id="m-reason-err" hidden>${icon("alert", "icon-sm")}Please write a reason before continuing.</div></div>` : "";
      return UI.modal({
        title, body: `<p>${body}</p>${reasonField}`, iconName: danger ? "alert" : "info", tone: danger ? "danger" : "info",
        actions: [{ label: "Cancel", value: null }, { label: confirmLabel || "Confirm", cls: danger ? "btn-danger" : "btn-primary",
          validate: (m) => { if (!reason) return true; const v = m.querySelector("#m-reason").value.trim(); m.querySelector("#m-reason-err").hidden = !!v; m.querySelector("#m-reason").classList.toggle("invalid", !v); return !!v; },
          value: (m) => reason ? { ok: true, reason: m.querySelector("#m-reason").value.trim() } : { ok: true } }]
      });
    },

    /* ---- Drawer ---- */
    drawer({ title, body, foot, onMount }) {
      const scrim = document.createElement("div");
      scrim.className = "scrim drawer-scrim";
      scrim.innerHTML = `<aside class="drawer" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="drawer-head"><h2>${title}</h2><button class="btn btn-ghost btn-icon btn-sm" data-close aria-label="Close">${icon("x")}</button></div><div class="drawer-body">${body}</div>${foot ? `<div class="drawer-foot">${foot}</div>` : ""}</aside>`;
      const close = () => { document.removeEventListener("keydown", onKey); scrim.remove(); };
      const onKey = (e) => { if (e.key === "Escape") close(); };
      document.addEventListener("keydown", onKey);
      scrim.addEventListener("click", e => { if (e.target === scrim || e.target.closest("[data-close]")) close(); });
      document.body.appendChild(scrim);
      if (onMount) onMount(scrim, close);
      return close;
    },

    /* ---- Popover menu ---- */
    menu(anchor, items) {
      document.querySelectorAll(".menu.popover").forEach(m => m.remove());
      const m = document.createElement("div");
      m.className = "menu popover";
      m.innerHTML = items.map((it, i) => it === "-" ? "<hr>" : it.header ? `<div class="menu-label">${esc(it.header)}</div>` : `<button data-i="${i}" class="${it.danger ? "danger" : ""}">${it.icon ? icon(it.icon) : ""}${esc(it.label)}</button>`).join("");
      document.body.appendChild(m);
      const r = anchor.getBoundingClientRect();
      const w = m.offsetWidth;
      m.style.top = (window.scrollY + r.bottom + 4) + "px";
      m.style.left = Math.max(8, Math.min(window.scrollX + r.right - w, window.innerWidth - w - 8)) + "px";
      const off = (e) => { if (!m.contains(e.target) && e.target !== anchor) { m.remove(); document.removeEventListener("mousedown", off); } };
      setTimeout(() => document.addEventListener("mousedown", off), 0);
      m.querySelectorAll("[data-i]").forEach(b => b.addEventListener("click", () => { m.remove(); document.removeEventListener("mousedown", off); items[+b.dataset.i].onClick(); }));
    },

    /* ---- CSV export (local file generated in the browser) ---- */
    downloadCsv(filename, rows) {
      const csv = rows.map(r => r.map(c => `"${String(c == null ? "" : c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      a.download = filename; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  };

  /* ======================= ROUTER ======================= */
  const routes = [];
  const R = {
    add(pattern, def) {
      const keys = [];
      const rx = new RegExp("^" + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return "([^/]+)"; }) + "$");
      routes.push({ pattern, rx, keys, def });
    },
    parse() {
      const raw = location.hash.replace(/^#/, "") || "/";
      const [path, qs] = raw.split("?");
      const query = Object.fromEntries(new URLSearchParams(qs || ""));
      for (const r of routes) {
        const m = path.match(r.rx);
        if (m) { const params = {}; r.keys.forEach((k, i) => params[k] = decodeURIComponent(m[i + 1])); return { route: r, params, query, path }; }
      }
      return { route: null, params: {}, query, path };
    },
    go(hash) { if (location.hash === hash) render(); else location.hash = hash; },
    current: null
  };

  /* ======================= NAVIGATION PER ROLE ======================= */
  const NAV = {
    superadmin: [
      { items: [{ label: "Dashboard", icon: "home", href: "#/dashboard" }] },
      { title: "Administration", items: [
        { label: "Users", icon: "users", href: "#/users", perm: "hr-core.user.view", count: () => S.state.users.filter(u => u.status === "invited").length || null },
        { label: "Roles and access", icon: "shield", href: "#/roles", perm: "hr-core.role-template.view" },
        { label: "Organization", icon: "building", href: "#/org", perm: "hr-core.department.view" },
        { label: "Activity log", icon: "activity", href: "#/audit", perm: "hr-core.audit-log.view" },
        { label: "System overview", icon: "layers", href: "#/modules" }] },
      { title: "Requests (view only)", items: [{ label: "Position requests", icon: "file", href: "#/requests", perm: "hr-req.position-request.view" }] }
    ],
    director: [
      { items: [{ label: "Dashboard", icon: "home", href: "#/dashboard" }] },
      { title: "Decisions", items: [
        { label: "Waiting for my approval", icon: "fileCheck", href: "#/approvals", perm: "hr-req.leadership-approval.view", count: () => window.HR.W ? window.HR.W.queueFor(S.me()).length || null : null },
        { label: "All position requests", icon: "file", href: "#/requests", perm: "hr-req.position-request.view" },
        { label: "Hire approvals", icon: "shield", href: "#/offers?tab=pending", perm: "hr-recruit.offer.approve", count: () => S.state.offers.filter(o => o.status === "pending").length || null },] },
      { title: "Hiring", items: [
        { label: "Job postings", icon: "briefcase", href: "#/postings", perm: "hr-post.job-posting.view" },
        { label: "Candidates", icon: "users", href: "#/candidates", perm: "hr-recruit.candidate.view" },
        { label: "New hires", icon: "clipboard", href: "#/onboarding", perm: "onboard.plan.view" }] },
      { title: "People and access", items: [
        { label: "Users", icon: "users", href: "#/users", perm: "hr-core.user.view" },
        { label: "Roles and access", icon: "shield", href: "#/roles", perm: "hr-core.role-template.view" },
        { label: "Departments", icon: "grid", href: "#/departments", perm: "hr-core.department.view" },
        { label: "Activity log", icon: "activity", href: "#/activity", perm: "hr-core.audit-log.view" }] }
    ],
    coo: [
      { items: [{ label: "Dashboard", icon: "home", href: "#/dashboard" }] },
      { title: "Decisions", items: [
        { label: "Waiting for my approval", icon: "fileCheck", href: "#/approvals", perm: "hr-req.leadership-approval.view", count: () => window.HR.W ? window.HR.W.queueFor(S.me()).length || null : null },
        { label: "All position requests", icon: "file", href: "#/requests", perm: "hr-req.position-request.view" },
        { label: "Hire approvals", icon: "shield", href: "#/offers?tab=pending", perm: "hr-recruit.offer.approve", count: () => S.state.offers.filter(o => o.status === "pending").length || null },] },
      { title: "Hiring", items: [
        { label: "Job postings", icon: "briefcase", href: "#/postings", perm: "hr-post.job-posting.view" },
        { label: "Candidates", icon: "users", href: "#/candidates", perm: "hr-recruit.candidate.view" },
        { label: "New hires", icon: "clipboard", href: "#/onboarding", perm: "onboard.plan.view" }] },
      { title: "My team", items: [{ label: "My assistants (Delegates)", icon: "users", href: "#/users", perm: "hr-core.user.view" }, { label: "Tasks I assigned", icon: "clipboard", href: "#/tasks", count: () => S.state.tasks.filter(t => t.assignedBy === S.me().id && t.status === "submitted").length || null }] }
    ],
    finance: [
      { items: [{ label: "Dashboard", icon: "home", href: "#/dashboard" }] },
      { title: "Budget checks", items: [
        { label: "Waiting for my check", icon: "dollar", href: "#/finance/queue", perm: "hr-req.finance-verification.view", count: () => window.HR.W ? window.HR.W.byStage("finance").length || null : null },
        { label: "Budget reports", icon: "file", href: "#/finance/reports", perm: "hr-core.report.view" },
        { label: "All position requests", icon: "list", href: "#/requests", perm: "hr-req.position-request.view" }] },
      { title: "My team", items: [{ label: "My assistants (Delegates)", icon: "users", href: "#/users", perm: "hr-core.user.view" }, { label: "Tasks I assigned", icon: "clipboard", href: "#/tasks", count: () => S.state.tasks.filter(t => t.assignedBy === S.me().id && t.status === "submitted").length || null }] }
    ],
    hr: [
      { items: [{ label: "Dashboard", icon: "home", href: "#/dashboard" }] },
      { title: "Requests", items: [{ label: "Position requests", icon: "file", href: "#/requests", perm: "hr-req.position-request.view", count: () => window.HR.W ? S.state.paf.filter(p => p.stage === "returned" || p.stage === "hr").length || null : null }] },
      { title: "Hiring", items: [
        { label: "Job postings", icon: "briefcase", href: "#/postings", perm: "hr-post.job-posting.view", count: () => (window.HR.RC ? window.HR.RC.readyToPost().length : 0) || null },
        { label: "Candidates", icon: "users", href: "#/candidates", perm: "hr-recruit.candidate.view", count: () => S.state.candidates.filter(c => c.stage === "applied").length || null },
        { label: "Interviews", icon: "calendar", href: "#/interviews", perm: "hr-recruit.interview.view" },
        { label: "Job offers", icon: "fileCheck", href: "#/offers", perm: "hr-recruit.offer.view", count: () => S.state.offers.filter(o => o.status === "authorized" || o.status === "returned").length || null }] },
      { title: "New employees", items: [{ label: "New hires", icon: "clipboard", href: "#/onboarding", perm: "onboard.plan.view" }] },
      { title: "My team", items: [{ label: "My assistants (Delegates)", icon: "userPlus", href: "#/users", perm: "hr-core.user.view" }, { label: "Tasks I assigned", icon: "clipboard", href: "#/tasks", count: () => S.state.tasks.filter(t => t.assignedBy === S.me().id && t.status === "submitted").length || null }] }
    ],
    delegate: [
      { items: [{ label: "Dashboard", icon: "home", href: "#/dashboard" }] },
      { title: "My work", items: [
        { label: "My tasks", icon: "clipboard", href: "#/tasks", count: () => S.state.tasks.filter(t => t.assignedTo === S.me().id && ["open", "in_progress", "returned"].includes(t.status)).length || null },
        { label: "My records", icon: "users", href: "#/my-records" },
        { label: "My past work", icon: "clock", href: "#/tasks/history" }] },
      { title: "Records I can open", items: [
        { label: "Candidates", icon: "users", href: "#/candidates", perm: "hr-recruit.candidate.view" },
        { label: "Interviews", icon: "calendar", href: "#/interviews", perm: "hr-recruit.interview.view" },
        { label: "Budget checks", icon: "dollar", href: "#/finance/queue", perm: "hr-req.finance-verification.view" }] }
    ]
  };
  const PROTO_NAV = { title: "Prototype", items: [
    { label: "Client demo guide", icon: "play", href: "#/system/demo" },
    { label: "Screen inventory", icon: "list", href: "#/system/inventory" },
    { label: "Design system", icon: "grid", href: "#/system/design" }] };

  /* ======================= SHELL ======================= */
  function navHtml(me, path) {
    const sections = NAV[me.role] || [];
    let best = "";
    sections.forEach(sec => sec.items.forEach(it => { const b = it.href.slice(1).split("?")[0]; if ((path === b || (b !== "/dashboard" && path.startsWith(b + "/"))) && b.length > best.length) best = b; }));
    return sections.map(sec => {
      const items = sec.items.filter(it => !it.perm || P.has(me, it.perm));
      if (!items.length) return "";
      return (sec.title ? `<div class="nav-section">${sec.title}</div>` : "") + items.map(it => {
        const base = it.href.slice(1).split("?")[0];
        const active = base === best;
        const c = it.count ? it.count() : null;
        return `<a class="nav-item ${active ? "active" : ""}" href="${it.href}" title="${esc(it.label)}">${icon(it.icon)}<span class="nav-label">${esc(it.label)}</span>${c ? `<span class="count">${c}</span>` : ""}${it.phase ? `<span class="phase-tag" title="Planned in phase ${it.phase}">P${it.phase}</span>` : ""}</a>`;
      }).join("");
    }).join("");
  }

  function userOptions(me) {
    return SEED.ROLE_ORDER.map(role => {
      const us = S.state.users.filter(u => u.role === role && u.status === "active");
      if (!us.length) return "";
      return `<optgroup label="${ROLES[role].name}">${us.map(u => `<option value="${u.id}" ${u.id === me.id ? "selected" : ""}>${esc(F.name(u))} — ${esc(ROLES[role].name)}</option>`).join("")}</optgroup>`;
    }).join("");
  }

  function delegateBanner(me) {
    if (me.role !== "delegate" || !me.delegation) return "";
    const by = S.user(me.delegation.actingFor);
    return `<div class="banner banner-info" style="border-radius:0;border-width:0 0 1px 0">${icon("info")}<div class="grow"><span class="banner-title">You are working on behalf of ${esc(F.name(by))}.</span> You can work on: ${esc(me.delegation.scope)}. Your access ends on ${F.date(me.delegation.expiresAt)}. ${UI.assumption("A-03", "Delegate access expiry is a design assumption.")}</div></div>`;
  }

  function shell(me, path, page) {
    const unread = S.state.notifications.filter(n => n.to === me.id && !n.read && (!window.HR.notifVisible || window.HR.notifVisible(me, n))).length;
    const ui = S.state.ui;
    return `
    <div class="shell ${ui.collapsed ? "collapsed" : ""}" id="shell">
      <aside class="sidebar" aria-label="Main navigation">
        <div class="brand"><div class="brand-mark">HE</div><div class="brand-text"><div class="brand-name">HR Ecosystem</div><div class="brand-sub">Harborview Services (sample)</div></div></div>
        <nav class="nav">${navHtml(me, path)}</nav>
        <div class="sidebar-foot"><button class="nav-item" id="collapse-btn" title="Collapse sidebar">${icon("sidebar")}<span class="nav-label hide-c">Collapse</span></button></div>
      </aside>
      <div class="main">
        <div class="demo-bar" role="region" aria-label="Prototype controls">
          <span class="demo-tag">Prototype</span>
          <label for="view-as" class="hide-sm">Viewing as</label>
          <select id="view-as" aria-label="Switch demo user">${userOptions(me)}</select>
          <span class="grow" style="flex:1"></span>
          <span class="hide-sm" style="opacity:.8">Sample data only</span>
          <a href="#/system/demo">${icon("play", "icon-sm")}Demo guide</a>
          <button id="reset-demo" title="Restore the original sample data">${icon("refresh", "icon-sm")}Reset data</button>
        </div>
        <header class="topbar">
          <button class="btn btn-ghost btn-icon mobile-only" id="nav-toggle" aria-label="Open navigation">${icon("menu")}</button>
          <div class="global-search"><label class="sr-only" for="gsearch">Search</label>${icon("search")}<input class="input input-sm" id="gsearch" placeholder="Search for a person or request" autocomplete="off"></div>
          <div class="grow"></div>
          <a class="top-btn" href="#/help" title="Help">${icon("help")}<span class="top-label">Help</span></a>
          <button class="top-btn" id="notif-btn" aria-label="Notifications (${unread} unread)">${icon("bell")}<span class="top-label">Notifications</span>${unread ? `<span class="count">${unread}</span>` : ""}</button>
          <button class="top-btn" id="user-btn" style="padding:0 10px 0 6px;height:52px" aria-label="My account: ${esc(F.name(me))}">${UI.avatar(me, "sm")}<span class="hide-sm" style="text-align:left;line-height:1.2"><span style="display:block;font-size:var(--fs-13)">${esc(F.name(me))}</span><span style="display:block;font-size:var(--fs-11);color:var(--text-muted)">${ROLES[me.role].name}</span></span>${icon("chevronDown", "icon-sm")}</button>
        </header>
        ${delegateBanner(me)}
        <main class="content" id="content">${page}</main>
      </div>
    </div>`;
  }

  function bindShell(me) {
    const $ = (s) => document.querySelector(s);
    $("#collapse-btn").onclick = () => { S.state.ui.collapsed = !S.state.ui.collapsed; S.save(); $("#shell").classList.toggle("collapsed"); };
    $("#nav-toggle").onclick = () => $("#shell").classList.toggle("nav-open");
    $("#view-as").onchange = (e) => { S.state.session = { userId: e.target.value }; S.save(); const u = S.me(); UI.toast("Now viewing as " + F.name(u), ROLES[u.role].name + " — navigation and actions follow this user's permissions.", "info"); R.go("#/dashboard"); };
    $("#reset-demo").onclick = async () => {
      const r = await UI.confirm({ title: "Reset sample data?", body: "All changes made during this demo (new users, permission edits, audit entries) will be discarded and the original sample data restored.", confirmLabel: "Reset data", danger: true });
      if (r) { const sid = S.state.session; S.reset(); S.state.session = sid && S.user(sid.userId) ? sid : { userId: "u-001" }; S.save(); UI.toast("Sample data restored"); render(); }
    };
    $("#notif-btn").onclick = () => openNotifications(me);
    $("#user-btn").onclick = (e) => UI.menu(e.currentTarget, [
      { header: F.name(me) + " · " + ROLES[me.role].name },
      { label: "My profile", icon: "user", onClick: () => R.go("#/profile") },
      { label: "Account settings", icon: "settings", onClick: () => R.go("#/settings") },
      { label: "Access history", icon: "clock", onClick: () => R.go("#/access-history") },
      "-",
      { label: "Sign out", icon: "logout", onClick: () => { S.log("hr-core.auth.signed_out", me.id, "Signed out."); S.state.session = null; S.save(); R.go("#/login"); } }
    ]);
    const gs = $("#gsearch");
    gs.addEventListener("input", () => globalSearch(gs, me));
    gs.addEventListener("focus", () => globalSearch(gs, me));
    gs.addEventListener("keydown", (e) => { if (e.key === "Escape") { gs.blur(); document.querySelectorAll(".menu.popover").forEach(m => m.remove()); } });
  }

  function globalSearch(input, me) {
    const q = input.value.trim().toLowerCase();
    document.querySelectorAll(".menu.popover").forEach(m => m.remove());
    if (q.length < 2) return;
    const items = [];
    P.visibleUsers(me).filter(u => (F.name(u) + " " + u.email + " " + u.title).toLowerCase().includes(q)).slice(0, 5)
      .forEach(u => items.push({ label: F.name(u) + " — " + ROLES[u.role].name, icon: "user", onClick: () => R.go("#/users/" + u.id) }));
    if (P.has(me, "hr-req.position-request.view")) S.state.paf.filter(p => (p.id + " " + p.title).toLowerCase().includes(q)).slice(0, 4)
      .forEach(p => items.push({ label: p.id + " · " + p.title, icon: "file", onClick: () => R.go("#/requests/" + p.id) }));
    window.HR_INVENTORY.filter(s => s.name.toLowerCase().includes(q) && s.status !== "Not started").slice(0, 4)
      .forEach(s => items.push({ label: "Go to: " + s.name, icon: "arrowRight", onClick: () => R.go(s.route) }));
    if (!items.length) items.push({ label: "No matches for “" + input.value + "”", icon: "search", onClick: () => {} });
    UI.menu(input, [{ header: "Results" }].concat(items));
    const m = document.querySelector(".menu.popover"); if (m) { m.style.minWidth = input.offsetWidth + "px"; m.style.left = (input.getBoundingClientRect().left + window.scrollX) + "px"; }
  }

  function openNotifications(me) {
    const list = () => {
      const ns = S.state.notifications.filter(n => n.to === me.id && (!window.HR.notifVisible || window.HR.notifVisible(me, n))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 15);
      if (!ns.length) return UI.empty("bell", "You're all caught up", "New approvals, access changes and invitations will appear here.");
      return `<ul class="list" style="margin:-20px">${ns.map(n => `<li class="list-item" style="${n.read ? "" : "background:var(--bg-selected)"}"><span class="feed-icon ${n.read ? "" : "info"}">${icon("bell", "icon-sm")}</span><div class="grow"><div style="font-weight:600">${esc(n.title)}</div><div class="secondary">${esc(n.body)}</div><div class="row mt-2"><span class="time">${F.rel(n.at)}</span>${n.link ? `<a href="${n.link}" data-nav data-read="${n.id}">Open</a>` : ""}</div></div></li>`).join("")}</ul>`;
    };
    UI.drawer({ title: "Notifications", body: list(), foot: `<a class="btn btn-sm btn-ghost" href="#/notifications" data-nav>View all</a><span class="help" style="flex:1">In-app only. Email is proposed.</span><button class="btn btn-sm" id="mark-all">Mark all read</button>`,
      onMount(el, close) {
        el.querySelector("#mark-all").onclick = () => { S.state.notifications.forEach(n => { if (n.to === me.id) n.read = true; }); S.save(); el.querySelector(".drawer-body").innerHTML = list(); render(); };
        el.addEventListener("click", e => { const rd = e.target.closest("[data-read]"); if (rd) { const n = S.state.notifications.find(x => x.id === rd.dataset.read); if (n) { n.read = true; S.save(); } } if (e.target.closest("[data-nav]")) close(); });
      } });
  }

  /* "To confirm" chips explain themselves on click or Enter */
  const explainChip = (e) => { const t = e.target.closest && e.target.closest(".tag-assumption"); if (!t || (e.type === "keydown" && e.key !== "Enter")) return; e.preventDefault(); e.stopPropagation(); const raw = t.getAttribute("title") || ""; const i = raw.indexOf(": "); UI.toast("To confirm with the client" + (i > 0 ? " (" + raw.slice(0, i) + ")" : ""), i > 0 ? raw.slice(i + 2) : raw, "info"); };
  document.addEventListener("click", explainChip, true); document.addEventListener("keydown", explainChip, true);

  function applyTheme() { document.documentElement.setAttribute("data-theme", S.state.ui.theme); }

  /* ======================= RENDER ======================= */
  function render() {
    const app = document.getElementById("app");
    const { route, params, query, path } = R.parse();
    document.querySelectorAll(".menu.popover, .scrim").forEach(m => m.remove());
    const me = S.me();

    if (!route) { R.go(me ? "#/dashboard" : "#/login"); return; }
    const def = route.def;
    if (def.public) {
      const out = def.render(params, query);
      app.innerHTML = out.html; document.title = out.title + " · HR Ecosystem";
      if (out.mount) out.mount(app);
      window.scrollTo(0, 0); return;
    }
    if (!me) { R.go("#/login"); return; }
    if (me.status !== "active") { S.state.session = null; S.save(); R.go("#/login"); return; }

    let out;
    const denied = (def.perm && !P.has(me, def.perm)) || (def.roles && !def.roles.includes(me.role)) || (def.guard && def.guard(me, params, query));
    if (denied) {
      const reason = typeof denied === "string" ? denied : null;
      out = window.HR_SCREENS.denied(me, { perm: def.perm, reason, path });
    } else {
      out = def.render(params, query, me);
    }
    app.innerHTML = shell(me, path, out.html);
    document.title = (out.title || "HR Ecosystem") + " · HR Ecosystem";
    bindShell(me);
    if (out.mount) out.mount(document.getElementById("content"), me);
    if (!R.current || R.current !== path) window.scrollTo(0, 0);
    R.current = path;
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) { const g = document.getElementById("gsearch"); if (g) { e.preventDefault(); g.focus(); } }
  });

  window.HR = { S, P, F, UI, R, ROLES, SEED, render, icon, esc };
  window.HR_SCREENS = window.HR_SCREENS || {};

  window.addEventListener("DOMContentLoaded", () => {
    S.init(); applyTheme();
    window.addEventListener("hashchange", render);
    render();
  });
})();
