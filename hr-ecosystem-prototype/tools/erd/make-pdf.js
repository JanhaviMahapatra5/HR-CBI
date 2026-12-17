/* Builds print.html: each draw.io page drawn by the official draw.io viewer, one PDF page each. */
const fs = require("fs"), path = require("path");
const xml = fs.readFileSync(path.resolve(__dirname, "../../HR-Ecosystem-ERD.drawio"), "utf8");
const pages = [...xml.matchAll(/<diagram id="(\w+)" name="([^"]+)"><mxGraphModel[^>]*pageWidth="(\d+)" pageHeight="(\d+)"/g)].map(m => ({ id: m[1], w: +m[3], h: +m[4] }));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const css = pages.map((p, i) => `@page pg${i} { size: ${p.w + 40}px ${p.h + 40}px; margin: 0; } .pg${i} { page: pg${i}; width: ${p.w + 40}px; height: ${p.h + 40}px; }`).join("\n");
const body = pages.map((p, i) => `<div class="sheet pg${i}"><div class="mxgraph" data-mxgraph='${esc(JSON.stringify({ xml, page: i, toolbar: "", nav: false, lightbox: false, highlight: "none", zoom: 1, border: 20, resize: false, "auto-fit": false }))}'></div></div>`).join("\n");
fs.writeFileSync(path.resolve(__dirname, "print.html"), `<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}.sheet{break-after:page;overflow:hidden;background:#fff}${css}</style></head><body>${body}<script src="https://viewer.diagrams.net/js/viewer-static.min.js"></script></body></html>`);
console.log(pages.length, "pages");
