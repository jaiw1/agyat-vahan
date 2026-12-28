"use strict";
const { files, sums } = window.DATA;
const $ = (id) => document.getElementById(id);
const STAMPS = ["READY", "SEND BACK", "LOOK"];
const MEANS = { READY: "Every paper is here and they agree.", "SEND BACK": "The family or the police station has to correct or add something.", LOOK: "The papers cannot settle it. An officer has to look." };
// The order for playing: each kind of story early on, and one of the workflow's own mistakes third
const ORDER = "UV02 UV21 UV08 UV15 UV24 UV03 UV12 UV10 UV19 UV18 UV13 UV14 UV05 UV20 UV22 UV07 UV09 UV11 UV23 UV16 UV17 UV04 UV06 UV01".split(" ").map((id) => files.find((f) => f.id === id));
const byId = new Map(files.map((f) => [f.id, f])), mine = new Map(); // what the visitor said, only until the page is closed
let now = ORDER[0], page = 1, fresh = false;

const el = (tag, cls, ...inside) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside.filter((x) => x !== null && x !== undefined)); return e; };
const stamp = (word, extra = "") => el("span", `stamp ${word.split(" ")[0]} ${extra}`, word);
const open = () => mine.has(now.id);
const fill = (box, ...inside) => box.replaceChildren(...inside.filter((x) => x !== null));

function showPage() {
  const p = now.pages.find((x) => x.p === page), done = open(), low = now.id.toLowerCase();
  $("page").width = 1000; $("page").height = Math.round(1000 * p.size[1] / p.size[0]); $("page").src = `pages/${low}-${page}.webp`; $("page").alt = `${p.paper}, page ${page} of file ${now.id}, a made-up scan`;
  $("tabs").replaceChildren(...now.pages.map((x) => {
    const again = now.pages.filter((y) => y.paper === x.paper), b = el("button", "", x.paper + (again.length > 1 ? ` ${again.indexOf(x) + 1}` : ""), done && now.see.some((s) => s.p === x.p) ? el("i") : null);
    b.type = "button"; b.role = "tab"; b.ariaSelected = String(x.p === page); b.onclick = () => { turn(x.p); $("tabs").children[x.p - 1].focus({ preventScroll: true }); }; return b;
  }));
  $("back").disabled = page === 1; $("on").disabled = page === now.pages.length; $("showread").hidden = !done;
  const [w, h] = p.size, place = (box, e) => { const k = 100 / w, v = 100 / h; Object.assign(e.style, { left: box[0] * k - .3 + "%", top: box[1] * v - .2 + "%", width: (box[2] - box[0]) * k + .6 + "%", height: (box[3] - box[1]) * v + .4 + "%" }); return e; };
  const marks = [];
  if (done && $("overlay").checked) for (const r of p.read) if (r[4]) { const m = place(r[4], el("span", `mark ${r[3] === "right" ? "right" : "bad"}`)); m.title = `${r[0]}. Printed: ${r[1] ?? "nothing"}. Patram read: ${r[2] ?? "nothing"}`; marks.push(m); }
  $("marks").replaceChildren(...marks);
  $("readings").replaceChildren();
  if (done && $("overlay").checked) {
    const none = () => el("em", "", "nothing"), rows = p.read.map((r) => el("tr", r[3] === "right" ? "" : "bad", el("td", "", r[0]), el("td", "", r[1] ?? none()), el("td", "", r[2] ?? none())));
    $("readings").append(el("table", "", el("tr", "", el("th", "", "On this page"), el("th", "", "Printed"), el("th", "", "Patram read")), ...rows));
    if (p.read.some((r) => r[0] === "The vehicle" && r[2] === null)) $("readings").append(el("p", "key", "Asked if the vehicle is known or unknown, Patram gave no answer here. The check uses the words that Patram copied from the report, such as “Unknown driver of unknown vehicle”."));
  }
}

function turn(p) { page = p; $("sheet").scrollTo(0, 0); showPage(); }

function verdictLine(f) {
  if (f.clean) return f.got === "READY" ? "Nothing was wrong, and it let the file through." : "Nothing was wrong. It stopped a correct file.";
  if (f.got !== f.want) return "It stopped the file, but a person now has to do what a letter could have done.";
  return f.reason ? "It found the fault, and nothing else." : "It found the fault, but also raised points that are fine, because Patram misread something else. The red rows below the papers show what.";
}

function showCover() {
  const f = now, box = $("cover"), place = ORDER.indexOf(f);
  box.classList.toggle("open", open());
  const top = el("div", "no", el("b", "", `File ${f.id}`), el("span", "", `${f.kind === "DEATH" ? "after a death" : "after an injury"}, ${f.pages.length} pages`));
  if (!open()) {
    const stamps = STAMPS.map((s) => { const b = el("button", "", stamp(s), el("span", "", MEANS[s])); b.type = "button"; b.onclick = () => decide(s); return b; });
    const skip = el("button", "link", "Just show me"); skip.type = "button"; skip.onclick = () => decide(null);
    fill(box, top, el("h2", "", "What do you do with it?"), el("p", "", "Turn the pages. Compare names, dates and numbers from one paper to the next. It may also be perfectly fine."), el("div", "stamps", ...stamps), skip);
    return;
  }
  const you = mine.get(f.id), mark = (label, word) => [el("span", "", label), stamp(word, fresh ? "new" : "")];
  const said = el("div", "said", ...(you ? mark("You", you) : []), ...mark("The workflow", f.got), ...mark("The right answer", f.want));
  const see = f.see.map((s) => {
    const wide = s.w > 900, cut = el("div", wide ? "cut wide" : "cut"), view = el("div"), img = el("img"), mark = el("span"), [l, t, r, b] = s.box, x = 100 / s.w, y = 100 / s.h;
    img.src = `pages/${s.img}`; img.alt = `Close-up of ${s.paper}, page ${s.p}`; img.width = s.w; img.height = s.h;
    Object.assign(mark.style, { left: (l - 6) * x + "%", top: (t - 4) * y + "%", width: (r - l + 12) * x + "%", height: (b - t + 8) * y + "%" }); view.append(img, mark); cut.append(view);
    if (wide && s.paper === "Form I") cut.dataset.from = "right";   // the name stands at the right end of the line
    const words = [s.paper + ", page " + s.p];
    for (const [name, printed, read] of s.mis ?? []) {
      words.push(el("br"), `${name}: Patram read `, read === null ? "nothing" : el("code", "", read));
      if (name === "Signature") words.push(printed === "BLANK" ? ", and the space is empty" : ". It should have said “signed”"); else words.push(", the page says ", el("code", "", printed));
    }
    const go = el("figure", "see", el("figcaption", "", ...words), cut); go.onclick = () => { turn(s.p); $("tabs").scrollIntoView({ block: "nearest" }); }; go.style.cursor = "pointer"; return go;
  });
  const letters = f.checks.filter((c) => c[2] === "fail" && c[1]).map((c) => c[1]);
  const next = el("button", "next", place + 1 < ORDER.length ? "Next file" : "Back to the first file"); next.type = "button"; next.onclick = () => openFile(ORDER[(place + 1) % ORDER.length].id, true);
  const seen = [...mine].filter(([, s]) => s), ok = seen.filter(([id, s]) => byId.get(id).want === s).length, its = seen.filter(([id]) => byId.get(id).want === byId.get(id).got).length;
  fill(box, top, said, el("p", "why", verdictLine(f)), el("p", "", f.why === "Nothing to fix." ? f.tests : f.why), ...see,
    ...(f.checks.length ? [el("h3", "", f.checks.length === 1 ? "The check that stopped it" : `The ${f.checks.length} checks that stopped it`), el("ul", "", ...f.checks.map((c) => el("li", "", c[0])))] : [el("h3", "", "All 85 checks passed")]),
    ...(letters.length ? [el("h3", "", "What the clerk can write to the claimant"), ...letters.map((l) => el("p", "letter", l))] : []),
    next, seen.length > 1 ? el("p", "tally", `So far you chose the right stamp for ${ok} of ${seen.length} files, the workflow for ${its} of the same ${seen.length}.`) : null);
  for (const c of box.querySelectorAll("[data-from]")) c.scrollLeft = c.scrollWidth;
}

function decide(word) {
  mine.set(now.id, word); fresh = true;
  const first = now.see[0]; if (first) page = first.p;
  showCover(); showPage(); showFiles(); fresh = false;
  if (matchMedia("(max-width: 980px)").matches) $("cover").scrollIntoView();
}

function showFiles() {
  $("files").replaceChildren(...files.map((f) => {
    const done = mine.has(f.id), good = f.want === f.got, b = el("button", done && !good ? "off" : "", f.id, el("small", done ? f.got.split(" ")[0] : "", done ? f.got : "not opened"));
    b.type = "button"; b.ariaCurrent = String(f === now); b.onclick = () => openFile(f.id, true); return b;
  }));
  const all = mine.size === files.length, showAll = el("button", "link", "Show all answers"); showAll.type = "button";
  showAll.onclick = () => { for (const f of files) if (!mine.has(f.id)) mine.set(f.id, null); showCover(); showPage(); showFiles(); };
  $("key").replaceChildren(...(all ? ["The word is how the workflow ended. Red ground: not the ending we had written down before."] : [showAll]));
}

function openFile(id, scroll) {
  now = byId.get(id) ?? ORDER[0]; page = 1; history.replaceState(null, "", "#" + now.id.toLowerCase());
  showPage(); showCover(); showFiles(); if (scroll) document.querySelector(".desk").scrollIntoView();
}

function zoom(e) {
  const s = $("sheet"), r = s.getBoundingClientRect(), x = e ? (e.clientX - r.left) / r.width : 0, y = e ? (e.clientY - r.top) / r.height : 0, big = s.classList.toggle("big");
  $("zoom").textContent = big ? "Zoom out" : "Zoom in"; if (big) s.scrollTo(x * s.scrollWidth - r.width / 2, y * s.scrollHeight - s.clientHeight / 2);
}
$("zoom").onclick = () => zoom(null); $("sheet").onclick = (e) => { if ($("zoom").offsetWidth) zoom(e); };
$("back").onclick = () => turn(page - 1); $("on").onclick = () => turn(page + 1); $("overlay").onchange = showPage;
addEventListener("keydown", (e) => {
  if (e.target.closest("input, a") || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "ArrowRight" && page < now.pages.length) turn(page + 1); else if (e.key === "ArrowLeft" && page > 1) turn(page - 1);
});
const cards = (id, s, all, how) => $(id).append(
  el("div", "", el("b", "good", `${s.stopped} of ${s.faulty}`), "files with a fault were stopped"),
  el("div", "", el("b", "bad", `${s.wrongly} of ${s.clean}`), `correct files were stopped too, ${how}`),
  el("div", "", el("b", "", `${s.ending} of ${all}`), "files got the right one of the three endings"));
cards("sums", sums, files.length, "all for a person to look at");
cards("sums2", sums.second, sums.second.files, "and one of them would have gone back to the family");
const from = /^#(uv\d\d)(!?)$/i.exec(location.hash);
if (from?.[2]) mine.set(from[1].toUpperCase(), null);
openFile(from ? from[1].toUpperCase() : ORDER[0].id, false);
if (!from) history.replaceState(null, "", location.pathname + location.search);
