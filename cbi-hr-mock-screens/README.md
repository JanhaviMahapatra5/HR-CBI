# CBI HR · Hiring screens (interactive prototype)

Open `index.html` in Chrome or Edge. Keep the `assets` folder next to it.

## Moving around
- Buttons, links and the white side menus inside each screen go to the next screen, like a website.
- The ☰ button (top-left of a screen) opens the blue hiring-flow menu. Click it again, click outside it, or press Esc to close it.
- "‹ Previous" / "Next ›" at the bottom (or the arrow keys) still go page by page.
- Every screen has its own address, e.g. `index.html#/finance-approval`, so a link can be shared.

## Approval order (fixed)
Director creates and submits → COO approves or rejects → Finance checks funding source, budget code and wage-floor coverage, then approves or rejects → HR Manager receives it only after both approvals.
On the COO and Finance screens, the chosen decision decides where the request goes (Approve → next step, Send back → Director, Reject → closed).

## Comments (for client review)
1. Click **Comment** (top-right), then click the part of the screen you want to comment on.
2. Type your name (asked once) and your comment, then **Post comment**.
3. A numbered marker appears. Click it to read, reply, edit or delete your own comment, or mark it resolved.
4. **All comments** lists every comment by screen; click one to jump to it.

Comments are saved **in this browser only** (localStorage). They are not shared with other people or devices.

## Dropdown option lists
The PDF only shows the selected value of each dropdown. The full lists come from:
- Department, Funding source: the earlier HR Ecosystem prototype's lists
- Request type (New position / Replacement), Employment type (Full-time / Part-time): the earlier prototype
- Reports to, Assign to, Acts for: people who already appear in the screens
- Pay basis (Annual salary / Hourly rate), Work location (+ Remote), Pay group (+ Biweekly hourly), How verified (+ Paycom confirmation received), Sort by: reasonable additions; CBI to confirm
- Single-value dropdowns kept as one option because the flow fixes them: Positions approved (1 of 1), Send to approver (Director), Offer letter (CBI standard), Change approved by (Director)

## Editing
Source files are in `src/` (one file per screen in `src/pages`). Run `python tools/build.py` to rebuild `index.html` and `assets/`.
