/*
 * Az Access lekérdezéstervező-rácsának fordítója.
 *
 * Rács (g):  { tables: [{name, alias, x, y}], joins: [{a, af, b, bf, type}], cols: [{f, t, total, sort, show, crit: []}], top, distinct, totals }
 *   joins.type: 1 = csak az egyező sorok, 2 = az összes sor az a-ból, 3 = az összes sor a b-ből (mint az Access illesztési tulajdonságainál)
 *   cols.f: a mező neve, "*", vagy kifejezés ("Életkor: 2026-[szulev]"); cols.t: a tábla (kifejezésnél üres)
 *
 * QBE.build(g, db) -> { ast, ac: Access SQL, my: MariaDB SQL, notes: [magyarázatok], crit: a feltételek úgy, ahogy az Access átírja }
 * QBE.run(g, db)   -> ugyanez + res: az eredménytábla
 * QBE.parse(szöveg, db) -> rács a tananyagban használt rövid leírásból (docs/tananyag.md)
 */
if (typeof SQL === "undefined" && typeof require === "function") var SQL = require("./sql.js");
var QBE = (function () {
  "use strict";
  var TOTALS = [["group", "Group By"], ["sum", "Sum"], ["avg", "Avg"], ["min", "Min"], ["max", "Max"], ["count", "Count"], ["stdev", "StDev"], ["first", "First"], ["last", "Last"], ["expr", "Expression"], ["where", "Where"]];
  function low(s) { return String(s).toLowerCase(); }
  function err(en, hu, at) { var e = new SQL.SqlError(0, en, hu, -1); e.message = en; if (at) { e.col = at.col; e.row = at.row; e.part = at.part; } throw e; }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function lit(v, t) { return { k: "lit", v: v, t: t, sc: 0 }; }
  function fn(n, a) { return { k: "fn", n: n, args: a }; }
  function bin(op, a, b) { return { k: "bin", op: op, a: a, b: b }; }
  function and(a, b) { return a ? (b ? bin("AND", a, b) : a) : b; }
  function or(a, b) { return a ? (b ? bin("OR", a, b) : a) : b; }
  function walk(e, f) {   /* mélységi átalakítás: f(csomópont) az új csomópontot adja */
    if (!e || typeof e !== "object") return e;
    if (Array.isArray(e)) return e.map(function (x) { return walk(x, f); });
    var o = {}; Object.keys(e).forEach(function (k) { o[k] = walk(e[k], f); });
    return o.k ? f(o) : o;
  }

  /* ---------- kifejezések olvasása ---------- */
  /* a magyar Accessben a tizedesjel vessző, a felsorolás jele pontosvessző */
  function pre(s, sql, at) {
    return s.replace(/"(?:[^"]|"")*"|'(?:[^']|'')*'|\[[^\]]*\]|#[^#]*#|(\d),(\d)/g, function (m, a, b) { return a !== undefined ? a + "." + b : m[0] === "#" ? (sql && (HUD.test(usDate(m).slice(1, -1)) || /^#\d{4}-\d\d?-\d\d?\b[^#]*#$/.test(usDate(m))) ? usDate(m) : "#" + date(m, at).v + "#") : m; });
  }
  /* A tervezőrács a gép területi beállítása szerint olvassa a dátumot: magyar gépen „2027. 01. 01.”, az első két pont után szóközzel. Az SQL-nézet (és a segédlekérdezés) nem magyar alakú: #2027-01-01# vagy #1/1/2027#. */
  var HUD = /^\d{4}\. \d\d\. \d\d\.( \d{1,2}:\d\d(:\d\d)?)?$/, HUT = /^\d{1,2}:\d\d(:\d\d)?$/;
  function date(s, at) {
    var v = s.trim().replace(/^#\s*|\s*#$/g, "").trim(), g = /^(\d{4})\D+(\d{1,2})\D+(\d{1,2})(?!\d)/.exec(v), ok = g && g[1] + ". " + g[2].padStart(2, "0") + ". " + g[3].padStart(2, "0") + ".", d;
    if (HUT.test(v) && (d = SQL.normTime(v))) return { v: d, t: "time", d: "#" + d.replace(/^0(\d)/, "$1") + "#" };
    if (HUD.test(v)) { d = SQL.normDT(v); if (d) return { v: /00:00:00$/.test(d) && !/:/.test(v) ? d.slice(0, 10) : d, t: /:/.test(v) ? "datetime" : "date", d: "#" + v + "#" }; err("Érvénytelen dátum", "Ilyen nap nincs a naptárban: <code>" + esc1(v) + "</code>.", at); }
    err("Érvénytelen dátum", "Ez így nem jó: <code>" + esc1(s.trim()) + "</code>. Az Access a dátumot a <b>gép területi beállítása</b> szerint várja. Magyar gépen ez az alak: <code>#" + (ok && SQL.normDT(ok) ? ok : "2026. 05. 01.") + "#</code>, tehát az első két pont után <b>szóköz</b> áll, a hónap és a nap kétjegyű, és a végén is van pont. Az időpont alakja: <code>#18:30#</code>.", at);
  }
  /* #hónap/nap/év# (az SQL-nézet alakja); ha az első szám 12-nél nagyobb, akkor az a nap */
  function usDate(s) {
    return s.replace(/^#\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\b/, function (_, a, b, y) { var d = +a > 12; return "#" + y + "-" + (d ? b : a).padStart(2, "0") + "-" + (d ? a : b).padStart(2, "0"); });
  }
  function select(t) { var P = new SQL.Parser(pre(t, true), true), q = P.select(); if (P.t().k !== "eof") P.bad(); return q; }
  function expr(s, at) {
    try {
      var P = new SQL.Parser(pre(s, /\(\s*select\b/i.test(s), at), true), e = P.expr();
      if (P.t().k !== "eof") P.bad();
      return e;
    } catch (x) {
      if (!(x instanceof SQL.SqlError) || x.col != null || x.message === "Érvénytelen dátum") throw x;
      err("Szintaktikai hiba a kifejezésben", "Ezt a kifejezést nem tudom értelmezni: <code>" + esc1(s) + "</code>. " + accHint(s, x.hu), at);
    }
  }
  function esc1(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function accHint(s, hu) {
    if (/;/.test(s) === false && /\(.*,.*\)/.test(s)) return "A magyar Accessben a függvény paramétereit <b>pontosvessző</b> választja el.";
    return hu || "";
  }

  /* ---------- feltételcella ---------- */
  /* felbontás a legfelső szintű And / Or mentén (idézőjelen, zárójelen kívül; a Between … And … egyben marad) */
  function split(s, w) {
    var L = [], d = 0, a = 0, i = 0, btw = false, re = new RegExp("^" + w + "(?=[\\s(\"#\\[<>=]|$)", "i");
    while (i < s.length) {
      var c = s[i];
      if (c === '"' || c === "#" || c === "'") { var z = s.indexOf(c, i + 1); i = z < 0 ? s.length : z + 1; continue; }
      if (c === "[") { z = s.indexOf("]", i); i = z < 0 ? s.length : z + 1; continue; }
      if (c === "(") d++;
      if (c === ")") d--;
      if (!d && (i === 0 || /[\s)"#\]]/.test(s[i - 1]))) {
        var r = s.slice(i);
        if (/^between\s/i.test(r)) btw = true;
        if (re.test(r)) { if (low(w) === "and" && btw) btw = false; else { L.push(s.slice(a, i)); i += w.length; a = i; continue; } }
      }
      i++;
    }
    L.push(s.slice(a));
    return L;
  }
  function fixQ(s) { return s.replace(/[„”“]/g, '"').replace(/[‘’]/g, "'"); }
  /* a mezőhöz tartozó feltétel -> {e: AST, d: kiírás} */
  function crit(s, left, type, at) {
    s = fixQ(s.trim());
    if (/^=\s*</.test(s) || /^=\s*>/.test(s)) err("Érvénytelen operátor", "Fordítva írtad a relációs jelet: <code>&gt;=</code> és <code>&lt;=</code> a helyes.", at);
    var O = split(s, "Or");
    if (O.length > 1) return join(O, "OR", " Or ");
    var A = split(s, "And");
    if (A.length > 1) return join(A, "AND", " And ");
    return one(s);
    function join(L, op, w) {
      var e = null, d = [];
      L.forEach(function (x) {
        if (!x.trim()) err("Hiányzó operandus", "Az <code>" + w.trim() + "</code> mindkét oldalára kell egy feltétel, például <code>&gt;=10 And &lt;=20</code>.", at);
        var c = crit(x, left, type, at); e = e ? bin(op, e, c.e) : c.e; d.push(c.d);
      });
      return { e: e, d: d.join(w) };
    }
    function one(t) {
      var m;
      t = t.trim();
      if (/^not(?=[\s("])/i.test(t)) {
        t = t.slice(3).trim();
        if (/^null$/i.test(t)) return { e: { k: "isnull", a: left, not: true }, d: "Is Not Null" };
        var c = crit(t, left, type, at), e = c.e;
        if (/^(like|in|between|isnull)$/.test(e.k)) { e = Object.assign({}, e, { not: !e.not }); return { e: e, d: "Not " + c.d }; }
        if (e.k === "bin" && e.op === "=") return { e: Object.assign({}, e, { op: "<>" }), d: "<>" + c.d };
        return { e: { k: "un", op: "NOT", a: e }, d: "Not " + c.d };
      }
      if ((m = /^is\s+(not\s+)?null$/i.exec(t)) || /^null$/i.test(t)) { var ng = !!(m && m[1]); return { e: { k: "isnull", a: left, not: ng }, d: ng ? "Is Not Null" : "Is Null" }; }
      if (/^is\b/i.test(t)) err("Érvénytelen kifejezés", "Az <code>Is</code> után csak <code>Null</code> vagy <code>Not Null</code> állhat.", at);
      if ((m = /^like(?=[\s"'\[(])\s*([\s\S]*)$/i.exec(t))) {
        if (!m[1]) err("Hiányzó operandus", "A <code>Like</code> után egy minta kell, például <code>Like \"K*\"</code>.", at);
        var p = operand(m[1], "str"); return { e: { k: "like", a: left, b: p.e, not: false }, d: "Like " + p.d };
      }
      if ((m = /^between\s+([\s\S]*)$/i.exec(t))) {
        var B = split(m[1], "And");
        if (B.length !== 2 || !B[0].trim() || !B[1].trim()) err("Hibás Between", "A <code>Between</code> alakja: <code>Between alsó And felső</code>, például <code>Between 10 And 20</code>.", at);
        var lo = operand(B[0], type), hi = operand(B[1], type);
        return { e: { k: "between", a: left, lo: lo.e, hi: hi.e, not: false }, d: "Between " + lo.d + " And " + hi.d };
      }
      if ((m = /^in\s*\(([\s\S]*)\)$/i.exec(t))) {
        if (/^\s*select\b/i.test(m[1])) return { e: { k: "in", a: left, sub: sub(m[1]), not: false }, d: "In (" + m[1].trim() + ")" };
        var L = m[1].split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/);
        if (L.length === 1 && /,/.test(m[1])) L = m[1].split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
        L = L.map(function (x) { return operand(x, type); });
        return { e: { k: "in", a: left, list: L.map(function (x) { return x.e; }), not: false }, d: "In (" + L.map(function (x) { return x.d; }).join(";") + ")" };
      }
      if ((m = /^(<=|>=|<>|!=|<|>|=)\s*([\s\S]*)$/.exec(t))) {
        if (m[1] === "!=") err("Érvénytelen operátor", "A „nem egyenlő” jele az Accessben <code>&lt;&gt;</code>.", at);
        if (!m[2]) err("Hiányzó operandus", "A <code>" + esc1(m[1]) + "</code> jel után hiányzik az érték.", at);
        if (/^null$/i.test(m[2])) err("Érvénytelen Null-vizsgálat", "Az üres mezőt nem az <code>=</code> jellel, hanem az <code>Is Null</code> feltétellel lehet megkeresni.", at);
        if (/^(<|>|=)/.test(m[2])) err("Érvénytelen operátor", "Két relációs jel került egymás mellé.", at);
        var o = operand(m[2], type);
        if (/^[<>]=?$/.test(m[1]) && type === "bool") err("Adattípus-eltérés", "Az Igen/Nem mezőre <code>Igaz</code> vagy <code>Hamis</code> a feltétel.", at);
        if (/^(=|<>)$/.test(m[1]) && o.e.k === "lit" && o.e.t === "str" && /[*?]/.test(o.e.v)) err("Minta egyenlőségjellel", "Az <code>" + esc1(m[1]) + "</code> pontos egyezést keres, a <code>*</code> és a <code>?</code> csak a <code>Like</code> után helyettesítő karakter: <code>" + (m[1] === "=" ? "" : "Not ") + "Like " + esc1(o.d) + "</code>.", at);
        return { e: bin(m[1], left, o.e), d: (m[1] === "=" ? "" : m[1]) + o.d };
      }
      if (/^\(/.test(t) && closes(t)) { var ins = t.slice(1, -1).trim(); if (/^select\b/i.test(ins)) return { e: bin("=", left, { k: "sub", sel: sub(ins) }), d: "(" + ins + ")" }; var ci = crit(ins, left, type, at); return { e: Object.assign({}, ci.e, { par: 1 }), d: "(" + ci.d + ")" }; }
      if (/^\[[^\]]+\]\s*(<|>|=)/.test(t)) { return { e: expr(t, at), d: t }; }
      var x = operand(t, type);
      if (x.e.k === "lit" && x.e.t === "str" && /[*?]/.test(x.e.v)) return { e: { k: "like", a: left, b: x.e, not: false }, d: "Like " + x.d };
      return { e: bin("=", left, x.e), d: x.d };
    }
    function closes(t) { var d = 0; for (var i = 0; i < t.length; i++) { if (t[i] === "(") d++; if (t[i] === ")" && !--d) return i === t.length - 1; } return false; }
    function sub(t) {
      try { return select(t); }
      catch (x) { if (!(x instanceof SQL.SqlError)) throw x; err("Szintaktikai hiba a segédlekérdezésben", x.hu, at); }
    }
    /* érték a relációs jel után: szám, "szöveg", #dátum#, [mező], kifejezés vagy idézőjel nélküli szöveg */
    function operand(t, ty) {
      t = t.trim();
      var m, q;
      if ((m = /^"((?:[^"]|"")*)"$/.exec(t)) || (m = /^'((?:[^']|'')*)'$/.exec(t))) {
        q = m[1].replace(/""/g, '"');
        if (/^(int|dec|bool)$/.test(ty) && !/[*?]/.test(q)) err("Adattípus-eltérés a feltételkifejezésben", "Ez a mező " + (ty === "bool" ? "Igen/Nem" : "szám") + " típusú, a feltételt ezért idézőjel nélkül kell megadni.", at);
        if (/^(date|time|datetime)$/.test(ty) && !/[*?]/.test(q)) err("Adattípus-eltérés a feltételkifejezésben", "Ez a mező dátum/idő típusú. A dátumot nem idézőjel, hanem <code>#</code> jel zárja közre: <code>#2026. 05. 01.#</code>.", at);
        return { e: lit(q, "str"), d: '"' + m[1] + '"' };
      }
      if (/^["']/.test(t) && (t.match(/"/g) || []).length % 2) err("Érvénytelen karakterlánc", "A szöveget elkezdted, de nem zártad le idézőjellel.", at);
      if (/^\(\s*select\b/i.test(t) && closes(t)) return { e: { k: "sub", sel: sub(t.slice(1, -1)) }, d: t };
      if (/\(\s*select\b/i.test(t)) return { e: expr(t, at), d: t };   /* kifejezés, amelyben segédlekérdezés is van */
      if (/^-?\d+([.,]\d+)?$/.test(t) && ty !== "str" && !/^(date|time|datetime)$/.test(ty)) { var v = +t.replace(",", "."); return { e: { k: "lit", v: v, t: v % 1 ? "dec" : "int", sc: 0 }, d: String(v).replace(".", ",") }; }
      if (/^#[^#]*#$/.test(t) || !/^str$/.test(ty) && (/^\d{4}[-. \/]+\d{1,2}[-. \/]+\d{1,2}\.?( +\d{1,2}:\d\d(:\d\d)?)?$/.test(t) || HUT.test(t))) { var dd = date(t, at); return { e: lit(dd.v, dd.t), d: dd.d }; }
      if (/^(igaz|true|yes|igen|hamis|false|no|nem)$/i.test(t) && ty !== "str") { var b = /^(igaz|true|yes|igen)$/i.test(t); return { e: lit(b ? 1 : 0, "bool"), d: b ? "Igaz" : "Hamis" }; }
      if (/^[\p{L}_][\p{L}\d_]*\s*\(/u.test(t) || /\[/.test(t) || ty !== "str" && /^[\d\s.,+\-*\/()]+$/.test(t)) return { e: expr(t, at), d: t };
      if (/^(date|time|datetime)$/.test(ty) && !/[*?]/.test(t)) err("Érvénytelen dátum", "A(z) <code>" + esc1(t) + "</code> nem dátum vagy időpont. Így add meg: <code>#2026. 05. 01.#</code>, illetve <code>#18:30#</code>.", at);
      if (/^(int|dec|bool)$/.test(ty) && !/[*?]/.test(t)) err("Adattípus-eltérés a feltételkifejezésben", "Ez a mező " + (ty === "bool" ? "Igen/Nem típusú, a feltétel <code>Igaz</code> vagy <code>Hamis</code> lehet." : "szám típusú, ezért a(z) <code>" + esc1(t) + "</code> szöveggel nem hasonlítható össze. Ha egy másik mezőre gondolsz, tedd szögletes zárójelbe: <code>[" + esc1(t) + "]</code>."), at);
      return { e: lit(t, "str"), d: '"' + t.replace(/"/g, '""') + '"' };
    }
  }

  /* ---------- Access-függvények -> közös (MariaDB) alak ---------- */
  var UNIT = { yyyy: "YEAR", q: "QUARTER", m: "MONTH", ww: "WEEK", w: "DAY", d: "DAY", y: "DAY", h: "HOUR", n: "MINUTE", s: "SECOND" };
  var SAME = { LEFT: 1, RIGHT: 1, TRIM: 1, LTRIM: 1, RTRIM: 1, REPLACE: 1, INSTR: 1, ABS: 1, ROUND: 1, YEAR: 1, MONTH: 1, DAY: 1, HOUR: 1, MINUTE: 1, SECOND: 1, NOW: 1, COUNT: 1, SUM: 1, AVG: 1, MIN: 1, MAX: 1, FIRST: 1, LAST: 1 };
  var REN = { LEN: "CHAR_LENGTH", UCASE: "UPPER", LCASE: "LOWER", MID: "SUBSTRING", INT: "FLOOR", SQR: "SQRT", IIF: "IF", NZ: "IFNULL", DATE: "CURDATE", TIME: "CURTIME", STDEV: "STDDEV", TIMEVALUE: "TIME", DATEVALUE: "DATE" };
  var FNHU = { ÉV: "Year", HÓNAP: "Month", NAP: "Day", SZUM: "Sum", ÁTLAG: "Avg", DARAB: "Count", HA: "IIf", KEREKÍTÉS: "Round", MA: "Date", HOSSZ: "Len", CONCAT: "&", LENGTH: "Len", IF: "IIf", IFNULL: "Nz", CURDATE: "Date", SUBSTRING: "Mid", UPPER: "UCase", LOWER: "LCase", AVERAGE: "Avg" };
  function norm(ast, at) {
    return walk(ast, function (e) {
      if (e.k !== "fn") return e;
      var n = e.n, a = e.args, u;
      if (n === "NZ" && a.length === 1) return fn("IFNULL", [a[0], lit(0, "int")]);
      if (n === "ROUND" || SAME[n]) return e;
      if (REN[n]) return Object.assign({}, e, { n: REN[n] });
      if (/^DATE(DIFF|PART|ADD)$/.test(n)) {
        u = a[0] && a[0].k === "lit" && UNIT[low(a[0].v)];
        if (!u || a.length < (n === "DATEPART" ? 2 : 3)) err("Hibás paraméter", "A <code>" + { DATEDIFF: 'DateDiff("d";kezdet;vég)', DATEPART: 'DatePart("yyyy";dátum)', DATEADD: 'DateAdd("d";7;dátum)' }[n] + "</code> a helyes alak. Az egységek: <code>\"yyyy\"</code> év, <code>\"m\"</code> hónap, <code>\"d\"</code> nap, <code>\"h\"</code> óra, <code>\"n\"</code> perc.", at);
        if (n === "DATEPART") return fn(u, [a[1]]);
        if (n === "DATEADD") return { k: "dadd", a: a[2], n: a[1], unit: u, neg: false };
        if (u === "DAY") return fn("DATEDIFF", [a[2], a[1]]);
        if (u === "YEAR") return bin("-", fn("YEAR", [a[2]]), fn("YEAR", [a[1]]));
        if (u === "MONTH") return bin("+", bin("*", bin("-", fn("YEAR", [a[2]]), fn("YEAR", [a[1]])), lit(12, "int")), bin("-", fn("MONTH", [a[2]]), fn("MONTH", [a[1]])));
        return { k: "fn", n: "TIMESTAMPDIFF", unit: u, args: [a[1], a[2]] };
      }
      if (n === "WEEKDAY") return a.length === 2 && a[1].v === 2 ? bin("+", fn("WEEKDAY", [a[0]]), lit(1, "int")) : fn("DAYOFWEEK", [a[0]]);
      if (n === "ISNULL") return { k: "isnull", a: a[0], not: false };
      var tip = FNHU[(e.raw || n).toUpperCase()], s = SQL.similar(n, Object.keys(SAME).concat(Object.keys(REN), ["DATEDIFF", "DATEPART", "DATEADD", "WEEKDAY"]));
      err("Nem definiált függvény: „" + (e.raw || n) + "”", "Az Accessben nincs <code>" + esc1(e.raw || n) + "</code> függvény" + (tip ? ", helyette ezt használd: <code>" + tip + "</code>." : s ? ". Nem a(z) <code>" + s + "</code> függvényre gondoltál?" : "."), at);
    });
  }

  /* ---------- kiírás ---------- */
  var PREC = { OR: 1, XOR: 1, AND: 2, NOT: 3, "=": 4, "<>": 4, "<": 4, ">": 4, "<=": 4, ">=": 4, "&": 5, "+": 6, "-": 6, "*": 7, "/": 7, DIV: 7, "%": 7 };
  function prec(e) { return e.k === "bin" ? PREC[e.op] : e.k === "un" ? (e.op === "NOT" ? 3 : 8) : /^(like|between|in|isnull|regexp|istrue|quant)$/.test(e.k) ? 4 : e.k === "dadd" ? 6 : 9; }
  var ACF = { CHAR_LENGTH: "Len", UPPER: "UCase", LOWER: "LCase", SUBSTRING: "Mid" };
  function nm(n, my) { return my ? (/^[\p{L}_][\p{L}\d_]*$/u.test(n) && !SQL.KWS[n.toUpperCase()] ? n : "`" + n + "`") : /^[\p{L}_][\p{L}\d_]*$/u.test(n) && !/^(date|time|nev$^)$/i.test(n) ? n : "[" + n + "]"; }
  function pr(e, M) {
    var my = M.my, P = function (x, p) { var s = pr(x, M); return prec(x) < p ? "(" + s + ")" : s; };
    var cm = my ? ", " : ",";
    switch (e.k) {
      case "lit":
        if (e.v === null) return my ? "NULL" : "Null";
        if (e.t === "bool") return my ? (e.v ? "TRUE" : "FALSE") : e.v ? "True" : "False";
        if (typeof e.v === "number") return String(e.v);
        if (e.t === "str") return my ? "'" + e.v.replace(/\\/g, "\\\\").replace(/'/g, "''") + "'" : '"' + e.v.replace(/"/g, '""') + '"';
        if (my) return "'" + e.v + "'";
        var D = /^(\d+)-(\d+)-(\d+)(?: (.*))?$/.exec(e.v), T = D ? D[4] : e.v, ts = "";
        if (T) { var h = +T.slice(0, 2); ts = (h % 12 || 12) + T.slice(2) + (h < 12 ? " AM" : " PM"); }
        return "#" + (D ? +D[2] + "/" + +D[3] + "/" + D[1] + (ts ? " " + ts : "") : ts) + "#";
      case "col": return e.q && (!my || M.multi) ? nm(e.q, my) + "." + nm(e.n, my) : my ? nm(e.n, my) : "[" + e.n + "]";
      case "un": return e.op === "NOT" ? (my ? "NOT " : "Not ") + P(e.a, 4) : "-" + P(e.a, 8);
      case "bin":
        var p = PREC[e.op], op = my ? e.op : { AND: "AND", OR: "OR", DIV: "\\", "%": "Mod" }[e.op] || e.op;
        return P(e.a, p) + (/^[*\/]$/.test(op) && !my ? op : " " + op + " ") + P(e.b, /^[-\/]$|DIV|%/.test(e.op) ? p + 1 : p);
      case "isnull": return P(e.a, 5) + (my ? e.not ? " IS NOT NULL" : " IS NULL" : e.not ? " Is Not Null" : " Is Null");
      case "istrue": return P(e.a, 5) + " IS " + (e.not ? "NOT " : "") + (e.v ? "TRUE" : "FALSE");
      case "like":
        if (my && e.b.k === "lit") {
          var v = e.b.v;
          if (/#|\[/.test(v)) return P(e.a, 5) + (e.not ? " NOT" : "") + " REGEXP '^" + v.replace(/[.+^$(){}|\\]/g, "\\\\$&").replace(/\[!/g, "[^").replace(/\*/g, ".*").replace(/\?/g, ".").replace(/#/g, "[0-9]").replace(/'/g, "''") + "$'";
          return P(e.a, 5) + (e.not ? " NOT" : "") + " LIKE '" + v.replace(/([%_])/g, "\\$1").replace(/\*/g, "%").replace(/\?/g, "_").replace(/'/g, "''") + "'";
        }
        return P(e.a, 5) + (my ? (e.not ? " NOT" : "") + " LIKE " : (e.not ? " Not" : "") + " Like ") + P(e.b, 5);
      case "regexp": return P(e.a, 5) + (e.not ? " NOT" : "") + " REGEXP " + P(e.b, 5);
      case "between": return P(e.a, 5) + (e.not ? (my ? " NOT" : " Not") : "") + (my ? " BETWEEN " : " Between ") + P(e.lo, 5) + (my ? " AND " : " And ") + P(e.hi, 5);
      case "in": return P(e.a, 5) + (e.not ? (my ? " NOT" : " Not") : "") + (my ? " IN (" : " In (") + (e.list ? e.list.map(function (x) { return pr(x, M); }).join(cm) : sel(e.sub, M)) + ")";
      case "exists": return (my ? "EXISTS (" : "Exists (") + sel(e.sub, M) + ")";
      case "sub": return "(" + sel(e.sel, M) + ")";
      case "quant": return P(e.a, 5) + " " + e.op + " " + e.q + " (" + sel(e.sub, M) + ")";
      case "dadd": return P(e.a, 6) + (e.neg ? " - " : " + ") + "INTERVAL " + P(e.n, 7) + " " + e.unit;
      case "fn":
        if (e.star) return my ? "COUNT(*)" : "Count(*)";
        var n = my ? e.n : FNAME[e.n] || (e.raw && low(e.raw) !== e.raw ? e.raw : e.n[0] + low(e.n.slice(1)));
        return n + "(" + (e.unit ? e.unit + ", " : "") + (e.distinct ? "DISTINCT " : "") + e.args.map(function (x) { return pr(x, M); }).join(cm) + ")";
    }
    return "?";
  }
  var FNAME = { IIF: "IIf", UCASE: "UCase", LCASE: "LCase", DATEDIFF: "DateDiff", DATEPART: "DatePart", DATEADD: "DateAdd", INSTR: "InStr", STDEV: "StDev", ISNULL: "IsNull" };
  function from(n, M) {
    if (!n.j) return nm(n.tab, M.my) + (n.as && low(n.as) !== low(n.tab) ? " AS " + nm(n.as, M.my) : "");
    if (n.j === "comma") return from(n.l, M) + ", " + from(n.r, M);
    var l = from(n.l, M); if (!M.my && n.l.j) l = "(" + l + ")";
    return l + M.nl2 + (n.j === "inner" ? "INNER" : n.j.toUpperCase()) + " JOIN " + from(n.r, M) + " ON " + pr(n.on, M);
  }
  function multi(n) { return !!(n && n.j); }
  function sel(q, M0, top) {
    var M = Object.assign({}, M0, { multi: M0.multi || multi(q.from) || !top }), nl = top ? "\n" : " ";
    M.nl2 = top && M.my ? "\n  " : " ";
    var o = "SELECT " + (q.distinct ? "DISTINCT " : "") + (!M.my && q.limit ? "TOP " + q.limit.n + " " : "") + q.items.map(function (it) {
      if (it.star) return (it.q && M.multi ? nm(it.q, M.my) + "." : !M.my && it.q ? nm(it.q) + "." : "") + "*";
      return pr(it.e, M) + (it.as ? " AS " + nm(it.as, M.my) : "");
    }).join(", ") + (q.from ? nl + "FROM " + from(q.from, M) : "");
    if (q.where) o += nl + "WHERE " + pr(q.where, M);
    if (q.group && q.group.length) o += nl + "GROUP BY " + q.group.map(function (g) { return pr(g.e, M); }).join(", ");
    if (q.having) o += nl + "HAVING " + pr(q.having, M);
    if (q.order && q.order.length) o += nl + "ORDER BY " + q.order.map(function (g) { return pr(M.my && g.my ? g.my : g.e, M) + (g.d ? " DESC" : ""); }).join(", ");
    if (M.my && q.limit) o += nl + "LIMIT " + q.limit.n;
    return o;
  }

  /* ---------- típusok és a MariaDB-re jellemző alakok ---------- */
  function mk(srcs) {
    function find(e) {
      var hit = [];
      srcs.forEach(function (s) { if (!e.q || low(s.as) === low(e.q)) s.cols.forEach(function (c) { if (low(c.n) === low(e.n)) hit.push({ s: s, c: c }); }); });
      return hit;
    }
    function ty(e) {
      if (e.k === "lit") return e.t;
      if (e.k === "col") { var h = find(e); return h.length ? h[0].c.t : "str"; }
      if (e.k === "dadd") return ty(e.a);
      if (e.k === "un") return e.op === "NOT" ? "bool" : ty(e.a);
      if (e.k === "bin") {
        if (PREC[e.op] <= 4) return "bool";
        if (e.op === "&") return "str";
        var a = ty(e.a), b = ty(e.b), da = isD(a), db = isD(b);
        if (/^[-+]$/.test(e.op) && (da || db)) return da && db ? (a === "date" ? "int" : "dec") : da ? a : b;
        return e.op === "/" ? "dec" : a === "dec" || b === "dec" ? "dec" : "int";
      }
      if (e.k === "fn") {
        var n = e.n;
        if (/^(CURDATE|DATE)$/.test(n)) return "date";
        if (/^(CURTIME|TIME|TIMEDIFF)$/.test(n)) return "time";
        if (n === "NOW") return "datetime";
        if (/^(LEFT|RIGHT|SUBSTRING|UPPER|LOWER|TRIM|LTRIM|RTRIM|REPLACE|LEN)$/.test(n)) return "str";
        if (/^(MIN|MAX|SUM|FIRST|LAST|IFNULL|ABS|NZ)$/.test(n)) return e.args[0] ? ty(e.args[0]) : "int";
        if (n === "IF" || n === "IIF") return e.args[1] ? ty(e.args[1]) : "str";
        if (/^(AVG|ROUND|SQRT|STDDEV)$/.test(n)) return "dec";
        return "int";
      }
      if (/^(like|between|in|isnull|exists|regexp|quant)$/.test(e.k)) return "bool";
      return "dec";
    }
    return { find: find, ty: ty };
  }
  function isD(t) { return t === "date" || t === "time" || t === "datetime"; }
  function toMy(ast, S, notes) {
    return walk(ast, function (e) {
      if (e.k === "bin" && e.op === "&") { var L = []; (function f(x) { if (x.k === "bin" && x.op === "&") { f(x.a); f(x.b); } else if (x.k === "fn" && x.n === "CONCAT") L.push.apply(L, x.args); else L.push(x); })(e); return fn("CONCAT", L); }
      if (e.k === "bin" && /^[-+]$/.test(e.op)) {
        var a = S.ty(e.a), b = S.ty(e.b);
        if (isD(a) && isD(b) && e.op === "-") {
          if (a === "date" && b === "date") { notes.datum = "Az Access két dátum különbségét napokban adja meg. A MariaDB-ben erre a <code>DATEDIFF()</code> függvény való."; return fn("DATEDIFF", [e.a, e.b]); }
          notes.ido = "Az Access az időt a nap törtrészeként tárolja (12:00 = 0,5), ezért a különbség is nap mértékegységű. A MariaDB-ben a <code>TIME_TO_SEC()</code> másodpercre vált.";
          return bin("/", bin("-", fn("TIME_TO_SEC", [e.a]), fn("TIME_TO_SEC", [e.b])), lit(86400, "int"));
        }
        if (isD(a) !== isD(b) && /date/.test(isD(a) ? a : b)) { notes.dplus = "A dátumhoz a MariaDB-ben az <code>INTERVAL … DAY</code> alakkal lehet napokat adni."; return { k: "dadd", a: isD(a) ? e.a : e.b, n: isD(a) ? e.b : e.a, unit: "DAY", neg: e.op === "-" }; }
      }
      if (e.k === "fn" && (e.n === "FIRST" || e.n === "LAST")) { notes.first = "A <code>First</code> és a <code>Last</code> csak az Accessben létezik, a MariaDB-ben a <code>MIN()</code> / <code>MAX()</code> áll a legközelebb hozzájuk."; return fn(e.n === "FIRST" ? "MIN" : "MAX", e.args); }
      return e;
    });
  }

  /* ---------- a rács lefordítása ---------- */
  function source(db, name) {
    var t = db.tables.get(low(name));
    if (t) return { cols: t.cols, table: t };
    var v = db.views.get(low(name));
    if (v) return { cols: SQL.plan(v, db, null).cols, view: true };
    err("Nincs ilyen tábla: " + name, "A(z) <code>" + esc1(name) + "</code> tábla vagy lekérdezés nincs az adatbázisban.");
  }
  function build(g, db) {
    if (!g.tables.length) err("Nincs forrás", "Előbb adj hozzá legalább egy táblát a <b>＋ Tábla</b> gombbal.");
    var srcs = g.tables.map(function (t) { var s = source(db, t.name); return { as: t.alias || t.name, name: t.name, cols: s.cols }; }), S = mk(srcs), notes = {}, disp = [];
    var one = srcs.length === 1, alias = {}, C = [], kif = 0;
    /* oszlopok */
    g.cols.forEach(function (c, i) {
      var f = (c.f || "").trim(), at = { col: i, part: "f" };
      disp[i] = [];
      if (!f) { if ((c.crit || []).some(function (x) { return x && x.trim(); }) || c.sort) err("Hiányzó mező", "A(z) " + (i + 1) + ". oszlopban van feltétel vagy rendezés, de nem választottál mezőt.", at); return; }
      if (f === "*" || /^[^:\[(]+\.\*$/.test(f)) { C.push({ star: true, q: f === "*" ? c.t || srcs[0].as : f.slice(0, -2), c: c, i: i }); return; }
      var m = /^\s*([^:\[\]"#]+):\s*([\s\S]+)$/.exec(f), as = m ? m[1].trim() : null, x = m ? m[2].trim() : f, e;
      if (!m && c.t) { e = { k: "col", q: c.t, n: f.replace(/^\[|\]$/g, "") }; if (!S.find(e).length) err("Nincs ilyen mező", "A(z) <code>" + esc1(c.t) + "</code> táblában nincs <code>" + esc1(f) + "</code> mező.", at); }
      else if (c.t && /^[\p{L}\d_]+$/u.test(x) && S.find({ q: c.t, n: x }).length) e = { k: "col", q: c.t, n: x };
      else { if (/^\d+[.,]?\d*$/.test(x) === false && !m && /^[\p{L}\d_]+$/u.test(x)) e = { k: "col", q: null, n: x }; else e = expr(x.replace(/^=/, ""), at); }
      if (as && /[.!\[\]]/.test(as)) err("Érvénytelen név", "Az oszlop nevében nem lehet pont, felkiáltójel és szögletes zárójel.", at);
      C.push({ e: e, as: as, c: c, i: i, calc: e.k !== "col", at: at });
    });
    if (!C.length) err("Nincs kimeneti mező", "Húzz (vagy válassz) legalább egy mezőt a rácsba.");
    C.forEach(function (x) { if (x.as && x.e) alias[low(x.as)] = x; });
    /* mezőhivatkozások: minősítés, a rács számított mezőinek behelyettesítése */
    function res(e, self, at, depth) {
      return walk(e, function (n) {
        if (n.k !== "col") return n;
        var h = S.find(n);
        if (!h.length && !n.q && alias[low(n.n)] && alias[low(n.n)] !== self) {
          if (depth > 8) err("Körkörös hivatkozás", "Két számított mező egymásra hivatkozik.", at);
          return Object.assign({}, res(alias[low(n.n)].e, self, at, (depth || 0) + 1), { par: 1 });
        }
        if (!h.length) { var all = []; srcs.forEach(function (s) { s.cols.forEach(function (c) { all.push(c.n); }); }); var w = SQL.similar(n.n, all); err("Adja meg a paraméter értékét: " + n.n, "Nincs <code>" + esc1(n.n) + "</code> nevű mező a hozzáadott táblákban. Az Access ilyenkor paraméternek hiszi, és egy ablakban rákérdez az értékére." + (w ? " Nem a(z) <code>" + w + "</code> mezőre gondoltál?" : " Ellenőrizd a nevét, vagy ha szövegnek szántad, tedd idézőjelbe!"), at); }
        if (h.length > 1) err("A megadott „" + n.n + "” mező több táblára is utalhat", "Több táblában is van <code>" + esc1(n.n) + "</code> nevű mező, ezért a tábla nevét is ki kell írni: <code>[" + h[0].s.as + "].[" + n.n + "]</code>.", at);
        return { k: "col", q: h[0].s.as, n: h[0].c.n };
      });
    }
    /* az allekérdezések belsejét nem minősítjük, a külső hivatkozásokat a motor oldja fel */
    function resX(e, self, at) {
      var hold = [], x = walkSub(clone(e), hold);
      return putSub(res(x, self, at, 0), hold, at);
    }
    function walkSub(e, hold) {
      if (!e || typeof e !== "object") return e;
      if (Array.isArray(e)) return e.map(function (x) { return walkSub(x, hold); });
      Object.keys(e).forEach(function (k) { if (e[k] && typeof e[k] === "object" && e[k].k === "select") { hold.push(e[k]); e[k] = { hold: hold.length - 1 }; } else e[k] = walkSub(e[k], hold); });
      return e;
    }
    function putSub(e, hold) {
      if (!e || typeof e !== "object") return e;
      if (Array.isArray(e)) return e.map(function (x) { return putSub(x, hold); });
      Object.keys(e).forEach(function (k) { if (e[k] && e[k].hold != null) e[k] = hold[e[k].hold]; else e[k] = putSub(e[k], hold); });
      return e;
    }
    var tot = !!g.totals, items = [], group = [], order = [], whereR = [], havR = [], AGN = { sum: "SUM", avg: "AVG", min: "MIN", max: "MAX", count: "COUNT", stdev: "STDEV", first: "FIRST", last: "LAST" };
    C.forEach(function (x) {
      var c = x.c, i = x.i;
      if (x.star) {
        if (tot) err("Összesítésben nem használható a *", "Az Összesítés sor bekapcsolásakor egyenként kell megadnod a mezőket, a <code>*</code> nem választható.", { col: i, part: "f" });
        if (!srcs.some(function (s) { return low(s.as) === low(x.q); })) err("Nincs ilyen tábla", "A(z) <code>" + esc1(x.q) + "</code> tábla nincs a lekérdezésben.", { col: i, part: "f" });
        if (c.show !== false) items.push({ star: true, q: x.q });
        if ((c.crit || []).some(function (z) { return z && z.trim(); }) || c.sort) err("A * oszlophoz nem adható feltétel", "Ha feltételt vagy rendezést szeretnél, vedd fel a mezőt külön oszlopba is, és vedd ki nála a <b>Megjelenítés</b> pipáját.", { col: i, part: "f" });
        return;
      }
      var e = resX(x.e, x, x.at), k = tot ? c.total || "group" : null, base = e;
      if (tot) {
        if (AGN[k]) {
          if (/^(SUM|AVG)$/.test(AGN[k]) && S.ty(norm(e, x.at)) === "str") err("Adattípus-eltérés a feltételkifejezésben", "Szöveget nem lehet " + (k === "sum" ? "összegezni" : "átlagolni") + ". A darabszámhoz a <b>Count</b> való.", { col: i, part: "total" });
          e = fn(AGN[k], [e]);
        } else if (k === "expr" && !agg(e)) err("Hiányzó összesítő függvény", "Az <b>Expression</b> választásakor a kifejezésnek összesítő függvényt kell tartalmaznia, például <code>Arány: Sum([db])/Count([id])</code>.", { col: i, part: "total" });
        else if (k === "group") { if (agg(e)) { k = "expr"; } else group.push({ e: e }); }
      } else if (agg(e)) err("A lekérdezés nem tartalmazza a kifejezést az összesítő függvény részeként", "Az összesítő függvényhez kapcsold be az <b>Összesítés</b> (Σ) sort!", x.at);
      var as = x.as;
      if (!as && x.calc) as = "Kif" + ++kif;
      if (!as && AGN[k]) as = { sum: "SumOf", avg: "AvgOf", min: "MinOf", max: "MaxOf", count: "CountOf", stdev: "StDevOf", first: "FirstOf", last: "LastOf" }[k] + x.e.n;
      if (c.show !== false && k !== "where") items.push({ e: e, as: as });
      if (c.sort) { if (k === "where") err("Where oszlop rendezése", "A <b>Where</b> oszlop csak szűrésre való, a rendezéshez vedd fel a mezőt még egyszer.", { col: i, part: "sort" }); order.push({ e: e, d: c.sort === "desc", my: as && c.show !== false ? { k: "col", q: null, n: as } : null }); }
      (c.crit || []).forEach(function (s, r) {
        if (!s || !s.trim()) return;
        var at = { col: i, part: "crit", row: r }, ty = S.ty(norm(e, at)), z = crit(s, { k: "me" }, ty, at);
        disp[i][r] = z.d;
        var ce = resX(z.e, null, at);
        ce = walk(ce, function (n) { return n.k === "me" ? e : n; });
        if (tot && k !== "where" && k !== "group") (havR[r] = havR[r] || []).push(ce);
        else if (tot && k === "group") (whereR[r] = whereR[r] || []).push({ g: ce });
        else (whereR[r] = whereR[r] || []).push(ce);
      });
      function agg(q) { var f = false; walk(q, function (n) { if (n.k === "fn" && SQL.AGG[n.n] || n.k === "fn" && n.n === "STDEV") f = true; return n; }); return f; }
    });
    if (!items.length) err("Nincs kimeneti mező", "Legalább egy mezőnél legyen bejelölve a <b>Megjelenítés</b>.");
    /* feltételsorok: egy soron belül ÉS, a sorok között VAGY */
    var nr = Math.max(whereR.length, havR.length), W = null, H = null, acW = null, acH = null, mixed = havR.length && nr > 1, all = function (L) { return L.reduce(function (a, b) { return and(a, b); }, null); };
    for (var r = 0; r < nr; r++) {
      var wr = whereR[r] || [], hr = havR[r] || [], pw = wr.filter(function (z) { return !z.g; }), gw = wr.filter(function (z) { return z.g; }).map(function (z) { return z.g; });
      if (!wr.length && !hr.length) continue;
      acW = or(acW, all(pw)); acH = or(acH, all(gw.concat(hr)));
      if (mixed) { W = or(W, all(pw)); H = or(H, all(gw.concat(hr))); } else { W = or(W, all(pw.concat(gw))); H = all(hr); }
    }
    if (mixed && whereR.some(function (z) { return z && z.some(function (y) { return !y.g; }); }) && nr > 1 && havR.length) notes.mix = "A <b>Where</b> oszlop feltételei és a csoportokra vonatkozó feltételek külön értékelődnek ki, a <code>vagy</code> sorok nem keverik össze őket.";
    /* FROM: a kapcsolatok mentén */
    var done = [], F = null, J = g.joins || [];
    J.forEach(function (j) { [[j.a, j.af], [j.b, j.bf]].forEach(function (x) { if (!S.find({ q: x[0], n: x[1] }).length) err("Hibás kapcsolat", "A kapcsolat egy nem létező mezőre mutat: " + esc1(x[0] + "." + x[1])); }); });
    while (done.length < srcs.length) {
      var st = srcs.filter(function (s) { return done.indexOf(s) < 0; })[0], comp = [st], T = ref(st);
      for (var ch = true; ch;) {
        ch = false;
        for (var si = 0; si < srcs.length && !ch; si++) {
          var s = srcs[si]; if (comp.indexOf(s) >= 0 || done.indexOf(s) >= 0) continue;
          var L = J.filter(function (j) { return low(j.a) === low(s.as) && inC(j.b) || low(j.b) === low(s.as) && inC(j.a); });
          if (!L.length) continue;
          var ty = "inner", on = null;
          L.forEach(function (j) {
            var isB = low(j.b) === low(s.as), k = +j.type || 1;
            var ta = S.ty({ k: "col", q: j.a, n: j.af }), tb = S.ty({ k: "col", q: j.b, n: j.bf });
            if ((ta === "str") !== (tb === "str") || isD(ta) !== isD(tb)) err("Eltérő adattípusok az illesztésben", "A(z) <code>" + esc1(j.a + "." + j.af) + "</code> és a(z) <code>" + esc1(j.b + "." + j.bf) + "</code> mező típusa különböző, így nem köthetők össze.");
            if (k === 2) ty = isB ? "left" : "right"; if (k === 3) ty = isB ? "right" : "left";
            on = and(on, bin("=", { k: "col", q: isB ? j.a : j.b, n: isB ? j.af : j.bf }, { k: "col", q: s.as, n: isB ? j.bf : j.af }));
          });
          T = { j: ty, l: T, r: ref(s), on: on }; comp.push(s); ch = true;
        }
      }
      F = F ? { j: "comma", l: F, r: T } : T; done = done.concat(comp);
    }
    function inC(a) { return comp.some(function (s) { return low(s.as) === low(a); }); }
    function ref(s) { return { tab: s.name, as: s.as }; }
    if (F.j === "comma") notes.desc = "⚠️ Van olyan tábla, amely nincs összekapcsolva a többivel, ezért az Access minden sorát minden sorral párosítja (Descartes-szorzat). Hiányzik egy kapcsolat?";
    var q = { k: "select", distinct: !!g.distinct, items: items, from: F, where: acW, group: group.length ? group : null, having: acH, order: order, limit: g.top ? { off: 0, n: +g.top, ties: true } : null };
    var ac = sel(q, { my: false, multi: true }, true) + ";";
    if (g.top) { if (!order.length) notes.top = "A <b>Csúcsérték</b> rendezés nélkül csak „néhány” sort ad vissza. Állíts be rendezést is!"; else notes.top = "Holtverseny esetén az Access csúcsértéke az összes egyforma sort megmutatja, a <code>LIMIT</code> viszont pontosan " + g.top + " sort ad."; }
    var ex = norm(Object.assign({}, q, { where: W, having: H }));
    var my = toMy(ex, S, notes);
    walk(ex, function (n) { if (n.k === "fn" && n.n === "ROUND") notes.round = "Az Access <code>Round()</code> függvénye a pontosan félúton lévő számot a páros szomszédhoz kerekíti (2,5 → 2), a MariaDB felfelé (2,5 → 3)."; return n; });
    return { ast: ex, my: sel(my, { my: true, multi: !one }, true) + ";", ac: ac, notes: Object.keys(notes).map(function (k) { return notes[k]; }), crit: disp, ordered: order.length > 0 };
  }
  function run(g, db, now) {
    var b = build(g, db);
    try { b.res = SQL.open(db, { access: true, now: now }).exec(clone(b.ast)); }
    catch (e) {
      if (e instanceof SQL.SqlError && e.code === 1104) e.message = "Túl sok sor keletkezne";
      throw e;
    }
    return b;
  }

  /* ---------- kapcsolatok az adatbázis idegen kulcsaiból (mint amikor az Access a Kapcsolatok ablak alapján összeköti a táblákat) ---------- */
  function autoJoins(g, db, only) {
    var L = [];
    g.tables.forEach(function (t) {
      var T = db.tables.get(low(t.name)); if (!T) return;
      T.fks.forEach(function (f, fi) {
        if (low(f.rt) === low(t.name)) {   /* önmagára mutató kapcsolat: a táblapéldányok között */
          var k = g.tables.filter(function (x) { return low(x.name) === low(t.name); });
          if (k.length > 1 && k[0] === t) add(k[1].alias, f.rc[0], k[0].alias, f.c[0]);
          return;
        }
        var R = g.tables.filter(function (x) { return low(x.name) === low(f.rt); });
        var same = T.fks.filter(function (x) { return low(x.rt) === low(f.rt); }), r = R[same.indexOf(f)];
        if (r) add(r.alias, f.rc[0], t.alias, f.c[0]);
      });
    });
    function add(a, af, b, bf) { if (!only || a === only || b === only) L.push({ a: a, af: af, b: b, bf: bf, type: 1 }); }
    return L;
  }
  function addTable(g, name, x, y) {
    var n = g.tables.filter(function (t) { return low(t.name) === low(name); }).length, a = n ? name + "_" + n : name;
    while (g.tables.some(function (t) { return low(t.alias) === low(a); })) a = name + "_" + ++n;
    var t = { name: name, alias: a, x: x, y: y }; g.tables.push(t); return t;
  }
  function empty() { return { tables: [], joins: [], cols: [], top: 0, distinct: false, totals: false }; }

  /* rövid leírás -> rács:
       T diak, kolcsonzes          táblák (a kapcsolatok az idegen kulcsokból jönnek; „T! …”: automatikus kapcsolat nélkül)
       J csapat.id = merkozes.hazaiid     kapcsolat (= egyező sorok, => minden sor a bal oldali táblából, <= minden sor a jobb oldaliból)
       TOP 5 / EGYEDI
       nev @asc | feltétel | vagy  oszlop; kapcsolók: asc, desc, hid, group, sum, avg, min, max, count, expr, where */
  function parse(txt, db) {
    var g = empty();
    txt.trim().split("\n").forEach(function (l) {
      l = l.trim(); if (!l) return;
      var m;
      if ((m = /^T(!?) (.*)$/.exec(l))) { m[2].split(",").forEach(function (n) { addTable(g, n.trim(), 0, 0); }); if (!m[1] && db) g.joins = autoJoins(g, db); return; }
      if ((m = /^J ([^.]+)\.(\S+) (=>|<=|=) ([^.]+)\.(\S+)$/.exec(l))) {
        var j = { a: m[1], af: m[2], b: m[4], bf: m[5], type: m[3] === "=" ? 1 : m[3] === "=>" ? 2 : 3 };
        g.joins = g.joins.filter(function (x) { return !(low(x.a) === low(j.a) && low(x.b) === low(j.b) && low(x.af) === low(j.af) && low(x.bf) === low(j.bf) || low(x.a) === low(j.b) && low(x.b) === low(j.a) && low(x.af) === low(j.bf) && low(x.bf) === low(j.af)); });
        g.joins.push(j); return;
      }
      if ((m = /^TOP (\d+)$/.exec(l))) { g.top = +m[1]; return; }
      if (l === "EGYEDI") { g.distinct = true; return; }
      var P = l.split("|"), h = /^(.*?)(?:\s+@([a-z,]+))?\s*$/.exec(P[0]), o = (h[2] || "").split(","), c = { f: h[1].trim(), t: "", total: "", sort: "", show: true, crit: P.slice(1).map(function (x) { return x.trim(); }) };
      o.forEach(function (x) { if (x === "asc" || x === "desc") c.sort = x; else if (x === "hid") c.show = false; else if (x) { c.total = x; g.totals = true; if (x === "where") c.show = false; } });
      if ((m = /^([\p{L}\d_]+)\.([\p{L}\d_]+|\*)$/u.exec(c.f))) { c.t = m[1]; c.f = m[2]; }
      else if (/^[\p{L}\d_]+$/u.test(c.f) && db) { var t = g.tables.filter(function (x) { return source(db, x.name).cols.some(function (k) { return low(k.n) === low(c.f); }); }); if (t.length !== 1) throw new Error("A rácsban a(z) " + c.f + " mező táblája nem egyértelmű (" + t.length + ")"); c.t = t[0].alias; }
      else if (c.f === "*") c.t = g.tables[0].alias;
      g.cols.push(c);
    });
    if (g.totals) g.cols.forEach(function (c) { if (!c.total) c.total = "group"; });
    return g;
  }
  return { build: build, run: run, parse: parse, autoJoins: autoJoins, addTable: addTable, empty: empty, source: source, TOTALS: TOTALS, select: select, printMy: function (q) { return sel(q, { my: true }, true) + ";"; }, clone: clone };
})();
if (typeof module !== "undefined") module.exports = QBE;
