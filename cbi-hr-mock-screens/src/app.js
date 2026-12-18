/* CBI HR mock screens · website behaviour
   - collapsible hiring-flow sidebar (☰)
   - website navigation: buttons, links and side menus lead to the right screen (#/screen-name)
   - clickable radios, checkboxes and editable fields
   - Role and Permission management screens (users, create user, role templates, individual permissions)
   - Figma-style review comments saved in this browser (localStorage)
*/
(function () {
  "use strict";

  /* ======================================================================
     0. Basics
     ====================================================================== */
  var STEPS = [
    ["1", "Sign in", "Everyone"], ["2", "Create job request", "Director"], ["3", "COO decision", "COO"],
    ["4", "Finance approval", "Finance Mgr"], ["5", "HR check", "HR Manager"], ["6", "Job description", "Hiring Mgr · HR"],
    ["7", "Publish job", "HR Publisher"], ["8", "Apply online", "Candidate"], ["9", "Screen applicants", "HR Manager"],
    ["10", "Interviews", "HR · Interviewers"], ["11", "Hiring decision", "HR · Director"], ["12", "Offer", "HR · COO"],
    ["13", "Final sign-off", "COO · Fin · HR"], ["14", "Paycom handoff", "HR", true], ["15", "Onboarding & payroll", "In Paycom"]
  ];
  var SIDE = [["A", "Delegated tasks", "HR · Delegate"], ["B", "Access requests", "Admin"], ["C", "Roles & permissions", "Admin"]];

  var canvas = document.getElementById("canvas");
  var pages = Array.prototype.slice.call(document.querySelectorAll(".page"));
  var total = pages.length;
  var current = 0;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var slugify = function (t) { return t.toLowerCase().replace(/&amp;|&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };

  function titleOf(p) { var h = p.querySelector("h1"); return h ? (h.childNodes[0].textContent || h.textContent).replace(/\s+/g, " ").trim() : ""; }
  pages.forEach(function (p, i) {
    if (!p.dataset.id) p.dataset.id = slugify(titleOf(p) || ("page-" + (i + 1)));
  });
  var bySlug = {};
  pages.forEach(function (p, i) { bySlug[p.dataset.id] = i; });

  /* page number + app header */
  pages.forEach(function (p, i) {
    var no = p.querySelector(".pgno");
    if (!no) { no = document.createElement("div"); no.className = "pgno"; (p.querySelector(".stage, .doc") || p).appendChild(no); }
    no.textContent = (i + 1) + " / " + total;
    p.querySelectorAll(".app[data-user]").forEach(function (app) {
      var top = document.createElement("div");
      top.className = "app-top";
      top.innerHTML = '<div class="logo">CBI</div><div class="name">CBI HR</div><div class="right">' +
        '<div class="ts"><span>Text size</span><span class="on">Standard</span><span>Larger</span></div><a href="#" data-toast="Help opens the CBI HR guide.">Help</a>' +
        '<div class="av">' + esc(app.dataset.ini) + '</div><div class="me"><b>' + esc(app.dataset.user) + '</b><span>' + esc(app.dataset.role) + '</span></div>' +
        '<a href="#" data-go="sign-in">Sign out</a></div>';
      app.insertBefore(top, app.firstChild);
    });
  });

  /* toast */
  var toastEl = document.createElement("div"); toastEl.id = "toast"; document.body.appendChild(toastEl);
  var toastT;
  function toast(msg) { toastEl.innerHTML = msg; toastEl.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 2600); }

  /* ======================================================================
     1. Collapsible hiring-flow sidebar
     ====================================================================== */
  var rail = document.getElementById("rail");
  var burger = document.getElementById("burger");
  function firstPageOfStep(step) { for (var i = 0; i < pages.length; i++) if (pages[i].dataset.step === step) return i; return -1; }
  function drawRail(page) {
    var step = page.dataset.step, idx = -1;
    STEPS.forEach(function (s, i) { if (s[0] === step) idx = i; });
    var h = '<div class="rail"><div class="brand"><div class="logo">CBI</div><div><b>CBI HR · Hiring flow</b><span>Mock screens · v4</span></div></div><h6>THE HIRING FLOW</h6>';
    STEPS.forEach(function (s, i) {
      var cls = "step" + (s[0] === step ? " active" : (idx > -1 && i < idx ? " done" : ""));
      h += '<div class="' + cls + '" data-step-go="' + s[0] + '"><span class="n">' + s[0] + '</span>' + s[1] + (s[3] ? '<span class="later">LATER SCOPE</span>' : '') + '<span class="who">' + s[2] + '</span></div>';
    });
    h += '<div class="gap"></div><h6>ALONGSIDE THE FLOW</h6>';
    SIDE.forEach(function (s) {
      h += '<div class="step' + (s[0] === step ? " active" : "") + '" data-step-go="' + s[0] + '"><span class="n sq">' + s[0] + '</span>' + s[1] + '<span class="who">' + s[2] + '</span></div>';
    });
    var src = page.querySelector(".ctx-src");
    if (src) {
      h += '<div class="ctx"><div class="row"><span>Who acts</span><b>' + src.dataset.who + '</b></div><div class="row"><span>Comes from</span><b>' + src.dataset.from + '</b></div><div class="row"><span>Goes to</span><b>' + src.dataset.to + '</b></div>';
      var os = src.querySelectorAll("i");
      if (os.length) { h += '<div class="oth">Other outcomes</div>'; os.forEach(function (o) { h += '<div class="o"><span class="dot ' + o.className + '"></span>' + o.innerHTML + '</div>'; }); }
      h += '</div>';
    }
    rail.innerHTML = h + '</div>';
    rail.querySelectorAll("[data-step-go]").forEach(function (el) {
      el.onclick = function () { var t = firstPageOfStep(el.dataset.stepGo); if (t > -1) show(t); };
    });
  }
  function setRail(open) {
    canvas.classList.toggle("rail-open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.title = open ? "Hide the hiring flow" : "Show the hiring flow";
  }
  burger.setAttribute("aria-label", "Hiring flow menu");
  burger.onclick = function () { setRail(!canvas.classList.contains("rail-open")); };
  document.getElementById("scrim").onclick = function () { setRail(false); };

  /* ======================================================================
     2. Website navigation
     ====================================================================== */
  // Where each button / link leads, per screen.  "→slug" = go there,  "!message" = stay and show a message.
  var FLOW = {
    "sign-in": { "Help": "!Help opens the CBI HR guide.", "Use another method": "!Other sign-in methods are set up by the Account Admin.", "Privacy": "!Opens CBI's privacy notice.", "Accessibility": "!Opens the accessibility statement.",  "Sign in": "!Code sent to your email.", "Verify": "→director-home", "Send a new code": "!A new code was sent.", "Forgot password?": "!A reset link was sent to your work email." },
    "director-home": { "Fix and resubmit": "→fix-and-resubmit-a-request", "+ Create job request": "→new-job-request-position-details", "See all": "→my-job-requests", "View": "→my-job-requests", "Continue": "→new-job-request-position-details", "Fix": "→fix-and-resubmit-a-request" },
    "new-job-request-position-details": { "Next: Budget": "→new-job-request-budget-and-sca", "Save draft": "!Draft saved.", "Fill form": "!No saved details yet." },
    "new-job-request-budget-and-sca": { "Back": "→new-job-request-position-details", "Next: Review": "→new-job-request-review-and-submit", "Save draft": "!Draft saved." },
    "new-job-request-review-and-submit": { "CBI hiring policy": "!Opens the CBI hiring policy (PDF).",  "Back": "→new-job-request-budget-and-sca", "Edit": "→new-job-request-position-details", "Save draft": "!Draft saved.",
      "Submit request": "→my-job-requests|Request REQ-1046 sent to the COO, Emma Clarke. HR does not receive it until the COO and Finance have both approved." },
    "my-job-requests": { "New job request": "→new-job-request-position-details", "Fix": "→fix-and-resubmit-a-request", "Continue": "→new-job-request-position-details", "View": "→new-job-request-review-and-submit" },
    "fix-and-resubmit-a-request": { "Resubmit request": "→my-job-requests|Resubmitted. The route runs again from the COO.", "Save draft": "!Draft saved." },
    "coo-approvals": { "Review": "→coo-decision" },
    "coo-decision": { "Submit decision": "→finance-approval|COO approved REQ-1046. It now goes to Finance (Laura Moreno)." },
    "finance-approval": { "Approve and sign": "→hr-check|Finance approved and signed. Both approvals are done, so the request now reaches the HR Manager.", "Remove": "!Document removed (prototype).", "Clear": "!Signature cleared (prototype)." },
    "hr-check": { "budget-ops-fy27.pdf": "!Opens the budget approval document attached by Finance.",  "Complete HR check": "→draft-job-description|HR check complete. Recruitment can start with the job description.", "Send back to Director": "→fix-and-resubmit-a-request|Sent back to the Director. The route will run again from the COO." },
    "draft-job-description": { "Send this version for wording check": "→check-job-description-wording", "Save draft": "!Draft saved." },
    "check-job-description-wording": { "Compare with version 1": "!Shows version 1 and version 2 side by side.",  "Send to HR Manager": "→approve-job-description" },
    "approve-job-description": { "Approve version 3": "→publish-job", "Edit · creates version 4": "→draft-job-description" },
    "publish-job": { "Post now": "→job-page-and-application-form|Posted on CBI Careers.", "Request access": "→access-requests" },
    "access-requests": { "Record verified grant": "!Grant recorded and verified.", "Revoke": "!Access revoked." },
    "job-page-and-application-form": { "privacy notice": "!Opens CBI's privacy notice.",  "Submit application": "→application-received", "Apply now": "!Fill in the form on the right." , "Jobs": "→job-page-and-application-form", "My applications": "→application-received", "Sign in": "!Candidate sign-in (prototype)." },
    "application-received": { "Browse more jobs": "→job-page-and-application-form", "View my applications": "!This is your only application.", "Jobs": "→job-page-and-application-form", "My applications": "→application-received", "Sign in": "!Candidate sign-in (prototype)." },
    "candidates": { "Previous": "!This is the first page of candidates.", "Next": "!This is the last page of candidates.",  "Open": "→candidate-page", "Keyword list": "→keyword-list" },
    "keyword-list": { "Review and approve version 2": "→candidates|Keyword list version 2 approved.", "Save draft": "!Draft saved.", "Export": "!Exported.", "Import as new drafts": "!Imported as drafts." },
    "candidate-page": { "Open privately": "!Opens the résumé in a private viewer.",  "Save decision": "→schedule-interview|Jordan Lee moved to interview." },
    "schedule-interview": { "Send invitations": "→interview-feedback|Invitations sent.", "Cancel": "→candidate-page" },
    "interview-feedback": { "Submit feedback": "→hiring-decision", "Save draft": "!Draft saved." },
    "hiring-decision": { "Submit for approval": "→approve-hire|Sent to David Harris, Director." },
    "approve-hire": { "Submit decision": "→create-offer|Hire approved." },
    "create-offer": { "Lock and send to COO for review": "→review-offer", "Save draft": "!Draft saved." },
    "review-offer": { "Preview letter": "!Opens the offer letter preview.",  "Submit review": "→offer-accepted|Version 2 approved. HR sends the offer." },
    "offer-accepted": { "Open final sign-off": "→sign-final-offer", "Go to new hires": "→new-hires" },
    "sign-final-offer": { "View accepted offer letter": "!Opens the accepted offer letter.", "Clear": "!Signature cleared (prototype).",  "Sign offer letter": "→final-sign-off|Signed." },
    "final-sign-off": { "Sign and authorize hire": "→new-hires|Hire Authorized." },
    "new-hires": { "Send to Paycom": "→send-to-paycom", "View": "→paycom-status", "Fix": "!Opens the hire to fix (prototype).", "Review": "!Opens the match review (prototype)." },
    "send-to-paycom": { "Record and mark Created": "→paycom-status" },
    "delegated-tasks": { "Define a task": "→define-a-task", "Review": "→review-submitted-work", "Open": "→delegate-s-task", "View": "→delegate-s-task" },
    "define-a-task": { "Assign task": "→delegated-tasks|Task assigned." },
    "delegate-s-task": { "Submit to HR Manager": "→review-submitted-work", "Save": "!Saved." },
    "review-submitted-work": { "Send review": "→delegated-tasks|Review sent.", "Open REQ-1047 draft": "→new-job-request-position-details" },
    "roles-and-permissions": { "Save changes": "!Saved and logged.", "Cancel": "!Changes discarded.", "Change person": "→users-and-accounts" }
  };
  // Decision screens: the chosen option decides where the request goes next
  var DECIDE = {
    "coo-decision|Submit decision": [
      ["Send back", "→fix-and-resubmit-a-request|Sent back to David Harris. After his changes the route starts again at the COO."],
      ["Reject", "→my-job-requests|REQ-1046 rejected by the COO and closed. It never reaches Finance or HR."]],
    "finance-approval|Approve and sign": [
      ["Send back", "→fix-and-resubmit-a-request|Finance sent it back. After changes the route starts again at the COO."],
      ["Reject", "→my-job-requests|REQ-1046 rejected by Finance and closed. HR never receives it."]],
    "approve-hire|Submit decision": [["Do not approve", "→hiring-decision|Hire not approved. Back to HR."]],
    "review-offer|Submit review": [["Send back", "→create-offer|Sent back to HR to edit the offer."]]
  };
  // Side-menu items per role (role shown in the app header)
  var MENU = {
    "Director": { "Home": "director-home", "My job requests": "my-job-requests", "New job request": "new-job-request-position-details", "Hire approvals": "approve-hire", "Users and accounts": "users-and-accounts", "Role templates": "role-templates" },
    "COO": { "Home": "coo-approvals", "Approvals": "coo-approvals", "Offers to review": "review-offer", "Offer signatures": "sign-final-offer", "Users and delegates": "users-and-accounts" },
    "Finance Manager": { "Home": "finance-approval", "Financial approvals": "finance-approval", "Offer signatures": "sign-final-offer", "Users and delegates": "users-and-accounts" },
    "HR Manager": { "Home": "hr-check", "Job requests": "hr-check", "Job descriptions": "draft-job-description", "Candidates": "candidates", "Interviews": "schedule-interview", "Hiring decisions": "hiring-decision", "Offers": "create-offer", "Sign-offs": "final-sign-off", "New hires": "new-hires", "Tasks": "delegated-tasks", "Users and delegates": "users-and-accounts" },
    "Hiring Manager": { "Home": "check-job-description-wording", "Job descriptions": "check-job-description-wording", "Interviews": "interview-feedback" },
    "HR Publisher": { "Home": "publish-job", "Publish jobs": "publish-job", "My access": "access-requests" },
    "Administrator": { "Access requests": "access-requests", "Accounts": "users-and-accounts", "Roles & permissions": "roles-and-permissions", "Role templates": "role-templates" },
    "Project Manager · Delegate": { "My tasks": "delegate-s-task" }
  };
  // Add the user-management entry to the menus of roles that may create users (keeps the original items as they are)
  var ADD_MENU = { "Director": ["Users and accounts", "Role templates"], "COO": ["Users and delegates"], "Finance Manager": ["Users and delegates"], "HR Manager": ["Users and delegates"], "Administrator": ["Role templates"] };
  pages.forEach(function (p) {
    p.querySelectorAll(".app[data-role]").forEach(function (app) {
      var nav = app.querySelector("nav.side"); if (!nav) return;
      var have = Array.prototype.map.call(nav.children, function (c) { return c.textContent.replace(/\d+$/, "").trim(); });
      (ADD_MENU[app.dataset.role] || []).forEach(function (label) {
        if (have.indexOf(label) > -1) return;
        var a = document.createElement("a"); a.textContent = label; nav.appendChild(a);
      });
    });
  });

  function labelOf(el, isMenu) {
    var t = (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim();
    return isMenu ? t.replace(/\s*\d+$/, "").trim() : t; // drop menu counters like "Approvals 3"
  }
  function go(slug, msg) {
    if (bySlug[slug] == null) { toast("This screen isn't part of the prototype yet."); return; }
    if (bySlug[slug] === current && !msg) { document.getElementById("viewport").scrollTop = 0; toast("You're already on this screen."); return; }
    show(bySlug[slug]);
    if (msg) toast(msg);
  }
  function runAction(spec) {
    var parts = spec.split("|");
    if (parts[0].charAt(0) === "→") go(parts[0].slice(1), parts[1]);
    else if (parts[0].charAt(0) === "!") toast(parts[0].slice(1));
  }

  document.addEventListener("click", function (e) {
    if (document.body.classList.contains("cmt-mode")) return;
    var page = pages[current];
    if (!page.contains(e.target)) return;

    // explicit links first
    var dg = e.target.closest("[data-go]");
    if (dg && page.contains(dg)) { e.preventDefault(); go(dg.dataset.go); return; }
    var dt = e.target.closest("[data-toast]");
    if (dt) { e.preventDefault(); toast(dt.dataset.toast); return; }

    // side menu
    var navItem = e.target.closest("nav.side > a, nav.side > div");
    if (navItem) {
      e.preventDefault();
      var app = navItem.closest(".app");
      var map = MENU[app && app.dataset.role] || {};
      var dest = map[labelOf(navItem, true)];
      if (dest && dest !== page.dataset.id) go(dest); else if (dest) { document.getElementById("viewport").scrollTop = 0; toast("You're already on " + esc(labelOf(navItem, true)) + "."); } else toast(labelOf(navItem, true) + " isn't shown in this prototype.");
      return;
    }

    // buttons and links inside the screen
    var act = e.target.closest("button.btn, .app a, .doc a, .app-top a");
    if (act) {
      e.preventDefault();
      if (act.classList.contains("dis") || act.disabled) return;
      if (act.dataset.local) return; // handled by its own screen code
      var spec = (FLOW[page.dataset.id] || {})[labelOf(act)];
      var dec = DECIDE[page.dataset.id + "|" + labelOf(act)];
      if (dec) { var chosen = page.querySelector(".opt.sel"); var txt = chosen ? chosen.textContent.trim() : ""; for (var r = 0; r < dec.length; r++) if (txt.indexOf(dec[r][0]) === 0) { spec = dec[r][1]; break; } }
      if (page.dataset.id === "new-job-request-review-and-submit" && labelOf(act) === "Submit request") REQ.state = "coo";
      if (page.dataset.id === "fix-and-resubmit-a-request" && labelOf(act) === "Resubmit request") REQ.state = "coo";
      if (page.dataset.id === "coo-decision" && labelOf(act) === "Submit decision") REQ.state = /rejected/.test(spec) ? "rejected-coo" : /Sent back/.test(spec) ? "sentback" : "finance";
      if (page.dataset.id === "finance-approval" && labelOf(act) === "Approve and sign") REQ.state = /rejected/.test(spec) ? "rejected-fin" : /sent it back/.test(spec) ? "sentback" : "hr";
      if (spec) runAction(spec);
      else toast("“" + esc(labelOf(act)) + "” · this action isn't simulated in the prototype.");
      return;
    }

    // radio-style options: one selected per group
    var opt = e.target.closest(".opt");
    if (opt && !opt.classList.contains("dis")) {
      var grp = opt.parentElement;
      Array.prototype.forEach.call(grp.querySelectorAll(":scope > .opt"), function (o) { o.classList.remove("sel"); });
      opt.classList.add("sel");
      return;
    }
    // checkboxes
    var cb = e.target.closest(".cb:not(.lk), .check");
    if (cb) {
      var box = cb.classList.contains("cb") ? cb : cb.querySelector(".cb");
      if (box && !box.classList.contains("lk")) box.classList.toggle("on");
      return;
    }
  });

  // text fields feel real: plain fields become editable (not read-only/disabled ones)
  pages.forEach(function (p) {
    p.querySelectorAll("div.input:not(.dis)").forEach(function (f) {
      if (f.querySelector("a, button, select") || f.hasAttribute("contenteditable")) return;
      f.setAttribute("contenteditable", "true");
      f.setAttribute("spellcheck", "false");
      f.addEventListener("focus", function () { if (f.classList.contains("ph")) { f.dataset.ph = f.textContent; f.textContent = ""; f.classList.remove("ph"); } });
    });
  });

  /* ======================================================================
     3. Paging (also keeps the presentation-style Previous / Next)
     ====================================================================== */
  function show(i) {
    if (i < 0 || i >= total) return;
    pages[current].classList.remove("active");
    current = i;
    var p = pages[i];
    p.classList.add("active");
    canvas.classList.toggle("no-rail", !p.dataset.step);
    setRail(false);
    if (p.dataset.step) drawRail(p);
    document.getElementById("viewport").scrollTop = 0;
    document.getElementById("ptitle").innerHTML = "<b>" + (i + 1) + " / " + total + "</b> · " + esc(titleOf(p));
    document.getElementById("prev").disabled = i === 0;
    document.getElementById("next").disabled = i === total - 1;
    var h = "#/" + p.dataset.id;
    if (location.hash !== h) history.pushState(null, "", h);
    document.title = titleOf(p) + " · CBI HR prototype";
    if (SCREEN_INIT[p.dataset.id]) SCREEN_INIT[p.dataset.id](p);
    Comments.render();
  }
  function fromHash() {
    var h = decodeURIComponent(location.hash || "");
    if (/^#\/.+/.test(h) && bySlug[h.slice(2)] != null) return bySlug[h.slice(2)];
    var n = parseInt(h.slice(1), 10);
    return isNaN(n) ? 0 : Math.min(Math.max(n - 1, 0), total - 1);
  }
  window.addEventListener("popstate", function () { var i = fromHash(); if (i !== current) show(i); });
  document.getElementById("prev").onclick = function () { show(current - 1); };
  document.getElementById("next").onclick = function () { show(current + 1); };
  document.addEventListener("keydown", function (e) {
    var t = e.target;
    if (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") show(current + 1);
    if (e.key === "ArrowLeft" || e.key === "PageUp") show(current - 1);
    if (e.key === "Escape") { if (document.body.classList.contains("cmt-mode")) Comments.setMode(false); else setRail(false); Comments.closePop(); }
    if ((e.key === "m" || e.key === "M") && pages[current].dataset.step) burger.click();
    if (e.key === "c" || e.key === "C") Comments.setMode(!document.body.classList.contains("cmt-mode"));
  });

  /* scale the 1334x750 screen to the window */
  var scale = 1;
  function fit() {
    var vp = document.getElementById("viewport");
    var vw = vp.clientWidth || window.innerWidth, vh = vp.clientHeight || (window.innerHeight - 98);
    // fill the full width; on wide screens let everything grow up to 10% larger (page scrolls a little if needed)
    scale = Math.min(vw / 1334, (vh / 750) * 1.1);
    canvas.style.height = Math.max(750, vh / scale) + "px";
    canvas.style.width = Math.max(1334, vw / scale) + "px";
    canvas.style.transform = "scale(" + scale + ")";
    Comments.closePop();
  }
  window.addEventListener("resize", fit);

  /* ======================================================================
     4. Role and Permission management
     ====================================================================== */
  var ACTIONS = [["v", "View"], ["c", "Create"], ["e", "Edit"], ["d", "Delete"], ["a", "Approve"], ["x", "Export"], ["m", "Manage permissions"]];
  var MODULES = [
    ["Requests and approvals", "jobreq", "Job requests (PAF)", "vcedax"],
    ["Requests and approvals", "coo", "COO approval", "vax"],
    ["Requests and approvals", "fin", "Finance approval", "veax"],
    ["Requests and approvals", "hrcheck", "HR check", "vea"],
    ["Recruitment and hiring", "jd", "Job descriptions", "vcedax"],
    ["Recruitment and hiring", "publish", "Job publishing", "vcea"],
    ["Recruitment and hiring", "cand", "Candidates and screening", "vcedx"],
    ["Recruitment and hiring", "intv", "Interviews", "vced"],
    ["Recruitment and hiring", "hire", "Hiring decisions", "vcax"],
    ["Recruitment and hiring", "offer", "Offers and sign-off", "vceax"],
    ["Recruitment and hiring", "newhire", "New hires and Paycom", "vcex"],
    ["Recruitment and hiring", "tasks", "Delegated tasks", "vceda"],
    ["Administration", "users", "Users and accounts", "vcedxm"],
    ["Administration", "tpl", "Role templates", "vem"],
    ["Administration", "log", "Activity log", "vx"]
  ];
  var ROLE_NAME = { superadmin: "Superadmin", director: "Director", coo: "COO", finance: "Finance Manager", hr: "HR Manager", hiring: "Hiring Manager", publisher: "HR Publisher", delegate: "Delegate" };
  var TEMPLATES = {
    superadmin: { users: "vcedxm", tpl: "vem", log: "vx" },
    director: { jobreq: "vcedx", coo: "v", fin: "v", hrcheck: "v", jd: "v", publish: "v", cand: "v", hire: "va", offer: "v", newhire: "v", users: "vcexm", tpl: "vem", log: "v" },
    coo: { jobreq: "vx", coo: "vax", fin: "v", hrcheck: "v", cand: "v", hire: "v", offer: "va", users: "vc", log: "v" },
    finance: { jobreq: "v", fin: "veax", offer: "va", users: "vc", log: "v" },
    hr: { jobreq: "v", coo: "v", fin: "v", hrcheck: "vea", jd: "vcedax", publish: "v", cand: "vcedx", intv: "vced", hire: "vcx", offer: "vceax", newhire: "vcex", tasks: "vceda", users: "vcm", log: "v" },
    hiring: { jd: "ve", cand: "v", intv: "ve" },
    publisher: { jd: "v", publish: "vce" },
    delegate: { jobreq: "v", cand: "v", tasks: "ve" }
  };
  // who may create which roles (the agreed hierarchy)
  var CREATES = { superadmin: ["director"], director: ["coo", "finance", "hr", "hiring", "publisher", "delegate"], coo: ["delegate"], finance: ["delegate"], hr: ["delegate"], hiring: [], publisher: [], delegate: [] };
  var VIEWERS = {
    superadmin: { name: "Account Admin", ini: "AA", role: "Administrator", id: "u0" },
    director: { name: "David Harris", ini: "DH", role: "Director", id: "u1" },
    coo: { name: "Emma Clarke", ini: "EC", role: "COO", id: "u2" },
    finance: { name: "Laura Moreno", ini: "LM", role: "Finance Manager", id: "u3" },
    hr: { name: "Maya Patel", ini: "MP", role: "HR Manager", id: "u4" }
  };
  var USERS = [
    { id: "u0", name: "Account Admin", ini: "AA", title: "Administrator", role: "superadmin", by: null, status: "Active", changes: 0 },
    { id: "u1", name: "David Harris", ini: "DH", title: "Director, Operations", role: "director", by: "u0", status: "Active", changes: 0 },
    { id: "u2", name: "Emma Clarke", ini: "EC", title: "Chief Operating Officer", role: "coo", by: "u1", status: "Active", changes: 0 },
    { id: "u3", name: "Laura Moreno", ini: "LM", title: "Finance Manager", role: "finance", by: "u1", status: "Active", changes: 0 },
    { id: "u4", name: "Maya Patel", ini: "MP", title: "HR Manager", role: "hr", by: "u1", status: "Active", changes: 0 },
    { id: "u5", name: "Robert Kim", ini: "RK", title: "Hiring Manager", role: "hiring", by: "u1", status: "Active", changes: 0 },
    { id: "u6", name: "Ana Gomez", ini: "AG", title: "HR Publisher", role: "publisher", by: "u1", status: "Active", changes: 0 },
    { id: "u7", name: "Avery Morgan", ini: "AM", title: "Project Manager · acts for Maya Patel", role: "delegate", by: "u4", status: "Active", changes: 2 }
  ];
  var viewer = "director";
  var has = function (set, mod, a) { return (set[mod] || "").indexOf(a) > -1; };
  function userById(id) { for (var i = 0; i < USERS.length; i++) if (USERS[i].id === id) return USERS[i]; return null; }
  function createdChain(uid) { // users this viewer created, and so on down
    var out = []; USERS.forEach(function (u) { if (u.by === uid) { out.push(u); out = out.concat(createdChain(u.id)); } }); return out;
  }

  function matrix(table, opts) {
    // opts: base (template set), state {mod: {a: "on"|"off"|"grant"|"revoke"}}, authority (editor set), mode "template"|"person", onChange
    var h = '<thead><tr><th style="width:190px">Area</th>' + ACTIONS.map(function (a) { return "<th>" + a[1] + "</th>"; }).join("") + "</tr></thead><tbody>";
    var lastGroup = "";
    MODULES.forEach(function (m) {
      if (m[0] !== lastGroup) { h += '<tr><td class="grp" colspan="8">' + m[0] + "</td></tr>"; lastGroup = m[0]; }
      h += "<tr><td>" + m[2] + "</td>";
      ACTIONS.forEach(function (a) {
        if (m[3].indexOf(a[0]) < 0) { h += '<td><span class="na">—</span></td>'; return; }
        var st = opts.state[m[1] + "." + a[0]];
        var mine = has(opts.authority, m[1], a[0]) && !(opts.mode === "person" && opts.personRole === "delegate" && a[0] === "m");
        var cls = st === "grant" ? "grant" : st === "revoke" ? "revoke" : st === "on" ? "on" : "";
        if (!mine) cls = (st === "on" || st === "grant") ? "lockon" : "lockoff";
        var tip = !mine ? "Beyond your authority" : st === "grant" ? "Added for this person" : st === "revoke" ? "Removed for this person" : st === "on" ? "Included" : "Not included";
        h += '<td><span class="cell ' + cls + (opts.changed && opts.changed[m[1] + "." + a[0]] ? " changed" : "") + '" data-k="' + m[1] + "." + a[0] + '" data-mine="' + (mine ? 1 : 0) + '" title="' + m[2] + " · " + a[1] + ": " + tip + '"></span></td>';
      });
      h += "</tr>";
    });
    table.innerHTML = h + "</tbody>";
    table.onclick = function (e) {
      var c = e.target.closest(".cell"); if (!c || document.body.classList.contains("cmt-mode")) return;
      if (c.dataset.mine !== "1") { toast("Locked: you can't give a permission you don't hold yourself."); return; }
      opts.onChange(c.dataset.k);
    };
  }

  /* --- Role templates --- */
  var rt = { role: "hr", edits: {} };
  function rtDraw(p) {
    var role = rt.role, base = TEMPLATES[role], state = {}, changed = {};
    MODULES.forEach(function (m) { ACTIONS.forEach(function (a) {
      var k = m[1] + "." + a[0], on = has(base, m[1], a[0]);
      if (rt.edits[k] != null) { on = rt.edits[k]; changed[k] = 1; }
      state[k] = on ? "on" : "off";
    }); });
    matrix(p.querySelector("#rt-matrix"), { state: state, authority: TEMPLATES.director, mode: "template", changed: changed,
      onChange: function (k) { var cur = state[k] === "on"; var orig = has(base, k.split(".")[0], k.split(".")[1]); if (!cur === orig) delete rt.edits[k]; else rt.edits[k] = !cur; rtDraw(p); } });
    var n = Object.keys(rt.edits).length;
    var b = p.querySelector("#rt-dirty"); b.textContent = n ? n + " unsaved change" + (n > 1 ? "s" : "") : "No changes"; b.className = "badge " + (n ? "b-amber" : "b-grey");
    p.querySelector("#rt-rname").textContent = ROLE_NAME[role];
  }
  function rtInit(p) {
    var sel = p.querySelector("#rt-role");
    sel.onchange = function () { rt.role = sel.value; rt.edits = {}; rtDraw(p); };
    p.querySelector("#rt-reset").dataset.local = 1; p.querySelector("#rt-save").dataset.local = 1;
    p.querySelector("#rt-reset").onclick = function () { rt.edits = {}; rtDraw(p); toast("Changes undone."); };
    p.querySelector("#rt-save").onclick = function () {
      var n = Object.keys(rt.edits).length;
      if (!n) { toast("Nothing to save yet. Click a box to change the template."); return; }
      if (!p.querySelector("#rt-reason").textContent.trim()) { toast("Please add a reason before saving."); p.querySelector("#rt-reason").focus(); return; }
      Object.keys(rt.edits).forEach(function (k) {
        var mod = k.split(".")[0], a = k.split(".")[1], cur = TEMPLATES[rt.role][mod] || "";
        TEMPLATES[rt.role][mod] = rt.edits[k] ? (cur.indexOf(a) < 0 ? cur + a : cur) : cur.replace(a, "");
      });
      rt.edits = {}; rtDraw(p); toast(ROLE_NAME[rt.role] + " template saved and logged (" + n + " change" + (n > 1 ? "s" : "") + ").");
    };
    rtDraw(p);
  }

  /* --- Individual permissions (Maya Patel edits Avery Morgan) --- */
  var ip = { overrides: { "cand.e": "grant", "jobreq.v": "revoke" }, saved: null };
  ip.saved = JSON.parse(JSON.stringify(ip.overrides));
  function ipDraw(p) {
    var base = TEMPLATES.delegate, state = {}, changed = {};
    MODULES.forEach(function (m) { ACTIONS.forEach(function (a) {
      var k = m[1] + "." + a[0];
      state[k] = ip.overrides[k] || (has(base, m[1], a[0]) ? "on" : "off");
      if ((ip.overrides[k] || null) !== (ip.saved[k] || null)) changed[k] = 1;
    }); });
    matrix(p.querySelector("#ip-matrix"), { state: state, authority: TEMPLATES.hr, mode: "person", personRole: "delegate", changed: changed,
      onChange: function (k) {
        var inT = has(base, k.split(".")[0], k.split(".")[1]);
        var o = ip.overrides[k];
        if (inT) { if (o === "revoke") delete ip.overrides[k]; else ip.overrides[k] = "revoke"; }
        else { if (o === "grant") delete ip.overrides[k]; else ip.overrides[k] = "grant"; }
        ipDraw(p);
      } });
    var n = Object.keys(ip.overrides).length;
    var b = p.querySelector("#ip-dirty"); b.textContent = n ? n + " individual change" + (n > 1 ? "s" : "") : "Same as the Delegate template"; b.className = "badge " + (n ? "b-amber" : "b-green");
  }
  function ipInit(p) {
    p.querySelector("#ip-reset").dataset.local = 1; p.querySelector("#ip-save").dataset.local = 1;
    p.querySelector("#ip-reset").onclick = function () { ip.overrides = {}; ipDraw(p); toast("Back to the Delegate template (not saved yet)."); };
    p.querySelector("#ip-save").onclick = function () { ip.saved = JSON.parse(JSON.stringify(ip.overrides)); userById("u7").changes = Object.keys(ip.overrides).length; ipDraw(p); toast("Saved for Avery Morgan and logged."); };
    ipDraw(p);
  }

  /* --- Users and accounts --- */
  function setAppUser(p, v) {
    p.querySelectorAll(".app[data-viewer-app]").forEach(function (app) {
      var V = VIEWERS[v];
      app.dataset.role = V.role;
      var top = app.querySelector(".app-top");
      top.querySelector(".av").textContent = V.ini;
      top.querySelector(".me b").textContent = V.name;
      top.querySelector(".me span").textContent = V.role;
      var nav = app.querySelector("nav.side");
      var items = { superadmin: ["Access requests", "Accounts", "Roles & permissions", "Role templates"], director: ["Home", "My job requests", "Users and accounts", "Role templates"],
        coo: ["Home", "Approvals", "Users and delegates"], finance: ["Home", "Financial approvals", "Users and delegates"], hr: ["Home", "Job requests", "Tasks", "Users and delegates"] }[v];
      var on = { superadmin: "Accounts", director: "Users and accounts" }[v] || "Users and delegates";
      nav.innerHTML = items.map(function (t) { return "<a" + (t === on ? ' class="on"' : "") + ">" + esc(t) + "</a>"; }).join("");
    });
  }
  var umTab = "all";
  function umDraw(p) {
    var V = VIEWERS[viewer];
    setAppUser(p, viewer);
    var visible = viewer === "superadmin" ? USERS.slice() : viewer === "director" ? USERS.filter(function (u) { return u.role !== "superadmin"; })
      : [userById(V.id)].concat(createdChain(V.id));
    var tabs = [["all", "All"], ["mine", "Created by me"], ["delegate", "Delegates"]];
    var counts = { all: visible.length, mine: visible.filter(function (u) { return u.by === V.id; }).length, delegate: visible.filter(function (u) { return u.role === "delegate"; }).length };
    p.querySelector("#um-tabs").innerHTML = tabs.map(function (t) { return '<span class="' + (umTab === t[0] ? "on" : "") + '" data-tab="' + t[0] + '" style="cursor:pointer">' + t[1] + '<span class="c">' + counts[t[0]] + "</span></span>"; }).join("");
    p.querySelector("#um-tabs").onclick = function (e) { var t = e.target.closest("[data-tab]"); if (t && !document.body.classList.contains("cmt-mode")) { umTab = t.dataset.tab; umDraw(p); } };
    var rows = visible.filter(function (u) { return umTab === "all" || (umTab === "mine" ? u.by === V.id : u.role === "delegate"); });
    p.querySelector("#um-rows").innerHTML = rows.map(function (u) {
      var by = u.by ? userById(u.by).name : "System setup";
      var canEdit = u.by === V.id || (viewer === "superadmin" && u.role !== "superadmin") || (viewer === "director" && u.role !== "director" && u.role !== "superadmin");
      var action = u.id === "u7" && canEdit ? '<a href="#" data-go="individual-permissions">Edit permissions</a>'
        : canEdit ? '<a href="#" data-toast="' + esc(u.name) + '’s permissions open the same editor as Avery Morgan’s (prototype shows one example).">Edit permissions</a>'
        : '<span class="muted small" title="Only the person who created this account, or someone above them, can change it">View only</span>';
      return "<tr" + (u.id === V.id ? ' class="hl"' : "") + '><td><div class="pr"><div class="av">' + u.ini + "</div><div><b>" + esc(u.name) + (u.id === V.id ? " (you)" : "") + "</b><span>" + esc(u.title) + "</span></div></div></td>" +
        '<td><span class="badge plain b-blue">' + ROLE_NAME[u.role] + "</span></td><td>" + esc(by) + '</td><td><span class="badge ' + (u.status === "Invited" ? "b-amber" : "b-green") + '">' + u.status + "</span></td>" +
        "<td>" + (u.changes ? u.changes + " change" + (u.changes > 1 ? "s" : "") : '<span class="muted">Template only</span>') + '</td><td style="text-align:right">' + action + "</td></tr>";
    }).join("") || '<tr><td colspan="6" class="muted">No accounts here.</td></tr>';
    // chain
    var node = function (r, txt) { return '<div class="node' + (r === viewer ? " me" : "") + '"><b>' + ROLE_NAME[r] + "</b>" + txt + "</div>"; };
    p.querySelector("#um-chain").innerHTML =
      '<div class="lvl">' + node("superadmin", "Platform owner") + '</div><div class="arrow">↓ creates</div>' +
      '<div class="lvl">' + node("director", "David Harris") + '</div><div class="arrow">↓ creates</div>' +
      '<div class="lvl">' + ["coo", "finance", "hr", "hiring", "publisher"].map(function (r) { return node(r, ""); }).join("") + '</div><div class="arrow">↓ COO, Finance and HR Manager create</div>' +
      '<div class="lvl">' + node("delegate", "within their own scope") + "</div>";
    var can = CREATES[viewer];
    p.querySelector("#um-you").innerHTML = "<h3>You: " + esc(V.name) + "</h3><div class='small'>" + (can.length ? "You can create: <b>" + can.map(function (r) { return ROLE_NAME[r]; }).join(", ") + "</b>." : "You can't create accounts.") +
      "</div><div class='help' style='margin-top:4px'>You can give new users only permissions you hold yourself.</div>";
    var btn = p.querySelector("#um-create");
    btn.textContent = viewer === "superadmin" ? "+ Create Director account" : can.length === 1 ? "+ Create " + ROLE_NAME[can[0]] : "+ Create user";
  }
  function umInit(p) {
    var sel = p.querySelector("#um-viewer");
    sel.value = viewer;
    sel.onchange = function () { viewer = sel.value; umTab = "all"; umDraw(p); };
    umDraw(p);
  }

  /* --- Create user --- */
  function cuDraw(p) {
    var sel = p.querySelector("#cu-role"), can = CREATES[viewer];
    Array.prototype.forEach.call(sel.options, function (o) {
      var ok = can.indexOf(o.value) > -1;
      o.disabled = !ok;
      o.textContent = ROLE_NAME[o.value] + (ok ? "" : o.value === "director" ? " · Superadmin only" : " · not allowed for you");
    });
    if (sel.options[sel.selectedIndex].disabled) { for (var i = 0; i < sel.options.length; i++) if (!sel.options[i].disabled) { sel.selectedIndex = i; break; } }
    var role = sel.value, V = VIEWERS[viewer];
    p.querySelector("#cu-by").textContent = "Created by " + V.name + ", " + V.role + " · the account is invited by email";
    p.querySelector("#cu-deleg").style.display = role === "delegate" ? "" : "none";
    var af = p.querySelector("#cu-actsfor");
    if (role === "delegate") { var me = V.name + " · " + V.role; Array.prototype.forEach.call(af.options, function (o) { o.disabled = viewer !== "director" && viewer !== "superadmin" && o.value !== me; if (o.value === me) af.value = me; }); }
    var t = TEMPLATES[role], list = [], n = 0;
    MODULES.forEach(function (m) { var s = t[m[1]] || ""; if (!s) return; n += s.length; list.push("<div><b>" + m[2] + "</b> <span>· " + ACTIONS.filter(function (a) { return s.indexOf(a[0]) > -1; }).map(function (a) { return a[1]; }).join(", ") + "</span></div>"); });
    p.querySelector("#cu-perms").innerHTML = list.join("");
    p.querySelector("#cu-count").textContent = ROLE_NAME[role] + " template · " + n + " permissions";
    setAppUser(p, viewer);
  }
  function cuInit(p) {
    p.querySelector("#cu-role").onchange = function () { cuDraw(p); };
    var send = p.querySelector("#cu-send"); send.dataset.local = 1;
    send.onclick = function () {
      var role = p.querySelector("#cu-role").value, f = p.querySelectorAll(".pg45 [contenteditable]");
      var name = (f[0].textContent.trim() + " " + f[1].textContent.trim()).trim() || "New user";
      USERS.push({ id: "u" + (USERS.length + 1), name: name, ini: name.split(" ").map(function (x) { return x[0]; }).join("").slice(0, 2).toUpperCase(), title: ROLE_NAME[role], role: role, by: VIEWERS[viewer].id, status: "Invited", changes: 0 });
      go("users-and-accounts", "Invitation sent to " + esc(name) + " as " + ROLE_NAME[role] + ". The account starts from the role template.");
    };
    cuDraw(p);
  }

  /* --- the Director's request REQ-1046: later screens reflect what happened to it --- */
  var REQ = { state: "coo" };
  var REQ_VIEW = {
    coo: ["b-blue", "In review", "COO decision", "ok", "✓", "Job request <b>REQ-1046</b> was submitted. Next: the COO decides, then Finance approves, then HR checks."],
    finance: ["b-blue", "In review", "Finance approval", "ok", "✓", "<b>REQ-1046</b> was approved by the COO. Next: Finance approves, then HR checks."],
    hr: ["b-green", "Approved", "HR check", "ok", "✓", "<b>REQ-1046</b> was approved by the COO and Finance. It is now with HR."],
    sentback: ["b-amber", "Sent back for changes", "You", "warn", "!", "<b>REQ-1046</b> was sent back to you for changes. After you resubmit, the route starts again at the COO."],
    "rejected-coo": ["b-red", "Rejected · closed", "—", "err", "✕", "<b>REQ-1046</b> was rejected by the COO and is closed. It did not go to Finance or HR."],
    "rejected-fin": ["b-red", "Rejected · closed", "—", "err", "✕", "<b>REQ-1046</b> was rejected by Finance and is closed. HR never received it."]
  };
  function myRequestsInit(p) {
    var v = REQ_VIEW[REQ.state] || REQ_VIEW.coo;
    var banner = p.querySelector(".banner");
    if (banner) { banner.className = "banner " + v[3]; banner.innerHTML = "<span>" + v[4] + "</span><span>" + v[5] + "</span>"; }
    p.querySelectorAll("tr").forEach(function (tr) {
      var c = tr.children; if (!c.length || c[0].textContent.trim() !== "REQ-1046") return;
      c[4].innerHTML = '<span class="badge ' + v[0] + '">' + v[1] + "</span>"; c[5].textContent = v[2];
    });
  }
  /* --- the Review screen shows what was chosen in the form --- */
  function fieldValue(page, label) {
    var f = Array.prototype.filter.call(page.querySelectorAll(".field"), function (x) { var l = x.querySelector("label"); return l && l.textContent.replace("*", "").trim() === label; })[0];
    if (!f) return null;
    var sel = f.querySelector("select"); if (sel) return sel.options[sel.selectedIndex].text;
    var inp = f.querySelector(".input"); return inp ? inp.textContent.trim() : null;
  }
  function reviewInit(p) {
    var p1 = pages[bySlug["new-job-request-position-details"]], p2 = pages[bySlug["new-job-request-budget-and-sca"]];
    var emp = fieldValue(p1, "Employment type"), hrs = fieldValue(p1, "Hours per week");
    var vals = { "Job title": fieldValue(p1, "Job title"), "Department": fieldValue(p1, "Department"), "Work location": fieldValue(p1, "Work location"),
      "Employment type": emp ? emp + (hrs ? ", " + hrs + " hours" : "") : null, "Reports to": fieldValue(p1, "Reports to"), "Positions": fieldValue(p1, "Number of positions"),
      "Request type": fieldValue(p1, "Request type"), "Funding source": fieldValue(p2, "Funding source"), "Pay basis": fieldValue(p2, "Pay basis") };
    p.querySelectorAll(".kv").forEach(function (kv) { var k = kv.children[0].textContent.trim(); if (vals[k]) kv.children[1].textContent = vals[k]; });
  }
  /* --- "Fill from saved details" --- */
  var SAVED = {
    admin: { "Job title": "Administrative Coordinator", "Department": "Operations", "Work location": "Main office, Springfield", "Employment type": "Full-time", "Hours per week": "40", "Reports to": "Robert Kim", "Number of positions": "1", "Request type": "Replacement" },
    analyst: { "Job title": "Program Analyst", "Department": "Operations", "Work location": "Main office, Springfield", "Employment type": "Full-time", "Hours per week": "40", "Reports to": "Robert Kim", "Number of positions": "1", "Request type": "New position" }
  };
  function positionInit(p) {
    var sel = p.querySelector('select[data-opts="saved"]'), btn = p.querySelector("#fill-form");
    btn.dataset.local = 1;
    sel.onchange = function () { btn.classList.toggle("dis", !sel.value); };
    btn.onclick = function () {
      var d = SAVED[sel.value]; if (!d) return;
      p.querySelectorAll(".field").forEach(function (f) {
        var l = f.querySelector("label"); if (!l) return; var k = l.textContent.replace("*", "").trim(); if (d[k] == null) return;
        var s = f.querySelector("select"); if (s) { Array.prototype.forEach.call(s.options, function (o, i) { if (o.text === d[k]) s.selectedIndex = i; }); return; }
        var inp = f.querySelector(".input"); if (inp) inp.textContent = d[k];
      });
      toast("Form filled from saved details. Please check each field before you continue.");
    };
  }

  var SCREEN_INIT = {
    "my-job-requests": myRequestsInit,
    "new-job-request-review-and-submit": reviewInit,
    "new-job-request-position-details": once(positionInit),
    "role-templates": once(rtInit),
    "individual-permissions": once(ipInit),
    "users-and-accounts": function (p) { (p._init ? umDraw : function (q) { q._init = 1; umInit(q); })(p); },
    "create-user": function (p) { (p._init ? cuDraw : function (q) { q._init = 1; cuInit(q); })(p); }
  };
  function once(fn) { return function (p) { if (!p._init) { p._init = 1; fn(p); } }; }

  /* ======================================================================
     5. Figma-style comments (shared via /api/comments; this browser only if that is unavailable)
     ====================================================================== */
  var Comments = (function () {
    var KEY = "cbi-hr-prototype-comments-v1", NAMEKEY = "cbi-hr-prototype-commenter";
    var list = [];
    try { list = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { list = []; }
    // Shared mode: comments live in /api/comments (Vercel + Redis) so everyone with the link sees them.
    // If that isn't available (opened as a file, local server, or no database connected) they stay in this browser.
    var shared = false, API = "api/comments";
    var keep = function () { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} };
    var failed = function () { toast("Couldn't reach the shared comment list. Your change is kept in this browser; please try again."); };
    var save = function (c) { keep(); if (shared && c) fetch(API, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) }).then(function (r) { if (!r.ok) failed(); }, failed); };
    var drop = function (id) { keep(); if (shared) fetch(API + "?id=" + encodeURIComponent(id), { method: "DELETE" }).then(function (r) { if (!r.ok) failed(); }, failed); };
    function pull(first) {
      if (location.protocol === "file:") return;
      fetch(API, { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (data) {
        if (!Array.isArray(data)) return;
        var wasShared = shared; shared = true;
        if (first && !localStorage.getItem(KEY + "-uploaded")) {
          // first visit since sharing was switched on: send this browser's earlier comments up so they aren't lost
          var have = {}; data.forEach(function (c) { have[c.id] = 1; });
          list.forEach(function (c) { if (!have[c.id]) { data.push(c); save(c); } });
          localStorage.setItem(KEY + "-uploaded", "1");
        }
        var editing = pop.classList.contains("on") && pop.querySelector("textarea") && document.activeElement && document.activeElement.tagName === "TEXTAREA";
        list = data; keep(); render(); renderPanel();
        if (activeId && pop.classList.contains("on") && !editing) { if (find(activeId)) openThread(activeId); else closePop(); }
        if (!wasShared) renderPanel();
      }).catch(function () {});
    }
    // no name is asked: each browser gets its own hidden id, so people can edit or delete only their own comments
    var me = function () { var id = localStorage.getItem(NAMEKEY + "-id"); if (!id) { id = "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); localStorage.setItem(NAMEKEY + "-id", id); } return id; };
    var WHO = "Reviewer";
    var uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
    var fmt = function (t) { var d = new Date(t); return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) + ", " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }); };
    var filter = "open", activeId = null;

    // UI
    var icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/></svg>';
    var tb = document.createElement("div"); tb.id = "cmt-topbar"; tb.innerHTML = "CBI HR · Hiring screens<span>Interactive prototype · click buttons and menus to move between screens</span>"; document.body.appendChild(tb);
    var bar = document.createElement("div"); bar.id = "cmt-bar";
    bar.innerHTML = '<button class="cmt-btn" id="cmt-toggle" title="Click, then click on the screen to leave a comment (shortcut: C)">' + icon + '<span>Comment</span></button>' +
      '<button class="cmt-btn" id="cmt-all" title="See all comments"><span>All comments</span><span class="n" id="cmt-n">0</span></button>';
    document.body.appendChild(bar);
    var hint = document.createElement("div"); hint.id = "cmt-hint";
    hint.innerHTML = 'Comment mode: click the part of the screen you want to comment on. &nbsp;<button class="cbtn" id="cmt-done" style="padding:3px 10px;font-size:13px">Done</button>';
    document.body.appendChild(hint);
    var layer = document.createElement("div"); layer.id = "cmt-layer"; canvas.appendChild(layer);
    var target = document.createElement("div"); target.className = "cmt-target"; layer.appendChild(target);
    var pins = document.createElement("div"); layer.appendChild(pins);
    var pop = document.createElement("div"); pop.className = "cmt-pop"; document.body.appendChild(pop);
    var panel = document.createElement("div"); panel.id = "cmt-panel"; document.body.appendChild(panel);

    function setMode(on) {
      document.body.classList.toggle("cmt-mode", on);
      document.getElementById("cmt-toggle").classList.toggle("on", on);
      document.getElementById("cmt-toggle").querySelector("span").textContent = on ? "Exit comment mode" : "Comment";
      if (!on) target.style.display = "none";
    }
    document.getElementById("cmt-toggle").onclick = function () { closePop(); setMode(!document.body.classList.contains("cmt-mode")); };
    document.getElementById("cmt-done").onclick = function () { setMode(false); };
    document.getElementById("cmt-all").onclick = function () { panel.classList.contains("on") ? panel.classList.remove("on") : openPanel(); };

    // canvas coordinates (canvas is scaled)
    function toCanvas(cx, cy) { var r = canvas.getBoundingClientRect(); return { x: (cx - r.left) / scale, y: (cy - r.top) / scale }; }
    function toScreen(x, y) { var r = canvas.getBoundingClientRect(); return { x: r.left + x * scale, y: r.top + y * scale }; }

    // describe the element under the click
    function describe(el) {
      var best = el.closest("button, a, select, .opt, .check, .kv, tr, .field, .tl, .side a, .card, .stepper, .banner, .head, .app-top, .stage > h1, .kicker, .doc > *") || el;
      var kind = best.matches("button") ? "Button" : best.matches("a") ? "Link" : best.matches("select") ? "Dropdown" : best.matches(".field") ? "Field" : best.matches("tr") ? "Table row" : best.matches(".card") ? "Card" : best.matches(".opt") ? "Option" : "Area";
      var text = best.matches("select") ? (best.options[best.selectedIndex] || {}).text : (best.matches(".card") ? (best.querySelector("h3") || best).textContent : best.textContent);
      text = (text || "").replace(/\s+/g, " ").trim();
      if (best.matches(".field")) { var l = best.querySelector("label"); text = l ? l.textContent.replace("*", "").trim() : text; }
      if (text.length > 60) text = text.slice(0, 57) + "…";
      var r = best.getBoundingClientRect(), a = toCanvas(r.left, r.top);
      return { label: kind + (text ? ": “" + text + "”" : ""), rect: { x: a.x, y: a.y, w: r.width / scale, h: r.height / scale } };
    }

    layer.addEventListener("click", function (e) {
      if (!document.body.classList.contains("cmt-mode") || e.target.closest(".cmt-pin")) return;
      layer.style.pointerEvents = "none";
      var under = document.elementFromPoint(e.clientX, e.clientY);
      layer.style.pointerEvents = "";
      var page = pages[current];
      var info = under && page.contains(under) ? describe(under) : { label: "Area of the screen", rect: null };
      var pt = toCanvas(e.clientX, e.clientY);
      showTarget(info.rect);
      openNew(pt, info, e.clientX, e.clientY);
    });
    layer.addEventListener("mousemove", function (e) {
      if (!document.body.classList.contains("cmt-mode") || pop.classList.contains("on")) return;
      layer.style.pointerEvents = "none"; var under = document.elementFromPoint(e.clientX, e.clientY); layer.style.pointerEvents = "";
      if (under && pages[current].contains(under)) showTarget(describe(under).rect); else target.style.display = "none";
    });
    function showTarget(rc) {
      if (!rc) { target.style.display = "none"; return; }
      target.style.display = "block"; target.style.left = rc.x - 3 + "px"; target.style.top = rc.y - 3 + "px"; target.style.width = rc.w + 6 + "px"; target.style.height = rc.h + 6 + "px";
    }
    function placePop(cx, cy) {
      pop.classList.add("on");
      var w = 340, h = pop.offsetHeight || 260;
      var x = Math.min(window.innerWidth - w - 12, cx + 16), y = Math.min(window.innerHeight - h - 56, Math.max(10, cy - 20));
      if (x < 10) x = 10;
      pop.style.left = x + "px"; pop.style.top = y + "px";
    }
    function closePop() { pop.classList.remove("on"); activeId = null; if (!document.body.classList.contains("cmt-mode")) target.style.display = "none"; render(); }

    function openNew(pt, info, cx, cy) {
      var page = pages[current];
      pop.innerHTML = '<header><b>New comment</b><button class="x" title="Close">×</button></header>' +
        '<div class="where">On <b>' + esc(titleOf(page)) + '</b> · ' + esc(info.label) + '</div><div class="body">' +
        '<label for="cmt-text">Your comment</label><textarea id="cmt-text" placeholder="What would you like changed here?"></textarea>' +
        '<div class="row"><button class="cbtn" data-c="cancel">Cancel</button><button class="cbtn p" data-c="post">Post comment</button></div></div>';
      placePop(cx, cy);
      setTimeout(function () { var ta = pop.querySelector("#cmt-text"); if (ta) ta.focus(); }, 30);
      pop.onclick = function (e) {
        var b = e.target.closest("button"); if (!b) return;
        if (b.classList.contains("x") || b.dataset.c === "cancel") { closePop(); return; }
        if (b.dataset.c === "post") {
          var txt = pop.querySelector("#cmt-text").value.trim();
          if (!txt) { pop.querySelector("#cmt-text").focus(); pop.querySelector("#cmt-text").style.borderColor = "#d64545"; return; }
          var c = { id: uid(), page: page.dataset.id, pageNo: current + 1, pageTitle: titleOf(page), x: pt.x, y: pt.y, target: info.label, rect: info.rect, author: WHO, owner: me(), text: txt, at: Date.now(), resolved: false, replies: [] };
          list.push(c); save(c); setMode(false); closePop(); render(); openThread(c.id); toast(shared ? "Comment posted. Everyone with the link can see it." : "Comment posted. It's saved in this browser.");
        }
      };
    }

    function find(id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
    function numberOf(c) { var n = 0; for (var i = 0; i < list.length; i++) { if (list[i].page === c.page) n++; if (list[i].id === c.id) return n; } return n; }

    function msgHtml(m, cid, isRoot) {
      var mine = m.owner ? m.owner === me() : !!(m.author && m.author === localStorage.getItem(NAMEKEY));
      return '<div class="cmt-msg" data-mid="' + m.id + '"><div><span class="who">' + esc(m.author || "Someone") + '</span><span class="when">' + fmt(m.at) + (m.edited ? " · edited" : "") + "</span></div>" +
        '<div class="txt">' + esc(m.text) + "</div>" +
        (mine ? '<div class="acts"><button data-c="edit" data-mid="' + m.id + '">Edit</button><button data-c="del" data-mid="' + m.id + '">' + (isRoot ? "Delete comment" : "Delete reply") + "</button></div>" : "") + "</div>";
    }
    function openThread(id) {
      var c = find(id); if (!c) return;
      if (pages[current].dataset.id !== c.page) go(c.page);
      activeId = id; render();
      showTarget(c.rect);
      var s = toScreen(c.x, c.y);
      pop.innerHTML = '<header><span class="cmt-state ' + (c.resolved ? "done" : "open") + '">' + (c.resolved ? "Resolved" : "Open") + "</span><b>Comment " + numberOf(c) + '</b><button class="x" title="Close">×</button></header>' +
        '<div class="where">Screen <b>' + esc(c.pageTitle) + "</b> · " + esc(c.target) + '</div><div class="body">' +
        msgHtml(c, c.id, true) + c.replies.map(function (r) { return msgHtml(r, c.id, false); }).join("") +
        '<label for="cmt-reply">Reply</label><textarea id="cmt-reply" placeholder="Write a reply…" style="min-height:54px"></textarea>' +
        '<div class="row"><button class="cbtn ' + (c.resolved ? "" : "g") + ' left" data-c="resolve">' + (c.resolved ? "Reopen" : "✓ Mark as resolved") + '</button><button class="cbtn p" data-c="reply">Reply</button></div></div>';
      placePop(s.x, s.y);
      pop.onclick = function (e) {
        var b = e.target.closest("button"); if (!b) return;
        if (b.classList.contains("x")) { closePop(); return; }
        if (b.dataset.c === "resolve") { c.resolved = !c.resolved; c.resolvedBy = me(); c.resolvedAt = Date.now(); save(c); openThread(c.id); renderPanel(); return; }
        if (b.dataset.c === "reply") { var t = pop.querySelector("#cmt-reply").value.trim(); if (!t) { pop.querySelector("#cmt-reply").focus(); return; } c.replies.push({ id: uid(), author: WHO, owner: me(), text: t, at: Date.now() }); save(c); openThread(c.id); renderPanel(); return; }
        var mid = b.dataset.mid, m = mid === c.id ? c : c.replies.filter(function (r) { return r.id === mid; })[0];
        if (b.dataset.c === "del") {
          if (!confirm(mid === c.id ? "Delete this comment and its replies?" : "Delete this reply?")) return;
          if (mid === c.id) { list = list.filter(function (x) { return x.id !== c.id; }); drop(c.id); closePop(); renderPanel(); return; }
          c.replies = c.replies.filter(function (r) { return r.id !== mid; }); save(c); openThread(c.id); return;
        }
        if (b.dataset.c === "edit") {
          var box = pop.querySelector('.cmt-msg[data-mid="' + mid + '"] .txt');
          box.innerHTML = '<textarea style="min-height:54px">' + esc(m.text) + '</textarea><div class="row" style="margin-top:6px"><button class="cbtn" data-c="cancel-edit">Cancel</button><button class="cbtn p" data-c="save-edit" data-mid="' + mid + '">Save</button></div>';
          box.querySelector("textarea").focus(); return;
        }
        if (b.dataset.c === "cancel-edit") { openThread(c.id); return; }
        if (b.dataset.c === "save-edit") { var v = pop.querySelector('.cmt-msg[data-mid="' + mid + '"] textarea').value.trim(); if (v) { m.text = v; m.edited = true; save(c); } openThread(c.id); renderPanel(); }
      };
    }

    function render() {
      var page = pages[current];
      pins.innerHTML = list.filter(function (c) { return c.page === page.dataset.id; }).map(function (c) {
        return '<div class="cmt-pin' + (c.resolved ? " resolved" : "") + (c.id === activeId ? " active" : "") + '" data-id="' + c.id + '" style="left:' + c.x + "px;top:" + c.y + 'px" title="' + esc((c.author || "") + ": " + c.text) + '">' + numberOf(c) + "</div>";
      }).join("");
      var open = list.filter(function (c) { return !c.resolved; }).length;
      document.getElementById("cmt-n").textContent = open;
      document.getElementById("cmt-n").title = open + " open, " + (list.length - open) + " resolved";
    }
    pins.addEventListener("click", function (e) { var p = e.target.closest(".cmt-pin"); if (p) { e.stopPropagation(); openThread(p.dataset.id); } });

    function openPanel() { panel.classList.add("on"); renderPanel(); }
    function renderPanel() {
      if (!panel.classList.contains("on")) return;
      var shown = list.filter(function (c) { return filter === "all" || (filter === "open" ? !c.resolved : c.resolved); });
      var groups = {}, order = [];
      shown.forEach(function (c) { if (!groups[c.page]) { groups[c.page] = []; order.push(c.page); } groups[c.page].push(c); });
      order.sort(function (a, b) { return (bySlug[a] || 0) - (bySlug[b] || 0); });
      var nOpen = list.filter(function (c) { return !c.resolved; }).length;
      panel.innerHTML = '<header><h2>Comments <button title="Close">×</button></h2><p>' + (shared ? "Shared: everyone who opens this link sees the same comments." : "Saved in this browser only. Other people and devices can’t see them.") + '</p>' +
        '<div class="filters"><button data-f="open" class="' + (filter === "open" ? "on" : "") + '">Open (' + nOpen + ')</button><button data-f="done" class="' + (filter === "done" ? "on" : "") + '">Resolved (' + (list.length - nOpen) + ')</button><button data-f="all" class="' + (filter === "all" ? "on" : "") + '">All (' + list.length + ")</button></div></header>" +
        '<div class="list">' + (order.length ? order.map(function (slug) {
          var g = groups[slug], i = bySlug[slug];
          return '<div class="grp"><h4><span>' + (i != null ? (i + 1) + " · " : "") + esc(g[0].pageTitle) + "</span><span>" + g.length + "</span></h4>" + g.map(function (c) {
            return '<div class="item' + (c.resolved ? " resolved" : "") + '" data-id="' + c.id + '"><div class="num">' + numberOf(c) + '</div><div><div class="t">' + esc(c.text.length > 110 ? c.text.slice(0, 107) + "…" : c.text) + '</div><div class="meta">' + esc(c.author || "Someone") + " · " + fmt(c.at) + (c.replies.length ? " · " + c.replies.length + " repl" + (c.replies.length > 1 ? "ies" : "y") : "") + (c.resolved ? " · Resolved" : "") + "</div></div></div>";
          }).join("") + "</div>";
        }).join("") : '<div class="empty">' + (list.length ? "Nothing here with this filter." : "No comments yet.<br><br>Click <b>Comment</b> at the top, then click anywhere on a screen.") + "</div>") +
        '</div><footer>You can edit or delete only the comments made in this browser.' + (list.length ? ' <button class="cbtn" id="cmt-csv" style="margin-left:6px;padding:3px 10px;font-size:13px">Download all as CSV</button>' : "") + '</footer>';
    }
    panel.addEventListener("click", function (e) {
      if (e.target.closest("h2 button")) { panel.classList.remove("on"); return; }
      var f = e.target.closest("[data-f]"); if (f) { filter = f.dataset.f; renderPanel(); return; }
      var it = e.target.closest(".item"); if (it) openThread(it.dataset.id);
      if (e.target.closest("#cmt-csv")) downloadCsv();
    });
    function downloadCsv() {
      var q = function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
      var rows = [["Screen no.", "Screen", "Comment no.", "Where", "Type", "Text", "Date", "Status"]];
      list.slice().sort(function (a, b) { return (bySlug[a.page] || 0) - (bySlug[b.page] || 0) || a.at - b.at; }).forEach(function (c) {
        var no = (bySlug[c.page] != null ? bySlug[c.page] + 1 : c.pageNo);
        rows.push([no, c.pageTitle, numberOf(c), c.target, "Comment", c.text, fmt(c.at), c.resolved ? "Resolved" : "Open"]);
        c.replies.forEach(function (r) { rows.push([no, c.pageTitle, numberOf(c), c.target, "Reply", r.text, fmt(r.at), ""]); });
      });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map(function (r) { return r.map(q).join(","); }).join("\r\n")], { type: "text/csv" }));
      a.download = "cbi-hr-comments-" + new Date().toISOString().slice(0, 10) + ".csv"; document.body.appendChild(a); a.click(); a.remove();
    }
    pull(true);
    setInterval(function () { if (!document.hidden) pull(false); }, 15000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) pull(false); });
    window.addEventListener("storage", function (e) { if (!shared && e.key === KEY) { try { list = JSON.parse(e.newValue || "[]"); } catch (x) {} render(); renderPanel(); } });

    return { render: render, setMode: setMode, closePop: closePop };
  })();

  /* ======================================================================
     6. Start
     ====================================================================== */
  fit();
  pages[0].classList.add("active");
  show(fromHash());
  if (/[?&]rail=open/.test(location.search)) setRail(true);
  window.CBI = { show: show, go: go, pages: pages, bySlug: bySlug };
})();
