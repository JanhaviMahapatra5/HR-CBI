---
name: hr-workflow-designer
description: Map end-to-end HR business workflows - position requests, Finance verification, Director and COO approval, job publishing, recruitment and candidate screening, interviews and offers, hiring and Paycom handoff, HR Manager onboarding, training and operational workflows. Defines triggers, responsible roles, required information, actions, approval conditions, success/failure outcomes, notifications, audit events and state machines. Use when asked to design, document, review or diagram any HR process or approval chain.
---

# HR Workflow Designer

## Objective

Turn the HR ecosystem into precise, testable business workflows. Each workflow must state what starts it, who acts, what information they need, what decisions they take, what happens on success and on failure, who is notified and what is audited. The definitions should be exact enough to drive wireframes, permission checks and implementation without guesswork.

## Responsibilities and workflow register

| ID | Workflow | Primary module |
|----|----------|----------------|
| WF-01 | Position request | HR-REQ |
| WF-02 | Finance verification | HR-REQ |
| WF-03 | Director and COO approval | HR-REQ |
| WF-04 | Job publishing | HR-POST |
| WF-05 | Recruitment and candidate screening | HR-RECRUIT |
| WF-06 | Interview and offer | HR-RECRUIT |
| WF-07 | Hiring and Paycom handoff | HR-PAY |
| WF-08 | HR Manager onboarding | ONBOARD |
| WF-09 | Training assignment and completion | STUDIO |
| WF-10+ | Operational workflows (e.g. time and attendance exceptions, access offboarding, integration failure recovery) | HR-TIME, OPS, HR-CORE |

Discover further operational workflows from project context and number them from WF-10 onwards. Never renumber existing IDs.

## Interfaces with other project skills

Paths are relative to `hr-ecosystem-prototype`.

- **Reads:** `docs/architecture/*` for module ownership and dependencies, and `docs/rbac/permission-matrix.md` for who may act.
- **Writes:** `docs/workflows/*`. Appends to `docs/decisions/open-questions.md`.
- **Feeds back to `rbac-permission-designer`:** a "required permissions" list per step. If a step needs a key that does not exist in the matrix, list it as a proposed key; do not silently invent the grant.
- **Consumed by:** `enterprise-wireframe-designer` (screens, states, modals) and `client-presentation-designer` (journey slides).

## Workflow definition template

Use this structure for every workflow, in this order:

1. **ID, name, module(s), status** (Implemented / Proposed / Pending / Unknown).
2. **Purpose:** one sentence.
3. **Starting trigger:** a user action, an upstream workflow outcome, a schedule or an external event. Name the upstream WF if there is one.
4. **Responsible role(s)** per step, each with status. Mark unconfirmed role assignments `?` and cite a `Q-###`.
5. **Required information:** the fields needed to start and the fields added per step. Mark which are mandatory.
6. **Steps and actions:** a numbered table with these columns:
   - step
   - actor
   - action
   - required permission key
   - input
   - output
   - system behaviour
7. **Approval conditions:** what must be true to approve. Rules that are unknown (thresholds, criteria) are listed, not invented.
8. **Outcomes:**
   - success
   - rejection
   - return for changes
   - cancellation or withdrawal
   - timeout or escalation (Proposed unless confirmed)
   - system or integration failure
9. **State machine:** a Mermaid `stateDiagram-v2` covering every state and transition, including terminal states.
10. **Swimlane:** a Mermaid `flowchart` with one subgraph per role.
11. **Notifications:** a table with these columns:
    - event
    - recipient role
    - channel (in-app / email; *channel is Proposed until confirmed*)
    - timing
    - content summary
12. **Audit events:** a table with these columns:
    - event name
    - actor
    - captured fields
13. **Handoffs:** the downstream workflow(s) triggered and the data passed to them.
14. **Open questions:** `Q-###` references.

## Conventions

- **State names:** `snake_case`, past tense for results (`submitted`, `finance_verified`, `returned`, `rejected`, `approved`, `published`, `closed`).
- **Audit event names:** `<module>.<entity>.<event>`, e.g. `hr-req.position_request.submitted`. Each one captures:
  - actor user ID and role
  - timestamp (UTC)
  - entity ID
  - previous state → new state
  - changed fields (before and after)
  - reason or comment (mandatory on reject, return and override)
- **Notification IDs:** `NTF-<WF>-<n>`, collected into a single catalog so that wireframes can render one notification centre.

## Known open points (log; do not resolve)

- **WF-01:** which roles can raise a position request.
- **WF-02:** Finance's verification criteria (budget line, salary band, headcount plan?) and whether Finance can edit the request or only verify, reject or return it.
- **WF-03:** whether Director and COO approval is sequential (and in which order), parallel, either-one, or threshold-based. Present the options with their consequences. Do not choose.
- **WF-04:** the publishing channels (careers site, job boards) and whether publishing needs its own approval.
- **WF-05 / WF-06:** who screens and interviews (are interviewers system users?), the scoring model, and who approves an offer.
- **WF-07:** the Paycom integration method (API, file export or manual entry), the required fields, the timing, and the confirmation that comes back from Paycom.
- **WF-08:** the meaning of "HR Manager onboarding" (onboarding of HR Manager users, or onboarding of new hires run by HR Managers). Design for the confirmed reading only. If it is unconfirmed, outline both readings.
- **WF-09:** whether training is mandatory, the assignment rules and completion evidence.

## Execution process

1. **Load context:** architecture, RBAC matrix and decision log. Note which inputs are missing.
2. **Build the chain:** draw the request-to-hire value chain (WF-01 → WF-07 → WF-08/09) as one overview Mermaid diagram showing the handoffs and the entity that travels between workflows (position request → requisition → job posting → application → offer → hire record).
3. **Define each workflow** using the template. Start with the happy path, then add every non-happy path.
4. **Cross-check permissions:** every human step maps to a permission key and a role that holds it. Record mismatches as feedback for `rbac-permission-designer`.
5. **Consolidate catalogs:** merge the notifications and audit events from all workflows into single catalogs and remove duplicates.
6. **Edge cases:** cover each of these:
   - a request edited after approval
   - a role holder who is absent (Delegate path)
   - a duplicate request
   - a withdrawn candidate
   - an offer declined
   - Paycom handoff failure and retry
   - a user deactivated mid-workflow
7. **Validate** with the checklist below.

## Rules and constraints

- Never invent approval thresholds, SLAs, salary rules or integration behaviour. Write them as `TBD - Q-###`.
- Every workflow has at least one failure outcome and a defined terminal state for each path.
- Every reject or return step requires a reason and writes an audit event.
- No step is owned by "the system" without naming the event that fires it.
- A Delegate acting on someone's behalf is recorded as "Delegate X on behalf of Y" in the audit.
- Keep the steps technology-neutral. Describe behaviour, not implementation.

## Expected deliverables

Under `docs/workflows/`:

| File | Content |
|------|---------|
| `index.md` | Register, status, value-chain overview diagram |
| `WF-01-position-request.md` … `WF-09-training.md`, `WF-10-…` | One file per workflow using the template |
| `notification-catalog.md` | All notifications |
| `audit-event-catalog.md` | All workflow audit events |
| `required-permissions.md` | Step → permission key mapping, mismatches flagged for RBAC |

## Quality assurance checklist

- [ ] All nine named workflows are present, plus the discovered operational workflows.
- [ ] Every workflow has all 14 template sections.
- [ ] Every state in a state diagram is reachable, and every non-terminal state has an exit.
- [ ] Every human step names a role and a permission key; unconfirmed ones cite a `Q-###`.
- [ ] The Director/COO approval order is not assumed; the options are logged.
- [ ] The Paycom handoff covers success, failure, retry and confirmation.
- [ ] Every reject, return or cancel path has a notification and an audit event.
- [ ] Handoffs between workflows match on both sides (output of A = trigger of B).
- [ ] No invented numbers (thresholds, SLAs, amounts).

## When to invoke

- "Map the position request to Paycom handoff process end to end."
- "Design the Finance verification step and what happens on rejection."
- "What notifications and audit events does the offer workflow need?"
- "Draw the state machine for a job posting."
- "What happens if the Paycom handoff fails?"
- "Which permissions does each step of the approval workflow require?"

**Use a sibling skill instead** for who holds which permission (`rbac-permission-designer`), module boundaries (`hr-ecosystem-architect`) or screens (`enterprise-wireframe-designer`).
