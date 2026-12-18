# Brief: rebuilding the "CBI HR App screens v2" deck as HTML mock screens (v3)

## What we're doing
The source deck is a 43-page PDF of 16:9 slides. Each page has been rendered to a PNG and its text extracted:

    C:\Users\ASUS\AppData\Local\Temp\claude\s\277847724126\scratchpad\deck\pNN.png   (1834x1032 image of old page NN)
    C:\Users\ASUS\AppData\Local\Temp\claude\s\277847724126\scratchpad\deck\pNN.txt   (exact text of old page NN)

You recreate each assigned page as an HTML fragment that **looks like the original and contains the same text, data, layout and states**. Copy the wording exactly from the .txt files (names, dates, amounts, IDs, labels, help text, badges). Don't invent content, don't drop content, and don't "improve" anything. The only changes allowed are the flow changes listed below for your pages.

## Files
- Framework (read-only, don't edit): `src/shell-top.html` (page shell) and `src/shell-bottom.html` (JS for the rail, pager and app header).
- Reference example, already done: `src/pages/16.html` (HR check). **Read it first and copy its structure.**
- Your output: one file per page, `src/pages/<NEW page number>.html`, e.g. `src/pages/14.html`.
- Styles: shared CSS is in `src/styles.css` (read-only for you). The build copies it plus every page's own `<style>` block into `assets/styles.css`, which index.html links.
- Check your page: `python tools/preview.py <N>` (run from `E:\HR-ECOSYSTEM\cbi-hr-mock-screens`) writes `shots/preview/<N>.png`; `python tools/preview.py <N> open` shows it with the sidebar opened. Read the PNG and compare it with the original. Fix overflow, clipping or wrapping. Everything must fit inside the 1334x750 slide; nothing may be cut off. Don't run tools/build.py; the lead does that.

## Page structure

### Screen pages (old pages 6–42)
```html
<section class="page" data-step="3">            <!-- 1..15, or A / B / C for "alongside" pages -->
  <div class="ctx-src" hidden data-who="Emma Clarke · COO" data-from="Approvals list" data-to="Finance approves and signs">
    <i class="d-green">Some positions → only those continue</i>   <!-- "Other outcomes" rows: d-green / d-amber / d-red / d-blue / d-grey -->
  </div>
  <div class="stage">
    <div class="kicker">Step 3 · COO decision · COO</div>
    <h1>COO decision</h1>
    <div class="app" data-user="Emma Clarke" data-role="COO" data-ini="EC">   <!-- JS adds the app header bar -->
      <div class="app-body">
        <nav class="side"><a>Home</a><a class="on">Approvals <span class="count">3</span></a>...</nav>
        <div class="main"> ... </div>
      </div>
    </div>
  </div>
</section>
```
- The dark blue left rail of the original is **no longer drawn on the page**. It's now a drawer opened by a ☰ button. The JS builds it from `data-step` plus the `.ctx-src` block, which holds the "Who acts / Comes from / Goes to / Other outcomes" box from the original rail. Copy that box's text into `.ctx-src`.
- Don't write the page number. JS adds it.
- The app window: `.app` defaults to 1180x655 and is centred. You can override the width or height inline (e.g. `style="width:1000px;height:640px"`) if the original window is narrower. The whole stage is now wider than the original because the rail is gone; use the space but keep the original's proportions.
- For apps with no logged-in user (e.g. the public careers page, or the sign-in page), leave out `data-user` and write your own top bar (`<div class="app-top">…</div>`), or none.
- Use the building blocks in shell-top.html: `.card`, `.kv`, `.grid2`, `.badge b-blue|b-amber|b-green|b-red|b-grey|b-purple|b-dash`, `.btn`, `.btn-p`, `.btn-d`, `.opt` / `.opt.sel` (radio options), `.cb.on` (checkbox), `.check`, `.field` + `.input` / `.input.area` / `.input.ph`, `.drop`, `table.t`, `.tabs`, `.stepper`, `.tl` + `.ic ok|now|wait|no|off` (timeline), `.sig` / `.sigbox`, `.note`, `.banner ok|info|warn|grey|err`, `.pill`, `.row-cols` + `.col` / `.col.w-300` etc. Add small inline styles only where needed. **Don't edit shell-top.html.** If a reusable style is truly missing, put a `<style>` block inside your section, with selectors prefixed by a page-specific class on the section (e.g. `.pg24 .xyz`).
- The original slides sometimes have numbered orange "pins" on the screen. Reproduce any you see (a small orange circle with a white number, absolutely positioned).

### Document pages (old pages 1–5 and 43): no rail
```html
<section class="page">   <!-- no data-step => no ☰ button, no drawer -->
  <div class="doc"> <div class="kicker">The journey</div><h1>…</h1><p class="lead">…</p> … </div>
</section>
```
The cover (page 1) is a split layout: dark navy left half, light right half. Recreate it with your own scoped styles.

## THE FLOW CHANGE (the reason for v3)
The client wants: **Director creates the job request → COO decides → Finance approves and signs → only after BOTH approve, the HR Manager does the HR check → Job description → …** (Before, it was HR check → COO → Finance.)

New step numbers (rail and kickers):
1 Sign in · 2 Create job request · **3 COO decision · 4 Finance approval · 5 HR check** · 6 Job description · 7 Publish job · 8 Apply online · 9 Screen applicants · 10 Interviews · 11 Hiring decision · 12 Offer · 13 Final sign-off · 14 Paycom handoff · 15 Onboarding & payroll. Alongside: A Delegated tasks · B Access requests · **C Roles & permissions (new)**.

Consistent times to use: submitted 17 Dec, 10:05 (David Harris) → COO approved 17 Dec, 10:40 (Emma Clarke, 1 of 1 position) → Finance approved and signed 17 Dec, 11:15 (Laura Moreno) → HR check complete 17 Dec, 11:30 (Maya Patel).

Who reviews with what information:
- The COO now decides **before** the HR check. Remove "HR check complete" / "Consulted: HR check" / "Ready requests have the HR check done" from COO screens. The budget attachment is still "Not filled · Finance attaches it".
- Finance approves after the COO and before HR. Remove "HR check complete" from Finance history.
- HR check comes after Finance (see page 16), so the budget document is already attached at that point.

## New page order (new number ← old page)
1←1, 2←2, 3←3, 4←4, 5←5, 6←6, 7←7, 8←8, 9←9, 10←10, 11←11, 12←12,
**13←14 (COO approvals), 14←15 (COO decision), 15←16 (Finance approval), 16←13 (HR check, done)**,
17←17 … 42←42 (same numbers), **43 = NEW Roles & permissions (done separately)**, **44←43 (Open decisions)**.
Total: 44 pages.

## Per-page changes (everything else stays exactly as in the original)
- **1 (cover):** "37 screens" → "38 screens"; "15 steps + 2 alongside" → "15 steps + 3 alongside". The rest stays the same.
- **2 (what's in this version):** in the ADDED column, replace "HR check before the COO decides (Leadership deck)" with "HR check after the COO and Finance approve (CBI direction, Dec 2026)", and add a last bullet: "Roles and permissions screen: change who holds a role and what it can do; the approval order stays fixed (CBI direction, Dec 2026)".
- **3 (journey):** reorder the cards to 3 COO decision (COO · "Approve all / some, send back, reject"), 4 Finance approval (Finance Manager · "GL code, budget document, signature"), 5 HR check (HR Manager · "Request checked after the COO and Finance approve"). Other cards stay the same. Subtitle: "15 steps in order, plus three things that run alongside. Each later page highlights its step in the left rail." In the "Alongside the flow" box, add "C · Roles & permissions: who holds each role and what it can do; the approval order never changes."
- **4 (roles):** Administrator row, "Can do": add "; updates who holds a role and its permissions once the Director approves". Finance Manager "Can do" stays ("after the COO"). HR Manager: "Checks requests" → "Checks requests after COO and Finance approval".
- **5 (status labels):** if any label or text says the HR check comes before the COO, reorder it to COO → Finance → HR check. Otherwise unchanged.
- **7 (Director home):** every "Who acts next: HR check" for a just-submitted request → "COO decision". Keep other rows as they are, but make sure no row implies HR acts before the COO.
- **8 (Position):** "Review route for Replacement: HR check, then the COO decides, then Finance approves and signs." → "Review route for Replacement: the COO decides, then Finance approves and signs, then HR checks the request."
- **10 (Review and submit):** "What happens after you submit" becomes 1 "The COO decides" (Emma Clarke, COO · Approve all or some positions, send back, or reject), 2 "Finance approves and signs" (Laura Moreno, Finance Manager · attaches the budget document), 3 "HR checks the request" (Maya Patel, HR Manager · after both approvals). ctx "Goes to": "COO decision".
- **11 (My job requests):** banner "Next: the COO decides, then Finance approves, then HR checks." The REQ-1046 row "Who acts next" → "COO decision".
- **12 (Fix and resubmit):** change any "HR check complete" history entry to match the new order. The request was sent back by a reviewer, so use whatever reviewer the original shows, but the history order must be COO → Finance → HR. ctx stays.
- **13 (COO approvals, old 14):** kicker "Step 3 · COO decision · COO"; data-step 3. ctx "Comes from": "Director submits". Replace "Ready requests have the HR check done. Finance approves after you." with "New requests come straight from the Director. Finance approves after you, then HR checks." Change any row status "Waiting · HR check" to something consistent, e.g. "Waiting · Finance" for a request the COO already approved.
- **14 (COO decision, old 15):** Step 3. Remove the "Consulted · HR check complete" card. Replace it with a card "What happens next": "Finance approves and signs (Laura Moreno), then HR checks the request (Maya Patel)." History: Submitted 17 Dec, 10:05 · Finance approval "Next · after you" · HR check "After Finance". The "Who acts" box is unchanged except as noted.
- **15 (Finance approval, old 16):** Step 4. History: Submitted · Approved by Emma Clarke, COO (17 Dec, 10:40 · 1 of 1 position) · Finance approval (You) · HR check "Next". Remove "HR check complete". ctx "Goes to": "HR check".
- **17 (Draft job description):** ctx "Comes from": "HR check complete". If the screen shows a route or history, add the HR check after Finance.
- **44 (Open decisions, old 43):** item 2 "Finance order" description → "Confirmed for v3: the COO decides, Finance approves and signs, then HR checks. Still to confirm: how Finance access is granted." Keep the sources.
- **All other pages:** rebuild exactly as they are. Only the rail order changes, and the framework handles that.
