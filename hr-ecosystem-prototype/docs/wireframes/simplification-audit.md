# UI simplification audit (all roles)

**Goal:** someone aged 55–65 with basic computer skills opens any screen and immediately knows where they are, what they are looking at, what to do next and which button to press.

**Constraint:** workflows, role hierarchy, permissions and functionality stay exactly as they are. Information is reorganised, not removed.

## 1. What was measured

Every inventory screen was opened as one user per role (261 screen × role combinations), and the following were counted.

| Measure | Average per screen | Worst |
|---|---|---|
| Words on screen | 195 | 370 (Help), 347 (Position request details) |
| Cards (boxed panels) | 5 | 15 (System overview) |
| Status chips and tags | 8 | 50 (System overview) |
| Text smaller than 13 px | 34 pieces | 102 (System overview), 62 (HR dashboard) |
| Table columns | — | 9 |
| Sidebar items | 10–17 | 17 (Director), including 3 prototype tools |

## 2. Findings

### Readability

- **Body text is 14 px**, and secondary text, table cells, labels and badges are 11–13 px. Too small for the audience.
- **Grey helper text uses slate-500**: low contrast, and used for important information (dates, amounts, who did what).
- **Controls are small:** buttons are 36 px tall (30 px for small ones), with 13 px text. Icon-only buttons in the top bar (dark mode, help, notifications) have no visible label.
- **Section labels in the sidebar are tiny uppercase letters**, which are harder to read.

### Information overload

- **Dashboards stack four number tiles, a to-do list, two or three side panels and feeds on one screen.** The to-do list ("what to do next") competes with charts.
- **Detail pages show every field, the full approval route, documents, comments and the history at once.** A Director deciding on a request must scan about 350 words.
- **Technical details appear inline:**
  - audit event codes such as `hr-core.delegate_task.submitted`
  - permission keys
  - assumption IDs such as `A-18` repeated next to values
  - cost formulas
  - budget code numbers in monospace

### Wording

- **Software terms appear throughout:** "Audit trail", "Roles and templates", "override", "effective permissions", "scope", "scorecard", "pipeline", "Paycom handoff", "PAF" in labels.
- **Assumption chips show only an ID** ("A-07"), which means nothing to a reader.

### Navigation

- **Up to 17 sidebar items**, including three prototype tools that a real user would never see.
- **History pages sit next to the working pages** ("Approval history" next to "Approvals"), doubling the choices.
- **The current page is shown only by a faint blue background.**

## 3. Rules applied everywhere

### Type and contrast

- Body text 17 px.
- Secondary text, table cells and labels 16 px.
- Captions and badges at least 15 px.
- Page titles 30 px.
- Section titles 20 px.
- Helper text uses darker grey (slate-600); muted text never carries key facts.

### Controls

- Buttons and inputs 46 px tall, with small buttons 40 px.
- Button text 16 px.
- Every top-bar control has a visible text label.

### Space

- Card padding 24 px; gaps between sections 24 px.
- Table rows 56 px.

### Every screen follows one pattern

1. **"You are here":** the breadcrumb, a large title, and a one-line plain-English sentence saying what the page is for.
2. **What needs doing:** the main action button top right, and to-dos first.
3. **The key facts.**
4. **Everything else in "More details" sections that open on click:** history, documents, technical notes, assumptions.

### Dashboards

- The to-do list ("What needs your attention") comes first, at full width, showing at most 5 items with a "Show all" button.
- At most 3–4 summary numbers, labelled in words.
- Charts and feeds move into a closed "More information" section.

### Technical details

- Event codes and permission keys are hidden from normal views. They remain in the Activity log's detail view and the downloads.
- Assumption chips read "To confirm" and show the assumption text when clicked or hovered. The ID stays for traceability.

### Wording

| Was | Now |
|---|---|
| Audit trail | Activity log |
| Roles and templates | Roles and access |
| Override | Individual change |
| Effective permissions | What this person can do |
| Scope | What they can work on |
| Scorecard | Interview feedback |
| Pipeline | Hiring progress |
| Paycom handoff | Send to payroll (Paycom) |
| Assigned tasks / Assigned records / Submission history | My tasks / My records / My past work |

### Navigation

- Prototype tools move out of the sidebar into the dark prototype bar.
- History pages are reached from their parent page instead of a separate menu item. For example, Approvals has an "Approval history" button.
- The current page gets a solid left marker and bold text.
- Sidebar items are 46 px tall with 16 px text, and section names are in normal case.

### Forms and dialogs

- Labels 16 px.
- Required fields marked "(required)" in words, not only with an asterisk.
- Dialog buttons are large, and the main action is on the right.
- Every action ends with a confirmation message.

## 4. Unchanged

- Routes, permissions, the creation hierarchy, workflow states and validation rules.
- Sample data and audit events.
- Every function is still reachable. History pages, the Organization and Departments pages, and the prototype tools keep their routes and links.

## 5. Result after the redesign

Measured with the same script on the same routes (every inventory route plus key detail pages, for all seven sample accounts).

| Measure | Before | After |
|---|---|---|
| Average words per screen | 195 | 162 |
| Average boxes (cards) per screen | 5 | 3 |
| Average pieces of text smaller than 14 px | 34 | about 1 |
| Sidebar items | 10–17 | 6–12 |
| Render errors | 0 | 0 |

### Screens restructured

- **Dashboards (all six roles):** a "What needs your attention" list with one button per item (the first 5 shown, the rest behind "Show all"), up to 3 number cards, and everything else under "More information".
- **Position requests:** the list went from 8 columns to 5. The form is now 3 steps (About the job, Pay and budget, Why it's needed) with plain questions as labels and a Back/Next bar. Send is enabled only on the last step. The Finance panel says "Not filled in yet" instead of "Problem" for empty fields.
- **Request details, Finance check, Approvals, Past checks:** plain titles, one main button, and secondary detail in expandable sections.
- **Job offers:** "authorize" became "approve" everywhere. Plain status names ("Approved, not sent yet") and response buttons ("Candidate accepted" / "Candidate said no").
- **Permission editor:** a plain title ("Change what Robert can do"), one summary line instead of four number cards, technical keys hidden, and bigger boxes (40 px).
- **Roles and access, System overview, Help, Activity log, New hires:** explanations and secondary lists moved into expandable sections. The System overview became one expandable row per part.
- **Login, new-user steps, role descriptions:** everyday wording.

### Workflows retested after the redesign

| Journey | Result |
|---|---|
| HR creates a request with the 3-step form (empty-step errors, budget line filled automatically) | Pass |
| Finance confirms → Director approves → COO approves → HR releases | Pass (ends "approved") |
| Director sends back without a reason (blocked), then with a reason | Pass (ends "returned") |
| COO approves a job offer | Pass (ends "authorized") |
| Delegate finishes the checklist and sends the task → HR accepts it | Pass |
| Delegate opens Users, Finance check, Approvals or New request | Correctly refused |
| Director adds one permission for Robert, with a reason | Pass (saved and logged) |
| Director creates an HR Manager account with the 4-step form | Pass (invited) |
| Mark all notifications read; Settings, Profile and Access history | Pass |
