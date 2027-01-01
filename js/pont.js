/* A középszintű érettségi lekérdezések tételes pontozása, a 2022–2026-os javítási-értékelési útmutatók mintájára.
 *
 * PONT.items(q) -> a mintamegoldásból levezetett tételek: [{t: leírás (HTML)}], tételenként 1 feladatpont
 * PONT.score(q, rács, üres-e) -> {n: pont, got: [logikai], exact: pontosan a kért mezők látszanak-e, cut: 1, ha minden tétel jó, de az egész mégsem, r: CHK-eredmény}
 *
 * Helyes eredménynél minden tétel jár, bárhogyan is készült. Hibásnál a megoldás egyes részeit (szűrés, rendezés, csoportosítás …)
 * külön-külön a mintába ültetjük, és megnézzük, ugyanazt adják-e: így egy jó részletért akkor is jár pont, ha egy másik rossz. */
if (typeof CHK === "undefined" && typeof require === "function") { var SQL = require("./engine/sql.js"), QBE = require("./engine/access.js"), DBS = require("./data/db.js"), CHK = require("./check.js"); }
var PONT = (function () {
  "use strict";
  var low = function (s) { return String(s || "").toLowerCase(); }, clone = QBE.clone;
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

  function score(q, x, empty) {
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
  return { items: items, score: score };
})();
if (typeof module !== "undefined") module.exports = PONT;
