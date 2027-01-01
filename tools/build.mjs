/* A tananyag/ szövegfájljaiból elkészíti a js/data/ alatti adatfájlokat, közben MINDEN megoldást lefuttat és ellenőriz.
 *   node tools/build.mjs           újragenerál
 *   node tools/build.mjs --check   csak ellenőriz: hibával áll le, ha a js/data/ nem friss
 * A fájlok formátuma: docs/tananyag.md */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const req = createRequire(import.meta.url), ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SQL = req(ROOT + "/js/engine/sql.js"), QBE = req(ROOT + "/js/engine/access.js"), DBS = req(ROOT + "/js/data/db.js"), CHK = req(ROOT + "/js/check.js"), PONT = req(ROOT + "/js/pont.js");
const check = process.argv.includes("--check"), errs = [], warns = [];
let where = "";
const err = m => errs.push(where + ": " + m), warn = m => warns.push(where + ": " + m);

/* a táblák fordított sorrendben: ha így más eredmény jön ki, a feladat holtversenyen vagy véletlen sorrenden múlik */
const make0 = SQL.make; let REV = false;
SQL.make = (D, s) => { const d = make0(D, s); if (REV) d.tables.forEach(t => { t.rows = t.rows.slice().reverse(); }); return d; };

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/* `kód`, **félkövér**, [szöveg](link) */
const inl = s => {   /* előbb a kódrészleteket tesszük félre, így félkövér szövegen belül is állhatnak */
  const C = [];
  return esc(s).replace(/`([^`]+)`/g, (_, c) => { C.push("<code>" + c + "</code>"); return "\u0001" + (C.length - 1) + "\u0002"; })
    .replace(/&lt;kbd&gt;(.*?)&lt;\/kbd&gt;/g, "<kbd>$1</kbd>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\u0001(\d+)\u0002/g, (_, k) => C[k]);
};

/* sorok -> elemek: {t:"code",lang,db,s} | {t:"l",s} */
function lex(txt) {
  const o = [], L = txt.replace(/\r/g, "").split("\n");
  for (let i = 0; i < L.length; i++) {
    const m = /^```(\S+)\s*(.*)$/.exec(L[i]);
    if (m) { const b = []; while (++i < L.length && L[i] !== "```") b.push(L[i]); if (i >= L.length) err("lezáratlan kódblokk: " + m[1]); o.push({ t: "code", lang: m[1], a: m[2].trim(), s: b.join("\n") }); }
    else o.push({ t: "l", s: L[i] });
  }
  return o;
}
const slug = f => path.basename(f, ".md").replace(/^\d+-/, "");

/* ---- példák futtatása ---- */
function runEx(x) {
  try {
    if (x.k === "racs") { const d = SQL.make(DBS[x.db]); const r = QBE.run(QBE.parse(x.g, d), d); if (!r.res.rows.length) warn("üres eredményű példa: " + x.g.split("\n")[0]); }
    else if (x.k === "sql" && x.db != null) { const r = CHK.runSql(x.s, { db: x.db }); if (r.last && !r.last.rows.length) warn("üres eredményű példa: " + x.s.slice(0, 60)); }
  } catch (e) { err("hibás példa: " + (x.g || x.s).slice(0, 90).replace(/\n/g, " / ") + " -> " + (e.message || e) + " " + (e.hu || "")); }
}
/* ---- feladatok ---- */
function solveCheck(q) {
  const inp = seed => q.k === "racs" ? (() => { const d = SQL.make(DBS[q.db], seed); CHK.addViews(d, q); return QBE.parse(q.m, d); })() : q.m;
  try {
    if (q.k === "sql" && !CHK.isQuery(q)) { const r = CHK.task(q, q.m); if (!r.ok) err("a minta nem megy át: " + plain(r.msg)); return; }
    const base = CHK.solve(q, 0);
    if (!base.rows.length) err("a megoldás üres eredményt ad: " + q.q.slice(0, 60));
    const det = seed => { REV = true; let b; try { b = CHK.solve(q, seed); } finally { REV = false; } const a = CHK.solve(q, seed); return CHK.cmp(b, a, { access: q.k === "racs" }) === null; };
    if (!det(0)) err("az eredmény holtversenytől vagy a sorok sorrendjétől függ: " + plain(q.q).slice(0, 80));
    /* változatok: nem üres, az eredetitől eltérő, holtversenymentes eredmény */
    q.v = [];
    const sig = r => JSON.stringify(r.rows);
    const seen = new Set([sig(base)]);
    for (let s = 1; s < 60 && q.v.length < 2; s++) { let r; try { r = CHK.solve(q, s); } catch { continue; } if (!r.rows.length || seen.has(sig(r)) || !det(s)) continue; if (r.rows.every(x => x.every(y => y === null))) continue; seen.add(sig(r)); q.v.push(s); }
    if (!q.v.length) { delete q.v; if (q.db !== "mini") warn("nincs megfelelő adatváltozat: " + plain(q.q).slice(0, 60)); }
    const r = CHK.task(q, q.k === "racs" ? inp(0) : q.m);
    if (!r.ok) err("a minta nem megy át: " + plain(r.msg || "") + " | " + plain(q.q).slice(0, 80));
    if (base.rows.length > 150) warn(base.rows.length + " soros eredmény: " + plain(q.q).slice(0, 60));
    return base;
  } catch (e) { err("hibás megoldás: " + q.m.replace(/\n/g, " / ").slice(0, 160) + " -> " + (e.message || e) + " " + (e.hu || (e instanceof SQL.SqlError ? "" : e.stack))); }
}
const plain = h => h.replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
function structure(q) {
  if (q.k === "racs") {
    const d = SQL.make(DBS[q.db]); CHK.addViews(d, q); const g = QBE.parse(q.m, d), o = [];
    o.push("Források: " + g.tables.map(t => "<b>" + t.name + "</b>").join(", ") + ".");
    if (g.totals) o.push("Kell az <b>Összesítés</b> sor.");
    if (g.top) o.push("Kell <b>Csúcsérték</b>.");
    if (g.distinct) o.push("Kell az <b>Egyedi értékek</b> beállítás.");
    if (g.joins.some(j => +j.type > 1)) o.push("Az illesztés típusát is módosítani kell.");
    if (g.cols.some(c => c.show === false)) o.push("Van olyan oszlop, amely csak feltételhez vagy rendezéshez kell, nem jelenik meg.");
    return o.join(" ");
  }
  const b = q.m.replace(/'[^']*'/g, "''"), K = b.match(/\b(SELECT DISTINCT|SELECT|FROM|INNER JOIN|LEFT JOIN|RIGHT JOIN|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|CREATE DATABASE|CREATE TABLE|CREATE VIEW|ALTER TABLE|DROP TABLE|DROP DATABASE|INSERT INTO|UPDATE|SET|DELETE|VALUES|PRIMARY KEY|FOREIGN KEY)\b/gi) || [];
  return "A mintamegoldás részei ebben a sorrendben: " + K.map(x => "<code>" + x.toUpperCase() + "</code>").join(" → ") + ".";
}
const kindBase = { teszt: 1, beiros: 1, sorrend: 1, racs: 1, sql: 1, kapcsolat: 1, tabla: 1, import: 1, eredmeny: 1 };
function parseTask(head, items, idn) {
  const w = head.split(/\s+/), kind = w[0], q = { q: "", id: idn }, txt = [], hs = [];
  if (!kindBase[kind]) { err("ismeretlen feladattípus: " + head); return null; }
  let tr = null;
  for (const x of items) {
    if (x.t === "code") {
      if (x.lang === "start") q.st = x.s;
      else if (x.lang === "pre") q.pre = x.s;
      else if (x.lang === "nezet") (q.vw = q.vw || {})[x.a] = x.s;
      else if (x.lang === "fajl") q._f = { f: x.a, txt: x.s.replace(/\\t/g, "\t") };
      else if (kind === "sql" || kind === "racs") { if (x.lang !== kind) err("rossz nyelvű megoldás"); q.m = x.s; }
      else if (kind === "eredmeny") { if (x.lang === "racs") { q.gr = x.s; q.gd = x.a; } else q.c = x.s; tr = { k: x.lang, db: x.a, m: x.s }; }
      else if (x.lang === "racs") { q.gr = x.s; q.gd = x.a; } else q.c = x.s;
      continue;
    }
    const s = x.s; let m;
    if (!s.trim()) continue;
    if ((m = /^\+ (.*)/.exec(s))) { if (kind === "teszt") { q.o = q.o || []; q.a = q.o.length; q.o.push(inl(m[1])); } else q.i = (q.i || []).concat(m[1].split(" | ")); }
    else if ((m = /^- (.*)/.exec(s)) && kind === "teszt") (q.o = q.o || []).push(inl(m[1]));
    else if ((m = /^> (.*)/.exec(s))) (q.pz = q.pz || []).push(m[1]);
    else if ((m = /^= (.*)/.exec(s))) q.e = inl(m[1]);
    else if ((m = /^~ (.*)/.exec(s))) { if (q.k || /^(sql|racs|kapcsolat|tabla|import)$/.test(kind)) hs.push(["t", inl(m[1])]); else q.h = inl(m[1]); }
    else if ((m = /^hely: (.*)/.exec(s))) hs.push(["l", inl(m[1])]);
    else if ((m = /^nevek: (.*)/.exec(s))) q.al = m[1].split(/,\s*/);
    else if ((m = /^kell: (.*?) \|\| (.*)/.exec(s))) (q.kell = q.kell || []).push([m[1], inl(m[2])]);
    else if ((m = /^abra: (.*)/.exec(s))) q.g = m[1];
    else if ((m = /^rejt: (.*)/.exec(s))) q._r = m[1];
    else if (s === "mentheto") q.sv = 1;
    else if ((m = /^mezo: (.*)/.exec(s))) { const p = m[1].split("|").map(z => z.trim()); (q.sol = q.sol || []).push([p[0], p[1].split("/ ").map(z => z.trim()), p[2] === "kulcs" ? 1 : 0, p[3] ? inl(p[3]) : ""]); }
    else if ((m = /^imp: (.*)/.exec(s))) q._i = m[1];
    else txt.push(inl(s));
  }
  q.q = txt.join("<br>");
  if (!q.q) err("hiányzó feladatszöveg: " + head);
  if (kind === "teszt") { if (!q.o || q.o.length < 2 || q.a == null) err("hiányos teszt: " + q.q); if (new Set(q.o).size !== q.o.length) err("ismétlődő válasz: " + q.q); if (!q.e) warn("nincs magyarázat: " + q.q.slice(0, 50)); }
  if (kind === "beiros" && !q.i) err("nincs válasz: " + q.q);
  if (kind === "sorrend" && !(q.pz && q.pz.length > 2)) err("kevés sor: " + q.q);
  if (kind === "eredmeny") {
    q._k = tr;
    try {
      const S = tr.k === "racs" ? QBE.run(QBE.parse(tr.m, SQL.make(DBS[tr.db])), SQL.make(DBS[tr.db])).res : CHK.runSql(tr.m, { db: tr.db }).last, ac = tr.k === "racs";
      const rows = S.rows.map(r => r.map((v, i) => v === null ? (ac ? "" : "NULL") : String(SQL.show(v, S.cols[i], ac))));
      if (!rows.length || rows.length > 9) err("az eredménytábla " + rows.length + " soros");
      const hid = q._r ? q._r.split(";").map(z => z.trim().split(",").map(n => +n - 1)) : rows.map((r, i) => [i, i % r.length]);
      hid.forEach(h => { if (!rows[h[0]] || rows[h[0]][h[1]] == null) err("nincs ilyen cella: " + h); });
      q.tr = { cols: S.cols.map(c => c.n), rows, hid };
    } catch (e) { err("hibás lekérdezés: " + tr.m.slice(0, 80) + " " + (e.message || e) + (e.hu || "")); }
  }
  if (/^(sql|racs|kapcsolat|tabla|import)$/.test(kind)) {
    q.k = kind;
    const opt = w.slice(1);
    if (kind === "sql" || kind === "racs" || kind === "kapcsolat") { q.db = opt[0] === "-" ? "" : opt[0]; if (q.db && !DBS[q.db]) err("nincs ilyen adatbázis: " + q.db); }
    if (opt.includes("fo")) q.fo = 1;
    if (opt.includes("hiba")) { q.bug = 1; if (!q.st) err("a hibás kód hiányzik"); }
    if (kind === "sql" || kind === "racs") {
      if (!q.m) { err("nincs megoldás: " + q.q); return q; }
      const kl = q.kell || []; kl.forEach(k => { if (kind === "sql" && !new RegExp(k[0], "i").test(q.m)) err("a minta nem teljesíti: " + k[0]); });
      const base = solveCheck(q);
      if (q.al && base) q.al.forEach(n => { if (!base.cols.some(c => c.n === n)) err("a mintában nincs ilyen oszlop: " + n); });
      if (q.bug) try { const inp = kind === "racs" ? QBE.parse(q.st, SQL.make(DBS[q.db])) : q.st; if (CHK.task(q, inp).ok) err("a hibás kód is átmegy: " + q.q.slice(0, 60)); } catch (e) { if (!(e instanceof SQL.SqlError)) throw e; }
      hs.push(["s", structure(q)]);
      if (kind === "sql") { const L = q.m.split("\n"); if (L.length >= 4 && !q.bug) hs.push(["b", L.slice(0, Math.floor(L.length / 2)).join("\n") + "\n…"]); }
    }
    if (kind === "kapcsolat") { q.m = Object.keys(DBS[q.db].t).flatMap(t => DBS[q.db].t[t].c.filter(c => />/.test(c)).map(c => t + "." + c.split(" ")[0] + " → " + />(\S+)/.exec(c)[1])).join("\n"); }
    if (kind === "tabla") { if (!q.sol) err("nincs mezo:"); else q.m = q.sol.map(s => s[0] + ": " + s[1][0] + (s[2] ? " (elsődleges kulcs)" : "")).join("\n"); }
    if (kind === "import") {
      const p = Object.fromEntries(q._i.split(";").map(z => z.split("=").map(y => y.trim())));   /* sep, hdr, enc, types, key */
      const sp = { tab: "\t", pv: ";", v: ",", sz: " " }[p.sep]; if (!sp) err("sep?");
      q.imp = { f: q._f.f, txt: q._f.txt, sep: { tab: "tab", pv: ";", v: ",", sz: " " }[p.sep], hdr: p.hdr === "1", enc: p.enc, types: p.types.split(",").map(z => ({ szo: "Rövid szöveg", sza: "Hosszú egész", val: "Dupla", dat: "Dátum/Idő", ign: "Igen/Nem" }[z.trim()])), key: p.key };
      q._f.txt.split("\n").forEach(l => { if (l.split(sp).length !== q.imp.types.length) err("mezőszám: " + l); });
      if (q.imp.types.some(z => !z)) err("types?");
      q.m = "Mezőhatároló: " + { tab: "tabulátor", pv: "pontosvessző", v: "vessző", sz: "szóköz" }[p.sep] + "\nKódolás: " + (p.enc === "utf8" ? "Unicode (UTF-8)" : "Közép-európai (Windows)") + "\nAz első sor mezőnevek: " + (p.hdr === "1" ? "igen" : "nem") + "\nTípusok: " + q.imp.types.join(", ");
    }
    if (hs.length) q.hs = hs;
  }
  for (const k of Object.keys(q)) if (k[0] === "_") delete q[k];
  return q;
}
function tasks(items) {   /* a %% fejlécek szerint darabol */
  const T = []; let cur = null;
  items.forEach(x => { const m = x.t === "l" && /^%% (.*)/.exec(x.s); if (m) T.push(cur = { h: m[1].trim(), i: [] }); else if (cur) cur.i.push(x); });
  return T;
}

/* ---- leckék ---- */
function lesson(file, idp) {
  const items = lex(fs.readFileSync(file, "utf8")), k = items.findIndex(x => x.t === "l" && /^%% /.test(x.s)), th = k < 0 ? items : items.slice(0, k);
  const e = { n: "", id: idp + "/" + slug(file), s: [], t: [] }; let sec = null, buf = [];
  const flush = () => { const t = buf.join("\n").trim(); buf = []; if (t && sec) { const h = t.replace(/\n{2,}/g, "\n"); sec[2].push(["p", h]); sec[1] += (sec[1] ? "\n" : "") + h; } };
  th.forEach(x => {
    if (x.t === "code") {
      flush(); const o = { k: x.lang };
      if (x.lang === "racs") { o.g = x.s; o.db = x.a; } else { o.s = x.s; if (x.lang === "sql" && x.a) o.db = x.a === "-" ? "" : x.a; }
      if (!sec) return err("kód a szakasz előtt"); if (!["racs", "sql", "txt"].includes(x.lang)) err("ismeretlen kódblokk: " + x.lang);
      runEx(o); sec[2].push(["kod", o]); return;
    }
    const s = x.s; let m;
    if ((m = /^# (.*)/.exec(s))) e.n = m[1];
    else if ((m = /^## (.*)/.exec(s))) { flush(); sec = [m[1], "", [], "", { k: [], h: [] }]; e.s.push(sec); }
    else if ((m = /^@kulcs (.*)/.exec(s))) { flush(); sec[4].k.push(inl(m[1])); }
    else if ((m = /^@hiba (.*)/.exec(s))) {
      flush(); const p = m[1].split(" || "); if (p.length !== 3) return err("@hiba: 3 rész kell: " + s);
      let t = p[0].replace(/`/g, ""); const z = /^!(\w+) (.*)/.exec(t);
      if (z) { try { CHK.runSql(z[2], { db: z[1] }); err("ennek hibáznia kellene: " + z[2]); } catch (x) { t = "#" + x.code + " - " + x.en; } }
      sec[4].h.push([t, inl(p[1]), inl(p[2])]);
    }
    else if ((m = /^abra: (.*)/.exec(s))) { flush(); sec[2].push(["abra", m[1]]); }
    else if ((m = /^\| ?(.*)/.exec(s))) { flush(); const last = sec[2][sec[2].length - 1], row = m[1].replace(/^\|/, " |").replace(/\|\s*$/, "").split(" | ").map(c => inl(c.trim())); if (last && last[0] === "abra" && last[2]) { if (row.length === last[2][0].length - 1 && /\|\s*$/.test(s)) row.push(""); if (row.length !== last[2][0].length) err("a táblázat sorai nem egyforma hosszúak (két táblázat közé szöveg kell): " + s); last[2].push(row); } else sec[2].push(["abra", "", [row]]); }
    else buf.push(inl(s));
  });
  flush();
  e.s.forEach(s => { s[2].forEach(b => { if (b[2]) { b[1] = '<div class="rtw"><table class="exp"><tr>' + b[2][0].map(c => "<th>" + c + "</th>").join("") + "</tr>" + b[2].slice(1).map(r => "<tr>" + r.map(c => "<td>" + c + "</td>").join("") + "</tr>").join("") + "</table></div>"; s[1] += "\n" + b[2].flat().join(" ").replace(/\n/g, " "); b.length = 2; } }); if (!s[4].k.length && !s[4].h.length) s[4] = 0; });
  if (!e.n) err("nincs cím");
  tasks(items).forEach((t, i) => { const q = parseTask(t.h, t.i, i + 1); if (q) e.t.push(q); });
  if (!e.t.some(q => !q.k)) err("nincs kötelező feladat");
  return e;
}
const files = d => fs.existsSync(ROOT + "/tananyag/" + d) ? fs.readdirSync(ROOT + "/tananyag/" + d).filter(f => f.endsWith(".md")).sort((a, b) => a.localeCompare(b, "hu", { numeric: true })).map(f => ROOT + "/tananyag/" + d + "/" + f) : [];
const HEAD = "/* GENERÁLT FÁJL – ne ezt szerkeszd! Forrás: tananyag/, újragenerálás: node tools/build.mjs */\n";
const out = {};
let nT = 0, nQ = 0;
[["access", 1], ["sql", 2]].forEach(([d, y]) => {
  let s = HEAD;
  files(d).forEach((f, i) => { where = path.relative(ROOT, f); const e = lesson(f, d); nT++; nQ += e.t.length; s += "TOPICS[\"" + y + "-" + i + "\"]=" + JSON.stringify(e) + ";\n"; });
  out["js/data/" + d + ".js"] = s;
});
/* ---- érettségi feladatsorok ---- */
const EX = files("erettsegi").map(f => {
  where = path.relative(ROOT, f);
  const items = lex(fs.readFileSync(f, "utf8")), e = { id: path.basename(f, ".md"), n: "", g: "k", db: "", t: 30, d: "", parts: [] }, D = [];
  const k = items.findIndex(x => x.t === "l" && /^%% /.test(x.s));
  items.slice(0, k).forEach(x => { let m; if (x.t !== "l") return; if ((m = /^# (.*)/.exec(x.s))) e.n = m[1]; else if ((m = /^szint: (\w)/.exec(x.s))) e.g = m[1]; else if ((m = /^db: (\w+)/.exec(x.s))) e.db = m[1]; else if ((m = /^ido: (\d+)/.exec(x.s))) e.t = +m[1]; else if ((m = /^kulcs: (\w+)/.exec(x.s))) { e.ak = m[1]; if (!DBS[e.db].t[e.ak]) err("nincs ilyen tábla: " + e.ak); } else if (x.s.trim()) D.push(inl(x.s)); });
  e.d = D.join("\n");
  tasks(items).forEach((t, i) => { const w = t.h.split(" "); const q = parseTask(t.h, t.i, i + 1); if (!q) return; q.p = PONT.sum(PONT.items(q)); q.n = w[2]; if (!new RegExp("^" + (i + 2) + "[a-z]+$").test(q.n || "")) err("a lekérdezés neve a feladat sorszámával kezdődjön (" + (i + 2) + "…): " + t.h); delete q.hs; e.parts.push(q); });
  const tot = e.parts.reduce((a, q) => a + q.p, 0);
  /* a lekérdezéseken felüli feladatpontok: középszinten 3 (importálás, típusok és kulcsok, pontosan a kért mezők), emelt szinten 2 (elkészült fájlok, pontosan a kért mezők); a hivatalos útmutatókban 15–25, illetve 35–42 az összeg */
  if (e.g === "e" ? tot + 2 < 35 || tot + 2 > 42 : tot + 3 < 15 || tot + 3 > 25) err("összpontszám: " + tot);
  if (e.g === "e") e.parts.forEach(q => { if (!CHK.isQuery(q)) err("az emelt feladatsorban csak lekérdezés lehet: " + q.n); });
  return e;
});
out["js/data/erettsegi.js"] = HEAD + "var EX=[\n" + EX.map(e => JSON.stringify(e)).join(",\n") + "\n];\n";
/* ---- szószedet ---- */
const ids = new Set(); ["access", "sql"].forEach(d => files(d).forEach((f, i) => ids.add(d + "/" + slug(f))));
where = "tananyag/szotar.txt";
const KEY = {}; ["access", "sql"].forEach((d, y) => files(d).forEach((f, i) => { KEY[d + "/" + slug(f)] = (y + 1) + "-" + i; }));
const GL = fs.existsSync(ROOT + "/" + where) ? fs.readFileSync(ROOT + "/" + where, "utf8").split("\n").filter(l => l.trim() && l[0] !== "#").map(l => { const p = l.split(" || "); if (p.length !== 3 || !KEY[p[2].trim()]) { err("hibás sor: " + l); return null; } return [p[0], inl(p[1]), KEY[p[2].trim()]]; }).filter(Boolean) : [];
out["js/data/szotar.js"] = HEAD + "var GLOS=" + JSON.stringify(GL) + ";\n";

/* bent maradt jelölés a kész szövegekben (tippek, magyarázatok, szószedet is) */
["access", "sql", "erettsegi", "szotar"].forEach(f => { const t = out["js/data/" + f + ".js"].replace(/<code>.*?<\/code>/g, ""); (t.match(/.{0,30}(\*\*|&lt;\/?(kbd|b|i|code|p|br|a)\b).{0,20}/g) || []).forEach(x => err("nyers jelölés (js/data/" + f + ".js): " + x)); });
warns.forEach(w => console.log("  ⚠ " + w));
errs.forEach(e => console.log("  ✘ " + e));
if (errs.length) { console.log(errs.length + " hiba"); process.exitCode = 1; if (!process.argv.includes("--force")) process.exit(1); }
let stale = 0;
Object.keys(out).forEach(f => { const p = ROOT + "/" + f, old = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : ""; if (old !== out[f]) { stale++; if (check) console.log("nem friss: " + f); else fs.writeFileSync(p, out[f]); } });
if (check && stale) process.exit(1);
/* az index.html szkriptjei és a service worker listája egyezzen */
const ix = fs.readFileSync(ROOT + "/index.html", "utf8").match(/src="(js\/[^"]+)"/g).map(s => s.slice(5, -1)), sw = fs.readFileSync(ROOT + "/sw.js", "utf8");
ix.forEach(f => { if (!sw.includes('"' + f + '"')) { console.log("  ✘ hiányzik a sw.js listájából: " + f); process.exitCode = 1; } if (!fs.existsSync(ROOT + "/" + f)) { console.log("  ✘ nincs ilyen fájl: " + f); process.exitCode = 1; } });
console.log(nT + " téma, " + nQ + " feladat, " + EX.length + " érettségi feladatsor, " + GL.length + " szószedet");
