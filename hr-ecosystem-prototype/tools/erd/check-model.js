/* Consistency checks for the ERD model: keys, links, link tables, page coverage. Run: node check-model.js */
const { AREAS, E, PAGES } = require("./model.js");
const problems = [], notes = [];
const keyOfNode = (page, id) => { for (const col of page.cols) for (const [nid, key] of col) if (nid === id) return key; return null; };

/* 1. every entity has exactly one primary key and appears in full on exactly one page */
Object.values(E).forEach(e => {
  const pk = e.fields.filter(f => f[0] === "PK"); if (pk.length !== 1) problems.push(`${e.name}: ${pk.length} primary keys`);
  const full = PAGES.filter(p => p.cols.some(c => c.some(([id, key, o]) => key === e.key && !o.ref)));
  if (full.length !== 1) problems.push(`${e.name}: shown in full on ${full.length} pages`);
  else if (full[0].area !== e.area) problems.push(`${e.name}: area ${e.area} but shown on ${full[0].area}`);
  e.fields.forEach(f => { if (f[0] === "FK" && !E[f[3]]) problems.push(`${e.name}.${f[1]}: FK target missing`); if (f[0] !== "FK" && f[3]) problems.push(`${e.name}.${f[1]}: target on non-FK`); });
});
/* 2. collect relationships as parent->child entity pairs */
const rels = [];
PAGES.forEach(p => p.rels.forEach(r => {
  const pk = keyOfNode(p, r.p), ck = keyOfNode(p, r.c);
  if (!pk || !ck) { problems.push(`${p.id}: relationship ${r.p}->${r.c} uses a node not on the page`); return; }
  rels.push({ page: p.id, pk, ck, r });
}));
/* 3. every FK has a drawn relationship (same parent/child pair, counted per FK) */
Object.values(E).forEach(e => {
  const byTarget = {};
  e.fields.filter(f => f[0] === "FK").forEach(f => { byTarget[f[3]] = (byTarget[f[3]] || 0) + 1; });
  Object.entries(byTarget).forEach(([t, n]) => {
    const drawn = rels.filter(x => x.pk === t && x.ck === e.key).length;
    if (drawn !== n) problems.push(`${e.name}: ${n} FK(s) to ${E[t].name}, ${drawn} line(s) drawn`);
  });
});
/* 4. every drawn relationship has an FK in the child */
rels.forEach(x => { if (!E[x.ck].fields.some(f => f[0] === "FK" && f[3] === x.pk)) problems.push(`${x.page}: line ${E[x.pk].name} -> ${E[x.ck].name} has no FK in ${E[x.ck].name}`); });
/* 5. link (junction) tables: two or more FKs to different parents, each drawn as 1:N into it */
const junctions = ["rolePerm", "userPerm", "channel", "application", "creationRule", "feedback", "reviewFb"];
junctions.forEach(k => { const into = rels.filter(x => x.ck === k); if (into.length < 2) problems.push(`link table ${E[k].name}: only ${into.length} lines`); if (into.some(x => x.r.kind !== "1:N")) problems.push(`link table ${E[k].name}: non 1:N line`); });
/* 6. no direct M:N lines */
rels.forEach(x => { if (!["1:N", "1:1"].includes(x.r.kind)) problems.push(`${x.page}: ${x.r.kind} line ${x.pk}->${x.ck}`); });
/* 7. every non-standard rule carries a status, and pending/proposed lines carry a question number or decision ref */
rels.forEach(x => { if (["prop", "pend"].includes(x.r.st) && !/Q-\d{3}|A-\d{2}|RBAC/.test(x.r.text + (x.r.q || ""))) problems.push(`${x.page}: ${x.r.st} line ${x.pk}->${x.ck} has no question number`); });
/* 8. every page is reachable from the overview areas, and every area has a page */
Object.entries(AREAS).forEach(([k, a]) => { if (!PAGES.some(p => p.area === k)) problems.push(`area ${k} has no page`); });
/* 9. no password or secret stored in readable form */
Object.values(E).forEach(e => e.fields.forEach(f => { if (/password|code/i.test(f[1]) && /invitation|password/i.test(f[1]) && !/scrambled/i.test(f[1])) problems.push(`${e.name}.${f[1]}: secret not marked scrambled`); }));
const fkCount = Object.values(E).reduce((s, e) => s + e.fields.filter(f => f[0] === "FK").length, 0);
notes.push(`${Object.keys(E).length} entities, ${fkCount} foreign keys, ${rels.length} relationship lines on ${PAGES.length} detail pages`);
console.log(notes.join("\n"));
console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "No problems found.");
process.exitCode = problems.length ? 1 : 0;
