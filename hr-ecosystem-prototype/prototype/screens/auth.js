/* =========================================================================
   PHASE 1 — Authentication and account access
   SCR-001 Login · SCR-002 Forgot password · SCR-003 Invitation · SCR-004 Access denied
   Plus: planned-screen placeholder and the role-aware dashboard dispatcher.
   ========================================================================= */
(function () {
  const { S, P, F, UI, R, ROLES, SEED, icon, esc } = window.HR;
  const DEMO_USERS = ["u-001", "u-002", "u-003", "u-004", "u-005", "u-007"];
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  function authLayout(formHtml, aside) {
    return `<div class="auth">
      <section class="auth-panel">
        <div class="row"><div class="brand-mark">HE</div><div><div class="brand-name">HR Ecosystem</div><div class="brand-sub">Harborview Services (sample organization)</div></div></div>
        <div class="auth-form-wrap"><div class="auth-form">${formHtml}</div></div>
        <div class="row-between help"><span>Prototype for client review · sample data only</span><a href="#/system/demo">Demo guide</a></div>
      </section>
      <aside class="auth-aside">${aside || defaultAside()}</aside>
    </div>`;
  }
  function defaultAside() {
    return `<span class="tag" style="align-self:flex-start">How access works</span>
      <h2>One place for job requests, approvals, hiring and new employees. Each person sees only what their job needs.</h2>
      <ul class="auth-points">
        <li><span class="feed-icon">${icon("branch", "icon-sm")}</span><div><b>Accounts are created from the top down</b>The Superadmin creates the Director. The Director creates the other accounts, and they can add assistants.</div></li>
        <li><span class="feed-icon">${icon("shield", "icon-sm")}</span><div><b>Each role has a standard set of permissions</b>It can be adjusted for one person when needed.</div></li>
        <li><span class="feed-icon">${icon("lock", "icon-sm")}</span><div><b>Nobody can give more access than they have</b>Anything beyond your own access is locked.</div></li>
        <li><span class="feed-icon">${icon("activity", "icon-sm")}</span><div><b>Every change is recorded</b>New accounts, access changes and approvals are saved in the activity log.</div></li>
      </ul>`;
  }
  function fieldErr(id, msg) { return `<div class="error-text" id="${id}" hidden>${icon("alert", "icon-sm")}<span>${msg}</span></div>`; }
  function showErr(root, inputSel, errSel, msg) {
    const i = root.querySelector(inputSel), e = root.querySelector(errSel);
    if (msg) { e.querySelector("span").textContent = msg; e.hidden = false; i.classList.add("invalid"); i.setAttribute("aria-invalid", "true"); }
    else { e.hidden = true; i.classList.remove("invalid"); i.removeAttribute("aria-invalid"); }
    return !msg;
  }

  /* ---------------- SCR-001 Login ---------------- */
  R.add("/login", { public: true, render(_, q) {
    const demo = DEMO_USERS.map(id => { const u = S.user(id); return `<button type="button" class="demo-acc" data-email="${u.email}">${UI.avatar(u, "sm")}<span><b style="display:block;font-weight:600">${ROLES[u.role].name}</b><span class="muted">${esc(F.name(u))}</span></span></button>`; }).join("");
    return { title: "Sign in", html: authLayout(`
      <h1>Sign in</h1>
      <p class="secondary mb-4">Enter your work email and password, then click Sign in.</p>
      ${q.reset ? `<div class="banner banner-success mb-4">${icon("check")}<div>Password updated. Sign in with your new password.</div></div>` : ""}
      <div id="login-alert"></div>
      <form id="login-form" class="stack" novalidate>
        <div class="field"><label for="email">Work email</label><input class="input" id="email" type="email" autocomplete="username" placeholder="name@organization.org" value="${esc(q.email || "")}">${fieldErr("email-err", "")}</div>
        <div class="field"><div class="row-between"><label for="pw">Password</label><a href="#/forgot" class="help">Forgot password?</a></div>
          <div style="position:relative"><input class="input" id="pw" type="password" autocomplete="current-password" placeholder="Enter password" style="padding-right:40px"><button type="button" class="btn btn-ghost btn-icon btn-sm" id="pw-toggle" style="position:absolute;right:3px;top:3px" aria-label="Show password">${icon("eye")}</button></div>
          ${fieldErr("pw-err", "")}</div>
        <label class="check"><input type="checkbox" id="remember"> Keep me signed in on this device</label>
        <button class="btn btn-primary btn-block btn-lg" type="submit">Sign in</button>
      </form>
      <div class="divider">Demo: click a sample person to fill in the form</div>
      <div class="demo-accounts">${demo}</div>
      <p class="help mt-3">${icon("info", "icon-sm")} This is a demo. Any password works for the sample accounts. How people will sign in to the real system is ${UI.assumption("TBD", "Sign-in method is not yet decided — HR-CORE-AUTH.")}.</p>`),
      mount(root) {
        root.querySelectorAll(".demo-acc").forEach(b => b.onclick = () => {
          root.querySelectorAll(".demo-acc").forEach(x => x.classList.remove("selected")); b.classList.add("selected");
          root.querySelector("#email").value = b.dataset.email; root.querySelector("#pw").value = "demo-password"; root.querySelector("#pw").focus();
        });
        root.querySelector("#pw-toggle").onclick = (e) => { const i = root.querySelector("#pw"); i.type = i.type === "password" ? "text" : "password"; e.currentTarget.innerHTML = icon(i.type === "password" ? "eye" : "eyeOff"); };
        root.querySelector("#login-form").onsubmit = (e) => {
          e.preventDefault();
          const email = root.querySelector("#email").value.trim().toLowerCase(), pw = root.querySelector("#pw").value;
          const alert = root.querySelector("#login-alert"); alert.innerHTML = "";
          let ok = showErr(root, "#email", "#email-err", !email ? "Enter your work email." : !emailOk(email) ? "Enter a valid email address, e.g. name@organization.org." : "");
          ok = showErr(root, "#pw", "#pw-err", !pw ? "Enter your password." : "") && ok;
          if (!ok) return;
          const u = S.state.users.find(x => x.email.toLowerCase() === email);
          if (!u) { alert.innerHTML = `<div class="banner banner-danger mb-4">${icon("alert")}<div><span class="banner-title">We couldn't sign you in.</span> Check your email and password. In this prototype, use one of the sample accounts below.</div></div>`; return; }
          if (u.status === "invited") { alert.innerHTML = `<div class="banner banner-warning mb-4">${icon("mail")}<div><span class="banner-title">Your account isn't activated yet.</span> Open your invitation to set a password. <a href="#/invite/${u.invite.token}">Open sample invitation</a></div></div>`; return; }
          if (u.status !== "active") { alert.innerHTML = `<div class="banner banner-danger mb-4">${icon("lock")}<div><span class="banner-title">This account is ${u.status}.</span> Contact the person who manages your access${u.createdBy ? " (" + esc(F.name(S.user(u.createdBy))) + ")" : ""}.</div></div>`; return; }
          S.state.session = { userId: u.id };
          S.log("hr-core.auth.signed_in", u.id, "Signed in (prototype).");
          u.lastActive = S.now(); S.save();
          R.go(sessionStorage.getItem("hr-return") || "#/dashboard"); sessionStorage.removeItem("hr-return");
        };
      } };
  } });

  /* ---------------- SCR-002 Forgot password ---------------- */
  R.add("/forgot", { public: true, render() {
    return { title: "Reset password", html: authLayout(`
      <a href="#/login" class="help row mb-4">${icon("arrowLeft", "icon-sm")} Back to sign in</a>
      <div id="forgot-body">
        <h1>Reset your password</h1>
        <p class="secondary mb-4">Enter the email address on your account. We'll send a link to choose a new password.</p>
        <form id="forgot-form" class="stack" novalidate>
          <div class="field"><label for="f-email">Work email</label><input class="input" id="f-email" type="email" placeholder="name@organization.org" autocomplete="username">${fieldErr("f-err", "")}</div>
          <button class="btn btn-primary btn-block" type="submit" style="height:40px">Send reset link</button>
        </form>
        <p class="help mt-4">The link expires after 30 minutes ${UI.assumption("A-11", "Reset-link lifetime is an assumption; depends on the identity provider chosen.")}. If your account was created by your manager and you have never signed in, use your invitation email instead.</p>
      </div>`),
      mount(root) {
        root.querySelector("#forgot-form").onsubmit = (e) => {
          e.preventDefault();
          const v = root.querySelector("#f-email").value.trim();
          if (!showErr(root, "#f-email", "#f-err", !v ? "Enter your work email." : !emailOk(v) ? "Enter a valid email address." : "")) return;
          root.querySelector("#forgot-body").innerHTML = `
            <div class="modal-icon success mb-4">${icon("mail")}</div>
            <h1>Check your email</h1>
            <p class="secondary">If an account exists for <b>${esc(v)}</b>, a reset link is on its way. For security we show this message whether or not the address is registered.</p>
            <div class="banner banner-info mt-4">${icon("info")}<div>Prototype: no email is sent.</div></div>
            <div class="row mt-6"><a class="btn" href="#/login">Back to sign in</a><button class="btn btn-ghost" id="resend">Resend link</button></div>`;
          root.querySelector("#resend").onclick = () => UI.toast("Reset link re-sent", "Prototype only — no email was sent.", "info");
        };
      } };
  } });

  /* ---------------- SCR-003 Invitation acceptance ---------------- */
  R.add("/invite/:token", { public: true, render(p) {
    const u = S.state.users.find(x => x.invite && x.invite.token === p.token);
    const expired = p.token === "INV-EXPIRED-DEMO" || (u && new Date(u.invite.expiresAt) < new Date(S.now()));
    if (!u || expired) {
      return { title: "Invitation", html: authLayout(`
        <div class="modal-icon danger mb-4">${icon("alert")}</div>
        <h1>${expired ? "This invitation has expired" : "Invitation not found"}</h1>
        <p class="secondary">${expired ? "Invitations are valid for 7 days" + " " + UI.assumption("A-12", "Invitation lifetime is an assumption.") + ". Ask the person who invited you to send a new one." : "The link may be incomplete or the invitation may have been withdrawn."}</p>
        <div class="row mt-6"><a class="btn" href="#/login">Go to sign in</a></div>
        <p class="help mt-6">Try the sample invitations: <a href="#/invite/INV-7Q2K-OKAFOR">Aisha Okafor (Finance)</a> · <a href="#/invite/INV-3M8P-OSEI">Samuel Osei-Bonsu (Delegate)</a></p>`) };
    }
    const inviter = S.user(u.createdBy), dept = S.dept(u.dept);
    const eff = P.effective(u);
    const overrides = Object.entries(u.overrides || {});
    const highlights = SEED.CATALOG.filter(c => c.actions.some(a => eff.has(c.key + "." + a))).slice(0, 6)
      .map(c => `<li class="row" style="gap:6px">${icon("check", "icon-sm")}<span>${c.name}: ${c.actions.filter(a => eff.has(c.key + "." + a)).map(a => SEED.ACTION_LABEL[a].split(" ")[0]).join(", ")}</span></li>`).join("");
    const aside = `<span class="tag" style="align-self:flex-start">Your access</span>
      <h2>${esc(ROLES[u.role].name)} access, set up by ${esc(F.name(inviter))}</h2>
      <div class="card"><div class="card-body stack-sm" style="font-size:var(--fs-13)">
        <div class="row-between"><span class="muted">Role</span>${UI.roleChip(u.role)}</div>
        <div class="row-between"><span class="muted">Department</span><span>${esc(dept ? dept.name : "—")}</span></div>
        <div class="row-between"><span class="muted">Permissions</span><span class="num">${eff.size} granted${overrides.length ? ` · ${overrides.length} changed from the role` : ""}</span></div>
        ${u.delegation ? `<div class="row-between"><span class="muted">Acting for</span><span>${esc(F.name(S.user(u.delegation.actingFor)))} until ${F.date(u.delegation.expiresAt)}</span></div>` : ""}
        <hr style="border:0;border-top:1px solid var(--border-subtle);width:100%">
        <ul class="list stack-sm" style="color:var(--text-secondary)">${highlights || "<li>No permissions yet.</li>"}</ul>
      </div></div>
      <p class="help">You can review your full access under Profile after signing in. Only ${esc(F.name(inviter))} or an administrator can change it.</p>`;
    return { title: "Accept invitation", html: authLayout(`
      <div class="row mb-4">${UI.avatar(inviter, "sm")}<span class="secondary">${esc(F.name(inviter))} invited you</span></div>
      <h1>Welcome, ${esc(u.first)}</h1>
      <p class="secondary mb-4">Set a password to activate your account as <b>${esc(u.title)}</b>. Invitation expires ${F.dateTime(u.invite.expiresAt)}.</p>
      <form id="inv-form" class="stack" novalidate>
        <div class="field"><label for="i-email">Email</label><input class="input" id="i-email" value="${esc(u.email)}" disabled></div>
        <div class="field"><label for="i-pw">Create password</label><input class="input" id="i-pw" type="password" autocomplete="new-password">
          <div class="pw-meter" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
          <ul class="pw-rules" id="pw-rules"><li data-r="len">${icon("check", "icon-sm")}12+ characters</li><li data-r="up">${icon("check", "icon-sm")}Upper and lower case</li><li data-r="num">${icon("check", "icon-sm")}A number</li><li data-r="sym">${icon("check", "icon-sm")}A symbol</li></ul>
          ${fieldErr("i-pw-err", "")}</div>
        <div class="field"><label for="i-pw2">Confirm password</label><input class="input" id="i-pw2" type="password" autocomplete="new-password">${fieldErr("i-pw2-err", "")}</div>
        <label class="check"><input type="checkbox" id="i-terms"> I agree to the acceptable-use policy</label>${fieldErr("i-terms-err", "")}
        <button class="btn btn-primary btn-block" type="submit" style="height:40px">Activate account</button>
      </form>
      <p class="help mt-3">Password rules are illustrative ${UI.assumption("A-13", "Password policy depends on the authentication provider (Q-001 / HR-CORE-AUTH).")}. Nothing is stored outside this browser.</p>`, aside),
      mount(root) {
        const pw = root.querySelector("#i-pw");
        const rules = (v) => ({ len: v.length >= 12, up: /[a-z]/.test(v) && /[A-Z]/.test(v), num: /\d/.test(v), sym: /[^A-Za-z0-9]/.test(v) });
        pw.addEventListener("input", () => {
          const r = rules(pw.value); const n = Object.values(r).filter(Boolean).length;
          root.querySelectorAll("#pw-rules li").forEach(li => li.classList.toggle("ok", r[li.dataset.r]));
          const colors = ["var(--danger)", "var(--warning)", "var(--warning)", "var(--success)"];
          root.querySelectorAll(".pw-meter span").forEach((s, i) => s.style.background = i < n ? colors[n - 1] : "");
        });
        root.querySelector("#inv-form").onsubmit = (e) => {
          e.preventDefault();
          const v = pw.value, v2 = root.querySelector("#i-pw2").value, r = rules(v);
          let ok = showErr(root, "#i-pw", "#i-pw-err", Object.values(r).every(Boolean) ? "" : "Password doesn't meet all the rules above.");
          ok = showErr(root, "#i-pw2", "#i-pw2-err", v2 && v2 === v ? "" : "Passwords don't match.") && ok;
          ok = showErr(root, "#i-terms", "#i-terms-err", root.querySelector("#i-terms").checked ? "" : "Accept the policy to continue.") && ok;
          if (!ok) return;
          u.status = "active"; delete u.invite; u.lastActive = S.now();
          S.state.session = { userId: u.id };
          S.log("hr-core.user.activated", u.id, "Accepted invitation and set password.");
          S.notify(u.createdBy, "Invitation accepted", F.name(u) + " activated their " + ROLES[u.role].name + " account.", "#/users/" + u.id);
          S.save();
          UI.toast("Account activated", "Welcome to the HR Ecosystem, " + u.first + ".");
          R.go("#/dashboard");
        };
      } };
  } });

  /* ---------------- SCR-004 Access denied ---------------- */
  window.HR_SCREENS.denied = function (me, ctx) {
    const creator = me.createdBy ? S.user(me.createdBy) : null;
    const permLabel = ctx.perm ? P.label(ctx.perm) : null;
    return { title: "Access denied", html: `
      <div class="card" style="max-width:640px;margin:48px auto 0">
        <div class="card-body" style="padding:32px">
          <div class="modal-icon danger mb-4">${icon("lock")}</div>
          <h1 class="page-title">You don't have access to this page</h1>
          <p class="secondary mt-2">${ctx.reason ? esc(ctx.reason) : "Your current permissions don't include what this page requires. This is expected — access is granted role by role and person by person."}</p>
          <dl class="dl mt-6">
            <dt>Requested page</dt><dd class="mono">#${esc(ctx.path)}</dd>
            ${permLabel ? `<dt>Required permission</dt><dd>${esc(permLabel)} <span class="mono">${esc(ctx.perm)}</span></dd>` : ""}
            <dt>Signed in as</dt><dd>${esc(F.name(me))} · ${ROLES[me.role].name}</dd>
            <dt>Who can give access</dt><dd>${creator ? esc(F.name(creator)) + " (" + ROLES[creator.role].name + ")" : "Platform administrator"}</dd>
          </dl>
          <div id="req-area" class="row mt-6 wrap">
            <a class="btn" href="#/dashboard">${icon("arrowLeft")}Back to dashboard</a>
            ${creator ? `<button class="btn btn-primary" id="req-access">${icon("send")}Request access</button>` : ""}
          </div>
        </div>
      </div>`,
      mount(root) {
        const b = root.querySelector("#req-access"); if (!b) return;
        b.onclick = async () => {
          const r = await UI.modal({ title: "Request access", sub: "Your request goes to " + esc(F.name(creator)) + ", who manages your permissions.",
            body: `<div class="field"><label for="ra-why">Why do you need this access?<span class="req">*</span></label><textarea class="textarea" id="ra-why" placeholder="e.g. Covering approvals while the Director is on leave"></textarea><div class="error-text" id="ra-err" hidden>${icon("alert", "icon-sm")}Please add a short reason.</div></div>`,
            actions: [{ label: "Cancel", value: null }, { label: "Send request", cls: "btn-primary", validate: m => { const ok = !!m.querySelector("#ra-why").value.trim(); m.querySelector("#ra-err").hidden = ok; return ok; }, value: m => m.querySelector("#ra-why").value.trim() }] });
          if (!r) return;
          S.notify(creator.id, "Access request", F.name(me) + " requested " + (permLabel || "access") + ": " + r, "#/users/" + me.id + "/permissions");
          S.log("hr-core.permission.access_requested", me.id, "Requested " + (permLabel || ctx.path), { reason: r });
          S.save();
          root.querySelector("#req-area").innerHTML = `<div class="banner banner-success" style="flex:1">${icon("check")}<div><span class="banner-title">Request sent to ${esc(F.name(creator))}.</span> You'll get a notification when it's reviewed. <a href="#/dashboard">Back to dashboard</a></div></div>`;
        };
      } };
  };
  R.add("/denied", { render(_, q, me) { return window.HR_SCREENS.denied(me, { perm: q.perm || "hr-core.audit-log.export", path: "/audit/export", reason: null }); } });

  /* ---------------- Planned-screen placeholder (no dead links) ---------------- */
  const PLANNED_DESC = {
    "director-approvals": ["Approval overview", "Every position request awaiting Director decision, with Finance verification result, budget impact and the proposed approval route."],
    "director-departments": ["Department management", "Create and edit departments, assign department heads and cost centres."],
    "director-activity": ["User activity and access history", "Who signed in, what changed, and which permissions were given, across the Director's organization."],
    "coo-pending": ["Pending approvals", "Queue of Finance-verified requests awaiting COO approval, with approve / reject / return actions (reason required)."],
    "coo-history": ["Approval history", "Decisions taken by the COO with dates, reasons and outcomes."],
    "finance-pending": ["Pending budget verification", "Requests awaiting funding source, budget code and wage-floor verification."],
    "finance-history": ["Verification history", "Verified, returned and rejected requests with evidence."],
    "finance-reports": ["Finance reports", "Budget impact of approved and pending positions by funding source."],
    "hr-requests": ["Position requests", "Create, track and resubmit position requests (PAFs)."],
    "hr-postings": ["Job postings", "Publish approved positions to the careers site and Indeed (channels pending confirmation)."],
    "hr-candidates": ["Candidates", "Applications, resumes and screening pipeline."],
    "hr-interviews": ["Interviews", "Interview rounds, calendars and feedback."],
    "hr-offers": ["Offers and hires", "Offer preparation, hire authorization and Paycom payroll setup."],
    "hr-onboarding": ["Onboarding", "First-week checklist, 13-week plan and 30/60/90-day reviews (meaning pending Q-011)."],
    "delegate-tasks": ["Assigned tasks", "Only the tasks assigned to this Delegate, with due dates."],
    "delegate-records": ["Assigned records", "Candidate or HR records the assistant has been given."],
    "delegate-history": ["Submission history", "Tasks completed and submitted by the Delegate."],
    "notifications": ["Notifications", "Full notification centre. The top-bar drawer already works."],
    "profile": ["My profile", "Personal details and a read-only view of your effective permissions."],
    "settings": ["Account settings", "Password, sessions, notification preferences and theme."],
    "access-history": ["Access history", "Your sign-ins and changes to your permissions."],
    "help": ["Help and documentation", "Role guides, glossary and the leadership decision log."]
  };
  function plannedScreen(id, me) {
    const inv = window.HR_INVENTORY.filter(s => s.route === "#/planned/" + id);
    const d = PLANNED_DESC[id] || [inv[0] ? inv[0].name : "Planned screen", ""];
    const phase = inv[0] ? inv[0].phase : null;
    return { title: d[0], html: `
      ${UI.pageHeader({ crumbs: [["Home", "#/dashboard"], [d[0]]], title: d[0], sub: d[1] })}
      <div class="card"><div class="card-body">
        ${UI.empty("layers", "Planned for " + (phase ? "Phase " + phase + " — " + window.HR_PHASES[phase] : "a later phase"), "This screen is in the inventory but not built yet. Navigation is in place so the client can see where it fits.",
          `<div class="row" style="justify-content:center"><a class="btn" href="#/system/inventory">${icon("list")}View screen inventory</a><a class="btn btn-primary" href="#/dashboard">Back to dashboard</a></div>`)}
      </div>
      ${inv.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Screen</th><th>Name</th><th>Required permission</th><th>Status</th></tr></thead><tbody>${inv.map(s => `<tr><td class="mono">${s.id}</td><td>${esc(s.name)}</td><td class="mono">${esc(s.perms)}</td><td>${UI.invStatus(s.status)}</td></tr>`).join("")}</tbody></table></div>` : ""}
      </div>` };
  }
  R.add("/planned/:id", { render(p, q, me) { return plannedScreen(p.id, me); } });

  /* ---------------- Dashboard dispatcher ---------------- */
  const TODAY_CAN = {
    hr: [["Create a position request (Journey E)", "#/requests/new"], ["Fix and send again: request PAF-2026-011", "#/requests/PAF-2026-011/edit"], ["Create a Delegate (Journey D)", "#/users/new?role=delegate"], ["Customize Tomás Alvarez's permissions", "#/users/u-007/permissions"]],
    delegate: [["Try opening user management (access denied demo)", "#/users"]]
  };
  const greet = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };
  window.HR.greet = greet;
  const DASH_PHASE = { director: 3, coo: 4, finance: 5, hr: 6, delegate: 7 };
  R.add("/dashboard", { render(p, q, me) {
    if (me.role === "superadmin") return window.HR_SCREENS.saDashboard(me);
    if (me.role === "director") return window.HR_SCREENS.directorDashboard(me);
    if (me.role === "coo") return window.HR_SCREENS.cooDashboard(me);
    if (me.role === "finance") return window.HR_SCREENS.financeDashboard(me);
    if (me.role === "hr") return window.HR_SCREENS.hrDashboard(me);
    if (me.role === "delegate") return window.HR_SCREENS.delegateDashboard(me);
    const ph = DASH_PHASE[me.role];
    const links = (TODAY_CAN[me.role] || []).map(l => `<a class="list-item" href="${l[1]}" style="color:var(--text)"><span class="feed-icon info">${icon("arrowRight", "icon-sm")}</span><span class="grow" style="align-self:center">${l[0]}</span></a>`).join("");
    const eff = P.effective(me);
    return { title: "Dashboard", html: `
      ${UI.pageHeader({ title: greet() + ", " + esc(me.first), sub: esc(me.title) + " · " + ROLES[me.role].name + " workspace" })}
      <div class="banner banner-proposed mb-4">${icon("layers")}<div class="grow"><span class="banner-title">${ROLES[me.role].name} dashboard is planned for Phase ${ph} (${window.HR_PHASES[ph]}).</span> The navigation, permissions and shared user-management screens already reflect this role.</div><a class="btn btn-sm" href="#/system/inventory">Inventory</a></div>
      <div class="grid g-main-side">
        <div class="card"><div class="card-head"><div class="card-title">What you can try today as ${ROLES[me.role].name}</div></div><ul class="list">${links}</ul></div>
        <div class="card"><div class="card-head"><div class="card-title">Your access</div><a class="btn btn-sm btn-ghost" href="#/planned/profile">Details</a></div><div class="card-body stack-sm" style="font-size:var(--fs-13)">
          <div class="row-between"><span class="muted">Role</span>${UI.roleChip(me.role)}</div>
          <div class="row-between"><span class="muted">What this person can do</span><span class="num">${eff.size} of ${SEED.ALL.length}</span></div>
          <div class="row-between"><span class="muted">Changed from the role</span><span class="num">${Object.keys(me.overrides || {}).length}</span></div>
          <div class="row-between"><span class="muted">Can create</span><span>${P.creatableRoles(me).map(r => ROLES[r].name).join(", ") || "No one"}</span></div>
          <div class="row-between"><span class="muted">Managed by</span><span>${me.createdBy ? esc(F.name(S.user(me.createdBy))) : "—"}</span></div>
        </div></div>
      </div>` };
  } });

  R.add("/", { render() { R.go("#/dashboard"); return { html: "" }; } });
})();
