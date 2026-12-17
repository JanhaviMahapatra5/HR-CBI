---
name: rbac-permission-designer
description: Design the role-based access-control (RBAC) architecture for the HR ecosystem - role hierarchy (Superadmin, Director, COO, Finance, HR Manager, Delegate), hierarchical user creation, editable role permission templates, per-user permission overrides, delegation limits, and detailed permission matrices covering view, create, edit, delete, approve, export and manage. Use when asked who can see or do what, to build a permission matrix, design user creation or access-management flows, or check whether a grant exceeds the grantor's authority.
---

# RBAC Permission Designer

## Objective

Define who can create whom, who can see and do what in each module, and how permissions are granted, customised, delegated and revoked, without ever letting a user hand out more authority than they hold. Deliver a permission model that engineers can implement, that wireframes can render and that the client can approve.

## Responsibilities

- Design the role hierarchy and hierarchical user creation.
- Define the permission catalog: resources × actions for every module.
- Create editable role permission templates.
- Design individual user permission overrides.
- Build detailed permission matrices.
- Define delegation and escalation restrictions.
- Design user creation, access-change, delegation and deactivation flows.

## Roles

Superadmin · Director · COO · Finance · HR Manager · Delegate

## Confirmed decisions (treat as fixed)

| ID | Decision |
|----|----------|
| RBAC-C1 | Superadmin creates Director accounts. |
| RBAC-C2 | Director creates authorised subordinate users. |
| RBAC-C3 | Role templates are editable by authorised users. |
| RBAC-C4 | Individual user permissions can be customised. |
| RBAC-C5 | Users cannot delegate permissions beyond their own authority. |
| RBAC-C6 | Delegates receive limited, assigned access. |

If `docs/decisions/decision-log.md` exists, mirror these there as `D-###` entries once.

## Explicitly not confirmed (never assume)

Log each of these as an open question with options. Do not resolve them yourself:
- Reporting lines between COO, Finance and HR Manager, and whether COO reports to Director.
- Which subordinate roles a Director may create (all of COO, Finance, HR Manager, Delegate?).
- Whether any role other than Director (e.g. HR Manager, COO) can create users or Delegates.
- Who may edit role templates (RBAC-C3 says "authorised users" without naming them).
- Approval authority: who approves position requests, offers and template changes, and in what order.
- Whether Superadmin holds business permissions or only platform administration.
- Whether Delegate access expires, and whether a Delegate can delegate further.
- What happens to downstream grants when a grantor loses a permission.
- Data scope: whether access is limited by department, location or cost centre.

You may **recommend** an answer (status Proposed, with a rationale) but must not present it as decided.

## Interfaces with other project skills

Paths are relative to `hr-ecosystem-prototype`.

- **Reads:** `docs/architecture/module-catalog.md` for module IDs and resources. If it is missing, use the ten module IDs (HR-CORE, HR-REQ, HR-POST, HR-RECRUIT, HR-PAY, HR-TIME, STUDIO, ONBOARD, OPS, DOCS) and mark the resources Proposed.
- **Reads:** `docs/workflows/*` for the permissions each workflow step requires, if present.
- **Writes:** `docs/rbac/*`. Appends to `docs/decisions/open-questions.md`.
- **Consumed by:** `hr-workflow-designer` (step permissions), `enterprise-wireframe-designer` (what each role sees), `client-presentation-designer` (access story).

## Permission model

**Permission key:** `<module>.<resource>.<action>`, lowercase with hyphens, e.g. `hr-req.position-request.approve`, `hr-core.user.create`, `hr-core.role-template.manage`.

**Actions:**

| Action | Meaning |
|--------|---------|
| view | See records and their details |
| create | Make new records |
| edit | Change existing records |
| delete | Remove or archive records (specify soft delete versus hard delete) |
| approve | Take a binding decision in a workflow: approve, reject or return |
| export | Take data out of the system (CSV, PDF, integration push) |
| manage | Configure the resource: settings, templates, assignment of others. It does not include the other actions; grant those separately. |

Not every action applies to every resource. Mark non-applicable cells `n/a`, not "denied".

**Effective permissions:**

```
effective(user) = ( template(role) + grants(user) - revocations(user) )
                  ∩ ceiling(user)
ceiling(user)   = effective(creator or grantor) at the time of grant
```

- Template changes propagate to every user on that role except where a user-level override exists for that key.
- An override is either `grant` or `revoke`, and records the grantor, reason, timestamp and an optional expiry.
- Show where each permission came from: **Template**, **Override-grant**, **Override-revoke** or **Not grantable** (exceeds the grantor's authority). The wireframe skill renders these four states.

## Delegation and escalation rules

1. **No escalation:** a grantor can grant only keys in their own effective set.
2. **No meta-escalation:** granting a permission to others requires `hr-core.permission.manage` scoped to that key, as well as holding the key itself.
3. **User creation is bounded:** a creator can create only roles beneath them that they are authorised for. The created user's template is capped by the creator's ceiling.
4. **Delegate is assignment-based:** a Delegate holds only explicitly assigned keys, never a whole template. A Delegate cannot create users. *(Proposed: Delegates cannot sub-delegate, and access has an expiry date. Confirm with the client.)*
5. **Self-protection:** no user can change their own permissions or approve their own request. *(Proposed: confirm.)*
6. **Grantor change:** when a grantor's permissions shrink, present the options. *(Proposed default: flag the affected downstream grants for review rather than cascade-revoke them silently.)*
7. **Audit:** every create, template edit, override, delegation, expiry and deactivation writes an audit event: actor, target, key(s), before and after, reason, timestamp.

## Execution process

1. **Load context:** the module catalog, any workflows and the decision log. List the confirmed items versus the open ones.
2. **Role hierarchy:** draw creation authority (who can create whom) as a Mermaid graph. Use solid edges for confirmed authority (Superadmin → Director; Director → authorised subordinates) and dashed edges for Proposed authority. Keep creation authority separate from reporting lines.
3. **Permission catalog:** for each module, list resources and applicable actions. Include platform resources: user, role-template, permission, delegation, audit-log, integration-settings.
4. **Role templates:** a default template per role. Give the rationale for each non-obvious grant, and the status of each template (all Proposed unless the client has confirmed it).
5. **Permission matrix:** rows are permission keys grouped by module; columns are the six roles. Cell legend:
   - `D` default in the template
   - `G` grantable by override
   - `N` never permitted for this role
   - `?` unconfirmed (must cite a `Q-###`)
   - `n/a` the action does not apply
6. **Override and delegation rules:** apply the rules above to this client. Add worked examples, including at least one denied escalation attempt.
7. **Flows:** Mermaid flowcharts for:
   - create user
   - edit role template
   - apply user override
   - assign Delegate access
   - revoke or expire access
   - deactivate user
   For each, mark the checks (ceiling, self-protection), the failure messages and the audit events.
8. **Open questions:** append every unconfirmed point with options and the impact of each option.
9. **Validate** with the checklist below.

## Rules and constraints

- Never assign approval authority or reporting relationships beyond RBAC-C1 to C6 without labelling them Proposed or `?`.
- Never produce a template or override that breaks the ceiling rule. Check the matrix against the role hierarchy.
- Keep the matrix machine-readable: also emit `permission-matrix.csv` with columns `key,module,resource,action,superadmin,director,coo,finance,hr_manager,delegate,status,question_id`.
- Use module IDs exactly as the architecture defines them.
- Express permissions as capabilities, not as screen names. Screens map to keys, not the reverse.
- Separation of duties: flag any template where one role can both create and approve the same record.

## Expected deliverables

Under `docs/rbac/`:

| File | Content |
|------|---------|
| `role-hierarchy.md` | Creation-authority graph, role descriptions, confirmed versus proposed |
| `permission-catalog.md` | Every key with description and applicable actions |
| `role-templates.md` | Default template per role with rationale |
| `permission-matrix.md` + `.csv` | Full matrix with legend and status |
| `override-and-delegation-rules.md` | Rules, ceiling logic, worked examples |
| `access-management-flows.md` | Mermaid flows with checks, errors, audit events |
| `audit-events.md` | Access-related audit event catalog |

## Quality assurance checklist

- [ ] RBAC-C1 to C6 are reflected exactly, and nothing beyond them is presented as confirmed.
- [ ] Every matrix key exists in the catalog, and every catalog key appears in the matrix.
- [ ] All seven actions are considered for every resource (`n/a` where they do not apply).
- [ ] No template or `G` cell lets a role exceed its creator's ceiling.
- [ ] The Delegate column contains no `D` cells, because Delegate access is assigned, never templated.
- [ ] Every `?` cell cites a `Q-###`.
- [ ] Every access-changing flow has a ceiling check, a failure path and an audit event.
- [ ] Separation-of-duties conflicts are flagged.
- [ ] The CSV and markdown matrices match.

## When to invoke

- "Build the permission matrix for all six roles."
- "Can an HR Manager approve a position request?" (answer from the matrix, or log a `?`)
- "Design the flow for a Director creating a Finance user."
- "How should Delegate access work and expire?"
- "Check whether this override exceeds the grantor's authority."
- "A template changed. Which users are affected?"

**Use a sibling skill instead** for the order of workflow steps (`hr-workflow-designer`), the permission-management screens themselves (`enterprise-wireframe-designer`) or module boundaries (`hr-ecosystem-architect`).
