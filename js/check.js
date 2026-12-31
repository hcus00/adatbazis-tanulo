/* A megoldások ellenőrzése. A böngésző és a tools/build.mjs is ezt használja.
 *
 * CHK.task(q, bemenet) -> { ok, msg: HTML-visszajelzés, res: a tanuló eredménye, err: hiba }
 *   q.k = "sql": a bemenet SQL-szöveg; q.k = "racs": a bemenet egy lekérdezéstervező-rács (js/engine/access.js)
 *   q.db: az adatbázis neve (js/data/db.js) vagy "" (üres kiszolgáló); q.m: a mintamegoldás (SQL vagy a rács rövid leírása)
 *   q.pre: az adatbázist előkészítő SQL (a feladat előtt lefut)
 *   q.v: az ellenőrző adatváltozatok magjai (a build választja ki) */
if (typeof SQL === "undefined" && typeof require === "function") { var SQL = require("./engine/sql.js"), QBE = require("./engine/access.js"), DBS = require("./data/db.js"); }
var CHK = (function () {
  "use strict";
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
  function cell(v, c) { return v === null ? null : typeof v === "number" ? parseFloat(v.toPrecision(9)) : typeof v === "string" ? v.replace(/^(\d{4}-\d\d-\d\d) 00:00:00$/, "$1") : v; }
  function key(r) { return r.map(function (v) { return v === null ? "\u0000" : typeof v === "number" ? "n" + v : "s" + v; }).join("\u0001"); }
  function rowTxt(r, cols, ac) { return "<code>" + r.map(function (v, i) { return v === null ? (ac ? "(üres)" : "NULL") : esc(SQL.show(v, cols[i] || { t: "str" }, ac)); }).join(" · ") + "</code>"; }
  function bag(rows) { var m = new Map(); rows.forEach(function (r) { var k = key(r), x = m.get(k); if (x) x.n++; else m.set(k, { n: 1, r: r }); }); return m; }
  function sameBag(a, b) { if (a.size !== b.size) return false; var ok = true; a.forEach(function (x, k) { var y = b.get(k); if (!y || y.n !== x.n) ok = false; }); return ok; }
  /* az oszlopok sorrendje nem számít: a tanuló oszlopait a minta oszlopaihoz rendeli (vagy null) */
  function perm(U, S, n) {
    var cu = [], cs = [], i, best = null, tries = 0, id = [];
    for (i = 0; i < n; i++) id.push(i);
    var B = bag(S);
    if (sameBag(bag(U), B)) return id;
    for (i = 0; i < n; i++) { cu.push(bag(U.map(function (r) { return [r[i]]; }))); cs.push(bag(S.map(function (r) { return [r[i]]; }))); }
    (function go(k, used, p) {
      if (best || tries > 2000) return;
      if (k === n) { tries++; if (sameBag(bag(U.map(function (r) { return p.map(function (j) { return r[j]; }); })), B)) best = p.slice(); return; }
      for (var j = 0; j < n; j++) if (!used[j] && sameBag(cu[j], cs[k])) { used[j] = 1; p.push(j); go(k + 1, used, p); p.pop(); used[j] = 0; }
    })(0, {}, []);
    return best;
  }
  /* két eredménytábla összevetése: null, ha egyezik, különben a visszajelzés szövege */
  var KD = "";   /* az utolsó eltérés fajtája: cols, rows, order, names (az Érettségi mód részpontjaihoz) */
  function Kd(k) { KD = k; return ""; }
  function cmp(u, s, o) {
    o = o || {};
    var n = s.cols.length, ac = o.access, U = u.rows.map(function (r) { return r.map(cell); }), S = s.rows.map(function (r) { return r.map(cell); });
    if (u.cols.length !== n) return Kd("cols") + "Az eredményben <b>" + u.cols.length + " oszlop</b> van, de a feladat <b>" + n + "</b> oszlopot kér. Nézd meg újra, pontosan minek kell megjelennie!";
    var p = perm(U, S, n);
    if (!p) {
      var bu = bag(U), bs = bag(S), miss = null, extra = null;
      bs.forEach(function (x, k) { var y = bu.get(k); if (!miss && (!y || y.n < x.n)) miss = x.r; });
      bu.forEach(function (x, k) { var y = bs.get(k); if (!extra && (!y || y.n < x.n)) extra = x.r; });
      if (U.length !== S.length) {
        var du = Array.from(bu.keys()).length;
        if (U.length > S.length && du === S.length && bs.size === S.length && Array.from(bs.keys()).every(function (k) { return bu.has(k); })) return Kd("rows") + "Majdnem jó: a szükséges sorok megvannak, de <b>némelyik többször</b> is szerepel (" + U.length + " sor " + S.length + " helyett). " + (ac ? "Kapcsold be az <b>Egyedi értékek</b> beállítást, vagy csoportosíts!" : "Az ismétlődő sorokat a <code>DISTINCT</code> szűri ki.");
        if (!U.length) return Kd("rows") + "A lekérdezés <b>egyetlen sort sem</b> adott vissza, pedig " + S.length + " sornak kellene lennie. Valamelyik feltétel túl szigorú, vagy egymásnak ellentmondó feltételeket kötöttél össze <b>ÉS</b>-sel.";
        var many = U.length > 3 * S.length && U.length > 200 ? " Ennyi sor gyakran azt jelenti, hogy <b>hiányzik egy kapcsolat</b> a táblák között." : "";
        return Kd("rows") + "Az eredményed <b>" + U.length + " sor</b>, a helyes megoldás <b>" + S.length + " sor</b>." + many +
          (miss && U.length < S.length ? " Hiányzik például ez: " + rowTxt(miss, s.cols, ac) + "." : extra ? " Nem kellene benne lennie például ennek: " + rowTxt(extra, u.cols, ac) + "." : "");
      }
      /* kerekítés? */
      var rd = U.length && U.every(function (r, i) { return r.every(function (v, j) { return v === S[i][j] || typeof v === "number" && typeof S[i][j] === "number" && Math.abs(v - S[i][j]) <= 0.5 && s.cols[j].t !== "bool" && v % 1 !== 0; }); });
      if (rd) return Kd("rows") + "Az értékek szinte jók, de a feladat <b>kerekítést</b> kér. Használd a " + (ac ? "<code>Round(kifejezés;tizedesjegyek)</code>" : "<code>ROUND(kifejezés, tizedesjegyek)</code>") + " függvényt!";
      return Kd("rows") + "A sorok száma jó (" + S.length + "), de a tartalmuk nem egyezik." + (miss ? " A helyes eredményben szerepel például ez: " + rowTxt(miss, s.cols, ac) + (extra ? ", nálad viszont ez: " + rowTxt(extra, u.cols, ac) : "") + "." : "");
    }
    if (s.keys && s.rows.length > 1) {   /* a sorrendet a minta rendezési kulcsai alapján nézzük, így a holtverseny bármilyen sorrendben jó */
      var K = new Map(); S.forEach(function (r, i) { var k = key(r), z = K.get(k) || []; z.push(key(s.keys[i].map(cell))); K.set(k, z); });
      var ok = U.every(function (r, i) { var z = K.get(key(p.map(function (j) { return r[j]; }))), w = key(s.keys[i].map(cell)); return z && z.indexOf(w) >= 0; });
      if (!ok) {
        var rev = U.every(function (r, i) { var z = K.get(key(p.map(function (j) { return r[j]; }))), w = key(s.keys[s.keys.length - 1 - i].map(cell)); return z && z.indexOf(w) >= 0; });
        return Kd("order") + (rev ? "A sorok jók, de épp <b>fordított sorrendben</b> vannak. " + (ac ? "Növekvő helyett csökkenő rendezés kell (vagy fordítva)." : "A csökkenő rendezéshez <code>DESC</code> kell az <code>ORDER BY</code>-ban, növekvőhöz nem.") : "A megfelelő sorok vannak az eredményben, de <b>nem a kért sorrendben</b>. " + (ac ? "Ellenőrizd a <b>Rendezés</b> sort! Több rendezési szempontnál a rácsban balra álló oszlop az elsődleges." : "Ellenőrizd az <code>ORDER BY</code> záradékot, több szempontnál azok sorrendjét is!"));
      }
    }
    if (o.names) {   /* kötelező oszlopnevek */
      for (var i = 0; i < o.names.length; i++) { var want = o.names[i]; if (want && !u.cols.some(function (c) { return c.n.toLowerCase() === want.toLowerCase(); })) return Kd("names") + "Az értékek jók, de az oszlop <b>neve</b> még nem: ezt kéri a feladat: <code>" + esc(want) + "</code>. " + (ac ? "A mező sorában a név és egy kettőspont áll a kifejezés előtt: <code>" + esc(want) + ": …</code>" : "Új nevet az <code>AS</code> ad: <code>… AS " + esc(want) + "</code>."); }
    }
    return null;
  }

  /* az adatbázis állapotának összevetése (CREATE TABLE, INSERT, UPDATE, DELETE … feladatok) */
  function state(U, S, o) {
    var m = null;
    S.srv.forEach(function (sd, dn) {
      if (m) return;
      var ud = U.srv.get(dn);
      if (!ud) { m = "Még nincs <code>" + esc(sd.name) + "</code> nevű adatbázis."; return; }
      if (sd.co && !/hungarian/i.test(ud.co || "") && /hungarian/i.test(sd.co)) { m = "Az adatbázis létrejött, de nincs beállítva a magyar rendezés (<code>COLLATE utf8_hungarian_ci</code>)."; return; }
      sd.tables.forEach(function (st, tn) {
        if (m) return;
        var ut = ud.tables.get(tn);
        if (!ut) { m = "Hiányzik a(z) <code>" + esc(st.name) + "</code> tábla."; return; }
        var ix = st.cols.map(function (c) { return ut.cols.findIndex(function (x) { return x.n.toLowerCase() === c.n.toLowerCase(); }); });
        st.cols.forEach(function (c, i) {
          if (m) return;
          if (ix[i] < 0) { m = "A(z) <code>" + esc(st.name) + "</code> táblából hiányzik a(z) <code>" + esc(c.n) + "</code> mező."; return; }
          var x = ut.cols[ix[i]];
          if (x.t !== c.t) m = "A(z) <code>" + esc(st.name + "." + c.n) + "</code> mező típusa <code>" + SQL.typeName(x).toUpperCase() + "</code>, de ide <code>" + SQL.typeName(c).toUpperCase() + "</code> illik.";
          else if (c.t === "str" && x.len < c.len) m = "A(z) <code>" + esc(st.name + "." + c.n) + "</code> mező túl rövid: legalább " + c.len + " karakter férjen bele.";
          else if (c.ai && !x.ai) m = "A(z) <code>" + esc(st.name + "." + c.n) + "</code> mező még nem <code>AUTO_INCREMENT</code>.";
          else if (c.nn && !x.nn) m = "A(z) <code>" + esc(st.name + "." + c.n) + "</code> mező maradhatna üresen, pedig kötelező kitölteni (<code>NOT NULL</code>).";
        });
        if (m) return;
        if (ut.cols.length > st.cols.length) { m = "A(z) <code>" + esc(st.name) + "</code> táblában több mező van, mint amennyi kell."; return; }
        var L = function (a) { return a.map(function (x) { return x.toLowerCase(); }).sort().join(","); };
        if (L(st.pk) !== L(ut.pk)) { m = st.pk.length ? "A(z) <code>" + esc(st.name) + "</code> tábla elsődleges kulcsa nem jó: ez kell: <code>" + esc(st.pk.join(", ")) + "</code>." : "A(z) <code>" + esc(st.name) + "</code> táblában nem kell elsődleges kulcs."; return; }
        var F = function (f) { return (f.c.join() + ">" + f.rt + "." + f.rc.join()).toLowerCase(); }, uf = ut.fks.map(F);
        st.fks.forEach(function (f) { if (!m && uf.indexOf(F(f)) < 0) m = "Hiányzik a kapcsolat: a(z) <code>" + esc(st.name + "." + f.c.join(", ")) + "</code> idegen kulcs a(z) <code>" + esc(f.rt + "." + f.rc.join(", ")) + "</code> mezőre mutasson."; });
        if (m) return;
        var a = bag(ut.rows.map(function (r) { return ix.map(function (i) { return cell(r[i]); }); })), b = bag(st.rows.map(function (r) { return r.map(cell); }));
        if (!sameBag(a, b)) {
          if (ut.rows.length !== st.rows.length) { m = "A(z) <code>" + esc(st.name) + "</code> táblában " + ut.rows.length + " rekord van, de " + st.rows.length + " rekordnak kellene lennie."; return; }
          var ex = null; a.forEach(function (x, k) { var y = b.get(k); if (!ex && (!y || y.n !== x.n)) ex = x.r; });
          m = "A(z) <code>" + esc(st.name) + "</code> tábla adatai nem a várt módon alakultak. Nem jó például ez a rekord: " + rowTxt(ex, st.cols, false) + ".";
        }
      });
      ud.tables.forEach(function (t, k) { if (!m && !sd.tables.has(k)) m = "A(z) <code>" + esc(t.name) + "</code> táblának nem kellene az adatbázisban lennie."; });
    });
    U.srv.forEach(function (d, k) { if (!m && !S.srv.has(k)) m = "A(z) <code>" + esc(d.name) + "</code> adatbázisnak nem kellene léteznie."; });
    return m;
  }

  function fresh(q, seed) { return q.db ? [SQL.make(DBS[q.db], seed)] : []; }
  function isQuery(q) { return q.k === "racs" || /^\s*(--[^\n]*\n\s*)*\(?select\b/i.test(q.m); }
  function runSql(s, q, seed) {
    var S = SQL.open(fresh(q, seed)); if (q.pre) S.run(q.pre); var out = S.run(s);
    return { S: S, out: out, last: out.filter(function (x) { return x.cols; }).pop() };
  }
  function solve(q, seed) {   /* a mintamegoldás eredménye */
    if (q.k === "racs") { var db = SQL.make(DBS[q.db], seed); addViews(db, q); return QBE.run(QBE.parse(q.m, db), db).res; }
    return runSql(q.m, q, seed).last;
  }
  /* mentett lekérdezések, amelyekre a feladat épít (q.vw = {név: rács-leírás}) */
  function addViews(db, q) { Object.keys(q.vw || {}).forEach(function (n) { db.views.set(n.toLowerCase(), QBE.build(typeof q.vw[n] === "string" ? QBE.parse(q.vw[n], db) : q.vw[n], db).ast); }); }
  /* csak a megjegyzéseken és a szövegeken kívüli rész, a kötelező / tiltott elemek kereséséhez */
  function bare(s) { return s.replace(/--[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^'\\]|\\.|'')*'|"(?:[^"\\]|\\.|"")*"/g, " "); }

  function task(q, input) {
    var ac = q.k === "racs", o = { access: ac, names: q.al }, seeds = [0].concat(q.v || []), r = {}, i, u, m;
    try {
      if (!ac && !isQuery(q)) {
        var A = runSql(input, q), B = runSql(q.m, q);
        r.res = A.last || null; r.out = A.out; r.S = A.S;
        m = state(A.S, B.S);
        if (m) return Object.assign(r, { ok: false, msg: m });
        return Object.assign(r, { ok: true });
      }
      if (!ac && q.kell) for (i = 0; i < q.kell.length; i++) if (!new RegExp(q.kell[i][0], "i").test(bare(input))) r.need = q.kell[i][1];
      for (i = 0; i < seeds.length; i++) {
        if (ac) { var db = SQL.make(DBS[q.db], seeds[i]); addViews(db, q); addViews(db, input); u = QBE.run(input, db).res; }
        else { var X = runSql(input, q, seeds[i]); u = X.last; if (!i) r.out = X.out; if (!u) return Object.assign(r, { ok: false, msg: "Ez az utasítás nem adott vissza eredménytáblát. A feladathoz <code>SELECT</code> kell." }); }
        if (!i) r.res = u;
        m = cmp(u, solve(q, seeds[i]), o);
        if (m && i) m = "A mostani adatokkal jó az eredmény, de <b>más adatokkal kipróbálva már nem</b>. Lehet, hogy egy értéket kézzel írtál be a kiszámítása helyett, vagy egy feltétel csak véletlenül működik.";
        if (m) return Object.assign(r, { ok: false, msg: m, kind: i ? "variant" : KD });
      }
      if (r.need) return Object.assign(r, { ok: false, msg: r.need, kind: "need" });
      return Object.assign(r, { ok: true });
    } catch (e) {
      if (!(e instanceof SQL.SqlError)) throw e;
      return Object.assign(r, { ok: false, err: e, msg: e.hu });
    }
  }
  return { task: task, cmp: cmp, state: state, solve: solve, runSql: runSql, isQuery: isQuery, addViews: addViews, cell: cell, key: key };
})();
if (typeof module !== "undefined") module.exports = CHK;
