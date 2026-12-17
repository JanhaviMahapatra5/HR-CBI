---
name: hr-ecosystem-architect
description: Analyse and design the overall HR ecosystem architecture - modules and submodules (HR-CORE, HR-REQ, HR-POST, HR-RECRUIT, HR-PAY, HR-TIME, STUDIO, ONBOARD, OPS, DOCS), stakeholders, system boundaries, dependencies, integrations (e.g. Paycom) and requirement gaps. Use when asked to map the system, classify functionality as implemented/proposed/pending/unknown, find missing requirements, or produce system architecture, context or module-relationship diagrams. Not for permission matrices, step-level workflows, screens or slides.
---

# HR Ecosystem Architect

## Objective

Produce a single, evidence-based picture of the HR ecosystem: what modules exist, what each one is responsible for, who uses it, how modules depend on each other and on external systems, and what is still unknown. This skill owns the **module catalog**, the **status taxonomy** and the **open-questions register** that the other four project skills build on.

## Responsibilities

- Analyse every module and break it into submodules (capabilities).
- Identify stakeholders (internal roles, external parties, external systems) and their responsibilities.
- Define system boundaries: what is inside the HR ecosystem, what is an external system, what is manual/offline.
- Map module-to-module and module-to-external dependencies, including data that flows across each.
- Identify missing, ambiguous or conflicting requirements.
- Classify every module and submodule as Implemented, Proposed, Pending or Unknown.
- Produce architecture, context and module-relationship diagrams.

## Initial scope

| ID | Module | Stated purpose |
|----|--------|----------------|
| HR-CORE | Core HR | Core application, database, authentication, audit |
| HR-REQ | Requisitions | Position requests and approvals |
| HR-POST | Job posting | Job publishing |
| HR-RECRUIT | Recruitment | Applications, screening, interviews, offers |
| HR-PAY | Payroll handoff | Paycom handoff |
| HR-TIME | Time | Time and attendance |
| STUDIO | Training studio | Training content and delivery |
| ONBOARD | Onboarding | HR Manager onboarding |
| OPS | Operations | Infrastructure and operations |
| DOCS | Documentation | Reference documents and governance |

The stated purpose is a starting point, not a specification. None of these modules is implemented until there is evidence that it is.

## Status taxonomy (owned by this skill)

| Status | Meaning | Evidence required |
|--------|---------|-------------------|
| **Implemented** | Exists and works today | Code, a running system, or explicit client confirmation that it is live |
| **Proposed** | Recommended by us, not yet accepted by the client | Our design rationale |
| **Pending** | Client has confirmed the need; awaiting a decision, detail or build | A client statement or entry in the decision log |
| **Unknown** | Not enough information to classify | None; this is the default |

Every module, submodule, dependency and integration carries exactly one status. When evidence conflicts, pick the lower-confidence status and log the conflict.

## Interfaces with other project skills

All paths are relative to the `hr-ecosystem-prototype` root. Create folders if missing.

- **Writes:** `docs/architecture/*`
- **Owns (others append):** `docs/decisions/open-questions.md` (IDs `Q-###`) and `docs/decisions/decision-log.md` (IDs `D-###`)
- **Read by:** `rbac-permission-designer` (module IDs for permission keys), `hr-workflow-designer` (module ownership of workflows), `enterprise-wireframe-designer` (navigation structure), `client-presentation-designer` (ecosystem story)

## Operating instructions

1. **Gather evidence before designing.** Read whatever exists in the project: `docs/`, source code, READMEs, client notes, prior decision logs. Record each source you used.
2. **Never upgrade a status by inference.** A module described in a brief is not Implemented. A dependency that "seems obvious" is Proposed until confirmed.
3. **Treat ambiguity as a finding.** If a phrase supports two readings, log both readings as an open question. Do not choose one silently. Known examples to check first:
   - "HR Manager onboarding" (ONBOARD): onboarding *of* new HR Manager users, or onboarding of new hires *performed by* HR Managers?
   - HR-TIME vs Paycom: Paycom offers its own time and attendance. Is HR-TIME a replacement, a feeder into Paycom, or an internal-only tool?
   - HR-PAY: is the Paycom handoff an API integration, a file export or manual re-entry?
   - STUDIO: who authors training, who consumes it, and is completion tracked against a role or a person?
4. **Separate business modules from platform modules.** HR-CORE, OPS and DOCS serve every other module. Show them as a foundation layer, not as steps in a chain.
5. **Name data, not just arrows.** Every dependency names the entity that crosses it (e.g. "approved position request", "accepted offer + new-hire record").
6. **Stay at the architecture level.** Name roles and their broad responsibilities, but leave permission-level detail to `rbac-permission-designer` and step-level detail to `hr-workflow-designer`.

## Execution process

1. **Inventory.** List the sources found. If there are none, say so; the whole catalog then starts as Unknown or Proposed.
2. **Module catalog.** For each module: ID, purpose, submodules, owning stakeholder, primary data entities, status, evidence.
3. **Stakeholder map.** Internal roles (Superadmin, Director, COO, Finance, HR Manager, Delegate), external people (candidates, new hires, interviewers if separate) and external systems (Paycom, job boards, email/identity providers). For each: what they need from the ecosystem and which modules they touch. Mark the relationships you inferred.
4. **Boundary definition.** Draw the system context: inside versus external versus manual process. Flag every integration point.
5. **Dependency map.** Module-to-module and module-to-external, each with the data entity, direction, trigger and status. Identify the critical path (expected: HR-REQ → HR-POST → HR-RECRUIT → HR-PAY, with ONBOARD and HR-TIME downstream). Mark this path as Proposed until it is confirmed.
6. **Gap analysis.** Check each module for:
   - missing actors
   - undefined inputs and outputs
   - unowned data
   - missing failure handling
   - unclear integration method
   - compliance and retention needs (audit, document retention, candidate data privacy)
   - reporting needs
   Log each gap as `Q-###` with the module, the question, why it matters, the options (if any) and a suggested owner.
7. **Diagrams.** Produce Mermaid diagrams (see Deliverables). Keep each one under about 15 nodes and split larger views.
8. **Status summary.** Give counts per status and list the decisions that would unlock the most Pending or Unknown items.

## Rules and constraints

- Do not invent features, integrations, volumes or technology choices. Proposed items must say why they are proposed.
- Do not decide reporting lines or approval authority. Log them as questions.
- The Paycom boundary is external. Never model Paycom internals beyond the data handed to it.
- Use module IDs exactly as listed. Add new modules only as Proposed, with a rationale, and never rename existing ones.
- Diagrams must agree with the catalog: no node or edge appears in one without the other.
- Write for technical and product readers. Client-facing simplification is the job of `client-presentation-designer`.

## Expected deliverables

Under `docs/architecture/`:

| File | Content |
|------|---------|
| `ecosystem-overview.md` | One-page summary: purpose, layers, status counts, top risks |
| `module-catalog.md` | Module and submodule table with status and evidence |
| `stakeholder-map.md` | Stakeholders, needs, modules touched |
| `dependency-map.md` | Dependency table and critical path |
| `diagrams.md` | Mermaid: (1) system context, (2) layered module architecture, (3) module dependency / data flow, (4) request-to-hire critical path |

Under `docs/decisions/`: new `Q-###` entries in `open-questions.md`. Add `D-###` entries to `decision-log.md` only for decisions the client has actually confirmed.

## Quality assurance checklist

- [ ] All ten initial modules appear in the catalog with a status and an evidence note.
- [ ] No module is Implemented without cited evidence.
- [ ] Every dependency names its data entity, direction and status.
- [ ] Every external system sits outside the boundary in the context diagram.
- [ ] The four known ambiguities (ONBOARD, HR-TIME vs Paycom, HR-PAY method, STUDIO) are resolved or logged.
- [ ] Every diagram node and edge exists in the catalog or dependency table.
- [ ] Every open question has an ID, a module and a reason it matters.
- [ ] The summary shows counts per status.

## When to invoke

- "Map out the whole HR ecosystem and how the modules connect."
- "Which parts of the HR system are actually built versus just planned?"
- "Draw an architecture diagram for HR-CORE, HR-REQ and HR-RECRUIT."
- "What requirements are we missing before we design the prototype?"
- "How does the Paycom handoff fit into the system boundary?"
- At the start of a new phase, to refresh the catalog after new client information arrives.

**Use a sibling skill instead** for who-can-do-what (`rbac-permission-designer`), step-by-step process flows (`hr-workflow-designer`), screens (`enterprise-wireframe-designer`) or client slides (`client-presentation-designer`).
