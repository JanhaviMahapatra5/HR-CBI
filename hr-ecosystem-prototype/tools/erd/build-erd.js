/* Builds HR-Ecosystem-ERD.drawio (7 pages) from model.js.
   Usage: node build-erd.js            -> writes ../../HR-Ecosystem-ERD.drawio and preview.html
   heights.json (optional, written from the preview check) raises any box that measured taller than estimated. */
const fs = require("fs"), path = require("path");
const { AREAS, E, PAGES } = require("./model.js");

const OUT = path.resolve(__dirname, "../../HR-Ecosystem-ERD.drawio");
const PREVIEW = path.resolve(__dirname, "preview.html");
const HFILE = path.resolve(__dirname, "heights.json");
const MEASURED = fs.existsSync(HFILE) ? JSON.parse(fs.readFileSync(HFILE, "utf8")) : {};

const W = 470, GAP = 140, X0 = 60, Y0 = 250, VGAP = 110, HEAD = 46, REF_H = 70, PANEL_W = 620;
const FONT = "Helvetica";
const ST = {
  conf: { label: "Confirmed", txt: "#1B5E20", bg: "#E8F5E9", br: "#2E7D32" },
  prop: { label: "Proposed", txt: "#0D47A1", bg: "#E3F2FD", br: "#1565C0" },
  pend: { label: "Pending confirmation", txt: "#BF360C", bg: "#FFF3E0", br: "#E65100" }
};
const LINE = { std: ["#374151", 0], conf: ["#374151", 0], prop: ["#1565C0", 1], pend: ["#E65100", 1] };

const h = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\n/g, "&#xa;");
const tag = (st, txt) => `<span style="display:inline-block;background:${ST[st].bg};color:${ST[st].txt};border:1px solid ${ST[st].br};border-radius:10px;padding:0px 8px;font-size:12px;font-weight:bold;font-style:normal;white-space:nowrap;">${h(txt || ST[st].label)}</span>`;
const badge = (k) => k === "PK" ? `<span style="background:#FFE58F;border:1px solid #B7950B;border-radius:4px;padding:0px 5px;font-weight:bold;font-size:12px;color:#5C4400;">PK</span>`
  : k === "FK" ? `<span style="background:#D6E4FF;border:1px solid #3B6FB6;border-radius:4px;padding:0px 5px;font-weight:bold;font-size:12px;color:#123C7A;">FK</span>` : "";
const num = (n, c) => `<span style="display:inline-block;min-width:22px;height:22px;line-height:22px;border-radius:11px;background:${c || "#1F2937"};color:#FFFFFF;font-size:12px;font-weight:bold;text-align:center;">${n}</span>`;
const lines = (text, px, width, f) => Math.max(1, Math.ceil((String(text).length * px * (f || 0.52)) / width));

let uid = 0; const nid = (p) => `${p}-${++uid}`;

/* ------------------------------------------------------------------ cells */
function vertex(cells, id, value, style, x, y, w, hgt, parent, extra) {
  cells.push(`<mxCell id="${id}" value="${attr(value)}" style="${style}" vertex="1" parent="${parent || "1"}"${extra || ""}><mxGeometry x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(hgt)}" as="geometry"/></mxCell>`);
}
const MEASURE = {};
function text(cells, id, html, x, y, w, hgt, o) {
  o = o || {};
  if (o.mk) MEASURE[id] = o.mk;
  vertex(cells, id, html, `text;html=1;whiteSpace=wrap;align=${o.align || "left"};verticalAlign=top;fontFamily=${FONT};fontSize=${o.fs || 15};fontColor=${o.color || "#1F2937"};spacing=${o.spacing == null ? 4 : o.spacing};overflow=fill;${o.fill ? `fillColor=${o.fill};` : "fillColor=none;"}${o.stroke ? `strokeColor=${o.stroke};rounded=1;arcSize=${o.arc || 3};strokeWidth=${o.sw || 1};` : "strokeColor=none;"}${o.link ? `link=${o.link};` : ""}`, x, y, w, hgt, o.parent, o.extra);
}

/* entity box: swimlane container with a meaning line, an optional status note and a field table */
function entityBlocks(e) {
  const meaning = `<div style="font-style:italic;font-size:15px;color:#1F2937;"><b style="font-style:normal;">Meaning:</b> ${h(e.meaning)}</div>`;
  const meanH = lines("Meaning: " + e.meaning, 15, W - 28) * 21 + 18;
  const note = e.note ? `<div style="font-size:14px;color:#1F2937;">${tag(e.note[0])} ${h(e.note[1])}</div>` : "";
  const noteH = e.note ? lines(ST[e.note[0]].label + "   " + e.note[1], 14, W - 28) * 21 + 14 : 0;
  const rows = e.fields.map(f => {
    const tgt = f[3] ? ` <span style="color:#3B6FB6;">(links to ${h(E[f[3]].name)})</span>` : "";
    return `<tr><td style="padding:5px 4px;vertical-align:top;border-top:1px solid #E5E7EB;width:42px;">${badge(f[0])}</td><td style="padding:5px 6px 5px 2px;vertical-align:top;border-top:1px solid #E5E7EB;width:150px;font-weight:bold;">${h(f[1])}</td><td style="padding:5px 4px;vertical-align:top;border-top:1px solid #E5E7EB;">${h(f[2])}${tgt}</td></tr>`;
  });
  const table = `<table style="width:100%;border-collapse:collapse;font-size:14px;color:#1F2937;"><tr style="background:#F3F4F6;"><td style="padding:5px 4px;font-size:12px;font-weight:bold;color:#4B5563;">Key</td><td style="padding:5px 4px;font-size:12px;font-weight:bold;color:#4B5563;">Information</td><td style="padding:5px 4px;font-size:12px;font-weight:bold;color:#4B5563;">What it means</td></tr>${rows.join("")}</table>`;
  const tableH = 30 + e.fields.reduce((s, f) => {
    const expl = f[2] + (f[3] ? ` (links to ${E[f[3]].name})` : "");
    return s + Math.max(lines(f[1], 14, 138, 0.58), lines(expl, 14, W - 42 - 156 - 24)) * 19 + 11;
  }, 0) + 6;
  return { meaning, meanH, note, noteH, table, tableH };
}
function entityHeight(e) {
  const b = entityBlocks(e), m = MEASURED[e.key] || {};
  return HEAD + Math.max(b.meanH, m.mean || 0) + Math.max(b.noteH, m.note || 0) + Math.max(b.tableH, m.table || 0) + 10;
}
function drawEntity(cells, e, x, y) {
  const a = AREAS[e.area], b = entityBlocks(e), m = MEASURED[e.key] || {};
  const meanH = Math.max(b.meanH, m.mean || 0), noteH = Math.max(b.noteH, m.note || 0), tableH = Math.max(b.tableH, m.table || 0);
  const hgt = HEAD + meanH + noteH + tableH + 10;
  const head = `${h(e.name.toUpperCase())}${e.tag ? "&nbsp;&nbsp;" + tag(e.tag) : ""}`;
  vertex(cells, e.nodeId, head, `swimlane;html=1;whiteSpace=wrap;fontStyle=1;fontFamily=${FONT};fontSize=19;fontColor=#111827;startSize=${HEAD};fillColor=${a.fill};strokeColor=${a.stroke};strokeWidth=2;swimlaneFillColor=#FFFFFF;rounded=1;arcSize=3;collapsible=0;container=1;`, x, y, W, hgt);
  text(cells, e.nodeId + "-mean", b.meaning, 0, HEAD, W, meanH, { parent: e.nodeId, fill: a.tint, spacing: 10, mk: [e.key, "mean"] });
  if (e.note) text(cells, e.nodeId + "-note", b.note, 0, HEAD + meanH, W, noteH, { parent: e.nodeId, spacing: 8, mk: [e.key, "note"] });
  text(cells, e.nodeId + "-fields", b.table, 0, HEAD + meanH + noteH, W, tableH + 6, { parent: e.nodeId, spacing: 6, mk: [e.key, "table"] });
  return hgt;
}
function homePage(key) { return AREAS[E[key].area].page; }
function drawRef(cells, id, key, alias, x, y) {
  const e = E[key], a = AREAS[e.area];
  const label = alias ? `<b style="font-size:17px;">${h(alias.toUpperCase())}</b><br><span style="font-size:14px;color:#374151;">= ${h(e.name)}, shown in full on page ${homePage(key)}</span>`
    : `<b style="font-size:17px;">${h(e.name.toUpperCase())}</b><br><span style="font-size:14px;color:#374151;">Shown in full on page ${homePage(key)} (${h(a.short)})</span>`;
  vertex(cells, id, label, `rounded=1;arcSize=10;html=1;whiteSpace=wrap;fontFamily=${FONT};fontSize=15;fontColor=#111827;dashed=1;dashPattern=8 5;strokeWidth=2;strokeColor=${a.stroke};fillColor=${a.tint};link=data:page/id,p${homePage(key)};`, x, y, W, REF_H);
}

/* ------------------------------------------------------------------ edges */
function edgeStyle(st, kind, popt, copt, cmand) {
  const [c, dashed] = LINE[st];
  const start = popt ? "ERzeroToOne" : "ERmandOne";
  const end = kind === "1:1" ? (cmand ? "ERmandOne" : "ERzeroToOne") : (copt === false ? "ERoneToMany" : "ERzeroToMany");
  return `edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;html=1;fontFamily=${FONT};fontSize=13;fontColor=#111827;labelBackgroundColor=#FFFFFF;strokeWidth=2;strokeColor=${c};${dashed ? "dashed=1;dashPattern=8 5;" : ""}startArrow=${start};endArrow=${end};startFill=0;endFill=0;startSize=14;endSize=14;`;
}
const SIDES = { right: [1, null], left: [0, null], top: [null, 0], bottom: [null, 1] };
function routeEdges(cells, page, nodes, rels, numbering) {
  const box = (id) => nodes[id];
  const ports = {}; const plans = [];
  rels.forEach((r, i) => {
    const s = box(r.p), t = box(r.c); if (!s || !t) throw new Error(`${page.id}: missing node ${r.p} or ${r.c}`);
    let ss, ts;
    if (r.self) { ss = "top"; ts = "top"; }
    else if (r.via) { ss = ts = r.via; }
    else if (r.over) { ss = ts = "top"; }
    else if (Math.abs((s.x + s.w / 2) - (t.x + t.w / 2)) < s.w / 2) { if (t.y > s.y) { ss = "bottom"; ts = "top"; } else { ss = "top"; ts = "bottom"; } }
    else if (t.x > s.x) { ss = "right"; ts = "left"; } else { ss = "left"; ts = "right"; }
    const p = { r, i, s, t, ss, ts };
    plans.push(p);
    (ports[r.p + "|" + ss] = ports[r.p + "|" + ss] || []).push({ p, end: "s", other: t });
    (ports[r.c + "|" + ts] = ports[r.c + "|" + ts] || []).push({ p, end: "t", other: s });
  });
  Object.entries(ports).forEach(([k, list]) => {
    const [id, side] = k.split("|"), b = box(id);
    const horiz = side === "left" || side === "right";
    list.sort((a, c) => horiz ? (a.other.y + a.other.h / 2) - (c.other.y + c.other.h / 2) : (a.other.x + a.other.w / 2) - (c.other.x + c.other.w / 2));
    if (list.some(l => l.p.r.self)) { list.forEach(l => { l.p[l.end === "s" ? "sf" : "tf"] = l.end === "s" ? 0.3 : 0.7; }); }
    const lo = horiz ? (b.ref ? 0.3 : Math.min(0.5, (HEAD + 20) / b.h)) : 0.2, hi = horiz ? (b.ref ? 0.7 : 1 - 24 / b.h) : 0.8;
    const free = list.filter(l => l.p[l.end === "s" ? "sf" : "tf"] == null);
    free.forEach((l, j) => { l.p[l.end === "s" ? "sf" : "tf"] = free.length === 1 && !horiz ? 0.5 : lo + (j + 1) * (hi - lo) / (free.length + 1); });
  });
  const pt = (b, side, f) => side === "right" ? [b.x + b.w, b.y + f * b.h] : side === "left" ? [b.x, b.y + f * b.h] : side === "top" ? [b.x + f * b.w, b.y] : [b.x + f * b.w, b.y + b.h];
  const gaps = {};
  plans.forEach(p => { const k = p.r.via ? "via" + p.r.via + Math.round(Math.max(p.s.x, p.t.x)) : p.r.over ? "over" : p.ss + Math.round(Math.min(p.s.x, p.t.x)) + "-" + Math.round(Math.max(p.s.x, p.t.x)) + (p.ss === "top" || p.ss === "bottom" ? Math.round(Math.min(p.s.y, p.t.y)) : ""); (gaps[k] = gaps[k] || []).push(p); });
  Object.values(gaps).forEach(list => list.forEach((p, j) => { p.off = (j - (list.length - 1) / 2) * 20; p.k = j; }));
  plans.forEach(p => {
    const a = pt(p.s, p.ss, p.sf), b = pt(p.t, p.ts, p.tf); let pts = [];
    if (p.r.self) { const y = p.s.y - 34; pts = [[a[0], y], [b[0], y]]; }
    else if (p.r.via === "right") { const x = Math.max(p.s.x + p.s.w, p.t.x + p.t.w) + 66 + p.k * 18; pts = [[x, a[1]], [x, b[1]]]; }
    else if (p.r.via === "left") { const x = Math.min(p.s.x, p.t.x) - 66 - p.k * 18; pts = [[x, a[1]], [x, b[1]]]; }
    else if (p.r.over) { const y = Math.min(p.s.y, p.t.y) - 32 - p.k * 16; pts = [[a[0], y], [b[0], y]]; }
    else if (p.ss === "right" || p.ss === "left") { const gx = p.ss === "right" ? (p.s.x + p.s.w + p.t.x) / 2 : (p.t.x + p.t.w + p.s.x) / 2; const x = gx + p.off; if (Math.abs(a[1] - b[1]) > 2) pts = [[x, a[1]], [x, b[1]]]; }
    else { const gy = p.ss === "bottom" ? (p.s.y + p.s.h + p.t.y) / 2 : (p.t.y + p.t.h + p.s.y) / 2; const y = gy + p.off; if (Math.abs(a[0] - b[0]) > 2) pts = [[a[0], y], [b[0], y]]; }
    const [ex, ey] = SIDES[p.ss], [nx, ny] = SIDES[p.ts];
    const exit = `exitX=${ex == null ? p.sf.toFixed(3) : ex};exitY=${ey == null ? p.sf.toFixed(3) : ey};exitDx=0;exitDy=0;exitPerimeter=0;`;
    const entry = `entryX=${nx == null ? p.tf.toFixed(3) : nx};entryY=${ny == null ? p.tf.toFixed(3) : ny};entryDx=0;entryDy=0;entryPerimeter=0;`;
    const n = numbering[p.i];
    const lab = `${num(n, LINE[p.r.st][0])}&nbsp;<b>${p.r.kind.replace(":", " : ")}</b><br>${h(p.r.label)}`;
    cells.push(`<mxCell id="${nid(page.id + "-e")}" value="${attr(lab)}" style="${edgeStyle(p.r.st, p.r.kind, p.r.popt, p.r.copt, p.r.cmand)}${exit}${entry}" edge="1" parent="1" source="${p.r.p === p.r.c ? p.s.cell : p.s.cell}" target="${p.t.cell}"><mxGeometry relative="1" as="geometry">${pts.length ? `<Array as="points">${pts.map(q => `<mxPoint x="${Math.round(q[0])}" y="${Math.round(q[1])}"/>`).join("")}</Array>` : ""}</mxGeometry></mxCell>`);
  });
}

/* ------------------------------------------------------------------ shared page parts */
function pageTitle(cells, pid, title, sub, area, width) {
  const a = area ? AREAS[area] : null;
  vertex(cells, pid + "-band", "", `rounded=0;fillColor=${a ? a.fill : "#E5E7EB"};strokeColor=none;`, 0, 0, width, 16);
  text(cells, pid + "-title", `<b>${h(title)}</b>`, X0, 36, width - 2 * X0, 48, { fs: 32, color: "#111827" });
  text(cells, pid + "-sub", sub, X0, 92, Math.min(width - 2 * X0, 1900), 90, { fs: 18, color: "#374151" });
}
function legend(cells, pid, x, y) {
  const w = PANEL_W, id = pid + "-legend";
  vertex(cells, id, "", "rounded=1;arcSize=2;fillColor=#FFFFFF;strokeColor=#9CA3AF;strokeWidth=1;html=1;", x, y, w, 610);
  text(cells, id + "-t", "<b>How to read this diagram</b>", x + 20, y + 14, w - 40, 30, { fs: 19 });
  const rowsTxt = [
    [badge("PK"), "<b>Primary key.</b> The unique number that identifies each record, like an employee number."],
    [badge("FK"), "<b>Foreign key.</b> A link to a record in another table, like writing a customer number on an invoice."]
  ];
  rowsTxt.forEach((r, i) => text(cells, id + "-k" + i, `<table style="font-size:15px;"><tr><td style="width:44px;vertical-align:top;">${r[0]}</td><td>${r[1]}</td></tr></table>`, x + 20, y + 52 + i * 56, w - 40, 54, { fs: 15 }));
  const samples = [
    ["ERmandOne", "ERmandOne", "std", "<b>1 : 1  One-to-one.</b> Each record matches exactly one other. Example: each role has one permission template."],
    ["ERmandOne", "ERzeroToMany", "std", "<b>1 : N  One-to-many.</b> One record links to many. Example: one department has many users."],
    ["ERzeroToOne", "ERzeroToMany", "std", "A small circle means <b>\"can be none\"</b>. Example: a department may have no head yet."]
  ];
  let yy = y + 172;
  samples.forEach((s, i) => {
    cells.push(`<mxCell id="${id}-s${i}" value="" style="endArrow=${s[1]};startArrow=${s[0]};html=1;strokeWidth=2;strokeColor=#374151;startFill=0;endFill=0;startSize=14;endSize=14;" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${x + 24}" y="${yy + 22}" as="sourcePoint"/><mxPoint x="${x + 150}" y="${yy + 22}" as="targetPoint"/></mxGeometry></mxCell>`);
    text(cells, `${id}-st${i}`, s[3], x + 170, yy, w - 190, 60, { fs: 15 });
    yy += 66;
  });
  text(cells, id + "-mn", "<b>M : N  Many-to-many.</b> Many on both sides, e.g. role templates and permissions. A database stores this through a <b>link table</b> (also called a junction table), such as <i>Role Permission</i>: two one-to-many lines meet in it.", x + 20, yy, w - 40, 76, { fs: 15 });
  yy += 84;
  const ls = [["#374151", 0, "Solid line: standard design, or a confirmed business rule"], ["#1565C0", 1, "Blue dashed line: proposed, not yet confirmed"], ["#E65100", 1, "Orange dashed line: pending a client decision"]];
  ls.forEach((l, i) => {
    cells.push(`<mxCell id="${id}-l${i}" value="" style="endArrow=none;html=1;strokeWidth=3;strokeColor=${l[0]};${l[1] ? "dashed=1;dashPattern=8 5;" : ""}" edge="1" parent="1"><mxGeometry relative="1" as="geometry"><mxPoint x="${x + 24}" y="${yy + 13}" as="sourcePoint"/><mxPoint x="${x + 150}" y="${yy + 13}" as="targetPoint"/></mxGeometry></mxCell>`);
    text(cells, `${id}-lt${i}`, l[2], x + 170, yy, w - 190, 28, { fs: 15 });
    yy += 34;
  });
  text(cells, id + "-tags", `${tag("conf")} ${tag("prop")} ${tag("pend")}<br><span style="font-size:14px;">The number on each line matches the sentence in "How these connect". A dashed box is a table shown in full on another page (click it to go there).</span>`, x + 20, yy + 4, w - 40, 76, { fs: 15 });
  return 610;
}
function listPanel(cells, id, title, items, x, y, w) {
  const html = `<div style="font-size:19px;font-weight:bold;margin-bottom:10px;">${title}</div>` + items.map(it => `<div style="margin:0 0 9px 0;font-size:15px;line-height:1.35;">${it.html}</div>`).join("");
  const est = 46 + items.reduce((s, it) => s + lines(it.plain, 15, w - 70) * 20.5 + 9, 0) + 10;
  const hgt = Math.max(est, (MEASURED["panel:" + id] || 0) + 8);
  text(cells, id, html, x, y, w, hgt, { fs: 15, fill: "#FFFFFF", stroke: "#9CA3AF", spacing: 18, mk: ["panel:" + id, "panel"] });
  return hgt;
}

/* ------------------------------------------------------------------ detail page */
function detailPage(page) {
  uid = 0; const cells = []; const nodes = {};
  const area = AREAS[page.area];
  let maxY = Y0;
  page.cols.forEach((col, ci) => {
    let y = Y0; const x = X0 + ci * (W + GAP);
    col.forEach(([id, key, o]) => {
      if (o.ref) { drawRef(cells, page.id + "-" + id, key, o.alias, x, y); nodes[id] = { x, y, w: W, h: REF_H, ref: true, cell: page.id + "-" + id }; y += REF_H + VGAP; }
      else { const e = Object.assign({}, E[key], { nodeId: page.id + "-" + id }); const hh = drawEntity(cells, e, x, y); nodes[id] = { x, y, w: W, h: hh, cell: e.nodeId }; y += hh + VGAP; }
    });
    maxY = Math.max(maxY, y);
  });
  const colsRight = X0 + page.cols.length * (W + GAP) - GAP;
  const width = colsRight + 170 + PANEL_W + X0;
  pageTitle(cells, page.id, `${area.page}. ${area.name}`, `<b>What this area does:</b> ${h(page.does)}`, page.area, width);
  /* numbering shared with the sentences panel */
  let n = 0; const numbering = page.rels.map(r => r.hideText ? n : ++n);
  routeEdges(cells, page, nodes, page.rels, numbering);
  const px = colsRight + 170;
  const relItems = page.rels.filter(r => !r.hideText).map((r, i) => ({
    html: `${num(i + 1, LINE[r.st][0])} ${h(r.text)} <b>(${r.kind.replace(":", " : ")})</b>${r.st !== "std" ? " " + tag(r.st) : ""}`, plain: `00 ${r.text} (${r.kind}) ${r.st !== "std" ? ST[r.st].label : ""}`
  }));
  let py = Y0;
  py += listPanel(cells, page.id + "-rels", "How these connect (in plain words)", relItems, px, py, PANEL_W) + 30;
  py += listPanel(cells, page.id + "-open", "Decisions on this page", page.open.map(o => ({ html: `${tag(o[0])} ${h(o[1])}`, plain: `${ST[o[0]].label}   ${o[1]}` })), px, py, PANEL_W) + 30;
  const bottom = Math.max(maxY, py);
  let extraH = 0;
  if (page.extra) extraH = extraBox(cells, page, X0, bottom + 10, colsRight - X0);
  const lgY = Math.max(py, 0);
  const legendH = legend(cells, page.id, px, lgY);
  const height = Math.max(bottom + 10 + extraH + 80, lgY + legendH + 80);
  return { cells, width, height };
}

/* extra explanation boxes under some pages */
function extraBox(cells, page, x, y, w) {
  const id = page.id + "-extra";
  if (page.extra === "effective") {
    const html = `<div style="font-size:20px;font-weight:bold;margin-bottom:8px;">What can a person actually do?</div>
<div style="font-size:17px;line-height:1.5;">Their role's standard set ${tag("conf", "Role Template")} &nbsp;<b>+</b>&nbsp; permissions added for them ${tag("conf", "Individual User Permission")} &nbsp;<b>−</b>&nbsp; permissions removed for them &nbsp;<b>=</b>&nbsp; <b>what they can do</b>.</div>
<div style="font-size:16px;line-height:1.45;margin-top:10px;">A person's own changes are stored separately from the role's standard set, so they are never lost when the template changes. Nobody can give a permission they do not have themselves (RBAC-C5).</div>
<div style="font-size:16px;line-height:1.45;margin-top:10px;">${tag("pend", "Decision needed (Q-021)")} <b>When a role template changes, do people who already have that role get the change?</b> Option A: yes, straight away. Option B: only new accounts get it, and existing people are offered the change. The design supports both. <i>The demo prototype currently shows option A, only to illustrate; it is not a final rule.</i></div>`;
    text(cells, id, html, x, y, w, 270, { fill: AREAS.B.tint, stroke: AREAS.B.stroke, sw: 2, spacing: 18, mk: ["panel:" + id, "panel"] });
    return 270;
  }
  if (page.extra === "route") {
    vertex(cells, id, "", `rounded=1;arcSize=3;fillColor=${AREAS.C.tint};strokeColor=${AREAS.C.stroke};strokeWidth=2;html=1;`, x, y, w, 330);
    text(cells, id + "-t", `<b>The approval route</b> &nbsp;${tag("prop", "Proposed order: Director, COO, HR")} &nbsp;${tag("pend", "Where Finance fits: pending (Q-005)")}`, x + 20, y + 16, w - 40, 36, { fs: 20 });
    const steps = [["HR Manager", "Sends the job request", "std"], ["Finance", "Checks the money (shown first in the prototype; position pending)", "pend"], ["Director", "Approves, sends back or rejects", "prop"], ["COO", "Approves, sends back or rejects", "prop"], ["HR Manager", "Releases it so hiring can start", "prop"]];
    const bw = (w - 40 - 4 * 50) / 5;
    steps.forEach((s, i) => {
      const bx = x + 20 + i * (bw + 50), by = y + 74;
      const c = s[2] === "std" ? ["#FFFFFF", "#374151", 0] : s[2] === "prop" ? [ST.prop.bg, ST.prop.br, 0] : [ST.pend.bg, ST.pend.br, 1];
      vertex(cells, `${id}-s${i}`, `<b style="font-size:18px;">${i + 1}. ${h(s[0])}</b><br><span style="font-size:15px;">${h(s[1])}</span>`, `rounded=1;arcSize=10;html=1;whiteSpace=wrap;fontFamily=${FONT};fontSize=15;fillColor=${c[0]};strokeColor=${c[1]};strokeWidth=2;${c[2] ? "dashed=1;dashPattern=8 5;" : ""}verticalAlign=middle;spacing=8;`, bx, by, bw, 128);
      if (i < 4) cells.push(`<mxCell id="${id}-a${i}" value="" style="endArrow=block;endFill=1;html=1;strokeWidth=3;strokeColor=#374151;" edge="1" parent="1" source="${id}-s${i}" target="${id}-s${i + 1}"><mxGeometry relative="1" as="geometry"/></mxCell>`);
    });
    text(cells, id + "-n", "At each step the decision is written to <b>Approval History</b>, and the matching entry goes to the <b>Audit Log</b>. Sending back or rejecting needs a reason. A request that is sent back and sent again starts at Finance's check again (proposed, A-17). Can the Director or COO send back, or only approve or reject? Pending (Q-016).", x + 20, y + 220, w - 40, 96, { fs: 16 });
    return 330;
  }
  if (page.extra === "auditflow") {
    vertex(cells, id, "", `rounded=1;arcSize=3;fillColor=${AREAS.F.tint};strokeColor=${AREAS.F.stroke};strokeWidth=2;html=1;`, x, y, w, 260);
    text(cells, id + "-t", "<b>How an important action is recorded</b>", x + 20, y + 16, w - 40, 34, { fs: 20 });
    const steps = ["Someone does something important, e.g. approves a request or changes a permission.", "The record itself is saved, e.g. in Approval History or Permission Change History.", "At the same moment, one entry is added to the Audit Log: who, what, when, before and after, and why.", "Audit entries can never be edited or deleted. Authorized people can search them later."];
    const bw = (w - 40 - 3 * 50) / 4;
    steps.forEach((s, i) => {
      const bx = x + 20 + i * (bw + 50);
      vertex(cells, `${id}-s${i}`, `<b style="font-size:18px;">${i + 1}</b><br><span style="font-size:15px;">${h(s)}</span>`, `rounded=1;arcSize=10;html=1;whiteSpace=wrap;fontFamily=${FONT};fontSize=15;fillColor=#FFFFFF;strokeColor=#546E7A;strokeWidth=2;verticalAlign=middle;spacing=10;`, bx, y + 66, bw, 160);
      if (i < 3) cells.push(`<mxCell id="${id}-a${i}" value="" style="endArrow=block;endFill=1;html=1;strokeWidth=3;strokeColor=#374151;" edge="1" parent="1" source="${id}-s${i}" target="${id}-s${i + 1}"><mxGeometry relative="1" as="geometry"/></mxCell>`);
    });
    return 260;
  }
  return 0;
}

/* ------------------------------------------------------------------ overview page */
function overviewPage() {
  uid = 0; const cells = []; const pid = "p1";
  const BW = 560, BH = 400, G = 230, OX = 60, OY = 250;
  const pos = { A: [OX, OY], B: [OX + BW + G, OY], C: [OX, OY + BH + G], D: [OX + BW + G, OY + BH + G], E: [OX + 2 * (BW + G), OY + BH + G], F: [OX + 3 * (BW + G), OY] };
  const FH = 2 * BH + G;
  const content = {
    A: ["Who has an account, their role, their department, and who created their account.", ["User", "Role", "Organization", "Department", "Reporting Relationship", "User Invitation", "Account Status", "Account Creation Rule"]],
    B: ["What each person is allowed to do: the role's standard set, plus changes for one person.", ["Role Template", "Permission", "Role Permission", "Individual User Permission", "Permission Delegation", "Delegate Task", "Permission Change History"]],
    C: ["HR asks for a job, Finance checks the money, leadership approves.", ["Job Request (PAF)", "Position", "Funding Source", "Budget Line", "Finance Verification", "Approval", "Approval History", "Approval Route Step"]],
    D: ["The job is advertised, people apply and are interviewed, an offer is made and the hire is authorized.", ["Job Posting", "Job Board", "Posting Channel", "Candidate", "Application", "Resume", "Interview", "Interview Feedback", "Offer", "Offer Approval", "Hire Authorization"]],
    E: ["The new employee's first week, 13-week plan and 30 / 60 / 90-day reviews.", ["Employee", "Onboarding Record", "First-Week Checklist", "13-Week Plan", "30 / 60 / 90-Day Review", "Reviewer Feedback"]],
    F: ["A permanent record of who did what and when, plus the system's settings.", ["Audit Log", "User Activity", "Permission Change", "Approval Action", "System Configuration"]]
  };
  Object.entries(pos).forEach(([k, [x, y]]) => {
    const a = AREAS[k], hh = k === "F" ? FH : BH, c = content[k];
    const two = c[1].length > 8;
    const list = two ? `<table style="width:100%;font-size:16px;"><tr><td style="vertical-align:top;width:50%;">${c[1].slice(0, Math.ceil(c[1].length / 2)).map(n => "• " + h(n)).join("<br>")}</td><td style="vertical-align:top;">${c[1].slice(Math.ceil(c[1].length / 2)).map(n => "• " + h(n)).join("<br>")}</td></tr></table>`
      : `<div style="font-size:16px;line-height:1.5;">${c[1].map(n => "• " + h(n)).join("<br>")}</div>`;
    vertex(cells, `${pid}-${k}`, `${String.fromCharCode(64 + Object.keys(pos).indexOf(k) + 1)}. ${h(a.name.toUpperCase())}`, `swimlane;html=1;whiteSpace=wrap;fontStyle=1;fontFamily=${FONT};fontSize=19;fontColor=#111827;startSize=52;fillColor=${a.fill};strokeColor=${a.stroke};strokeWidth=3;swimlaneFillColor=#FFFFFF;rounded=1;arcSize=3;collapsible=0;container=1;link=data:page/id,p${a.page};`, x, y, BW, hh);
    text(cells, `${pid}-${k}-b`, `<div style="font-size:17px;margin-bottom:12px;"><b>What it does:</b> ${h(c[0])}</div><div style="font-size:15px;font-weight:bold;color:#4B5563;margin-bottom:4px;">Main records</div>${list}<div style="margin-top:14px;font-size:15px;color:${a.stroke};"><b>Details: page ${a.page} (click this box)</b></div>`, 0, 52, BW, hh - 52, { parent: `${pid}-${k}`, spacing: 18 });
  });
  const flows = [
    ["A", "B", "right", "left", "1 : N", "Each user gets the permissions of their role, plus any changes made for them alone", "conf"],
    ["A", "C", "bottom", "top", "1 : N", "Users raise, check and approve job requests. Departments own positions and budgets", "std"],
    ["B", "D", "bottom", "top", "", "Permissions decide who may do each step in requests, recruitment and onboarding", "std"],
    ["C", "D", "right", "left", "1 : N", "An approved job request becomes a job posting", "std"],
    ["D", "E", "right", "left", "1 : 1", "An accepted offer with a hire authorization creates an employee and an onboarding plan", "pend"],
    ["B", "F", "right", "left", "1 : 1", "Every permission change is written to the audit log", "conf"],
    ["E", "F", "right", "left", "", "Every important action in every area is written to the audit log", "std"]
  ];
  flows.forEach((f, i) => {
    const [c, d] = LINE[f[6]];
    const lab = `<div style="width:${f[2] === "bottom" ? 260 : 190}px;white-space:normal;font-size:14px;">${f[4] ? `<b>${f[4]}</b><br>` : ""}${h(f[5])}</div>`;
    const ex = f[2] === "right" ? "exitX=1;exitY=0.5;" : "exitX=0.5;exitY=1;", en = f[3] === "left" ? "entryX=0;entryY=0.5;" : "entryX=0.5;entryY=0;";
    cells.push(`<mxCell id="${pid}-f${i}" value="${attr(lab)}" style="edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=block;endFill=1;endSize=12;strokeWidth=3;strokeColor=${c};${d ? "dashed=1;dashPattern=8 5;" : ""}fontFamily=${FONT};fontSize=14;labelBackgroundColor=#FFFFFF;${ex}${en}" edge="1" parent="1" source="${pid}-${f[0]}" target="${pid}-${f[1]}"><mxGeometry relative="1" as="geometry"/></mxCell>`);
  });
  const W2 = OX + 4 * BW + 3 * G + OX;
  pageTitle(cells, pid, "1. HR Ecosystem – Overall Overview", "This diagram shows how the HR system stores its information. Each coloured box is one business area; the arrows show how information moves from one area to the next. <b>Click a box to open its detailed page.</b>", null, W2);
  /* process strip */
  const sy = OY + FH + 110;
  text(cells, pid + "-proc-t", "<b>The complete HR process, step by step</b>", OX, sy, 1200, 40, { fs: 24 });
  const steps = [["A", "Accounts are created", "The Superadmin creates the Director; accounts are then created down the chain."], ["B", "Permissions are given", "Each person gets their role's standard set, plus any changes for them alone."],
    ["C", "HR requests a job", "HR fills in a job request (PAF) with pay, budget and reason."], ["C", "Finance checks the money", "Funding source, budget code and wage floor. Where this sits in the route is pending."],
    ["C", "Leadership approves", "Proposed order: Director, then COO, then HR releases it."], ["D", "The job is advertised", "A job posting goes on the careers site and job boards."],
    ["D", "People apply and are interviewed", "Applications, resumes, interviews and feedback."], ["D", "Offer and hire", "The offer is approved, accepted and the hire is authorized."],
    ["E", "The new employee starts", "First week, 13-week plan, and 30 / 60 / 90-day reviews."]];
  const sw = (W2 - 2 * OX - 8 * 30) / 9;
  steps.forEach((s, i) => {
    const a = AREAS[s[0]], bx = OX + i * (sw + 30), st = (i === 3) ? "pend" : (i === 4) ? "prop" : null;
    vertex(cells, `${pid}-st${i}`, `<b style="font-size:26px;color:${a.stroke};">${i + 1}</b><br><b style="font-size:17px;">${h(s[1])}</b><br><span style="font-size:15px;">${h(s[2])}</span>${st ? "<br>" + tag(st) : ""}`, `rounded=1;arcSize=8;html=1;whiteSpace=wrap;fontFamily=${FONT};fontSize=15;fillColor=${a.fill};strokeColor=${a.stroke};strokeWidth=2;verticalAlign=top;spacing=12;`, bx, sy + 56, sw, 260);
    if (i < 8) cells.push(`<mxCell id="${pid}-sa${i}" value="" style="endArrow=block;endFill=1;html=1;strokeWidth=3;strokeColor=#374151;" edge="1" parent="1" source="${pid}-st${i}" target="${pid}-st${i + 1}"><mxGeometry relative="1" as="geometry"/></mxCell>`);
  });
  text(cells, pid + "-proc-n", `<b>At every step</b>, the action is written to the <b>Audit Log</b> (area F), so the organization can see who did what and when. ${tag("conf")} = agreed with the client &nbsp; ${tag("prop")} = suggested by the design team &nbsp; ${tag("pend")} = waiting for a client decision.`, OX, sy + 330, W2 - 2 * OX, 60, { fs: 17 });
  /* key cross-area links */
  const ky = sy + 420;
  const links = [["User → Job Request", "Requested by (HR Manager)"], ["Department → Position", "Each job belongs to a department"], ["Role → Approval Route Step", "Which role decides at each step (proposed)"], ["Job Request → Job Posting", "Approved request is advertised"], ["Candidate → Employee", "The hired candidate keeps a link to their history"], ["Hire Authorization → Employee", "The go-ahead that creates the employee"], ["Audit Log ← every area", "Permission changes, approvals, sign-ins, settings"]];
  const lgx = OX + 2 * (BW + G) + 0;
  text(cells, pid + "-links", `<div style="font-size:20px;font-weight:bold;margin-bottom:10px;">Key links between the areas</div><table style="font-size:16px;border-collapse:collapse;width:100%;">${links.map(l => `<tr><td style="padding:6px 8px;border-top:1px solid #E5E7EB;font-weight:bold;width:45%;">${h(l[0])}</td><td style="padding:6px 8px;border-top:1px solid #E5E7EB;">${h(l[1])}</td></tr>`).join("")}</table>`, OX, ky, 2 * BW + G, 380, { fill: "#FFFFFF", stroke: "#9CA3AF", spacing: 18, mk: ["panel:p1-links", "panel"] });
  const lh = legend(cells, pid, OX + 2 * (BW + G), ky);
  void lgx;
  return { cells, width: W2, height: ky + Math.max(lh, 380) + 80 };
}

/* ------------------------------------------------------------------ write */
function diagram(id, name, pg) {
  return `<diagram id="${id}" name="${attr(name)}"><mxGraphModel dx="1400" dy="900" grid="0" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${Math.ceil(pg.width)}" pageHeight="${Math.ceil(pg.height)}" background="#FFFFFF" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${pg.cells.join("")}</root></mxGraphModel></diagram>`;
}
const pages = [["p1", "1. HR Ecosystem – Overall Overview", overviewPage()]].concat(PAGES.map(p => [p.id, `${AREAS[p.area].page}. ${AREAS[p.area].name}`, detailPage(p)]));
const xml = `<mxfile host="drawio" modified="${new Date().toISOString()}" agent="HR Ecosystem ERD generator" version="24.7.0" type="device">${pages.map(p => diagram(p[0], p[1], p[2])).join("")}</mxfile>`;
fs.writeFileSync(OUT, xml, "utf8");
const tpl = fs.readFileSync(path.resolve(__dirname, "preview-template.html"), "utf8");
fs.writeFileSync(PREVIEW, tpl.replace("/*__XML__*/", () => "window.ERD_XML = " + JSON.stringify(xml).replace(/<\/script/gi, "<\\/script") + ";window.ERD_MEASURE = " + JSON.stringify(MEASURE) + ";"), "utf8");
console.log("Wrote", OUT, (xml.length / 1024).toFixed(0) + " KB;", pages.map(p => `${p[1]} ${Math.round(p[2].width)}x${Math.round(p[2].height)}`).join(" | "));
