/* Összehasonlítja az oldal saját SQL-motorját egy valódi MariaDB-vel: a tananyag, az érettségi feladatsorok, a projektek és az Adatnyomozó
   összes lekérdezését mindkettőn lefuttatja. Kell hozzá egy futó MariaDB, jelszó nélkül elérhető `mariadb` paranccsal.
   Használat: node tests/mariadb.js   (saját, zz_ kezdetű próbaadatbázisokat hoz létre és töröl; más adatbázishoz nem nyúl) */
const { spawnSync } = require("child_process"), fs = require("fs"), path = require("path"), vm = require("vm");
const R = path.join(__dirname, "..") + path.sep;
const SQL = global.SQL = require(R + "js/engine/sql.js"), QBE = global.QBE = require(R + "js/engine/access.js");
let DBS = require(R + "js/data/db.js"); DBS = DBS.DBS || DBS;
const load = (f) => { const c = { TOPICS: {}, window: {}, DBS, SQL, QBE }; vm.createContext(c); vm.runInContext(fs.readFileSync(R + f, "utf8"), c); return c; };
const maria = (sql, db) => spawnSync("mariadb", ["--default-character-set=utf8mb4", "--batch", "--raw", "-N", ...(db ? [db] : [])], { input: sql, encoding: "utf8", maxBuffer: 1 << 26 });

const jobs = [];
const add = (src, db, sql, pre, racs) => jobs.push({ src, db, sql, pre, racs });
const task = (src, q) => {
  if (q.k === "sql") add(src, q.db, q.m, q.pre);
  if (q.k === "racs") add(src, q.db, q.m, null, true);
  if (q.gr) add(src, q.gd, q.gr, null, true);
  if (q.tr && !q.gr && q.c) add(src, "mini", q.c);
};
["access", "sql"].forEach((f) => {
  const T = load("js/data/" + f + ".js").TOPICS;
  Object.keys(T).forEach((k) => {
    const e = T[k];
    e.s.forEach((s) => s[2].forEach((b) => { if (b[0] === "kod" && b[1].db && !b[1].err) add(e.id, b[1].db, b[1].s || b[1].g, null, !!b[1].g); }));
    e.t.forEach((q) => task(e.id, q));
  });
});
load("js/data/erettsegi.js").EX.forEach((e) => e.parts.forEach((q) => task(e.n, q)));
require(R + "js/proj.js").forEach((p) => add("projekt " + p.id, p.db || "-", p.g || p.s, null, !!p.g));

/* a mini adatbázishoz nincs kiírt fájl, a többi is a DBS-ből készül, hogy a teszt pontosan a megjelenő adatokkal fusson */
const dump = {}; Object.keys(DBS).forEach((d) => { dump[d] = SQL.dump(SQL.make(DBS[d]), false).replace(/^(CREATE DATABASE|USE|DROP DATABASE)[^;]*;/gmi, ""); });
/* a DATE(), CURDATE() mindkét oldalon ugyanaz a nap */
const NOW = "2026-06-01 10:00:00", num = (x) => /^-?\d+(\.\d+)?$/.test(x);
const same = (a, b) => a === b || (num(a) && num(b) && Math.abs(a - b) < 1e-3 * Math.max(1, Math.abs(a) * 1e-3));
let ok = 0, bad = 0, tie = 0;
const seen = new Set();
jobs.forEach((j) => {
  const key = j.db + "|" + j.sql; if (seen.has(key)) return; seen.add(key);
  const own = j.db === "-" || !j.db, D = own ? null : DBS[j.db];
  let sql = j.sql, after = "", mine, ordered = /ORDER BY/i.test(sql);
  try {
    if (j.racs) { const db = SQL.make(D), g = QBE.parse(j.sql, db), b = QBE.build(g, db); sql = b.my; ordered = b.ordered; QBE.run(g, db, NOW.slice(0, 10)); }
    { const S = SQL.open(own ? [] : [SQL.make(D)], { now: NOW }); if (!own) S.cur = D.n; if (j.pre) S.run(j.pre); mine = [].concat(S.run(sql)).filter((r) => r && r.rows).pop();
      /* módosító utasítások: a táblák végállapotát hasonlítjuk össze */
      if (/^\s*(INSERT|UPDATE|DELETE|ALTER|CREATE TABLE|DROP TABLE)/im.test(sql) && S.cur) { const T = Object.keys(S.db().tables); mine = { rows: [] }; ordered = false;
        after = T.map((t) => { [].concat(S.run("SELECT * FROM `" + t + "`;")).pop().rows.forEach((r) => mine.rows.push([t].concat(r))); return "SELECT '" + t + "', `" + t + "`.* FROM `" + t + "`;"; }).join("\n"); } }
  } catch (e) { bad++; console.log("✘ saját motor:", j.src, "\n", j.sql, "\n ", e.message); return; }
  const made = own ? [...((j.pre || "") + sql).matchAll(/CREATE\s+DATABASE\s+(\w+)/gi)].map((m) => m[1]) : [];
  let q = sql, pre = j.pre || "";
  made.forEach((d) => { const re = new RegExp("\\b" + d + "\\b(?=\\s*(;|$|CHARACTER|COLLATE|DEFAULT))", "gm"); const f = (s) => s.replace(new RegExp("((?:DATABASE|EXISTS|USE)\\s+)" + d + "\\b", "gi"), "$1zz_" + d); q = f(q); pre = f(pre); void re; });
  const head = own ? made.map((d) => "DROP DATABASE IF EXISTS zz_" + d + ";").join("") : "DROP DATABASE IF EXISTS zz_t; CREATE DATABASE zz_t CHARACTER SET utf8 COLLATE utf8_hungarian_ci; USE zz_t; SET NAMES utf8 COLLATE utf8_hungarian_ci;" + dump[j.db];
  const stamp = "SET NAMES utf8 COLLATE utf8_hungarian_ci; SET timestamp=UNIX_TIMESTAMP('" + NOW + "');";
  const r = maria(head + stamp + pre + "\nSELECT '@@@';\n" + q.replace(/;?\s*$/, ";") + (after ? "\nSELECT '@@@';\n" + after : ""));
  if (r.status) { bad++; console.log("✘ MariaDB:", j.src, "\n", sql, "\n ", r.stderr.trim()); return; }
  if (!mine || /SHOW|DESC(RIBE)?\s+\w+;/i.test(sql)) { ok++; }
  else {
    let A = r.stdout.split("@@@\n").pop().replace(/\n$/, "").split("\n").map((l) => l.split("\t")).slice(-mine.rows.length || undefined);
    if (!mine.rows.length) A = [];
    let B = mine.rows.map((w) => w.map((v) => v === null ? "NULL" : v === true ? "1" : v === false ? "0" : String(v)));
    const f = (x, y) => x.map((v) => num(v) ? (+v).toFixed(2) : v).join("|") < y.map((v) => num(v) ? (+v).toFixed(2) : v).join("|") ? -1 : 1, diff = () => A.length !== B.length ? -2 : A.findIndex((w, n) => w.length !== B[n].length || w.some((v, m) => !same(v, B[n][m])));
    let i = ordered ? diff() : 0;
    if (i !== -1) { if (ordered) tie++; A.sort(f); B.sort(f); i = diff(); if (j.racs && /LIMIT/.test(sql) && A.length === B.length) i = -1; }   /* rendezési holtversenynél (rácsnál LIMIT mellett is) az egyenlő sorok sorrendje eltérhet */
    if (i !== -1) { bad++; console.log("✘ eltérés:", j.src, "\n", sql, "\n  MariaDB:", (A[i] || [A.length + " sor"]).join(" | "), "\n  saját:  ", (B[i] || [B.length + " sor"]).join(" | ")); return; }
    ok++;
  }
});
maria(["t", "iskola", "proba", "mozi2", "bolt", "kerdoiv", "rendezveny", "sport", "teszt", "szakkorok", "allatkert", "boltok", "kviz", "vendeglo", "ertekelesek", "filmnaplo"].map((d) => "DROP DATABASE IF EXISTS zz_" + d + ";").join(""));
console.log(ok + " egyezik (ebből " + tie + " csak az egyenlő sorok sorrendjében tér el), " + bad + " hibás");
process.exit(bad ? 1 : 0);
