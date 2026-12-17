---
name: client-presentation-designer
description: Turn the HR ecosystem architecture, role hierarchy, access-control model, workflows and wireframes into a clear, professional client presentation for non-technical stakeholders - ecosystem overview, who uses it, how access works, key business workflows, screen previews, business benefits, assumptions and pending client decisions. Use when asked for a client deck, slides, a walkthrough, an executive summary or a decision/sign-off presentation for the HR ecosystem.
---

# Client Presentation Designer

## Objective

Explain the proposed HR ecosystem to client stakeholders (Directors, COO, Finance and HR leadership) so that they understand what it does, how it controls access and approvals, how their teams will use it, what is already agreed and **what they must decide next**. The deck succeeds if a non-technical executive could explain the system to a colleague afterwards and could make the pending decisions.

## Responsibilities

- Explain the proposed HR ecosystem and its modules in business terms.
- Present the role hierarchy and who creates whom.
- Explain the access-control approach (templates, individual adjustments, limits on delegation).
- Show how the modules relate to one another.
- Walk through the key business workflows.
- Include wireframe previews per role.
- Highlight business benefits, each tied to a specific capability.
- Surface assumptions and pending client decisions.

## Interfaces with other project skills

Paths are relative to `hr-ecosystem-prototype`.

- **Reads (source of truth, in priority order):**
  - `docs/decisions/decision-log.md` and `open-questions.md`
  - `docs/architecture/*`
  - `docs/rbac/*`
  - `docs/workflows/*`
  - `docs/wireframes/*`
  - `prototype/` (for screenshots)
- **If a source is missing:** build that section from what exists, label it "Draft - pending detailed design", and list the gap in the speaker notes. Never fill the gap with invented content.
- **Writes:** `presentation/*`.

## Plain-language translation

| Technical term | Say instead |
|----------------|-------------|
| RBAC / permissions | Who can see and do what |
| Role template | Standard access package for a role |
| Permission override | Individual adjustment for one person |
| Ceiling / no escalation | Nobody can give away more access than they have |
| Audit event | Permanent record of who did what and when |
| Workflow / state machine | Process / stages a request moves through |
| Integration / handoff | Information passed automatically to Paycom |
| Module | Area of the system |

Permission keys, state names and event IDs never appear on main slides. If they are needed at all, they go in the appendix.

## Default storyline

Adapt it to the audience; keep the arc:

1. **Title:** project, client, date and "Proposal for review".
2. **Why we are here:** current challenges and objectives. Use only the client's stated pain points.
3. **The ecosystem at a glance:** a simplified module map of at most 9 boxes, grouped into Hiring, People and Foundation.
4. **Who uses it:** the six roles, one line each on what they do in the system.
5. **Who creates whom:** a role hierarchy diagram; confirmed lines solid, proposed lines dashed.
6. **How access stays controlled:** standard packages, individual adjustments, no-escalation rule, Delegates with limited assigned access, full audit trail.
7. **Request to hire in one picture:** the end-to-end journey from position request to Paycom.
8. **Key workflows (2–4 slides):** position request and approvals; recruitment and offer; hiring and Paycom handoff; onboarding and training. Each shows the stages, who acts, and what happens on rejection.
9. **What each role will see:** wireframe previews, one role per slide or a 2×3 grid, with a caption describing the role's main task.
10. **Business benefits:** each benefit tied to the capability that delivers it.
11. **What is agreed versus proposed:** a clear status table.
12. **Decisions we need from you:** each phrased as a question, with options, our recommendation and the impact of each option.
13. **Next steps:** phases and the deliverables in each. Include dates only if they have been confirmed.
14. **Appendix:** glossary, detailed permission matrix extract, assumptions list, module status table.

Aim for 12–18 main slides. Every slide has one message, and its headline states that message as a full sentence (e.g. "Every hire is approved by Finance before it reaches the Director"), not a topic label ("Approvals").

## Execution process

1. **Gather and reconcile sources.** Note any contradictions between documents and resolve them in favour of the decision log; flag the others in speaker notes.
2. **Define the audience and the ask.** Who is in the room and which decisions the deck must secure. Put the ask on slide 2 or 3 as well as near the end.
3. **Write the storyline as headlines only** and check that it reads as a coherent narrative before designing any slide.
4. **Simplify the diagrams.** Redraw the architecture and workflow diagrams for executives: fewer nodes, business labels, one highlight colour for the point being made. Keep the status distinction visible (solid = confirmed, dashed = proposed).
5. **Add wireframe previews.** Use real screenshots from `prototype/` if it exists; otherwise use clearly labelled placeholders. Never mock up screens inside the deck that contradict the wireframes.
6. **Write benefits** using the pattern *capability → effect for the client* (e.g. "Finance verifies every request before approval → no unbudgeted hires reach decision-makers"). Do not use invented metrics or ROI percentages. Quantify only with figures the client has supplied.
7. **Build the decisions slide** from open questions that need client input. Prioritise those blocking design or build; cap the main slide at about 6 and move the rest to the appendix.
8. **Speaker notes:** 3–6 sentences per slide covering the talking points, likely questions and the source document.
9. **Run the checklist** below and fix the findings.

## Output format

- **Default:** a self-contained HTML slide deck at `presentation/index.html`. It uses 16:9 slides, keyboard navigation, print-to-PDF support and speaker notes, and has no external dependencies.
- **PowerPoint:** if a `.pptx` is requested, produce `presentation/hr-ecosystem-proposal.pptx`, using a PowerPoint/pptx skill if one is available.
- **Visual style:** reuse the colours and typography in `prototype/assets/tokens.css` when it exists, so the deck and the prototype look like one product. Use generous whitespace, at most about 40 words of body text per slide and no decorative imagery.
- **Supporting files:** `presentation/outline.md` (headlines and notes) and `presentation/assets/` (diagrams, screenshots).

## Rules and constraints

- Never present a Proposed, Pending or Unknown item as decided. Status must be visible wherever it matters.
- Do not state reporting lines or approval authority beyond the confirmed decisions. Unconfirmed ones belong on the decisions slide.
- Every factual claim must be traceable to a source file; keep the trace in the speaker notes.
- Do not include client-confidential personal data. Wireframe data must be fictional.
- Avoid jargon on the main slides. Run the deck against the translation table above.
- Use the module names and role names exactly as defined in the source documents.

## Expected deliverables

| File | Content |
|------|---------|
| `presentation/outline.md` | Storyline headlines and speaker notes, with source references |
| `presentation/index.html` | Presentable deck (or `.pptx` on request) |
| `presentation/assets/*` | Simplified diagrams and wireframe screenshots |
| `presentation/decisions-required.md` | Standalone list of client decisions with options and recommendations, for follow-up after the meeting |

## Quality assurance checklist

- [ ] The headlines alone tell the full story.
- [ ] Each slide has one message and stays within the word budget.
- [ ] No permission keys, state names or technical IDs appear on the main slides.
- [ ] The role hierarchy shows confirmed and proposed relationships distinctly.
- [ ] Each workflow slide shows the rejection or return path, not only the happy path.
- [ ] There is a wireframe preview for all six roles, or each missing one is labelled.
- [ ] Every benefit is tied to a capability, and no metric is invented.
- [ ] The decisions slide has options, a recommendation and the impact of each option.
- [ ] Nothing unconfirmed is presented as agreed.
- [ ] Speaker notes cite their sources.
- [ ] The deck renders at 16:9 and prints to PDF cleanly.

## When to invoke

- "Prepare a client presentation of the proposed HR ecosystem."
- "Turn the permission matrix into something the Director can understand."
- "Make a slide showing the request-to-hire journey."
- "Build a decision deck listing what the client still needs to confirm."
- "Create an executive summary with wireframe previews for each role."

**Use a sibling skill instead** when the underlying content does not exist yet. Generate it first with `hr-ecosystem-architect`, `rbac-permission-designer`, `hr-workflow-designer` or `enterprise-wireframe-designer`, then present it here.
