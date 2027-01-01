/* Az érettségi lekérdezések tételes pontozása, a 2022–2026-os javítási-értékelési útmutatók mintájára: középszinten a tervezőrács, emelt szinten az SQL-szöveg alapján.
 *
 * PONT.items(q) -> a mintamegoldásból levezetett tételek: [{t: leírás (HTML), w: feladatpont}]
 * PONT.sum(tételek) -> az összes feladatpont
 * PONT.score(q, rács vagy SQL-szöveg, üres-e) -> {n: pont, got: [logikai], exact: pontosan a kért mezők látszanak-e, cut: 1, ha minden tétel jó, de az egész mégsem, r: CHK-eredmény}
 *
 * Helyes eredménynél minden tétel jár, bárhogyan is készült. Hibásnál a megoldás egyes részeit (szűrés, rendezés, csoportosítás …)
 * külön-külön a mintába ültetjük, és megnézzük, ugyanazt adják-e: így egy jó részletért akkor is jár pont, ha egy másik rossz. */
if (typeof CHK === "undefined" && typeof require === "function") { var SQL = require("./engine/sql.js"), QBE = require("./engine/access.js"), DBS = require("./data/db.js"), CHK = require("./check.js"); }
var PONT = (function () {
  "use strict";
  var low = function (s) { return String(s || "").toLowerCase(); }, clone = QBE.clone;
  var sum = function (L, got) { return L.reduce(function (a, t, i) { return a + (!got || got[i] ? t.w || 1 : 0); }, 0); };
  var isAgg = function (c) { return !!c.total && c.total !== "group" && c.total !== "where"; };
  var shown = function (c) { return !!c.f && c.show !== false && c.total !== "where"; };
  var hasCrit = function (c) { return !!c.f && (c.crit || []).some(function (x) { return x && x.trim(); }); };
  var plain = function (c) { return /^[\p{L}\d_]+$/u.test(c.f); };
  var col = function (c, o) { return Object.assign({ f: c.f, t: c.t, total: "", sort: "", show: true, crit: [] }, o); };

  /* ---- futtatás az ellenőrző adatváltozatokon ---- */
  function env(q, x) {
    var D = [0].concat(q.v || []).slice(0, 3).map(function (seed) {
      var db = SQL.make(DBS[q.db], seed); CHK.addViews(db, q);
      Object.keys(x && x.vw || {}).forEach(function (n) { try { var o = {}; o[n] = x.vw[n]; CHK.addViews(db, { vw: o }); } catch (e) { if (!(e instanceof SQL.SqlError)) throw e; } });
      return db;
    });
    return { D: D, run: function (g, i) { try { return QBE.run(g, D[i]).res; } catch (e) { if (!(e instanceof SQL.SqlError)) throw e; return null; } } };
  }
  function bag(r) { return r.rows.map(function (x) { return CHK.key(x.map(CHK.cell)); }).sort().join("\u0002"); }
  /* ugyanazt adja-e a két rács minden adatváltozaton (ord: a sorrend is számít) */
  function same(E, a, b, ord) {
    return E.D.every(function (_, i) { var u = E.run(a, i), s = E.run(b, i); return u && s && (ord ? !CHK.cmp(u, s, { access: true }) : u.rows.length === s.rows.length && bag(u) === bag(s)); });
  }

  /* a tanuló rácsa a minta táblaneveivel; a * helyett a tábla mezői */
  function norm(g, M, db) {
    var S = clone(g), al = {};
    S.tables.forEach(function (t) { var m = M.tables.filter(function (z) { return low(z.name) === low(t.name); }); al[t.alias] = m.length === 1 ? m[0].alias : t.alias; });
    S.cols = S.cols.reduce(function (a, c) {
      if (!c.f) return a;
      if (c.f !== "*") return a.concat(Object.assign(c, { t: al[c.t] || c.t, crit: c.crit || [] }));
      var t = S.tables.filter(function (z) { return z.alias === c.t; })[0] || S.tables[0];
      return a.concat(t ? QBE.source(db, t.name).cols.map(function (k) { return col({ f: k.n, t: al[t.alias] }, { show: c.show }); }) : []);
    }, []);
    return S;
  }
  function grid(T, J, C, o) { return Object.assign({ tables: T, joins: J, cols: C, top: 0, distinct: false, totals: false }, o); }

  /* ---- a tételek: {t: leírás, f: function (E, S) -> igaz, ha a tanuló S rácsának ez a része jó} ---- */
  function items(q) {
    var db = SQL.make(DBS[q.db]); CHK.addViews(db, q);
    var M = QBE.parse(q.m, db), L = [], add = function (k, t, f) { L.push({ k: k, t: t, f: f }); };
    var label = function (c) {   /* azonos mezőneveknél a tábla neve is kell */
      var m = /^([^:"#\[(]+):/.exec(c.f), two = plain(c) && M.tables.filter(function (t) { return QBE.source(db, t.name).cols.some(function (k) { return low(k.n) === low(c.f); }); }).length > 1;
      return "<code>" + (m ? m[1].trim() : (two ? c.t + "." : "") + c.f).replace(/</g, "&lt;") + "</code>";
    }, list = function (L) { return L.map(label).join(", "); };
    var SH = M.cols.filter(shown), fld = SH.filter(function (c) { return !isAgg(c) && plain(c); }), calc = SH.filter(function (c) { return !isAgg(c) && !plain(c); }), agg = M.cols.filter(isAgg),
      grp = M.cols.filter(function (c) { return c.total === "group"; }), flt = M.cols.filter(function (c) { return hasCrit(c) && !isAgg(c); }), hav = agg.filter(hasCrit), srt = M.cols.filter(function (c) { return c.sort; }), many = M.tables.length > 1;
    var all = M.tables.reduce(function (a, t) { return a.concat(QBE.source(db, t.name).cols.map(function (k) { return col({ f: k.n, t: t.alias }); })); }, []);
    var bare = function (c, o) { return Object.assign(clone(c), { crit: [], sort: "" }, o); };
    /* a minta szűrés, rendezés és csúcsérték nélkül */
    var core = function (fl) { return grid(M.tables, M.joins, M.cols.filter(function (c) { return c.total !== "where" && (shown(c) || c.total) || fl && !isAgg(c) && hasCrit(c) || c.sort; }).map(function (c) { return bare(c, fl && !isAgg(c) ? { crit: c.crit } : {}); }), { totals: M.totals }); };
    /* a tanuló segédlekérdezései és azok kapcsolatai */
    var helpers = function (S) { return S.tables.filter(function (t) { return !DBS[q.db].t[Object.keys(DBS[q.db].t).filter(function (n) { return low(n) === low(t.name); })[0]]; }); };
    var base = function (S, C) { var H = S ? helpers(S) : [], n = H.map(function (t) { return t.alias; }); return grid(M.tables.concat(H), M.joins.concat(S ? S.joins.filter(function (j) { return n.indexOf(j.a) >= 0 || n.indexOf(j.b) >= 0; }) : []), C); };
    var crits = function (C) { return C.map(function (c) { return col(c, { show: false, crit: c.crit }); }); };
    var match = function (E, c, S) { return S.cols.some(function (s) { return shown(s) && !isAgg(s) && same(E, grid(M.tables, M.joins, [col(s)]), grid(M.tables, M.joins, [col(c)])); }); };
    var sf = function (S) { return S.cols.filter(function (c) { return hasCrit(c) && !isAgg(c); }); };
    var tabs = function (E, S) {
      var n = helpers(S).map(function (t) { return t.alias; }), T = S.tables.filter(function (t) { return n.indexOf(t.alias) < 0; }), J = S.joins.filter(function (j) { return n.indexOf(j.a) < 0 && n.indexOf(j.b) < 0; }), al = {};
      if (!T.length) return false;
      T.forEach(function (t) { var m = M.tables.filter(function (z) { return low(z.name) === low(t.name); }); al[t.alias] = m.length === 1 ? m[0].alias : t.alias; });
      if (T.length !== T.filter(function (t, i) { return T.findIndex(function (z) { return al[z.alias] === al[t.alias]; }) === i; }).length) return false;
      return same(E, grid(T.map(function (t) { return Object.assign({}, t, { alias: al[t.alias] }); }), J.map(function (j) { return Object.assign({}, j, { a: al[j.a], b: al[j.b] }); }), all), base(null, all));
    };
    var fOk = function (E, S, i) { return E.fc[i] === undefined ? (E.fc[i] = sf(S).some(function (s) { return same(E, base(S, all.concat(crits([s]))), base(null, all.concat(crits([flt[i]])))); })) : E.fc[i]; };
    var fAll = function (E, S) { return same(E, base(S, all.concat(crits(sf(S)))), base(null, all.concat(crits(flt)))); };
    var fN = function (E, S) { return fAll(E, S) ? flt.length : flt.filter(function (_, i) { return fOk(E, S, i); }).length; };
    var sOk = function (E, S) {
      var X = S.cols.filter(function (c) { return c.sort; }); if (!X.length) return false;
      var a = core(), b = core(); a.cols = a.cols.concat(X.map(function (c) { return Object.assign(clone(c), { show: false, crit: [] }); }));
      b.cols = b.cols.concat(srt.map(function (c) { return Object.assign(clone(c), { show: false, crit: [] }); }));
      return !!S.totals === !!M.totals && same(E, a, b, true);
    };
    var aOk = function (E, c, S) {
      var g = grp.map(function (x) { return bare(x, { show: true }); });
      return S.cols.some(function (s) { return isAgg(s) && shown(s) && [0, 1].some(function (w) { var W = w ? crits(flt).map(function (x) { return Object.assign(x, { total: "where" }); }) : []; return same(E, grid(M.tables, M.joins, g.concat(bare(s, { show: true }), W), { totals: true }), grid(M.tables, M.joins, g.concat(bare(c, { show: true }), W), { totals: true })); }); });
    };

    if (fld.length || many) add("m", (fld.length ? "Megjeleníti: " + list(fld) : "") + (many ? (fld.length ? ", és a" : "A") + " táblák kapcsolata helyes" : ""), function (E, S) { return fld.every(function (c) { return match(E, c, S); }) && tabs(E, S); });
    calc.forEach(function (c) { add("m", "Helyesen számítja ki: " + label(c), function (E, S) { return match(E, c, S); }); });
    if (grp.length) add("g", "Helyesen csoportosít: " + list(grp), function (E, S) {
      var G = S.cols.filter(function (c) { return c.total === "group"; }); if (!S.totals || !G.length) return false;
      var m = grp.map(function (c) { return bare(c, { show: true }); }), u = grid(M.tables, M.joins, m.concat(G.map(function (c) { return bare(c, { show: false }); })), { totals: true }), a = grid(M.tables, M.joins, m, { totals: true }), b = grid(M.tables, M.joins, G.map(function (c) { return bare(c, { show: true }); }), { totals: true });
      return E.D.every(function (_, i) { var x = E.run(u, i), y = E.run(a, i), z = E.run(b, i); return x && y && z && x.rows.length === y.rows.length && x.rows.length === z.rows.length; });
    });
    agg.filter(shown).forEach(function (c) { add("a", "Helyesen számítja ki és megjeleníti: " + label(c), function (E, S) { return aOk(E, c, S); }); });
    flt.forEach(function (c) {
      var m = subs((c.crit || []).join(" "))[0]; if (!m) return;
      add("s", "Segédlekérdezéssel (vagy allekérdezéssel) meghatározza a feltételben szereplő értéket", function (E, S) {
        return E.D.every(function (_, i) {
          var w = val(E, i, m), C = S.cols.reduce(function (a, s) { return a.concat(subs((s.crit || []).concat(s.f).join(" "))); }, []).map(function (t) { return val(E, i, t); }).concat(helpers(S).map(function (t) { return E.run(grid([t], [], [col({ f: "*", t: t.alias })]), i); }));
          return w && w.rows.length && C.some(function (r) { return r && r.rows.length === 1 && r.rows[0].some(function (v) { return CHK.key([CHK.cell(v)]) === CHK.key([CHK.cell(w.rows[0][0])]); }); });
        });
      });
    });
    if (flt.length === 1) add("f", "Helyesen szűr: " + label(flt[0]), function (E, S) { return fN(E, S) === 1; });
    if (flt.length > 1) {
      add("f", "Legalább egy feltétel helyes (" + list(flt) + ")", function (E, S) { return fN(E, S) >= 1; });
      if (flt.length > 2) add("f", "Legalább két feltétel helyes", function (E, S) { return fN(E, S) >= 2; });
      add("f", "A teljes szűrési feltétel helyes", function (E, S) { return fAll(E, S); });
    }
    if (hav.length) add("h", "Helyesen szűr a csoportokra: " + list(hav), function (E, S) {
      var H = S.cols.filter(function (c) { return isAgg(c) && hasCrit(c); }), a = core(), b = core(); if (!H.length || !S.totals) return false;
      var put = function (g, C) { g.cols = g.cols.concat(C.map(function (c) { return Object.assign(clone(c), { show: false, sort: "" }); })); }; put(a, H); put(b, hav);
      return same(E, a, b);
    });
    if (M.distinct) add("d", "Minden sor csak egyszer jelenik meg", function (E, S, G) { return fld.every(function (c) { return match(E, c, S); }) && E.D.every(function (_, i) { var r = E.run(G, i), k = r && r.rows.map(function (x) { return CHK.key(x.map(CHK.cell)); }); return k && k.length && new Set(k).size === k.length; }); });
    if (srt.length) add("o", "Helyesen rendez: " + list(srt), sOk);
    if (M.top) add("t", "Csak az első " + (M.top > 1 ? M.top + " rekordot" : "rekordot") + " jeleníti meg", function (E, S) { return S.top === M.top && sOk(E, S); });
    L.M = M; L.shown = SH.length; L.nagg = agg.filter(shown).length; L.match = function (E, S) { return fld.concat(calc).every(function (c) { return match(E, c, S); }); };
    return L;
  }
  /* a szövegben zárójelben álló SELECT-ek */
  function subs(s) {
    var R = [], re = /\(\s*(?=select\b)/ig, m;
    while ((m = re.exec(s))) { var d = 0, i = m.index; for (; i < s.length; i++) { if (s[i] === "(") d++; if (s[i] === ")" && !--d) break; } R.push(s.slice(m.index + 1, i)); }
    return R;
  }
  function val(E, i, t) {   /* egy allekérdezés eredménye */
    try { E.D[i].views.set("pont_al", QBE.select(t)); return E.run(grid([{ name: "pont_al", alias: "pont_al" }], [], [col({ f: "*", t: "pont_al" })]), i); }
    catch (e) { if (!(e instanceof SQL.SqlError)) throw e; return null; }
  }

  /* ==================== SQL ====================
   * A lekérdezést részeire bontjuk (táblák, kapcsolatok, feltételek, csoportosítás …), a tanuló táblaneveit (AS) a mintáéihoz igazítjuk, majd részenként hasonlítjuk össze. */
  var str = function (x) { return JSON.stringify(x); };
  var ands = function (e, L) { if (!e) return L; if (e.k === "par") return ands(e.a, L); if (e.k === "bin" && e.op === "AND") { ands(e.a, L); ands(e.b, L); } else L.push(e); return L; };
  var leaves = function (e, L) { if (!e) return L; if (e.k === "par") return leaves(e.a, L); if (e.k === "bin" && /^(AND|OR)$/.test(e.op)) { leaves(e.a, L); leaves(e.b, L); } else L.push(e); return L; };
  var nodes = function (e, L) { if (!e) return L; if (e.k === "par") return nodes(e.a, L); L.push(e); if (e.k === "bin" && /^(AND|OR)$/.test(e.op)) { nodes(e.a, L); nodes(e.b, L); } return L; };
  var all2 = function (L) { return L.reduce(function (a, e) { return a ? { k: "bin", op: "AND", a: a, b: e } : e; }, null); };
  var AG = /^(COUNT|SUM|AVG|MIN|MAX)$/;
  function some(e, f) { return !!e && typeof e === "object" && (f(e) || Object.keys(e).some(function (k) { return some(e[k], f); })); }
  function agg2(e) { return !!e && typeof e === "object" && (e.k === "fn" && AG.test(e.n) ? true : e.k === "select" ? false : Object.keys(e).some(function (k) { return agg2(e[k]); })); }
  function sels(e, L) { if (e && typeof e === "object") { if (e.k === "select") L.push(e); Object.keys(e).forEach(function (k) { sels(e[k], L); }); } return L; }

  /* a hibás utasításból is kinyeri az értelmezhető záradékokat */
  function read(txt) {
    var P, q;
    try { P = new SQL.Parser(txt, false); q = P.select(); if (P.op(";")) P.i++; if (P.t().k === "eof" && q.k === "select") return q; if (q.k !== "select") return null; } catch (e) { if (!(e instanceof SQL.SqlError)) throw e; }
    try { var T = SQL.lex(txt, false); } catch (e) { if (!(e instanceof SQL.SqlError)) throw e; return null; }
    var part = function (s) { try { var z = new SQL.Parser(s, false), o = z.select(); return z.t().k === "eof" && o.k === "select" ? o : null; } catch (e) { if (!(e instanceof SQL.SqlError)) throw e; return null; } };
    var d = 0, C = [], cut = [];
    T.forEach(function (t, i) {
      if (t.k === "op" && t.v === "(") d++; if (t.k === "op" && t.v === ")") d--;
      if (d || t.k === "str") return;
      if (t.k === "id" && !t.q && /^(SELECT|FROM|WHERE|GROUP|HAVING|ORDER|LIMIT)$/.test(t.u)) C.push({ u: t.u, a: t.p });
      if (t.k === "op" && t.v === ";") C.push({ u: ";", a: t.p });
      if (t.k === "op" && t.v === "," || t.k === "id" && t.u === "AND") cut.push({ u: t.u || ",", a: t.p, e: t.e });
    });
    var R = { k: "select", items: [], from: null }, any = false;
    C.forEach(function (c, i) {
      var end = i + 1 < C.length ? C[i + 1].a : txt.length, s = txt.slice(c.a, end), z;
      var bits = function (u, from) { var L = [], a = from; cut.forEach(function (x) { if (x.u === u && x.a >= from && x.a < end) { L.push(txt.slice(a, x.a)); a = x.e || x.a + u.length; } }); L.push(txt.slice(a, end)); return L; };
      if (c.u === "SELECT") { z = part(s); if (/^select\s+distinct\b/i.test(s)) R.distinct = true; (z ? [z] : bits(",", c.a + 6).map(function (b) { return part("SELECT " + b.replace(/^\s*distinct\b/i, "")); })).forEach(function (o) { if (o) { any = true; R.items = R.items.concat(o.items); } }); }
      if (c.u === "FROM") { z = part("SELECT 1 " + s); if (z) { any = true; R.from = z.from; } }
      if (c.u === "WHERE") { z = part("SELECT 1 FROM t " + s); R.where = z ? z.where : all2(bits("AND", c.a + 5).map(function (b) { var o = part("SELECT 1 FROM t WHERE " + b); return o && o.where; }).filter(Boolean)); }
      if (c.u === "GROUP" && (z = part("SELECT 1 FROM t " + s))) R.group = z.group;
      if (c.u === "HAVING" && (z = part("SELECT 1 FROM t " + s))) R.having = z.having;
      if (c.u === "ORDER" && (z = part("SELECT 1 FROM t " + s))) R.order = z.order;
      if (c.u === "LIMIT" && (z = part("SELECT 1 FROM t " + s))) R.limit = z.limit;
    });
    return any ? R : null;
  }
  /* több utasítás közül az utolsó SELECT számít */
  function lastSel(txt) {
    var s = txt.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, " "), L = s.match(/(?:'[^']*'|"[^"]*"|[^;'"]|['"])+/g) || [];
    return L.filter(function (x) { return /\bselect\b/i.test(x); }).pop() || "";
  }

  /* a SELECT részei; minden mező elé odakerül a táblája */
  function split(q, db) {
    q = clone(q);
    var N = { q: q, tabs: [], join: [], flt: [], outer: false }, pool = [];
    (function w(n) { if (!n) return; if (n.j) { if (n.j === "left" || n.j === "right") N.outer = true; w(n.l); w(n.r); } else { var t = n.sel ? null : db.tables.get(low(n.tab)); N.tabs.push({ tab: n.tab, as: n.as || n.tab, sel: n.sel, cols: t ? t.cols.map(function (c) { return c.n; }) : n.sel ? n.sel.items.map(function (i) { return i.as || i.e && i.e.n || ""; }) : [] }); } })(q.from);
    var own = function (n) { return N.tabs.filter(function (t) { return t.cols.some(function (c) { return low(c) === low(n); }); })[0]; };
    N.walk = function (e, f, skip) {   /* f a külső lekérdezés mezőire; az allekérdezések saját mezőit kihagyja */
      if (!e || typeof e !== "object") return;
      if (Array.isArray(e)) return e.forEach(function (x) { N.walk(x, f, skip); });
      if (e.k === "col") { if (!skip || !skip(e)) f(e); return; }
      if (e.k === "select") { var I = []; (function w(n) { if (!n) return; if (n.j) { w(n.l); w(n.r); } else { var t = db.tables.get(low(n.tab)); I.push({ as: low(n.as || n.tab), cols: t ? t.cols.map(function (c) { return low(c.n); }) : [] }); } })(e.from); var o = skip; skip = function (c) { return o && o(c) || I.some(function (t) { return c.q ? t.as === low(c.q) : t.cols.indexOf(low(c.n)) >= 0; }); }; }
      Object.keys(e).forEach(function (k) { if (k !== "q" && k !== "n" && k !== "as") N.walk(e[k], f, skip); });
    };
    var fix = function (e) { N.walk(e, function (c) { var t = c.q ? N.tabs.filter(function (z) { return low(z.as) === low(c.q); })[0] : own(c.n); if (t) { c.q = t.as; var k = t.cols.filter(function (z) { return low(z) === low(c.n); })[0]; if (k) c.n = k; } delete c.p; delete c.br; }); return e; };
    (function w(n) {
      if (!n || !n.j) return; w(n.l); w(n.r); if (n.on) fix(n.on);
      if (N.outer) return;
      if (n.on) ands(n.on, pool);
      (n.using || []).forEach(function (u) { var H = N.tabs.filter(function (t) { return t.cols.some(function (c) { return low(c) === low(u); }); }); if (H.length > 1) pool.push({ k: "bin", op: "=", a: { k: "col", q: H[0].as, n: u }, b: { k: "col", q: H[H.length - 1].as, n: u } }); });
    })(q.from);
    ands(fix(q.where), pool);
    pool.forEach(function (c) { (c.k === "bin" && c.op === "=" && c.a.k === "col" && c.b.k === "col" && low(c.a.q) !== low(c.b.q) ? N.join : N.flt).push(c); });
    N.items = q.items.reduce(function (a, it) { return a.concat(it.star ? N.tabs.filter(function (t) { return !it.q || low(it.q) === low(t.as); }).reduce(function (b, t) { return b.concat(t.cols.map(function (n) { return { e: { k: "col", q: t.as, n: n } }; })); }, []) : [{ e: fix(it.e), as: it.as }]); }, []);
    /* oszlopnév (AS) vagy sorszám a GROUP BY, HAVING és ORDER BY után */
    var ali = function (e, first) {
      if (!e || typeof e !== "object") return e;
      if (e.k === "par") return ali(e.a, first);
      if (e.k === "col" && !e.q) { var i = N.items.filter(function (z) { return z.as && low(z.as) === low(e.n); })[0]; if (i && (first || !own(e.n))) return clone(i.e); }
      if (e.k === "select") return e;
      if (Array.isArray(e)) return e.map(function (x) { return ali(x, first); });
      var o = {}; Object.keys(e).forEach(function (k) { o[k] = ali(e[k], first); }); return o;
    }, pos = function (e, first) { return e.k === "lit" && e.t === "int" && N.items[e.v - 1] ? clone(N.items[e.v - 1].e) : fix(ali(e, first)); };
    N.group = (q.group || []).map(function (g) { return pos(g.e, false); });
    N.hav = ands(q.having ? fix(ali(q.having, true)) : null, []);
    N.order = (q.order || []).map(function (o) { return { e: pos(o.e, true), d: o.d }; });
    N.limit = q.limit || null; N.distinct = !!q.distinct;
    N.grouped = N.group.length > 0 || N.items.some(function (i) { return agg2(i.e); });
    return N;
  }
  /* a tanuló táblapéldányainak megfeleltetései a mintáéinak */
  function maps(S, M) {
    var R = [];
    (function go(i, used, m) {
      if (R.length >= 12) return;
      if (i === S.tabs.length) { R.push(Object.assign({}, m)); return; }
      var t = S.tabs[i], hit = false;
      M.tabs.forEach(function (z, k) { if (!t.sel && low(z.tab) === low(t.tab) && !used[k]) { hit = true; used[k] = 1; m[low(t.as)] = z.as; go(i + 1, used, m); used[k] = 0; } });
      if (!hit) { m[low(t.as)] = "x_" + t.as; go(i + 1, used, m); }
    })(0, {}, {});
    return R;
  }
  function rename(S, m) {
    var Z = clone(Object.assign({}, S, { walk: null })), f = function (e) { S.walk(e, function (c) { if (c.q && m[low(c.q)]) c.q = m[low(c.q)]; }); return e; };
    Z.tabs.forEach(function (t) { t.as = m[low(t.as)]; }); [Z.join, Z.flt, Z.items.map(function (i) { return i.e; }), Z.group, Z.hav, Z.order.map(function (o) { return o.e; })].forEach(f);
    (function w(n) { if (!n) return; if (n.j) { w(n.l); w(n.r); f(n.on); } else n.as = m[low(n.as || n.tab)]; })(Z.q.from);
    return Z;
  }

  function itemsSql(q) {
    var db = SQL.make(DBS[q.db]), M = split(new SQL.Parser(q.m, false).select(), db), L = [], add = function (k, t, f, w) { L.push({ k: k, t: t, f: f, w: w || 1 }); };
    var lb = function (i) { return "<code>" + (i.as || (i.e.k === "col" ? (M.tabs.filter(function (t) { return t.cols.indexOf(i.e.n) >= 0; }).length > 1 ? i.e.q + "." : "") + i.e.n : "kifejezés")) + "</code>"; }, list = function (A) { return A.map(lb).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(", "); };
    var used = function (e) { var R = []; M.walk(e, function (c) { if (!R.some(function (z) { return z.e.q === c.q && z.e.n === c.n; })) R.push({ e: c }); }); return list(R); };
    var FR = function (T) { return T.map(function (t) { return t.sel ? { sel: t.sel, as: t.as } : { tab: t.tab, db: null, as: t.as }; }).reduce(function (a, t) { return a ? { j: "comma", l: a, r: t } : t; }, null); };
    var sel = function (I, o) { o = o || {}; return { k: "select", items: I.map(function (e, i) { return { e: e, as: "c" + i, txt: "c" + i }; }), from: o.from || (M.outer ? M.q.from : FR(M.tabs)), where: all2((o.join || M.join).concat(o.flt || [])), group: o.group && o.group.length ? o.group.map(function (e) { return { e: e, d: false }; }) : undefined, having: o.hav && o.hav.length ? all2(o.hav) : undefined, order: o.order, limit: o.limit }; };
    var every = M.tabs.reduce(function (a, t) { return a.concat(t.cols.map(function (n) { return { k: "col", q: t.as, n: n }; })); }, []);
    var fld = M.items.filter(function (i) { return i.e.k === "col"; }), calc = M.items.filter(function (i) { return i.e.k !== "col" && !agg2(i.e); }), agg = M.items.filter(function (i) { return agg2(i.e); });
    var match = function (E, i, S) { return S.items.some(function (s) { return !agg2(s.e) && (str(s.e) === str(i.e) || E.same(sel(every.concat(s.e)), sel(every.concat(i.e)))); }); };
    var tabs = function (E, S) {
      var A = S.tabs.map(function (t) { return low(t.as); }).sort().join(), B = M.tabs.map(function (t) { return low(t.as); }).sort().join();
      return A === B && E.same(S.outer ? sel(every, { from: S.q.from, join: [] }) : sel(every, { from: FR(S.tabs), join: S.join }), sel(every));
    };
    var KEY = M.grouped ? M.group : every, mode = M.grouped ? { group: M.group } : {};
    var o = function (x) { return Object.assign({}, mode, x); };
    /* feltételek: egyenként és együtt (h: a HAVING feltételei) */
    var conds = function (h) { var C = h ? M.hav : M.flt, A = C.reduce(function (a, c) { return leaves(c, a); }, []); return { C: C, A: A, sub: A.some(function (e) { return sels(e, []).length; }) }; };
    var W = conds(false), H = conds(true);
    var put = function (h, E, L) { return h ? sel(M.group, { group: M.group, hav: L }) : sel(every, { flt: L }); };
    var full = function (h, E, S) { var C = h ? S.hav : S.flt; return C.length > 0 && E.same(put(h, E, C), put(h, E, (h ? H : W).C)); };
    var one = function (h, E, S, a) {
      var C = h ? S.hav : S.flt, K = C.reduce(function (r, c) { return nodes(c, r); }, []).map(function (e) { return [e]; });
      for (var i = 0; i < C.length && C.length < 8; i++) for (var j = i + 1; j < C.length; j++) K.push([C[i], C[j]]);
      return K.some(function (k) { return E.same(put(h, E, k), put(h, E, [a])); });
    };
    var cnt = function (h, E, S) { var k = h ? "h" : "f"; return E.fc[k] === undefined ? (E.fc[k] = full(h, E, S) ? 99 : (h ? H : W).A.filter(function (a) { return one(h, E, S, a); }).length) : E.fc[k]; };
    var condItems = function (h) {
      var X = h ? H : W, k = h ? "h" : "f", n = X.A.length, what = h ? "csoportokra vonatkozó szűrés" : "szűrési feltétel"; if (!n) return;
      if (n === 1) return add(k, (X.sub ? "Az allekérdezést helyesen építi be a feltételbe" : "Helyesen szűr" + (h ? " a csoportokra" : "")) + (used(X.A) ? ": " + used(X.A) : ""), function (E, S) { return cnt(h, E, S) > 0; }, X.sub ? 2 : 1);
      add(k, "Legalább egy feltétel helyes" + (used(X.A) ? " (" + used(X.A) + ")" : ""), function (E, S) { return cnt(h, E, S) >= 1; });
      if (n > 2) add(k, "Legalább két feltétel helyes", function (E, S) { return cnt(h, E, S) >= 2; });
      add(k, "A teljes " + what + " helyes" + (X.sub ? ", az allekérdezés beépítése is" : ""), function (E, S) { return full(h, E, S); }, X.sub ? 2 : 1);
    };
    var sortBy = function (E, S, n) {   /* az első n rendezési szempont helyes-e */
      if (S.order.length < n || M.grouped !== S.grouped && M.group.length) return false;
      var own = S.order.map(function (x, i) {   /* a rossz képletű, de jó helyen álló számított mező szerinti rendezés is megér egy pontot */
        var m = M.order[i], e = { e: x.e };
        return m && m.e.k !== "col" && x.e.k !== "col" && !!m.d === !!x.d && agg2(m.e) === agg2(x.e) && S.items.some(function (s) { return str(s.e) === str(x.e); }) && M.items.some(function (s) { return str(s.e) === str(m.e); }) &&
          !M.items.some(function (i2) { return agg2(i2.e) ? aggOk(E, i2, { items: [e] }) : match(E, i2, { items: [e] }); }) ? { e: m.e, d: m.d } : x;
      });
      var R = function (L) { return sel(KEY.length ? KEY : every, o({ order: clone(L) })); };
      return n === M.order.length ? E.same(R(own), R(M.order), true) : E.same(R(own.slice(0, n)), R(M.order.slice(0, n)), true);
    };

    if (fld.length || M.tabs.length > 1) add("m", (fld.length ? "Megjeleníti: " + list(fld) : "") + (M.tabs.length > 1 ? (fld.length ? ", és a" : "A") + " táblák kapcsolata helyes" : ""), function (E, S) { return fld.every(function (i) { return match(E, i, S); }) && tabs(E, S); });
    calc.forEach(function (i) { add("m", "Helyesen számítja ki: " + lb(i), function (E, S) { return match(E, i, S); }); });
    if (M.group.length) add("g", "Helyesen csoportosít: " + used(M.group), function (E, S) {
      if (!S.group.length) return false;
      var c = function (G) { return sel(G, { group: G }); };
      return E.D.every(function (_, i) { var x = E.run(c(M.group.concat(S.group)), i), y = E.run(c(M.group), i), z = E.run(c(S.group), i); return x && y && z && x.rows.length === y.rows.length && x.rows.length === z.rows.length; });
    });
    var aggOk = function (E, i, S) { return S.items.some(function (s) { return agg2(s.e) && [[], M.flt].some(function (f) { return E.same(sel(M.group.concat(s.e), { group: M.group, flt: f }), sel(M.group.concat(i.e), { group: M.group, flt: f })); }); }); };
    agg.forEach(function (i) { add("a", "Helyesen számítja ki és megjeleníti: " + lb(i), function (E, S) { return aggOk(E, i, S); }); });
    /* az allekérdezések önmagukban */
    var SB = sels([M.items, M.flt, M.hav], []), set = function (r) { return r && r.rows.map(function (x) { return CHK.key([CHK.cell(x[0])]); }).filter(function (x, i, a) { return a.indexOf(x) === i; }).sort().join("\u0002"); };
    SB.forEach(function (b) {
      add("s", "Az allekérdezés a megfelelő értéket vagy értékeket adja", function (E, S) {
        return sels([S.items, S.flt, S.hav, S.q.from], []).some(function (z) { return E.D.every(function (_, i) { var a = set(E.run(z, i)), c = set(E.run(b, i)); return a !== null && a === c; }); });
      });
    });
    condItems(false); condItems(true);
    if (M.distinct) add("d", "Minden sor csak egyszer jelenik meg", function (E, S, x) { return M.items.every(function (i) { return match(E, i, S); }) && E.D.every(function (_, i) { var r = E.run(x, i), k = r && r.rows.map(function (z) { return CHK.key(z.map(CHK.cell)); }); return k && k.length && new Set(k).size === k.length; }); });
    if (M.order.length > 1) add("o", "Legalább az első rendezési szempont helyes", function (E, S) { return sortBy(E, S, 1); });
    if (M.order.length) add("o", (M.order.length > 1 ? "A teljes rendezés helyes" : "Helyesen rendez"), function (E, S) { return sortBy(E, S, M.order.length); });
    if (M.limit) add("t", M.limit.off ? "Csak a(z) " + (M.limit.off + 1) + ". sortól kért " + M.limit.n + " sort jeleníti meg" : "Csak az első " + (M.limit.n > 1 ? M.limit.n + " sort" : "sort") + " jeleníti meg", function (E, S) { return !!S.limit && S.limit.n === M.limit.n && S.limit.off === M.limit.off && sortBy(E, S, 1); });
    if (q.al) add("n", "A kért oszlopnév szerepel: " + q.al.map(function (n) { return "<code>" + n + "</code>"; }).join(", "), function (E, S) { return q.al.every(function (n) { return S.items.some(function (i) { return low(i.as || i.e.n) === low(n); }); }); });
    L.shown = M.items.length; L.M = M; L.db = db;
    L.match = function (E, S, s) { return M.items.some(function (i) { return agg2(i.e) ? agg2(s.e) && (aggOk(E, i, { items: [s] }) || i.as && s.as && low(i.as) === low(s.as)) : match(E, i, { items: [s] }) || i.as && s.as && low(i.as) === low(s.as); }); };
    return L;
  }
  function scoreSql(q, x, L, r) {
    var out = function (got, ex, cut) { return { L: L, n: sum(L, got) - cut, got: got, exact: ex, cut: cut, r: r }; }, none = L.map(function () { return false; });
    if (r.ok) return out(L.map(function () { return true; }), true, 0);
    var A = read(lastSel(x)); if (!A) return out(none, false, 0);
    var D = [0].concat(q.v || []).slice(0, 3).map(function (v) { return SQL.make(DBS[q.db], v); }), mem = D.map(function () { return {}; });
    var run = function (a, i) { var k = str(a); if (!(k in mem[i])) { try { mem[i][k] = SQL.open(D[i]).exec(clone(a)); } catch (e) { if (!(e instanceof SQL.SqlError)) throw e; mem[i][k] = null; } } return mem[i][k]; };
    var E = { D: D, run: run, same: function (a, b, ord) { return D.every(function (_, i) { var u = run(a, i), s = run(b, i); return u && s && (ord ? !CHK.cmp(u, s, {}) : u.rows.length === s.rows.length && bag(u) === bag(s)); }); } };
    var got = none.slice(), ex = false, best = -1, S0;
    /* a belső lekérdezések jó részletei is számítanak (például ha a FROM-ban álló allekérdezés végzi a munkát) */
    [A].concat(sels(A.from, [])).forEach(function (a, z) {
      var S = split(a, L.db), B = null, bn = -1, bs = null;
      maps(S, L.M).forEach(function (m) { var T = rename(S, m), g; E.fc = {}; g = L.map(function (it) { return !!it.f(E, T, a); }); if (sum(L, g) > bn) { bn = sum(L, g); B = g; bs = T; } });
      (B || []).forEach(function (v, i) { if (v) got[i] = true; });
      if (!z && bs) { S0 = bs; ex = bs.items.length === L.shown && bs.items.every(function (s) { return L.match(E, bs, s); }); }
    });
    var cut = 0;
    if (got.every(Boolean)) {   /* minden részlet jó: ha csak felesleges mező van benne, a tételek pontja megmarad */
      cut = 1;
      if (S0 && S0.items.length > L.shown) { var F = clone(A), FI = split(A, L.db).items; (F.order || []).forEach(function (o) { if (o.e.k === "lit" && FI[o.e.v - 1]) o.e = clone(FI[o.e.v - 1].e); }); F.items = FI.map(function (i) { return { e: i.e, as: i.as, txt: i.as || i.e.n || "?" }; }).filter(function (_, i) { return L.match(E, S0, S0.items[i]); }); if (F.items.length === L.shown && D.every(function (_, i) { var u = run(F, i); return u && !CHK.cmp(u, CHK.solve(q, [0].concat(q.v || [])[i]), { names: q.al }); })) cut = 0; }
    }
    return out(got, ex, cut);
  }

  function score(q, x, empty) {
    if (q.k === "sql") { var Q = itemsSql(q); return empty ? { L: Q, n: 0, got: Q.map(function () { return false; }), exact: false, r: null } : scoreSql(q, x, Q, CHK.task(q, x)); }
    var L = items(q), all = function (v) { return L.map(function () { return v; }); }, n = function (a) { return a.filter(Boolean).length; };
    if (empty) return { L: L, n: 0, got: all(false), exact: false, r: null };
    var r = CHK.task(q, x); if (r.ok) return { L: L, n: L.length, got: all(true), exact: true, r: r };
    var E = env(q, x), G = [x], got = all(false), seen = {}, cut = 0, S = norm(x, L.M, E.D[0]), ex;
    /* a felhasznált segédlekérdezések jó részletei is számítanak */
    (function go(g) { g.tables.forEach(function (t) { Object.keys(x.vw || {}).forEach(function (k) { if (low(k) === low(t.name) && !seen[k]) { seen[k] = 1; G.push(x.vw[k]); go(x.vw[k]); } }); }); })(x);
    G.forEach(function (g) { var s = norm(g, L.M, E.D[0]); E.fc = {}; L.forEach(function (it, i) { if (!got[i] && it.f(E, s, g)) got[i] = true; }); });
    var V = S.cols.filter(shown);
    ex = V.length === L.shown && V.filter(isAgg).length === L.nagg && L.match(E, S);
    if (n(got) === L.length) {   /* minden részlet jó: ha csak felesleges mező van benne, a tételek pontja megmarad */
      cut = 1;
      if (V.length > L.shown && V.length < 10) for (var k = 0; k < x.cols.length && cut; k++) for (var z = k; z < x.cols.length && cut; z++) { var g = clone(x); g.cols[k].show = g.cols[z].show = false; if (CHK.task(q, g).ok) cut = 0; }
    }
    return { L: L, n: n(got) - cut, got: got, exact: ex, cut: cut, r: r };
  }
  return { items: function (q) { return q.k === "sql" ? itemsSql(q) : items(q); }, score: score, sum: sum };
})();
if (typeof module !== "undefined") module.exports = PONT;
