/*
 * SQL-motor a böngészőben: a MariaDB (XAMPP) nyelvjárásának az a része, amelyre a középiskolában szükség van.
 *
 * Miért saját motor? Nincs letöltendő WASM-csomag (offline és file:// alatt is megy), a hibaüzenetek a MariaDB valódi
 * üzenetei (#1054 …), mellettük magyar magyarázattal, és az összehasonlítás a magyar rendezés (utf8_hungarian_ci) szerinti:
 * a kis- és nagybetű, illetve az a–á, o–ó, ö–ő nem különbözik, az o–ö igen. A tests/mariadb.js a tananyag összes
 * lekérdezését valódi MariaDB-n is lefuttatja, és összeveti az eredményekkel.
 *
 * Használat:  var s = SQL.open(adatbázis);  s.run("SELECT …") -> eredmények tömbje  [{cols, rows, …} vagy {ok, n}]
 * Az értékek sima JS-értékek (szám, szöveg, null), a dátum "ÉÉÉÉ-HH-NN", az idő "ÓÓ:PP:MM" alakú szöveg; a típust a cols[i].t adja.
 */
var SQL = (function () {
  "use strict";

  /* ---------- hibák ---------- */
  function SqlError(code, en, hu, pos) { this.code = code; this.en = en; this.hu = hu; this.pos = pos == null ? -1 : pos; this.message = "#" + code + " - " + en; }
  SqlError.prototype = Object.create(Error.prototype);
  SqlError.prototype.name = "SqlError";
  function fail(code, en, hu, pos) { throw new SqlError(code, en, hu, pos); }

  /* ---------- magyar rendezés ---------- */
  var ACC = { "á": "a", "é": "e", "í": "i", "ó": "o", "ú": "u", "ő": "ö", "ű": "ü", "ä": "a" };
  var keyCache = new Map();
  function foldCh(c) { return ACC[c] || c; }
  /* összehasonlító kulcs: kisbetűsít, az ékezetes párokat összevonja, az ö az o után, az ü az u után jön */
  function sortKey(s) {
    var k = keyCache.get(s);
    if (k !== undefined) return k;
    k = "";
    var l = s.toLowerCase().replace(/ +$/, "");
    for (var i = 0; i < l.length; i++) {
      var c = foldCh(l[i]);
      if (c >= "a" && c <= "z") k += String.fromCharCode(1000 + c.charCodeAt(0) * 2);
      else if (c === "ö") k += String.fromCharCode(1001 + 111 * 2);
      else if (c === "ü") k += String.fromCharCode(1001 + 117 * 2);
      else { var n = c.charCodeAt(0); k += String.fromCharCode(n < 800 ? n : n + 1400); }
    }
    if (keyCache.size > 20000) keyCache.clear();
    keyCache.set(s, k);
    return k;
  }
  var huColl = typeof Intl !== "undefined" ? new Intl.Collator("hu", { sensitivity: "accent" }) : null;
  var MODE = { access: false, now: null };   /* az aktuális futás beállításai */
  function strEq(a, b) { return MODE.access ? a.toLowerCase() === b.toLowerCase() : sortKey(a) === sortKey(b); }
  function strCmp(a, b) {
    if (MODE.access && huColl) return huColl.compare(a, b);
    var x = sortKey(a), y = sortKey(b);
    return x < y ? -1 : x > y ? 1 : 0;
  }
  function groupKey(v) { return v === null ? "\u0000N" : typeof v === "number" ? "n" + v : "s" + (MODE.access ? v.toLowerCase() : sortKey(v)); }

  /* ---------- dátum, idő ---------- */
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function dim(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function normDate(s) {
    var m = /^\s*(\d{4})[-.\/ ]+(\d{1,2})[-.\/ ]+(\d{1,2})\.?(?:[ T].*)?$/.exec(s) || /^(\d{4})(\d\d)(\d\d)$/.exec(s);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    return mo < 1 || mo > 12 || d < 1 || d > dim(y, mo) ? null : m[1] + "-" + p2(mo) + "-" + p2(d);
  }
  function normTime(s) {
    var m = /^\s*(-?)(\d{1,3}):(\d{1,2})(?::(\d{1,2})(?:\.\d+)?)?\s*$/.exec(s);
    return !m || +m[3] > 59 || +(m[4] || 0) > 59 ? null : m[1] + p2(+m[2]) + ":" + p2(+m[3]) + ":" + p2(+(m[4] || 0));
  }
  function normDT(s) {
    var d = normDate(s);
    if (!d) return null;
    var m = /[ T](\d{1,2}:.*)$/.exec(s), t = m ? normTime(m[1]) : "00:00:00";
    return t ? d + " " + t : null;
  }
  function days(s) { return Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5); }
  function fromDays(n) { return new Date(n * 864e5).toISOString().slice(0, 10); }
  function secs(t) { var m = /^(-?)(\d+):(\d+):(\d+)/.exec(t); return m ? (m[1] ? -1 : 1) * (+m[2] * 3600 + +m[3] * 60 + +m[4]) : null; }
  function fromSecs(n) { var a = Math.abs(Math.round(n)); return (n < 0 ? "-" : "") + p2(Math.floor(a / 3600)) + ":" + p2(Math.floor(a / 60) % 60) + ":" + p2(a % 60); }
  function isDT(t) { return t === "date" || t === "time" || t === "datetime"; }
  function toDate(v) { return v === null ? null : normDate(String(v)); }
  function toSecs(v) {   /* idő vagy dátum-idő -> másodperc (dátum-időnél a nap is) */
    if (v === null) return null;
    v = String(v);
    var d = normDT(v);
    if (d) return days(d) * 86400 + secs(d.slice(11));
    var t = normTime(v);
    return t ? secs(t) : null;
  }
  function timePart(v) { if (v === null) return null; v = String(v); var d = /[ T](\d.*)$/.exec(v); return normTime(d ? d[1] : normDate(v) ? "00:00:00" : v); }
  function nowDate() { var d = MODE.now ? new Date(MODE.now) : new Date(); return d; }
  function curdate() { var d = nowDate(); return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }
  function curtime() { var d = nowDate(); return p2(d.getHours()) + ":" + p2(d.getMinutes()) + ":" + p2(d.getSeconds()); }
  function addInterval(v, n, unit) {
    if (v === null || n === null) return null;
    v = String(v); unit = unit.toUpperCase();
    var tm = !normDate(v) ? normTime(v) : null;
    if (tm) { var f0 = { HOUR: 3600, MINUTE: 60, SECOND: 1 }[unit]; return f0 ? fromSecs(secs(tm) + n * f0) : null; }
    var hasT = /[ T]\d/.test(v), d = normDate(v), t = hasT ? normDT(v).slice(11) : "00:00:00";
    if (!d) return null;
    if (/^(YEAR|MONTH|QUARTER)$/.test(unit)) {
      var y = +d.slice(0, 4), m = +d.slice(5, 7) - 1 + Math.round(n) * { YEAR: 12, QUARTER: 3, MONTH: 1 }[unit];
      y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
      d = y + "-" + p2(m + 1) + "-" + p2(Math.min(+d.slice(8), dim(y, m + 1)));
      return hasT ? d + " " + t : d;
    }
    var f = { WEEK: 604800, DAY: 86400, HOUR: 3600, MINUTE: 60, SECOND: 1 }[unit];
    if (!f) return null;
    var s = days(d) * 86400 + secs(t) + n * f, dd = fromDays(Math.floor(s / 86400));
    return hasT || f < 86400 ? dd + " " + fromSecs(((s % 86400) + 86400) % 86400) : dd;
  }

  /* ---------- számok ---------- */
  function num(v, t) {
    if (v === null || typeof v === "number") return v;
    if (isDT(t)) return +v.replace(/[-: ]/g, "");
    var m = /^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/.exec(v);
    return m ? parseFloat(m[0]) : 0;
  }
  function round(x, n) {
    if (x === null || n === null) return null;
    n = Math.round(n || 0);
    var p = Math.pow(10, n), a = Math.abs(x) * p, r = Math.round(a + 1e-9 * Math.max(1, a) * 1e-2 + 1e-9);
    if (MODE.access) { var fl = Math.floor(a + 1e-9); if (Math.abs(a - fl - 0.5) < 1e-9) r = fl % 2 ? fl + 1 : fl; }   /* az Access a párosra kerekít */
    r = r / p * (x < 0 ? -1 : 1);
    return clean(r);
  }
  function clean(x) { return x === 0 ? 0 : Number.isInteger(x) ? x : parseFloat(x.toPrecision(14)); }

  /* ---------- lexer ---------- */
  var KW = ("SELECT DISTINCT ALL FROM WHERE GROUP BY HAVING ORDER ASC DESC LIMIT OFFSET JOIN INNER LEFT RIGHT CROSS OUTER NATURAL ON USING AS AND OR NOT XOR IN IS NULL " +
    "LIKE REGEXP BETWEEN EXISTS ANY SOME CASE WHEN THEN ELSE END UNION INTERVAL TRUE FALSE DIV MOD INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE " +
    "DATABASE DROP ALTER ADD PRIMARY KEY FOREIGN REFERENCES UNIQUE DEFAULT INDEX CHECK CONSTRAINT IF SHOW USE DESCRIBE CASCADE LOAD CHANGE").split(" ");
  var KWS = {}; KW.forEach(function (k) { KWS[k] = 1; });
  /* ezek a szavak név helyett is állhatnak (nem fenntartott szavak a MariaDB-ben) */
  ["OFFSET", "SOME", "END", "ANY", "MOD", "IF"].forEach(function (k) { KWS[k] = 2; });
  function lex(s, access) {
    var T = [], i = 0, n = s.length, m;
    var push = function (k, v, a, b) { T.push({ k: k, v: v, p: a, e: b }); };
    while (i < n) {
      var c = s[i], a = i;
      if (/\s/.test(c)) { i++; continue; }
      if (c === "#" && !access || c === "-" && /^--(\s|$)/.test(s.slice(i, i + 3))) { while (i < n && s[i] !== "\n") i++; continue; }
      if (c === "/" && s[i + 1] === "*") { var z = s.indexOf("*/", i + 2); if (z < 0) syn(s, i, "A <code>/*</code> megjegyzést nem zártad le a <code>*/</code> jellel."); i = z + 2; continue; }
      if (/[„”“‘’]/.test(c)) syn(s, i, "Ez „nyomdai” idézőjel, valószínűleg szövegszerkesztőből másoltad. A MariaDB csak az egyenes <code>'</code> vagy <code>\"</code> jelet érti.");
      if (c === "'" || c === '"') {
        var o = ""; i++;
        for (;;) {
          if (i >= n) syn(s, a, "Ezt a szöveget elkezdted, de nem zártad le: hiányzik a záró <code>" + c + "</code> jel.");
          if (s[i] === c) { if (s[i + 1] === c) { o += c; i += 2; continue; } i++; break; }
          if (s[i] === "\\" && !access) { var x = s[i + 1]; o += x === "n" ? "\n" : x === "t" ? "\t" : x === "%" || x === "_" ? "\\" + x : x; i += 2; continue; }
          o += s[i++];
        }
        push("str", o, a, i); continue;
      }
      if (c === "`" || c === "[" && access) {
        var q = c === "`" ? "`" : "]", e = s.indexOf(q, i + 1);
        if (e < 0) syn(s, i, "A <code>" + c + "</code> jellel kezdett név nincs lezárva.");
        push("id", s.slice(i + 1, e), a, e + 1); T[T.length - 1].q = 1; i = e + 1; continue;
      }
      if (c === "#" && access) {
        var h = s.indexOf("#", i + 1);
        if (h < 0) syn(s, i, "A dátumot mindkét oldalról <code>#</code> jel zárja közre, például <code>#2024. 05. 01.#</code>.");
        push("date", s.slice(i + 1, h).trim(), a, h + 1); i = h + 1; continue;
      }
      if ((m = /^(\d+\.\d*|\.\d+|\d+)([eE][-+]?\d+)?/.exec(s.slice(i, i + 40))) && !/^\d+[a-zA-Z_áéíóöőúüűÁÉÍÓÖŐÚÜŰ]/.test(s.slice(i, i + 40))) { push("num", m[0], a, i + m[0].length); i += m[0].length; continue; }
      if ((m = /^[\p{L}\d_$]+/u.exec(s.slice(i, i + 200)))) { push("id", m[0], a, i + m[0].length); i += m[0].length; T[T.length - 1].u = m[0].toUpperCase(); continue; }
      m = /^(<=>|<=|>=|<>|!=|\|\||&&|:=)/.exec(s.slice(i, i + 3));
      if (m) { push("op", m[0], a, i + m[0].length); i += m[0].length; continue; }
      if (/[-+*\/%(),.;=<>!@&^\\:|~?{}]/.test(c)) { push("op", c, a, ++i); continue; }
      syn(s, i, "Itt egy ismeretlen karakter áll: <code>" + c.replace("<", "&lt;") + "</code>.");
    }
    push("eof", "", n, n);
    return T;
  }
  function syn(s, p, hu) {
    fail(1064, "You have an error in your SQL syntax; check the manual that corresponds to your MariaDB server version for the right syntax to use near '" +
      s.slice(p, p + 80).replace(/;?\s*$/, "") + "' at line " + (s.slice(0, p).split("\n").length), hu, p);
  }

  /* ---------- parser ---------- */
  function dist(a, b) {   /* szerkesztési távolság a gépelési hibák felismeréséhez */
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; for (j = 1; j <= b.length; j++) d[i][j] = i ? Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : j; }
    for (i = 2; i <= a.length; i++) for (j = 2; j <= b.length; j++) if (a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    return d[a.length][b.length];
  }
  function similar(w, L) {
    var best = null, bd = 9, u = w.toLowerCase();
    L.forEach(function (x) { var d = dist(u, x.toLowerCase()); if (d < bd) { bd = d; best = x; } });
    return bd <= (w.length > 5 ? 2 : 1) ? best : null;
  }
  var NOSPACE = { COUNT: 1, SUM: 1, MIN: 1, MAX: 1, NOW: 1, CURDATE: 1, CURTIME: 1, SUBSTRING: 1, SUBSTR: 1, MID: 1, TRIM: 1, DATE_ADD: 1, DATE_SUB: 1, EXTRACT: 1, GROUP_CONCAT: 1, CAST: 1, STD: 1 };
  var AGG = { COUNT: 1, SUM: 1, AVG: 1, MIN: 1, MAX: 1, GROUP_CONCAT: 1, STD: 1, STDDEV: 1, VARIANCE: 1, FIRST: 1, LAST: 1 };
  var UNITS = /^(YEAR|QUARTER|MONTH|WEEK|DAY|HOUR|MINUTE|SECOND)$/;

  function Parser(s, access) { this.s = s; this.ac = access; this.T = lex(s, access); this.i = 0; }
  Parser.prototype = {
    t: function () { return this.T[this.i]; },
    la: function (n) { return this.T[Math.min(this.i + (n || 1), this.T.length - 1)]; },
    is: function (w) { var t = this.t(); return t.k === "id" && !t.q && t.u === w; },
    isAt: function (n, w) { var t = this.la(n); return t.k === "id" && !t.q && t.u === w; },
    op: function (o) { var t = this.t(); return t.k === "op" && t.v === o; },
    eat: function (w) { if (this.is(w)) { this.i++; return true; } return false; },
    eatOp: function (o) { if (this.op(o)) { this.i++; return true; } return false; },
    need: function (w, hu) { if (!this.eat(w)) this.bad(hu || "Itt a <code>" + w + "</code> kulcsszónak kellene állnia."); },
    needOp: function (o, hu) { if (!this.eatOp(o)) this.bad(hu || (o === ")" ? "Hiányzik egy bezáró zárójel." : "Itt <code>" + o + "</code> jelnek kellene állnia.")); },
    bad: function (hu) {
      var t = this.t(), prev = this.T[this.i - 1], extra = "";
      if (t.k === "id" && !t.q) {
        var k = !KWS[t.u] && t.u.length > 2 ? similar(t.v, KW.filter(function (w) { return w.length > 3; })) : null;
        if (k && k !== t.u) extra = "Nem a <code>" + k + "</code> kulcsszót akartad írni a(z) <code>" + t.v + "</code> helyett?";
        else if (/^(WHERE|GROUP|HAVING|ORDER|LIMIT)$/.test(t.u)) extra = "A záradékok sorrendje kötött: <code>SELECT … FROM … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT</code>. " + (prev && prev.v === "," ? "Lehet az is, hogy a sor végén maradt egy felesleges vessző." : "Ellenőrizd, jó helyen áll-e a <code>" + t.u + "</code>!");
        else if (/^(FROM|ON|AND|OR|BY)$/.test(t.u) && prev && prev.v === ",") extra = "A <code>" + t.u + "</code> előtt felesleges vessző maradt.";
      }
      if (prev && prev.k === "id" && !prev.q && !KWS[prev.u] && !extra) { var k2 = similar(prev.v, ["SELECT", "FROM", "WHERE", "GROUP", "HAVING", "ORDER", "LIMIT", "INNER", "JOIN", "BETWEEN", "LIKE", "INSERT", "UPDATE", "DELETE", "CREATE"]); if (k2 && k2.toLowerCase() !== prev.v.toLowerCase()) extra = "Nem a <code>" + k2 + "</code> kulcsszót akartad írni a(z) <code>" + prev.v + "</code> helyett?"; }
      syn(this.s, t.p, extra || hu || "Itt valami nem illik az SQL nyelvtanába. Ellenőrizd a vesszőket, a zárójeleket és a kulcsszavakat!");
    },
    name: function (what) {
      var t = this.t();
      if (t.k !== "id" || !t.q && KWS[t.u] === 1) {
        if (t.k === "id" && KWS[t.u] === 1 && this.i && !/^(FROM|WHERE|GROUP|ORDER|HAVING|LIMIT|ON|SET|VALUES|JOIN|AND|OR)$/.test(t.u)) this.bad("A(z) <code>" + t.v + "</code> az SQL foglalt szava, névként csak <code>`" + t.v + "`</code> alakban (AltGr+7) használható.");
        this.bad("Itt " + (what || "egy névnek") + " kellene állnia.");
      }
      this.i++;
      return t.v;
    },
    /* ---- kifejezések ---- */
    expr: function () { return this.or(); },
    or: function () {
      var a = this.and();
      for (;;) {
        if (this.is("OR") || !this.ac && this.op("||")) { this.i++; a = { k: "bin", op: "OR", a: a, b: this.and() }; }
        else if (this.eat("XOR")) a = { k: "bin", op: "XOR", a: a, b: this.and() };
        else return a;
      }
    },
    and: function () {
      var a = this.not();
      while (this.is("AND") || this.op("&&")) { this.i++; a = { k: "bin", op: "AND", a: a, b: this.not() }; }
      return a;
    },
    not: function () {
      if (this.is("NOT")) { this.i++; return { k: "un", op: "NOT", a: this.not() }; }
      return this.cmp();
    },
    cmp: function () {
      var a = this.add();
      for (;;) {
        var t = this.t();
        if (t.k === "op" && /^(=|<>|!=|<|>|<=|>=|<=>)$/.test(t.v)) {
          this.i++;
          var n = this.t();
          if (n.k === "op" && /^[=<>]$/.test(n.v)) syn(this.s, t.p, n.v === "=" && t.v === "=" ? "Az SQL-ben az egyenlőség vizsgálata egyetlen <code>=</code> jel (nem <code>==</code>, mint a Pythonban)." : "Rossz a relációs jel sorrendje: <code>&gt;=</code>, <code>&lt;=</code> vagy <code>&lt;&gt;</code> a helyes.");
          var op = t.v === "!=" ? "<>" : t.v;
          if ((this.is("ANY") || this.is("ALL") || this.is("SOME")) && this.la().v === "(") {
            var q = this.is("ALL") ? "ALL" : "ANY"; this.i++; this.needOp("(");
            a = { k: "quant", op: op, a: a, q: q, sub: this.select() }; this.needOp(")");
          } else a = { k: "bin", op: op, a: a, b: this.add(), p: t.p };
        } else if (this.is("IS")) {
          this.i++;
          var ng = this.eat("NOT");
          if (this.eat("NULL")) a = { k: "isnull", a: a, not: ng };
          else if (this.is("TRUE") || this.is("FALSE")) { var v = this.is("TRUE"); this.i++; a = { k: "istrue", a: a, v: v, not: ng }; }
          else this.bad("Az <code>IS</code> után <code>NULL</code> vagy <code>NOT NULL</code> állhat. Értéket az <code>=</code> jellel hasonlíts össze.");
        } else {
          var j = this.i, nt = this.eat("NOT");
          if (this.eat("LIKE")) a = { k: "like", a: a, b: this.add(), not: nt };
          else if (this.is("REGEXP") || this.is("RLIKE")) { this.i++; a = { k: "regexp", a: a, b: this.add(), not: nt }; }
          else if (this.eat("BETWEEN")) { var lo = this.add(); this.need("AND", "A <code>BETWEEN</code> alakja: <code>mező BETWEEN alsó AND felső</code>."); a = { k: "between", a: a, lo: lo, hi: this.add(), not: nt }; }
          else if (this.eat("IN")) {
            this.needOp("(", "Az <code>IN</code> után zárójelben áll a felsorolás vagy az allekérdezés.");
            if (this.is("SELECT")) a = { k: "in", a: a, sub: this.select(), not: nt };
            else { var L = [this.expr()]; while (this.eatOp(",") || this.ac && this.eatOp(";")) L.push(this.expr()); a = { k: "in", a: a, list: L, not: nt }; }
            this.needOp(")");
          } else { this.i = j; return a; }
        }
      }
    },
    add: function () {
      var a = this.mul();
      for (;;) {
        var t = this.t();
        if (t.k === "op" && (t.v === "+" || t.v === "-" || this.ac && t.v === "&")) {
          this.i++;
          if (this.is("INTERVAL")) { var iv = this.interval(); a = { k: "dadd", a: a, n: iv.n, unit: iv.unit, neg: t.v === "-" }; }
          else a = { k: "bin", op: t.v, a: a, b: this.mul() };
        } else return a;
      }
    },
    interval: function () {
      this.need("INTERVAL");
      var n = this.add(), u = this.t();
      if (u.k !== "id" || !UNITS.test(u.u)) this.bad("Az <code>INTERVAL</code> után szám és mértékegység áll, például <code>INTERVAL 7 DAY</code>.");
      this.i++;
      return { n: n, unit: u.u };
    },
    mul: function () {
      var a = this.unary();
      for (;;) {
        var t = this.t(), o = t.k === "op" && (/^[*\/%]$/.test(t.v) || this.ac && t.v === "\\") ? t.v : t.k === "id" && !t.q && (t.u === "DIV" || t.u === "MOD") ? t.u : null;
        if (!o) return a;
        this.i++;
        a = { k: "bin", op: o === "MOD" ? "%" : o === "\\" ? "DIV" : o, a: a, b: this.unary() };
      }
    },
    unary: function () {
      if (this.eatOp("-")) return { k: "un", op: "-", a: this.unary() };
      if (this.eatOp("+")) return this.unary();
      if (this.eatOp("!")) return { k: "un", op: "NOT", a: this.unary() };
      var a = this.prim();
      if (this.ac && this.eatOp("^")) a = { k: "fn", n: "POWER", args: [a, this.unary()] };
      return a;
    },
    prim: function () {
      var t = this.t(), a;
      if (t.k === "num") { this.i++; return { k: "lit", v: +t.v, t: /[.eE]/.test(t.v) ? "dec" : "int", sc: (t.v.split(".")[1] || "").length }; }
      if (t.k === "str") { this.i++; return { k: "lit", v: t.v, t: "str" }; }
      if (t.k === "date") {
        this.i++;
        var d = normDate(t.v), tm = normTime(t.v);
        if (d) { var dt = normDT(t.v); return dt && !/00:00:00$/.test(dt) ? { k: "lit", v: dt, t: "datetime" } : { k: "lit", v: d, t: "date" }; }
        if (tm) return { k: "lit", v: tm, t: "time" };
        fail(1064, "Syntax error in date", "Ez nem érvényes dátum: <code>#" + t.v + "#</code>. A minta: <code>#2024. 05. 01.#</code> vagy időnél <code>#18:30#</code>.", t.p);
      }
      if (t.k === "op") {
        if (t.v === "(") {
          this.i++;
          if (this.is("SELECT")) a = { k: "sub", sel: this.select() }; else a = { k: "par", a: this.expr() };
          if (a.k === "par") a = a.a.k === "bin" || a.a.k === "un" ? Object.assign({}, a.a, { par: 1 }) : a.a;
          this.needOp(")");
          return a;
        }
        if (t.v === "*") this.bad("A <code>*</code> itt nem állhat. Az összes mezőt a <code>SELECT *</code>, a sorok számát a <code>COUNT(*)</code> adja.");
        this.bad(t.v === "," ? "Két vessző között (vagy a vessző előtt) hiányzik valami." : t.v === ")" ? "A zárójelen belül hiányzik egy kifejezés, vagy több a bezáró zárójel, mint a nyitó." : null);
      }
      if (t.k === "eof") this.bad("A lekérdezés félbemaradt: a végén még hiányzik valami.");
      if (!t.q) {
        if (this.eat("NULL")) return { k: "lit", v: null, t: "null" };
        if (this.is("TRUE") || this.is("FALSE")) { this.i++; return { k: "lit", v: t.u === "TRUE" ? 1 : 0, t: "bool" }; }
        if (this.ac && (t.u === "IGAZ" || t.u === "HAMIS" || t.u === "YES" || t.u === "NO") && this.la().v !== "(") { this.i++; return { k: "lit", v: t.u === "IGAZ" || t.u === "YES" ? 1 : 0, t: "bool" }; }
        if (this.eat("EXISTS")) { this.needOp("("); a = { k: "exists", sub: this.select() }; this.needOp(")"); return a; }
        if (this.is("CASE")) return this.kase();
        if (this.la().k === "str" && /^(DATE|TIME|TIMESTAMP)$/.test(t.u)) {
          this.i++; var sv = this.t().v; this.i++;
          return t.u === "DATE" ? { k: "lit", v: normDate(sv), t: "date" } : t.u === "TIME" ? { k: "lit", v: normTime(sv), t: "time" } : { k: "lit", v: normDT(sv), t: "datetime" };
        }
        if (/^CURRENT_(DATE|TIME|TIMESTAMP)$/.test(t.u) && this.la().v !== "(") { this.i++; return { k: "fn", n: { CURRENT_DATE: "CURDATE", CURRENT_TIME: "CURTIME", CURRENT_TIMESTAMP: "NOW" }[t.u], args: [] }; }
        if (this.la().k === "op" && this.la().v === "(" && (!KWS[t.u] || KWS[t.u] === 2 || /^(LEFT|RIGHT|VALUES|DATABASE)$/.test(t.u))) return this.call();
        if (KWS[t.u] === 1) this.bad("A(z) <code>" + t.v + "</code> kulcsszó itt nem állhat. Lehet, hogy előtte hiányzik egy kifejezés, vagy ez egy mező neve: akkor írd <code>`" + t.v + "`</code> alakban.");
      }
      this.i++;
      if (this.eatOp(".") || this.ac && this.t().k === "op" && this.t().v === "!" && (this.i++, 1)) {
        var n2 = this.t();
        if (n2.k === "op" && n2.v === "*") this.bad("A <code>tábla.*</code> csak a <code>SELECT</code> után, a mezőlistában állhat.");
        if (n2.k !== "id") this.bad("A pont után a mező neve következik.");
        this.i++;
        if (this.op(".")) { this.i++; var n3 = this.name(); return { k: "col", q: n2.v, n: n3, p: t.p }; }
        return { k: "col", q: t.v, n: n2.v, p: t.p };
      }
      return { k: "col", q: null, n: t.v, p: t.p, br: t.q };
    },
    kase: function () {
      this.need("CASE");
      var o = { k: "case", x: this.is("WHEN") ? null : this.expr(), w: [], el: null };
      while (this.eat("WHEN")) { var c = this.expr(); this.need("THEN"); o.w.push([c, this.expr()]); }
      if (!o.w.length) this.bad("A <code>CASE</code> után legalább egy <code>WHEN … THEN …</code> ág kell.");
      if (this.eat("ELSE")) o.el = this.expr();
      this.need("END", "A <code>CASE</code> kifejezést az <code>END</code> zárja.");
      return o;
    },
    call: function () {
      var t = this.t(), n = t.u, br = this.la();
      if (!this.ac && NOSPACE[n] && br.p > t.e) syn(this.s, br.p, "A MariaDB-ben a függvény neve és a nyitó zárójel közé <b>nem kerülhet szóköz</b>: <code>" + n + "(…)</code>.");
      this.i += 2;
      var o = { k: "fn", n: n, args: [], p: t.p, raw: t.v };
      if (n === "COUNT" && this.eatOp("*")) { o.star = true; this.needOp(")"); return o; }
      if (AGG[n] && this.eat("DISTINCT")) o.distinct = true;
      if (n === "EXTRACT") { o.unit = this.t().u; this.i++; this.need("FROM"); o.args.push(this.expr()); this.needOp(")"); return o; }
      if (n === "CAST" || n === "CONVERT") {
        o.args.push(this.expr());
        if (!this.eat("AS")) this.needOp(",");
        o.type = this.t().u; this.i++;
        if (this.eatOp("(")) { while (!this.op(")")) this.i++; this.i++; }
        this.needOp(")"); return o;
      }
      if (n === "TRIM" && !this.op(")")) { o.args.push(this.expr()); this.needOp(")"); return o; }
      if (!this.op(")")) {
        do {
          if (this.is("INTERVAL")) { var iv = this.interval(); o.iv = iv; }
          else if (n === "TIMESTAMPDIFF" && !o.unit) { o.unit = this.t().u; this.i++; }
          else o.args.push(this.expr());
          if ((n === "SUBSTRING" || n === "SUBSTR") && (this.is("FROM") || this.is("FOR"))) { this.i++; o.args.push(this.expr()); }
        } while (this.eatOp(",") || this.ac && this.eatOp(";"));
        if (n === "GROUP_CONCAT") {
          if (this.eat("ORDER")) { this.need("BY"); o.ord = this.order(); }
          if (this.eat("SEPARATOR")) { o.sep = this.t().v; this.i++; }
        }
      }
      if (this.is("SELECT")) this.bad("Az allekérdezést <b>külön</b> zárójelbe kell tenni.");
      this.needOp(")", "A(z) <code>" + n + "(</code> függvény zárójelét nem zártad be, vagy a paraméterek közül hiányzik egy vessző.");
      return o;
    },
    order: function () {
      var L = [];
      do { var e = this.expr(), d = this.eat("DESC"); if (!d) this.eat("ASC"); L.push({ e: e, d: d }); } while (this.eatOp(","));
      return L;
    },
    /* ---- SELECT ---- */
    select: function () {
      var a = this.core();
      while (this.is("UNION")) {
        this.i++;
        var all = this.eat("ALL"); if (!all) this.eat("DISTINCT");
        var par = this.eatOp("("), b = this.core(); if (par) this.needOp(")");
        a = { k: "union", a: a, b: b, all: all, order: b.order, limit: b.limit, items: a.items };
        b.order = null; b.limit = null;
        if (this.is("ORDER")) { this.i++; this.need("BY"); a.order = this.order(); }
        if (this.is("LIMIT")) a.limit = this.limit();
      }
      return a;
    },
    limit: function () {
      this.need("LIMIT");
      var L = [], self = this, n = function () { var t = self.t(); if (t.k !== "num") self.bad("A <code>LIMIT</code> után egész szám áll: ennyi sort kérsz. Két szám esetén az első a kihagyott, a második a megjelenített sorok száma."); self.i++; return +t.v; };
      L.push(n());
      if (this.eatOp(",")) return { off: L[0], n: n() };
      if (this.eat("OFFSET")) return { off: n(), n: L[0] };
      return { off: 0, n: L[0] };
    },
    core: function () {
      if (this.eatOp("(")) { var s = this.select(); this.needOp(")"); return s; }
      var st = this.t().p;
      this.need("SELECT");
      var o = { k: "select", items: [], from: null, p: st };
      if (this.eat("DISTINCT")) o.distinct = true; else this.eat("ALL");
      if (this.is("FROM")) this.bad("A <code>SELECT</code> után add meg, mely mezők jelenjenek meg (az összeshez: <code>*</code>).");
      do {
        var t = this.t();
        if (this.eatOp("*")) { o.items.push({ star: true, p: t.p }); continue; }
        if (t.k === "id" && this.la().v === "." && this.la(2).v === "*" && this.la(2).k === "op") { this.i += 3; o.items.push({ star: true, q: t.v, p: t.p }); continue; }
        if (t.k === "op" && t.v === "," || t.k === "id" && t.u === "FROM") this.bad();
        var e0 = this.t().p, e = this.expr(), e1 = this.T[this.i - 1].e, al = null;
        if (this.eat("AS")) {
          var at = this.t();
          if (at.k === "str") { al = at.v; this.i++; } else al = this.name("az oszlop új nevének (szóközös név aposztrófok vagy <code>`</code> jelek közé kerül)");
        } else if (this.t().k === "id" && (this.t().q || KWS[this.t().u] !== 1)) {
          var nt = this.t();
          if (!nt.q && this.la().k !== "eof" && !/^[,;)]$/.test(this.la().v) && !this.isAt(1, "FROM")) { this.i++; if (!this.is("FROM")) this.bad("Hiányzik egy vessző a mezők között, vagy elgépeltél egy kulcsszót."); this.i--; }
          al = nt.v; this.i++;
        } else if (this.t().k === "str") { al = this.t().v; this.i++; }
        o.items.push({ e: e, as: al, txt: this.s.slice(e0, e1) });
      } while (this.eatOp(","));
      if (this.eat("FROM")) o.from = this.from();
      else if (!this.op(")") && !this.op(";") && this.t().k !== "eof" && !this.is("UNION") && !this.is("LIMIT") && !this.is("ORDER")) this.bad(this.is("WHERE") ? "A <code>FROM</code> hiányzik: add meg, melyik táblából dolgozol." : "Hiányzik egy vessző a mezők között, vagy elgépeltél egy kulcsszót.");
      if (this.eat("WHERE")) o.where = this.expr();
      if (this.eat("GROUP")) { this.need("BY"); o.group = this.order(); }
      if (this.eat("HAVING")) o.having = this.expr();
      if (this.eat("ORDER")) { this.need("BY"); o.order = this.order(); }
      if (this.is("LIMIT")) o.limit = this.limit();
      if (/^(WHERE|GROUP|HAVING|ORDER)$/.test(this.t().u || "")) this.bad("A záradékok sorrendje kötött: <code>SELECT … FROM … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT</code>.");
      return o;
    },
    from: function () {
      var a = this.joins();
      while (this.eatOp(",")) a = { j: "comma", l: a, r: this.joins() };
      return a;
    },
    joins: function () {
      var a = this.tref();
      for (;;) {
        var type = null, i0 = this.i;
        if (this.eat("NATURAL")) { this.need("JOIN"); a = { j: "inner", l: a, r: this.tref(), natural: true }; continue; }
        if (this.eat("INNER") || this.eat("CROSS")) { this.need("JOIN"); type = "inner"; }
        else if (this.is("LEFT") || this.is("RIGHT")) { type = this.is("LEFT") ? "left" : "right"; this.i++; this.eat("OUTER"); this.need("JOIN"); }
        else if (this.eat("JOIN")) type = "inner";
        else if (this.is("FULL")) syn(this.s, this.t().p, "A MariaDB-ben nincs <code>FULL JOIN</code>.");
        else return a;
        var b = this.tref(), n = { j: type, l: a, r: b, p: this.T[i0].p };
        if (this.eat("ON")) n.on = this.expr();
        else if (this.eat("USING")) { this.needOp("("); n.using = [this.name()]; while (this.eatOp(",")) n.using.push(this.name()); this.needOp(")"); }
        else if (type !== "inner") this.bad("A <code>" + type.toUpperCase() + " JOIN</code> után kötelező az <code>ON</code> feltétel.");
        a = n;
      }
    },
    tref: function () {
      if (this.eatOp("(")) {
        if (this.is("SELECT")) {
          var s = this.select(); this.needOp(")");
          var as = this.eat("AS"), t = this.t();
          if (t.k !== "id" || !t.q && KWS[t.u] === 1) fail(1248, "Every derived table must have its own alias", "A <code>FROM</code>-ban álló allekérdezésnek nevet kell adni: <code>(SELECT …) AS nev</code>.", t.p);
          this.i++;
          return { sel: s, as: t.v, p: t.p };
        }
        var j = this.from(); this.needOp(")"); return j;
      }
      var p = this.t().p, n = this.name("egy tábla nevének"), db = null, al = null;
      if (this.eatOp(".")) { db = n; n = this.name("a tábla nevének"); }
      if (this.eat("AS")) al = this.name("a tábla rövid nevének");
      else if (this.t().k === "id" && (this.t().q || !KWS[this.t().u] && this.t().u !== "FULL" || KWS[this.t().u] === 2)) { al = this.t().v; this.i++; }
      return { tab: n, db: db, as: al, p: p };
    },
    /* ---- egyéb utasítások ---- */
    type: function () {
      var t = this.t(), u = t.u, o = {};
      this.i++;
      var M = { INT: "int", INTEGER: "int", SMALLINT: "int", MEDIUMINT: "int", BIGINT: "int", TINYINT: "int", BOOLEAN: "bool", BOOL: "bool", DOUBLE: "dec", FLOAT: "dec", REAL: "dec", DECIMAL: "dec", NUMERIC: "dec",
        VARCHAR: "str", CHAR: "str", TEXT: "str", LONGTEXT: "str", MEDIUMTEXT: "str", DATE: "date", TIME: "time", DATETIME: "datetime", TIMESTAMP: "datetime", YEAR: "int" };
      if (!M[u]) { this.i--; this.bad("A(z) <code>" + t.v + "</code> nem adattípus. A leggyakoribbak: <code>INT</code>, <code>DOUBLE</code>, <code>VARCHAR(50)</code>, <code>DATE</code>, <code>TIME</code>, <code>BOOLEAN</code>."); }
      o.t = M[u]; o.dt = u;
      if (this.eatOp("(")) { o.len = +this.t().v; this.i++; if (this.eatOp(",")) { o.sc = +this.t().v; this.i++; } this.needOp(")"); }
      else if (u === "VARCHAR") this.bad("A <code>VARCHAR</code> típusnál kötelező megadni a hosszt, például <code>VARCHAR(50)</code>.");
      if (u === "TINYINT" && o.len === 1) o.t = "bool";
      if (u === "DECIMAL" && o.sc == null) o.sc = 0;
      this.eat("UNSIGNED");
      return o;
    },
    colDef: function () {
      var n = this.name("a mező nevének"), c = this.type(); c.n = n;
      for (;;) {
        if (this.eat("NOT")) { this.need("NULL"); c.nn = true; }
        else if (this.eat("NULL")) c.nn = false;
        else if (this.eat("PRIMARY")) { this.need("KEY"); c.pk = true; }
        else if (this.eat("UNIQUE")) { this.eat("KEY"); c.uq = true; }
        else if (this.eat("AUTO_INCREMENT")) c.ai = true;
        else if (this.eat("DEFAULT")) c.def = this.prim();
        else if (this.eat("COLLATE") || this.eat("COMMENT")) this.i++;
        else if (this.eat("CHARACTER")) { this.need("SET"); this.i++; }
        else if (this.is("REFERENCES")) { c.fk = this.refs(); }
        else return c;
      }
    },
    refs: function () {
      this.need("REFERENCES"); var o = { rt: this.name("a hivatkozott tábla nevének") };
      this.needOp("("); o.rc = this.names(); this.needOp(")");
      while (this.eat("ON")) {
        var w = this.t().u; this.i++;
        var act = this.eat("CASCADE") ? "CASCADE" : this.eat("SET") ? (this.need("NULL"), "SET NULL") : this.eat("NO") ? (this.i++, "RESTRICT") : (this.i++, "RESTRICT");
        if (w === "DELETE") o.del = act; else o.upd = act;
      }
      return o;
    },
    names: function () { var L = [this.name("egy mező nevének")]; while (this.eatOp(",")) L.push(this.name("egy mező nevének")); return L; },
    constraint: function () {
      if (this.eat("CONSTRAINT")) { if (!this.is("FOREIGN") && !this.is("PRIMARY") && !this.is("UNIQUE")) var cn = this.name(); }
      var o = null;
      if (this.eat("PRIMARY")) { this.need("KEY"); this.needOp("("); o = { pk: this.names() }; this.needOp(")"); }
      else if (this.eat("FOREIGN")) { this.need("KEY"); if (!this.op("(")) this.name(); this.needOp("("); var c = this.names(); this.needOp(")"); o = { fk: Object.assign({ c: c, cn: cn }, this.refs()) }; }
      else if (this.eat("UNIQUE")) { this.eat("KEY") || this.eat("INDEX"); if (!this.op("(")) this.name(); this.needOp("("); o = { uq: this.names() }; this.needOp(")"); }
      else if (this.eat("KEY") || this.eat("INDEX")) { if (!this.op("(")) this.name(); this.needOp("("); this.names(); this.needOp(")"); o = { ix: 1 }; }
      return o;
    },
    ifx: function (not) { if (this.is("IF")) { this.i++; if (not) this.need("NOT"); this.need("EXISTS"); return true; } return false; },
    stmt: function () {
      var t = this.t(), u = t.u, o, n;
      if (t.k === "op" && t.v === "(" || u === "SELECT") return this.select();
      this.i++;
      switch (u) {
        case "CREATE":
          var orr = this.eat("OR") ? (this.eat("REPLACE") || this.bad(), true) : false;
          if (this.eat("DATABASE") || this.eat("SCHEMA")) {
            o = { k: "createdb", ine: this.ifx(1) }; o.n = this.name("az adatbázis nevének");
            for (;;) {
              this.eat("DEFAULT");
              if (this.eat("CHARACTER")) { this.need("SET"); this.eatOp("="); o.cs = this.t().v; this.i++; }
              else if (this.eat("CHARSET")) { this.eatOp("="); o.cs = this.t().v; this.i++; }
              else if (this.eat("COLLATE")) { this.eatOp("="); o.co = this.t().v; this.i++; }
              else break;
            }
            return o;
          }
          if (this.eat("VIEW")) { n = this.name("a nézet nevének"); this.need("AS"); return { k: "view", n: n, or: orr, sel: this.select() }; }
          this.need("TABLE", "A <code>CREATE</code> után <code>DATABASE</code>, <code>TABLE</code> vagy <code>VIEW</code> állhat.");
          o = { k: "create", ine: this.ifx(1), n: this.name("a tábla nevének"), cols: [], cons: [] };
          if (this.is("AS") || this.is("SELECT")) { this.eat("AS"); o.sel = this.select(); return o; }
          this.needOp("(", "A tábla neve után zárójelben következnek a mezők.");
          do { var c = this.is("CONSTRAINT") || this.is("PRIMARY") || this.is("FOREIGN") || this.is("UNIQUE") || this.is("KEY") || this.is("INDEX") ? this.constraint() : null; if (c) o.cons.push(c); else { if (this.op(")")) this.bad("Az utolsó mező után felesleges a vessző."); o.cols.push(this.colDef()); } } while (this.eatOp(","));
          this.needOp(")", "A mezők között vessző, a lista végén bezáró zárójel áll.");
          while (this.t().k !== "eof" && !this.op(";")) this.i++;
          return o;
        case "DROP":
          if (this.eat("DATABASE")) { o = { k: "dropdb", ie: this.ifx() }; o.n = this.name("az adatbázis nevének"); return o; }
          if (this.eat("VIEW")) { o = { k: "dropview", ie: this.ifx() }; o.n = this.name(); return o; }
          this.need("TABLE", "A <code>DROP</code> után <code>TABLE</code> vagy <code>DATABASE</code> állhat. (Mezőt az <code>ALTER TABLE … DROP</code> töröl, sorokat a <code>DELETE</code>.)");
          o = { k: "drop", ie: this.ifx() }; o.n = this.names(); return o;
        case "TRUNCATE": this.eat("TABLE"); return { k: "truncate", n: this.name() };
        case "USE": return { k: "use", n: this.name("az adatbázis nevének") };
        case "SHOW": if (this.eat("TABLES")) return { k: "showt" }; if (this.eat("DATABASES")) return { k: "showd" }; this.bad("Itt a <code>SHOW TABLES</code> és a <code>SHOW DATABASES</code> használható."); break;
        case "DESCRIBE": case "DESC": return { k: "desc", n: this.name("a tábla nevének") };
        case "ALTER":
          this.need("TABLE"); o = { k: "alter", n: this.name("a tábla nevének"), acts: [] };
          do {
            if (this.eat("ADD")) {
              if (this.is("CONSTRAINT") || this.is("PRIMARY") || this.is("FOREIGN") || this.is("UNIQUE")) o.acts.push({ con: this.constraint() });
              else { this.eat("COLUMN"); var cd = this.colDef(); if (this.eat("FIRST")) cd.first = true; else if (this.eat("AFTER")) cd.after = this.name(); o.acts.push({ add: cd }); }
            } else if (this.eat("DROP")) {
              if (this.eat("PRIMARY")) { this.need("KEY"); o.acts.push({ droppk: 1 }); }
              else if (this.eat("FOREIGN")) { this.need("KEY"); o.acts.push({ dropfk: this.name() }); }
              else { this.eat("COLUMN"); o.acts.push({ drop: this.name("a mező nevének") }); }
            } else if (this.eat("MODIFY")) { this.eat("COLUMN"); var md = this.colDef(); o.acts.push({ mod: md, old: md.n }); }
            else if (this.eat("CHANGE")) { this.eat("COLUMN"); var on = this.name(); o.acts.push({ old: on, mod: this.colDef() }); }
            else if (this.eat("RENAME")) { this.eat("TO"); o.acts.push({ ren: this.name() }); }
            else this.bad("Az <code>ALTER TABLE</code> után <code>ADD</code>, <code>DROP</code>, <code>MODIFY</code> vagy <code>CHANGE</code> állhat.");
          } while (this.eatOp(","));
          return o;
        case "INSERT":
          this.need("INTO"); o = { k: "insert", n: this.name("a tábla nevének"), cols: null, rows: [] };
          if (this.op("(") && !this.isAt(1, "SELECT")) { this.i++; o.cols = this.names(); this.needOp(")"); }
          if (this.is("SELECT")) { o.sel = this.select(); return o; }
          if (!this.eat("VALUES")) this.need("VALUE", "Az <code>INSERT INTO</code> alakja: <code>INSERT INTO tábla (mezők) VALUES (értékek)</code>.");
          do { this.needOp("("); var r = []; do { r.push(this.eat("DEFAULT") ? null : this.expr()); } while (this.eatOp(",")); this.needOp(")"); o.rows.push(r); } while (this.eatOp(","));
          return o;
        case "UPDATE":
          o = { k: "update", from: this.from(), set: [] };
          this.need("SET", "Az <code>UPDATE</code> alakja: <code>UPDATE tábla SET mező = érték WHERE feltétel</code>.");
          do { var p0 = this.t().p, q = null; n = this.name("a módosítandó mező nevének"); if (this.eatOp(".")) { q = n; n = this.name(); } this.needOp("="); o.set.push({ q: q, n: n, e: this.expr(), p: p0 }); } while (this.eatOp(","));
          if (this.is("AND")) this.bad("Több mező módosításakor a <code>SET</code> után <b>vesszővel</b> válaszd el az értékadásokat, ne <code>AND</code>-del.");
          if (this.eat("WHERE")) o.where = this.expr();
          return o;
        case "DELETE":
          o = { k: "delete" };
          if (this.op("*")) this.bad("A MariaDB-ben a <code>DELETE</code> után nem kell <code>*</code>, mert mindig egész sorokat töröl.");
          if (!this.is("FROM")) { o.t = this.name("a <code>FROM</code> szónak"); if (this.eatOp(".")) this.needOp("*"); }
          this.need("FROM"); o.from = this.from();
          if (this.eat("WHERE")) o.where = this.expr();
          return o;
        case "START": case "COMMIT": case "BEGIN": case "SET": while (this.t().k !== "eof" && !this.op(";")) this.i++; return { k: "nop" };
        case "LOAD": syn(this.s, t.p, "A <code>LOAD DATA</code> a szerveren lévő fájlt olvas, ez itt nem érhető el. A phpMyAdmin <b>Importálás</b> lapja ugyanezt elvégzi.");
      }
      this.i--;
      this.bad(t.k === "eof" ? "Még nem írtál utasítást." : "Egy SQL-utasítás kulcsszóval kezdődik (például <code>SELECT</code>, <code>INSERT</code>, <code>CREATE TABLE</code>), a(z) <code>" + String(t.v).replace("<", "&lt;") + "</code> nem ilyen.");
    },
    script: function () {
      var L = [];
      for (;;) {
        while (this.eatOp(";"));
        if (this.t().k === "eof") return L;
        var a = this.t().p, st = this.stmt();
        if (this.t().k !== "eof" && !this.op(";")) this.bad();
        st.src = this.s.slice(a, this.T[this.i - 1].e); st.at = a;
        L.push(st);
      }
    }
  };

  /* ---------- kifejezések fordítása ---------- */
  /* compile -> {f(env): érték, t: típus, sc: tizedesjegyek, d: a felhasznált források bitjei, o: külső lekérdezésre hivatkozik-e} */
  var T3 = function (v, t) { return v === null ? null : num(v, t) !== 0; };
  function cmpFn(a, b) {
    var ta = a.t, tb = b.t, norm = null;
    if (isDT(ta) || isDT(tb)) {
      var dt = isDT(ta) && isDT(tb) ? (ta === tb ? null : ta === "time" || tb === "time" ? null : "datetime") : isDT(ta) ? ta : tb;
      if (dt && (ta === "str" || tb === "str" || isDT(ta) && isDT(tb))) {
        var nf = dt === "date" ? function (v) { return /[ T]\d/.test(v) ? normDT(v) : normDate(v); } : dt === "time" ? normTime : normDT;
        norm = function (v) { if (typeof v !== "string") return v; var x = nf(v); return x === null ? v : dt === "date" && x.length > 10 && /00:00:00$/.test(x) ? x.slice(0, 10) : x; };
      }
    }
    var A = a.f, B = b.f, bothS = (ta === "str" || isDT(ta) || ta === "null") && (tb === "str" || isDT(tb) || tb === "null");
    return function (env) {
      var x = A(env), y = B(env);
      if (x === null || y === null) return null;
      if (norm) { x = norm(x); y = norm(y); }
      if (typeof x === "string" && typeof y === "string") return bothS || (ta === "str" || tb === "str") ? (norm ? (x < y ? -1 : x > y ? 1 : 0) : strEq(x, y) ? 0 : strCmp(x, y) || 1) : strCmp(x, y);
      x = num(x, ta); y = num(y, tb);
      return Math.abs(x - y) < 1e-9 * Math.max(1, Math.abs(x)) ? 0 : x < y ? -1 : 1;
    };
  }
  var RES = { "=": function (c) { return c === 0; }, "<>": function (c) { return c !== 0; }, "<": function (c) { return c < 0; }, ">": function (c) { return c > 0; }, "<=": function (c) { return c <= 0; }, ">=": function (c) { return c >= 0; } };
  function b01(x) { return x === null ? null : x ? 1 : 0; }
  function likeRe(p) {
    var o = "", ch = MODE.access ? function (c) { return c.toLowerCase(); } : function (c) { return foldCh(c.toLowerCase()); };
    for (var i = 0; i < p.length; i++) {
      var c = p[i];
      if (c === "\\" && i + 1 < p.length) { o += ch(p[++i]).replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&"); continue; }
      if (MODE.access) {
        if (c === "*") { o += "[\\s\\S]*"; continue; }
        if (c === "?") { o += "[\\s\\S]"; continue; }
        if (c === "#") { o += "\\d"; continue; }
        if (c === "[") { var e = p.indexOf("]", i + 1); if (e > 0) { var s = p.slice(i + 1, e).toLowerCase(); o += "[" + (s[0] === "!" ? "^" + s.slice(1) : s).replace(/\\/g, "\\\\") + "]"; i = e; continue; } }
      } else {
        if (c === "%") { o += "[\\s\\S]*"; continue; }
        if (c === "_") { o += "[\\s\\S]"; continue; }
      }
      o += ch(c).replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
    }
    return new RegExp("^" + o + "$");
  }
  function foldStr(s) { s = s.toLowerCase(); if (MODE.access) return s; var o = ""; for (var i = 0; i < s.length; i++) o += foldCh(s[i]); return o; }

  var S1 = function (f, t) { return { a: [1, 1], t: t || "str", f: function (x) { return x === null ? null : f(String(x)); } }; };
  var N1 = function (f, t, sc) { return { a: [1, 1], t: t || "dec", num: 1, sc: sc, f: function (x) { return x === null ? null : f(x); } }; };
  var DP = function (f) { return { a: [1, 1], t: "int", f: function (x) { var d = toDate(x); return d === null ? null : f(d); } }; };
  var TP = function (k) { return { a: [1, 1], t: "int", f: function (x) { var t = timePart(x); return t === null ? null : Math.abs(+t.replace("-", "").split(":")[k]); } }; };
  var anyNull = function (a) { return a.some(function (x) { return x === null; }); };
  var DAYN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], MONN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function wd(d) { return ((days(d) + 3) % 7 + 7) % 7; }   /* hétfő = 0 */
  function str(v) { return typeof v === "number" ? String(clean(v)) : v; }
  var sub3 = function (s, p, n) {
    if (s === null || p === null || n === null) return null;
    s = String(s); p = Math.round(p);
    if (p === 0) return "";
    var i = p > 0 ? p - 1 : s.length + p;
    return i < 0 ? "" : s.slice(i, n === undefined ? undefined : i + Math.max(0, n));
  };
  function dateFmt(d, f) {
    var dt = normDT(String(d)) || (normTime(String(d)) ? "2000-01-01 " + normTime(String(d)) : null);
    if (!dt || f === null) return null;
    var D = dt.slice(0, 10), h = +dt.slice(11, 13);
    var M = { Y: D.slice(0, 4), y: D.slice(2, 4), m: D.slice(5, 7), c: String(+D.slice(5, 7)), d: D.slice(8), e: String(+D.slice(8)), H: p2(h), k: String(h), h: p2(h % 12 || 12), i: dt.slice(14, 16), s: dt.slice(17), S: dt.slice(17),
      T: dt.slice(11), W: DAYN[wd(D)], a: DAYN[wd(D)].slice(0, 3), M: MONN[+D.slice(5, 7) - 1], b: MONN[+D.slice(5, 7) - 1].slice(0, 3), w: String((wd(D) + 1) % 7), p: h < 12 ? "AM" : "PM", "%": "%" };
    return f.replace(/%(.)/g, function (_, c) { return c in M ? M[c] : c; });
  }
  function tsdiff(unit, a, b) {
    var x = toSecs(a), y = toSecs(b);
    if (x === null || y === null) return null;
    if (/YEAR|MONTH|QUARTER/.test(unit)) {
      var A = normDT(String(a)), B = normDT(String(b)), sg = 1;
      if (A > B) { var q = A; A = B; B = q; sg = -1; }
      var m = (+B.slice(0, 4) - +A.slice(0, 4)) * 12 + (+B.slice(5, 7) - +A.slice(5, 7));
      if (B.slice(8) < A.slice(8)) m--;
      return sg * Math.trunc(m / { YEAR: 12, QUARTER: 3, MONTH: 1 }[unit]) || 0;
    }
    return Math.trunc((y - x) / { WEEK: 604800, DAY: 86400, HOUR: 3600, MINUTE: 60, SECOND: 1 }[unit]) || 0;
  }
  var FN = {
    ROUND: { a: [1, 2], t: "dec", num: 1, f: function (x, n) { return round(x, n === undefined ? 0 : n); } },
    TRUNCATE: { a: [2, 2], t: "dec", num: 1, f: function (x, n) { if (x === null || n === null) return null; var p = Math.pow(10, n); return clean(Math.trunc(clean(x * p)) / p); } },
    FLOOR: N1(function (x) { return Math.floor(clean(x)); }, "int"), CEIL: N1(function (x) { return Math.ceil(clean(x)) + 0; }, "int"), ABS: N1(Math.abs), SIGN: N1(Math.sign, "int"), SQRT: N1(function (x) { return x < 0 ? null : Math.sqrt(x); }),
    POWER: { a: [2, 2], t: "dec", num: 1, f: function (x, y) { return x === null || y === null ? null : Math.pow(x, y); } },
    MOD: { a: [2, 2], t: "int", num: 1, f: function (x, y) { return x === null || y === null || y === 0 ? null : clean(x % y); } },
    PI: { a: [0, 0], t: "dec", f: function () { return Math.PI; } }, RAND: { a: [0, 1], t: "dec", f: function () { return Math.random(); } },
    CONCAT: { a: [1, 99], t: "str", f: function () { var a = [].slice.call(arguments); return anyNull(a) ? null : a.map(str).join(""); } },
    CONCAT_WS: { a: [2, 99], t: "str", f: function (s) { return s === null ? null : [].slice.call(arguments, 1).filter(function (x) { return x !== null; }).map(str).join(s); } },
    CHAR_LENGTH: S1(function (s) { return s.length; }, "int"),
    LENGTH: S1(function (s) { return MODE.access ? s.length : unescape(encodeURIComponent(s)).length; }, "int"),
    UPPER: S1(function (s) { return s.toUpperCase(); }), LOWER: S1(function (s) { return s.toLowerCase(); }),
    TRIM: S1(function (s) { return s.replace(/^ +| +$/g, ""); }), LTRIM: S1(function (s) { return s.replace(/^ +/, ""); }), RTRIM: S1(function (s) { return s.replace(/ +$/, ""); }),
    REVERSE: S1(function (s) { return s.split("").reverse().join(""); }),
    LEFT: { a: [2, 2], t: "str", f: function (s, n) { return s === null || n === null ? null : str(s).slice(0, Math.max(0, n)); } },
    RIGHT: { a: [2, 2], t: "str", f: function (s, n) { s = str(s); return s === null || n === null ? null : n <= 0 ? "" : s.slice(-n); } },
    SUBSTRING: { a: [2, 3], t: "str", f: function (s, p, n) { return sub3(str(s), p, n); } },
    REPLACE: { a: [3, 3], t: "str", f: function (s, a, b) { return s === null || a === null || b === null ? null : a === "" ? str(s) : str(s).split(str(a)).join(str(b)); } },
    INSTR: { a: [2, 2], t: "int", f: function (s, x) { return s === null || x === null ? null : foldStr(str(s)).indexOf(foldStr(str(x))) + 1; } },
    LOCATE: { a: [2, 3], t: "int", f: function (x, s, p) { return s === null || x === null ? null : foldStr(str(s)).indexOf(foldStr(str(x)), (p || 1) - 1) + 1; } },
    REPEAT: { a: [2, 2], t: "str", f: function (s, n) { return s === null || n === null ? null : str(s).repeat(Math.max(0, n)); } },
    LPAD: { a: [3, 3], t: "str", f: function (s, n, p) { return anyNull([s, n, p]) ? null : str(s).length > n ? str(s).slice(0, n) : str(s).padStart(n, str(p)); } },
    RPAD: { a: [3, 3], t: "str", f: function (s, n, p) { return anyNull([s, n, p]) ? null : str(s).length > n ? str(s).slice(0, n) : str(s).padEnd(n, str(p)); } },
    YEAR: DP(function (d) { return +d.slice(0, 4); }), MONTH: DP(function (d) { return +d.slice(5, 7); }), DAY: DP(function (d) { return +d.slice(8); }),
    QUARTER: DP(function (d) { return Math.ceil(+d.slice(5, 7) / 3); }), WEEKDAY: DP(wd), DAYOFWEEK: DP(function (d) { return (wd(d) + 1) % 7 + 1; }), TO_DAYS: DP(function (d) { return days(d) + 719528; }),
    DAYOFYEAR: DP(function (d) { return days(d) - days(d.slice(0, 4) + "-01-01") + 1; }),
    DAYNAME: S1(function (s) { var d = normDate(s); return d && DAYN[wd(d)]; }), MONTHNAME: S1(function (s) { var d = normDate(s); return d && MONN[+d.slice(5, 7) - 1]; }),
    LAST_DAY: S1(function (s) { var d = normDate(s); return d && d.slice(0, 8) + p2(dim(+d.slice(0, 4), +d.slice(5, 7))); }, "date"),
    HOUR: TP(0), MINUTE: TP(1), SECOND: TP(2),
    DATE: S1(normDate, "date"), TIME: S1(timePart, "time"),
    NOW: { a: [0, 0], t: "datetime", f: function () { return curdate() + " " + curtime(); } }, CURDATE: { a: [0, 0], t: "date", f: curdate }, CURTIME: { a: [0, 0], t: "time", f: curtime },
    DATEDIFF: { a: [2, 2], t: "int", f: function (a, b) { a = toDate(a); b = toDate(b); return a === null || b === null ? null : days(a) - days(b); } },
    TIMEDIFF: { a: [2, 2], t: "time", f: function (a, b) { a = toSecs(a); b = toSecs(b); return a === null || b === null ? null : fromSecs(a - b); } },
    TIME_TO_SEC: S1(function (s) { var t = timePart(s); return t === null ? null : secs(t); }, "int"), SEC_TO_TIME: { a: [1, 1], t: "time", num: 1, f: function (n) { return n === null ? null : fromSecs(n); } },
    ADDTIME: { a: [2, 2], t: "time", f: function (a, b) { return a === null || b === null ? null : addInterval(a, secs(normTime(String(b)) || "00:00:00"), "SECOND"); } },
    SUBTIME: { a: [2, 2], t: "time", f: function (a, b) { return a === null || b === null ? null : addInterval(a, -secs(normTime(String(b)) || "00:00:00"), "SECOND"); } },
    DATE_FORMAT: { a: [2, 2], t: "str", f: function (d, f) { return d === null ? null : dateFmt(d, f); } },
    STR_TO_DATE: { a: [2, 2], t: "date", f: function (s) { return toDate(s); } },
    IFNULL: { a: [2, 2], t: "same", f: function (a, b) { return a === null ? b : a; } }, COALESCE: { a: [1, 99], t: "same", f: function () { for (var i = 0; i < arguments.length; i++) if (arguments[i] !== null) return arguments[i]; return null; } },
    NULLIF: { a: [2, 2], t: "same", f: function (a, b) { return a !== null && b !== null && groupKey(a) === groupKey(b) ? null : a; } }, ISNULL: { a: [1, 1], t: "bool", f: function (a) { return a === null ? 1 : 0; } },
    FIELD: { a: [2, 99], t: "int", f: function (x) { if (x === null) return 0; for (var i = 1; i < arguments.length; i++) if (arguments[i] !== null && (typeof x === "number" ? +arguments[i] === x : strCmp(arguments[i], x) === 0)) return i; return 0; } },
    GREATEST: { a: [2, 99], t: "same", f: function () { var a = [].slice.call(arguments); return anyNull(a) ? null : a.reduce(function (x, y) { return (typeof x === "number" ? y > x : strCmp(y, x) > 0) ? y : x; }); } },
    LEAST: { a: [2, 99], t: "same", f: function () { var a = [].slice.call(arguments); return anyNull(a) ? null : a.reduce(function (x, y) { return (typeof x === "number" ? y < x : strCmp(y, x) < 0) ? y : x; }); } },
    VERSION: { a: [0, 0], t: "str", f: function () { return "10.4.32-MariaDB"; } }
  };
  var ALIAS = { UCASE: "UPPER", LCASE: "LOWER", SUBSTR: "SUBSTRING", MID: "SUBSTRING", CEILING: "CEIL", POW: "POWER", CHARACTER_LENGTH: "CHAR_LENGTH", DAYOFMONTH: "DAY" };
  /* más programokból ismert, a MariaDB-ben hiányzó függvények */
  var FNTIP = { LEN: "CHAR_LENGTH()", IIF: "IF()", NZ: "IFNULL()", DATEPART: "YEAR(), MONTH(), DAY()", GETDATE: "NOW()", TODAY: "CURDATE()", AVERAGE: "AVG()", ATLAG: "AVG()", TOP: "LIMIT", INT: "FLOOR()", DATEADD: "DATE_ADD()", DARAB: "COUNT()", SZUM: "SUM()" };

  function mk(f, t, ps, sc) {
    var d = 0, o = false;
    (ps || []).forEach(function (p) { d |= p.d; o = o || p.o; });
    return { f: f, t: t, sc: sc, d: d, o: o };
  }
  function maxSc(a, b) { return a.t === "int" && a.sc == null ? b.t === "int" ? 0 : b.sc : a.sc == null && a.t !== "int" || b.sc == null && b.t !== "int" ? undefined : Math.max(a.sc || 0, b.sc || 0); }

  function resolve(e, sc) {
    var lv = 0, first = sc;
    for (var s = sc; s; s = s.parent, lv++) {
      var hits = [];
      s.srcs.forEach(function (src, i) {
        if (e.q && src.as.toLowerCase() !== e.q.toLowerCase()) return;
        src.cols.forEach(function (c, j) { if (c.n.toLowerCase() === e.n.toLowerCase() && !(c.hid && !e.q)) hits.push([i, j, c]); });
      });
      if (hits.length > 1) fail(1052, "Column '" + (e.q ? e.q + "." : "") + e.n + "' in " + (first.clause || "field list") + " is ambiguous", "A(z) <code>" + e.n + "</code> mező több felhasznált táblában is szerepel, ezért nem egyértelmű, melyikre gondolsz. Írd elé a tábla nevét, például <code>" + s.srcs[hits[0][0]].as + "." + e.n + "</code>.", e.p);
      if (hits.length) return { lv: lv, i: hits[0][0], j: hits[0][1], c: hits[0][2] };
    }
    var nm = (e.q ? e.q + "." : "") + e.n, all = [], tabs = [], hu = "", inTab = null;
    first.srcs.forEach(function (src) { tabs.push(src.as); src.cols.forEach(function (c) { all.push(c.n); }); });
    var sim = similar(e.n, all.filter(function (x) { return x.toLowerCase() !== e.n.toLowerCase(); }));
    if (e.q && !tabs.some(function (t) { return t.toLowerCase() === e.q.toLowerCase(); })) hu = "A <code>FROM</code> részben nincs <code>" + e.q + "</code> nevű tábla" + (tabs.length ? " (ezek vannak: " + tabs.join(", ") + ")" : "") + ". Ha a táblának rövid nevet adtál, utána már csak azt használhatod.";
    else if (sim) hu = "Nincs <code>" + nm + "</code> nevű mező. Nem a(z) <code>" + sim + "</code> mezőre gondoltál?";
    else {
      if (first.db) first.db.tables.forEach(function (t) { if (!inTab && t.cols.some(function (c) { return c.n.toLowerCase() === e.n.toLowerCase(); }) && tabs.indexOf(t.name) < 0) inTab = t.name; });
      hu = inTab ? "A(z) <code>" + e.n + "</code> mező a(z) <code>" + inTab + "</code> táblában van, ezt a táblát is fel kell venned a <code>FROM</code>-ba (a kapcsolattal együtt)." :
        "Nincs <code>" + nm + "</code> nevű mező. Ha szövegnek szántad, tedd aposztrófok közé: <code>'" + nm + "'</code>.";
    }
    fail(1054, "Unknown column '" + nm + "' in '" + (first.clause || "field list") + "'", hu, e.p);
  }

  function comp(e, sc) {
    var a, b, f, F, G, P;
    switch (e.k) {
      case "lit": var v = e.v; return { f: function () { return v; }, t: e.t, sc: e.t === "int" ? 0 : e.sc, d: 0 };
      case "col":
        if (sc.alias && !e.q) {   /* HAVING, ORDER BY: az oszlop új neve is használható */
          var al = sc.alias[e.n.toLowerCase()];
          if (al && !(sc.aliasLast && has(sc, e))) return al.c || (al.c = comp(al.e, sc.base));
        }
        if (sc.isWhere && !e.q && sc.wal && sc.wal[e.n.toLowerCase()] && !has(sc, e))
          fail(1054, "Unknown column '" + e.n + "' in 'where clause'", "A(z) <code>" + e.n + "</code> egy oszlop <b>új neve</b> (<code>AS</code>). A <code>WHERE</code> a <code>SELECT</code> előtt értékelődik ki, ezért itt még nem létezik: a teljes kifejezést írd le újra, vagy " + "használj <code>HAVING</code>-et.", e.p);
        var r = resolve(e, sc), i = r.i, j = r.j;
        if (r.lv === 0) f = function (env) { var x = env.r[i]; return x ? x[j] : null; };
        else if (r.lv === 1) f = function (env) { var x = env.p.r[i]; return x ? x[j] : null; };
        else { var lv = r.lv; f = function (env) { for (var q = lv; q; q--) env = env.p; var x = env.r[i]; return x ? x[j] : null; }; }
        for (var s = sc, q = r.lv; q > 0; q--) { s.corr = true; s = s.parent; }
        return { f: f, t: r.c.t, sc: r.c.sc, d: r.lv ? 0 : 1 << i, o: r.lv > 0, col: r, name: r.c.n };
      case "un":
        a = comp(e.a, sc); F = a.f;
        if (e.op === "NOT") return mk(function (env) { var x = T3(F(env), a.t); return x === null ? null : x ? 0 : 1; }, "bool", [a]);
        return mk(function (env) { var x = num(F(env), a.t); return x === null ? null : -x + 0; }, a.t === "int" ? "int" : "dec", [a], a.sc);
      case "bin":
        a = comp(e.a, sc); b = comp(e.b, sc); F = a.f; G = b.f; P = [a, b];
        var ta = a.t, tb = b.t;
        if (e.op === "AND") return mk(function (env) { var x = T3(F(env), ta); if (x === false) return 0; var y = T3(G(env), tb); return y === false ? 0 : x === null || y === null ? null : 1; }, "bool", P);
        if (e.op === "OR") return mk(function (env) { var x = T3(F(env), ta); if (x) return 1; var y = T3(G(env), tb); return y ? 1 : x === null || y === null ? null : 0; }, "bool", P);
        if (e.op === "XOR") return mk(function (env) { var x = T3(F(env), ta), y = T3(G(env), tb); return x === null || y === null ? null : x !== y ? 1 : 0; }, "bool", P);
        if (RES[e.op] || e.op === "<=>") {
          var c = cmpFn(a, b), R = RES[e.op];
          if (!R) return mk(function (env) { var x = F(env), y = G(env); return x === null || y === null ? (x === y ? 1 : 0) : c(env) === 0 ? 1 : 0; }, "bool", P);
          return mk(function (env) { var x = c(env); return x === null ? null : R(x) ? 1 : 0; }, "bool", P);
        }
        if (e.op === "&") return mk(function (env) { var x = F(env), y = G(env); return (x === null ? "" : str(x)) + (y === null ? "" : str(y)); }, "str", P);
        if (MODE.access && (isDT(ta) || isDT(tb)) && /^[-+]$/.test(e.op)) {   /* Access: a dátum napokban mért szám */
          var ser = function (x, t) { return x === null ? null : typeof x === "number" ? x : t === "time" ? secs(x) / 86400 : toSecs(x) / 86400; };
          if (e.op === "-" && isDT(ta) && isDT(tb)) return mk(function (env) { var x = ser(F(env), ta), y = ser(G(env), tb); return x === null || y === null ? null : clean(x - y); }, ta === "time" || ta === "datetime" ? "dec" : "int", P);
          var dtT = isDT(ta) ? ta : tb;
          return mk(function (env) { var x = F(env), y = G(env); if (x === null || y === null) return null; return isDT(ta) ? addInterval(x, (e.op === "-" ? -1 : 1) * num(y) * (dtT === "date" ? 1 : 86400), dtT === "date" ? "DAY" : "SECOND") : addInterval(y, num(x) * (dtT === "date" ? 1 : 86400), dtT === "date" ? "DAY" : "SECOND"); }, dtT, P);
        }
        var ints = ta === "int" && tb === "int" || ta === "int" && tb === "bool" || ta === "bool" && tb === "int" || ta === "bool" && tb === "bool" || isDT(ta) || isDT(tb);
        var AR = {
          "+": [function (x, y) { return x + y; }, ints ? "int" : "dec", maxSc(a, b)], "-": [function (x, y) { return x - y; }, ints ? "int" : "dec", maxSc(a, b)],
          "*": [function (x, y) { return x * y; }, ints ? "int" : "dec", a.sc == null && ta !== "int" || b.sc == null && tb !== "int" ? undefined : (a.sc || 0) + (b.sc || 0)],
          "/": [function (x, y) { return y === 0 ? null : x / y; }, "dec", a.sc == null && ta !== "int" || tb === "dec" && b.sc == null ? undefined : (a.sc || 0) + 4],
          "DIV": [function (x, y) { return y === 0 ? null : Math.trunc(x / y); }, "int", 0], "%": [function (x, y) { return y === 0 ? null : x % y; }, ints ? "int" : "dec", maxSc(a, b)]
        }[e.op];
        if (!AR) syn("", 0, "Ez a művelet itt nem használható: " + e.op);
        var g = AR[0];
        return mk(function (env) { var x = num(F(env), ta), y = num(G(env), tb); if (x === null || y === null) return null; x = g(x, y); return x === null ? null : clean(x); }, AR[1], P, AR[2]);
      case "isnull": a = comp(e.a, sc); F = a.f; return mk(e.not ? function (env) { return F(env) === null ? 0 : 1; } : function (env) { return F(env) === null ? 1 : 0; }, "bool", [a]);
      case "istrue": a = comp(e.a, sc); F = a.f; return mk(function (env) { var x = T3(F(env), a.t), r2 = e.v ? x === true : x === false; return (e.not ? !r2 : r2) ? 1 : 0; }, "bool", [a]);
      case "like": {
        a = comp(e.a, sc); b = comp(e.b, sc); F = a.f; G = b.f;
        var lp = null, lr = null;
        return mk(function (env) {
          var x = F(env), y = G(env);
          if (x === null || y === null) return null;
          y = str(y);
          if (y !== lp) { lp = y; lr = likeRe(y); }
          return lr.test(foldStr(str(x))) !== !!e.not ? 1 : 0;
        }, "bool", [a, b]);
      }
      case "regexp":
        a = comp(e.a, sc); b = comp(e.b, sc); F = a.f; G = b.f;
        return mk(function (env) { var x = F(env), y = G(env); if (x === null || y === null) return null; var re; try { re = new RegExp(foldStr(str(y))); } catch (z) { fail(1139, "Regex error", "Hibás reguláris kifejezés."); } return re.test(foldStr(str(x))) !== !!e.not ? 1 : 0; }, "bool", [a, b]);
      case "between": {
        var x1 = comp({ k: "bin", op: ">=", a: e.a, b: e.lo }, sc), x2 = comp({ k: "bin", op: "<=", a: e.a, b: e.hi }, sc);
        return mk(function (env) { var x = x1.f(env), y = x2.f(env), z = x === 0 || y === 0 ? 0 : x === null || y === null ? null : 1; return z === null ? null : e.not ? 1 - z : z; }, "bool", [x1, x2]);
      }
      case "in":
        a = comp(e.a, sc);
        if (e.list) {
          var L = e.list.map(function (y) { var z = comp(y, sc); return { c: cmpFn(a, z), z: z }; });
          return mk(function (env) {
            if (a.f(env) === null) return null;
            var n = false;
            for (var k = 0; k < L.length; k++) { var w = L[k].c(env); if (w === 0) return e.not ? 0 : 1; if (w === null) n = true; }
            return n ? null : e.not ? 1 : 0;
          }, "bool", [a].concat(L.map(function (l) { return l.z; })));
        } else {
          var S = subq(e.sub, sc, 1), st = S.cols[0].t, set = null, hasNull = false;
          var nn = isDT(st) || isDT(a.t) || st === "str" && a.t === "str" ? function (w) { return groupKey(w); } : function (w) { return "n" + num(w, null); };
          return mk(function (env) {
            var w = a.f(env);
            if (!set || S.corr) { set = new Set(); hasNull = false; S.rows(env).forEach(function (z) { if (z[0] === null) hasNull = true; else set.add(nn(z[0])); }); }
            if (!set.size && !hasNull) return e.not ? 1 : 0;
            if (w === null) return null;
            if (set.has(nn(w))) return e.not ? 0 : 1;
            return hasNull ? null : e.not ? 1 : 0;
          }, "bool", [a, S]);
        }
      case "exists": { var X = subq(e.sub, sc); return mk(function (env) { return X.rows(env).length ? 1 : 0; }, "bool", [X]); }
      case "sub": {
        var Q = subq(e.sel, sc, 1);
        var o1 = mk(function (env) {
          var w = Q.rows(env);
          if (w.length > 1) fail(1242, "Subquery returns more than 1 row", "Az allekérdezés <b>több sort</b> adott vissza, pedig itt egyetlen értékre van szükség. Ha több érték is lehet, <code>=</code> helyett <code>IN</code> kell; ha csak a legnagyobb/legkisebb, akkor <code>MAX()</code>/<code>MIN()</code>.");
          return w.length ? w[0][0] : null;
        }, Q.cols[0].t, [Q], Q.cols[0].sc);
        return o1;
      }
      case "quant": {
        a = comp(e.a, sc);
        var U = subq(e.sub, sc, 1), cur = null, cf = cmpFn(a, { f: function () { return cur; }, t: U.cols[0].t }), RR = RES[e.op];
        return mk(function (env) {
          var w = U.rows(env), n = false, all = e.q === "ALL";
          if (!w.length) return all ? 1 : 0;
          for (var k = 0; k < w.length; k++) { cur = w[k][0]; var z = cf(env); if (z === null) n = true; else if (RR(z) !== all) return all ? 0 : 1; }
          return n ? null : all ? 1 : 0;
        }, "bool", [a, U]);
      }
      case "case": {
        var cx = e.x, W = e.w.map(function (w) { return [comp(cx ? { k: "bin", op: "=", a: cx, b: w[0] } : w[0], sc), comp(w[1], sc)]; }), el = e.el ? comp(e.el, sc) : null, ps = [];
        W.forEach(function (w) { ps.push(w[0], w[1]); }); if (el) ps.push(el);
        return mk(function (env) { for (var k = 0; k < W.length; k++) if (T3(W[k][0].f(env))) return W[k][1].f(env); return el ? el.f(env) : null; }, common(W.map(function (w) { return w[1]; }).concat(el ? [el] : [])), ps);
      }
      case "dadd":
        a = comp(e.a, sc); b = comp(e.n, sc);
        return mk(function (env) { return addInterval(a.f(env), (function (n) { return n === null ? null : e.neg ? -n : n; })(num(b.f(env))), e.unit); }, a.t === "time" ? "time" : a.t === "datetime" || /HOUR|MIN|SEC/.test(e.unit) ? "datetime" : "date", [a, b]);
      case "fn": return compFn(e, sc);
    }
    throw new Error("ismeretlen kifejezés: " + e.k);
  }
  function has(sc, e) { return sc.srcs.some(function (s) { return s.cols.some(function (c) { return c.n.toLowerCase() === e.n.toLowerCase(); }); }); }
  function common(L) {
    var t = null;
    L.forEach(function (x) { if (x.t === "null") return; t = t === null || t === x.t ? x.t : /^(int|dec|bool)$/.test(t) && /^(int|dec|bool)$/.test(x.t) ? (t === "dec" || x.t === "dec" ? "dec" : "int") : "str"; });
    return t || "str";
  }
  function compFn(e, sc) {
    var n = ALIAS[e.n] || e.n;
    if (AGG[n] && !(n === "FIRST" || n === "LAST") || AGG[n] && MODE.access) {
      if (!sc.aggs) fail(1111, "Invalid use of group function", "Aggregáló függvény (<code>" + n + "</code>) itt nem állhat. A <code>WHERE</code> az egyes sorokra szűr, még a csoportosítás előtt; a csoportokra vonatkozó feltételt a <code>HAVING</code>-be írd, vagy használj allekérdezést.", e.p);
      if (!e.star && e.args.length !== 1 && n !== "GROUP_CONCAT") syn(sc.sql || "", e.p || 0, "A(z) <code>" + n + "()</code> függvénynek pontosan egy paramétere van.");
      var inner = Object.create(sc); inner.aggs = null;
      var as = e.args.map(function (x) { return comp(x, inner); });
      var x0 = as[0], idx = sc.aggs.length;
      sc.aggs.push({ n: n, a: as, star: e.star, distinct: e.distinct, sep: e.sep == null ? "," : e.sep, ord: e.ord ? e.ord.map(function (o) { return { c: comp(o.e, inner), d: o.d }; }) : null, t: x0 && x0.t });
      return { f: function (env) { return env.g[idx]; }, t: n === "COUNT" ? "int" : n === "GROUP_CONCAT" ? "str" : n === "AVG" || n === "STD" || n === "STDDEV" || n === "VARIANCE" ? "dec" : n === "SUM" ? (x0.t === "int" || x0.t === "bool" ? "int" : "dec") : x0.t,
        sc: n === "AVG" ? (x0.sc == null && x0.t !== "int" && x0.t !== "bool" ? undefined : (x0.sc || 0) + 4) : x0 && x0.sc, d: 0xffffffff, o: x0 ? x0.o : false, agg: true };
    }
    if (n === "IF") { if (e.args.length !== 3) syn(sc.sql || "", e.p || 0, "Az <code>IF(feltétel, ha igaz, ha hamis)</code> függvénynek három paramétere van."); var I = e.args.map(function (x) { return comp(x, sc); }); return mk(function (env) { return T3(I[0].f(env), I[0].t) ? I[1].f(env) : I[2].f(env); }, common([I[1], I[2]]), I, maxSc(I[1], I[2])); }
    if (n === "DATE_ADD" || n === "DATE_SUB" || n === "ADDDATE" || n === "SUBDATE") {
      if (!e.iv && e.args.length !== 2) syn(sc.sql || "", e.p || 0, "A <code>" + n + "</code> alakja: <code>" + n + "(dátum, INTERVAL 7 DAY)</code>.");
      return comp({ k: "dadd", a: e.args[0], n: e.iv ? e.iv.n : e.args[1], unit: e.iv ? e.iv.unit : "DAY", neg: /SUB/.test(n) }, sc);
    }
    if (n === "TIMESTAMPDIFF") { var td = e.args.map(function (x) { return comp(x, sc); }); return mk(function (env) { return tsdiff(e.unit, td[0].f(env), td[1].f(env)); }, "int", td, 0); }
    if (n === "EXTRACT") return compFn({ n: e.unit, args: e.args }, sc);
    if (n === "CAST" || n === "CONVERT") {
      var ca = comp(e.args[0], sc), ct = /^(SIGNED|UNSIGNED|INT|INTEGER)$/.test(e.type) ? "int" : /^(DECIMAL|DOUBLE|FLOAT)$/.test(e.type) ? "dec" : e.type === "DATE" ? "date" : e.type === "TIME" ? "time" : e.type === "DATETIME" ? "datetime" : "str";
      return mk(function (env) { var x = ca.f(env); return x === null ? null : ct === "int" ? round(num(x, ca.t), 0) : ct === "dec" ? num(x, ca.t) : ct === "date" ? toDate(x) : ct === "time" ? timePart(x) : ct === "datetime" ? normDT(String(x)) : str(x); }, ct, [ca]);
    }
    if (n === "DATABASE") return { f: function () { return sc.db ? sc.db.name : null; }, t: "str", d: 0 };
    var D = FN[n];
    if (!D) {
      var tip = FNTIP[e.n], sim = similar(e.n, Object.keys(FN).concat(Object.keys(AGG)));
      fail(1305, "FUNCTION " + (sc.db ? sc.db.name : "test") + "." + (e.raw || e.n) + " does not exist", "Nincs <code>" + e.n + "()</code> nevű függvény a MariaDB-ben" + (tip ? ", helyette ezt használd: <code>" + tip + "</code>." : sim ? ". Nem a <code>" + sim + "()</code> függvényre gondoltál?" : " (vagy ebben a gyakorlóban nem érhető el)."), e.p);
    }
    if (e.args.length < D.a[0] || e.args.length > D.a[1]) fail(1582, "Incorrect parameter count in the call to native function '" + e.n + "'", "A(z) <code>" + e.n + "()</code> függvényt nem ennyi paraméterrel kell hívni (" + (D.a[0] === D.a[1] ? D.a[0] : D.a[0] + "–" + (D.a[1] > 9 ? "több" : D.a[1])) + " kell, " + e.args.length + " van).", e.p);
    var A = e.args.map(function (x) { return comp(x, sc); }), ff = D.f, t = D.t, sco;
    if (t === "same") { t = common(A); sco = A.reduce(function (x, y) { return { t: common([x, y]), sc: maxSc(x, y) }; }).sc; }
    if (n === "ROUND" || n === "TRUNCATE") { var c1 = e.args[1]; sco = !c1 ? 0 : c1.k === "lit" ? Math.max(0, c1.v) : undefined; if (sco === 0) t = "int"; if (A[0].t === "int" ) t = "int"; if (A[0].sc != null && sco != null) sco = Math.min(sco, A[0].sc); }
    if (n === "ABS") { t = A[0].t === "int" ? "int" : "dec"; sco = A[0].sc; }
    var g;
    if (D.num) g = A.length === 1 ? function (env) { return ff(num(A[0].f(env), A[0].t)); } : A.length === 0 ? ff : function (env) { return ff(num(A[0].f(env), A[0].t), num(A[1].f(env), A[1].t)); };
    else g = A.length === 1 ? function (env) { return ff(A[0].f(env)); } : A.length === 2 ? function (env) { return ff(A[0].f(env), A[1].f(env)); } : function (env) { return ff.apply(null, A.map(function (x) { return x.f(env); })); };
    return mk(g, t, A, sco);
  }
  /* allekérdezés: ha nem hivatkozik a külsőre, egyszer fut le */
  function subq(sel, sc, one) {
    var pl = plan(sel, sc.db, sc), cache = null;
    if (one && pl.cols.length !== 1) fail(1241, "Operand should contain 1 column(s)", "Az allekérdezésnek itt pontosan <b>egy oszlopot</b> kell visszaadnia, a tiéd " + pl.cols.length + " oszlopos.", sel.p);
    return { cols: pl.cols, corr: pl.corr, d: pl.corr ? 0xffffffff : 0, o: pl.corr, t: "x", rows: function (env) { if (pl.corr) return pl.run(env).rows; return cache || (cache = pl.run(null).rows); } };
  }

  /* ---------- SELECT végrehajtása ---------- */
  function conj(e, L) { if (e && e.k === "bin" && e.op === "AND") { conj(e.a, L); conj(e.b, L); } else if (e) L.push(e); return L; }
  function lookup(db, n, p, dbn) {
    if (!db) fail(1046, "No database selected", "Nincs kiválasztva adatbázis. Add ki a <code>USE adatbazisneve;</code> utasítást (a phpMyAdminban kattints az adatbázis nevére).", p);
    var t = db.tables.get(n.toLowerCase());
    if (t) return t;
    var v = db.views && db.views.get(n.toLowerCase());
    if (v) return { name: n, view: v };
    var L = []; db.tables.forEach(function (x) { L.push(x.name); }); if (db.views) db.views.forEach(function (x, k) { L.push(k); });
    var s = similar(n, L);
    fail(1146, "Table '" + db.name + "." + n + "' doesn't exist", "Nincs <code>" + n + "</code> nevű tábla" + (s ? ". Nem a(z) <code>" + s + "</code> táblára gondoltál?" : L.length ? ". Az adatbázis táblái: " + L.join(", ") + "." : ": az adatbázis még üres."), p);
  }
  function plan(q, db, parent) {
    if (q.k === "union") return planUnion(q, db, parent);
    var sc = { srcs: [], parent: parent || null, db: db, clause: "field list" }, outer = false;
    /* források */
    (function walk(n) {
      if (!n) return;
      if (n.j) { if (n.j === "left" || n.j === "right") outer = true; walk(n.l); walk(n.r); return; }
      var src = { as: n.as || n.tab, p: n.p }, i = sc.srcs.length;
      if (n.sel) { var sp = plan(n.sel, db, null); src.cols = sp.cols; src.rows = function () { return src.c || (src.c = sp.run(null).rows); }; }
      else {
        var t = lookup(db, n.tab, n.p);
        if (t.view) { var vp = plan(t.view, db, null); src.cols = vp.cols; src.rows = function () { return src.c || (src.c = vp.run(null).rows); }; }
        else { src.cols = t.cols; src.table = t; src.rows = function () { return t.rows; }; }
      }
      if (sc.srcs.some(function (s) { return s.as.toLowerCase() === src.as.toLowerCase(); })) fail(1066, "Not unique table/alias: '" + src.as + "'", "A(z) <code>" + src.as + "</code> kétszer szerepel a <code>FROM</code>-ban. Ha ugyanarra a táblára kétszer van szükség, adj nekik külön nevet: <code>" + src.as + " AS a, " + src.as + " AS b</code>.", n.p);
      if (i > 30) fail(1116, "Too many tables", "Túl sok tábla.");
      sc.srcs.push(src); n.i = i;
    })(q.from);
    if (!q.from && q.items.some(function (x) { return x.star; })) fail(1096, "No tables used", "A <code>*</code> az összes mezőt jelenti, de nem adtad meg a táblát (<code>FROM</code>).", q.p);
    /* mezőlista */
    var items = [];
    q.items.forEach(function (it) {
      if (!it.star) { items.push(it); return; }
      var any = false;
      sc.srcs.forEach(function (s) {
        if (it.q && s.as.toLowerCase() !== it.q.toLowerCase()) return;
        any = true;
        s.cols.forEach(function (c) { if (!(c.hid)) items.push({ e: { k: "col", q: s.as, n: c.n }, as: null, star1: true }); });
      });
      if (!any) fail(1051, "Unknown table '" + it.q + "'", "A <code>FROM</code>-ban nincs <code>" + it.q + "</code> nevű tábla.", it.p);
    });
    var alias = {}; items.forEach(function (it) { if (it.as) alias[it.as.toLowerCase()] = { e: it.e }; });
    /* WHERE */
    var wsc = Object.create(sc); wsc.clause = "where clause"; wsc.isWhere = true; wsc.wal = alias; wsc.parent = sc.parent;
    var W = conj(q.where, []).map(function (e) { return comp(e, wsc); });
    /* ON feltételek */
    (function on(n) {
      if (!n || !n.j) return;
      on(n.l); on(n.r);
      var osc = Object.create(sc); osc.clause = "on clause";
      if (n.using || n.natural) {
        var ls = leaves(n.l), rs = leaves(n.r), L = n.using;
        if (n.natural) { L = []; rs.forEach(function (r) { sc.srcs[r].cols.forEach(function (c) { if (ls.some(function (l) { return sc.srcs[l].cols.some(function (d) { return d.n.toLowerCase() === c.n.toLowerCase(); }); })) L.push(c.n); }); }); }
        n.on2 = L.map(function (nm) {
          var fnd = function (z) { var h = z.filter(function (i) { return sc.srcs[i].cols.some(function (c) { return c.n.toLowerCase() === nm.toLowerCase(); }); })[0]; if (h == null) fail(1054, "Unknown column '" + nm + "' in 'from clause'", "A <code>USING</code> csak akkor működik, ha <b>mindkét</b> táblában ugyanúgy hívják a mezőt. A(z) <code>" + nm + "</code> az egyikből hiányzik, ezért itt <code>ON</code> kell.", n.p); return sc.srcs[h].as; };
          return comp({ k: "bin", op: "=", a: { k: "col", q: fnd(ls), n: nm }, b: { k: "col", q: fnd(rs), n: nm } }, osc);
        });
        rs.forEach(function (r) { var s = sc.srcs[r]; s.cols = s.cols.map(function (c) { return L.some(function (x) { return x.toLowerCase() === c.n.toLowerCase(); }) ? Object.assign({}, c, { hid: true }) : c; }); });
      } else n.on2 = conj(n.on, []).map(function (e) { return comp(e, osc); });
    })(q.from);
    if (q.items.some(function (x) { return x.star; }) && /using|natural/.test(JSON.stringify(q.from, function (k, v) { return k === "on" || k === "sel" ? undefined : v; }))) {   /* USING után a közös mező csak egyszer jelenik meg */
      items = items.filter(function (it) { return !it.star1 || !sc.srcs.some(function (s) { return s.as === it.e.q && s.cols.some(function (c) { return c.hid && c.n === it.e.n; }); }); });
    }
    /* SELECT, GROUP BY, HAVING, ORDER BY */
    var aggs = [], gsc = Object.create(sc); gsc.aggs = aggs; gsc.clause = "field list";
    var sel = items.map(function (it) { return comp(it.e, gsc); });
    var bas = { base: gsc };
    var hsc = Object.create(gsc); hsc.alias = alias; hsc.base = gsc; hsc.clause = "having clause"; hsc.aliasLast = false;
    var osc2 = Object.create(gsc); osc2.alias = alias; osc2.base = gsc; osc2.clause = "order clause";
    var grp = q.group ? q.group.map(function (g) {
      if (g.e.k === "lit" && g.e.t === "int") { var it = items[g.e.v - 1]; if (!it) fail(1054, "Unknown column '" + g.e.v + "' in 'group statement'", "Nincs ennyi oszlop."); return comp(it.e, sc); }
      var gs = Object.create(sc); gs.alias = alias; gs.base = sc; gs.aliasLast = true; gs.clause = "group statement";
      return comp(g.e, gs);
    }) : null;
    var hav = q.having ? comp(q.having, hsc) : null;
    var ord = (q.order || []).map(function (o) {
      if (o.e.k === "lit" && o.e.t === "int") { if (!sel[o.e.v - 1]) fail(1054, "Unknown column '" + o.e.v + "' in 'order clause'", "Nincs ennyi oszlop a <code>SELECT</code> után."); return { c: sel[o.e.v - 1], d: o.d }; }
      return { c: comp(o.e, osc2), d: o.d };
    });
    var grouped = !!grp || aggs.length > 0, N = sc.srcs.length;
    var cols = items.map(function (it, i) { var c = sel[i]; return { n: it.as || (c.name && it.e.k === "col" ? it.e.n && c.name : it.txt || c.name || "?"), t: c.t === "null" ? "str" : c.t, sc: c.sc, src: it.e.k === "col" && c.col && !c.o ? sc.srcs[c.col.i].as : null, al: !!it.as }; });
    var warn = [];
    if (grouped) {   /* nem csoportosított mező a listában: a MariaDB engedi, de az értéke esetleges */
      var gk = (q.group || []).map(function (g) { return g.e.k === "lit" ? JSON.stringify(strip(items[g.e.v - 1].e)) : JSON.stringify(strip(alias[(g.e.n || "").toLowerCase()] && !g.e.q ? alias[g.e.n.toLowerCase()].e : g.e)); });
      var pkGrouped = (q.group || []).some(function (g) { return g.e.k === "col" && sc.srcs.some(function (s) { return s.table && s.table.pk.length === 1 && s.table.pk[0].toLowerCase() === g.e.n.toLowerCase() && (!g.e.q || g.e.q.toLowerCase() === s.as.toLowerCase()); }); });
      items.forEach(function (it) { if (!hasAgg(it.e) && it.e.k === "col" && !pkGrouped && gk.indexOf(JSON.stringify(strip(it.e))) < 0 && !gk.some(function (g) { return JSON.parse(g).n === it.e.n.toLowerCase(); })) warn.push(it.e.n); });
    }
    function leaves(n) { return n.j ? leaves(n.l).concat(leaves(n.r)) : [n.i]; }
    function run(penv, opt) {
      var full = (N >= 31 ? 0x7fffffff : (1 << N) - 1), used = W.map(function () { return false; });
      var env0 = { r: [], p: penv, g: null };
      function filt(rows, cs) {
        if (!cs.length) return rows;
        return rows.filter(function (r) { env0.r = r; for (var k = 0; k < cs.length; k++) if (!T3(cs[k].f(env0), cs[k].t)) return false; return true; });
      }
      function take(mask) { if (outer) return []; var o = []; W.forEach(function (w, k) { if (!used[k] && !w.agg && (w.d & ~mask) === 0) { used[k] = true; o.push(w); } }); return o; }
      function ev(n) {
        if (!n.j) {
          var m0 = 1 << n.i, rr = sc.srcs[n.i].rows().map(function (x) { var r = new Array(N); r[n.i] = x; return r; });
          return { m: m0, rows: filt(rr, take(m0)) };
        }
        var L = ev(n.l), R = ev(n.r), m = L.m | R.m, cs = n.on2 || [], type = n.j === "comma" ? "inner" : n.j;
        if (type === "inner") cs = cs.concat(take(m));
        var idx = [], merge = function (a, b) { var r = a.slice(); for (var k = 0; k < idx.length; k++) r[idx[k]] = b[idx[k]]; return r; };
        for (var k = 0; k < N; k++) if (R.m & (1 << k)) idx.push(k);
        /* hash-kapcsolás az első egyenlőségre */
        var hc = null, rest = cs.filter(function (c) { if (hc || !c.eq) return true; var a = c.eq[0], b = c.eq[1]; if (a.d && b.d && !(a.d & ~L.m) && !(b.d & ~R.m)) { hc = [a, b]; return false; } if (a.d && b.d && !(b.d & ~L.m) && !(a.d & ~R.m)) { hc = [b, a]; return false; } return true; });
        var H = null;
        if (hc) { H = new Map(); R.rows.forEach(function (b, bi) { env0.r = b; var v = hc[1].f(env0); if (v === null) return; var key = groupKey(v), z = H.get(key); if (z) z.push(bi); else H.set(key, [bi]); }); }
        var out = [], seen = type === "right" ? new Uint8Array(R.rows.length) : null, all = null;
        if (!H) { all = R.rows.map(function (_, i) { return i; }); if (L.rows.length * R.rows.length > 3e6) fail(1104, "The SELECT would examine more than MAX_JOIN_SIZE rows", "Ez a lekérdezés túl sok sorpárt vizsgálna (" + L.rows.length + " × " + R.rows.length + "). Valószínűleg <b>lemaradt a táblák közötti kapcsolat</b>."); }
        L.rows.forEach(function (a) {
          var cand = all, hit = false;
          if (H) { env0.r = a; var v = hc[0].f(env0); cand = v === null ? [] : H.get(groupKey(v)) || []; }
          for (var k = 0; k < cand.length; k++) {
            var r = merge(a, R.rows[cand[k]]), ok = true;
            env0.r = r;
            for (var q2 = 0; q2 < rest.length; q2++) if (!T3(rest[q2].f(env0), rest[q2].t)) { ok = false; break; }
            if (ok) { hit = true; if (seen) seen[cand[k]] = 1; out.push(r); }
          }
          if (!hit && type === "left") out.push(a.slice());
          if (out.length > 1e6) fail(1104, "The SELECT would examine more than MAX_JOIN_SIZE rows", "Túl sok sor keletkezett. Ellenőrizd a táblák közötti kapcsolatokat!");
        });
        if (type === "right") R.rows.forEach(function (b, bi) { if (!seen[bi]) out.push(b.slice()); });
        return { m: m, rows: out };
      }
      var base = q.from ? ev(q.from).rows : [[]];
      base = filt(base, W.filter(function (_, k) { return !used[k]; }));
      var envs;
      if (grouped) {
        var G = new Map();
        base.forEach(function (r) { env0.r = r; var key = grp ? grp.map(function (g) { return groupKey(g.f(env0)); }).join("\u0001") : ""; var z = G.get(key); if (z) z.push(r); else G.set(key, [r]); });
        if (!grp && !G.size) G.set("", []);
        envs = [];
        G.forEach(function (rs) { envs.push({ r: rs[0] || new Array(N), p: penv, g: aggs.map(function (a) { return agg(a, rs, env0); }), n: rs.length }); });
      } else envs = base.map(function (r) { return { r: r, p: penv, g: null }; });
      if (hav) envs = envs.filter(function (en) { return T3(hav.f(en), hav.t); });
      var out = envs.map(function (en) { return { v: sel.map(function (c) { return c.f(en); }), o: ord.map(function (o) { return o.c.f(en); }), en: en }; });
      if (q.distinct) { var S = new Set(); out = out.filter(function (x) { var key = x.v.map(groupKey).join("\u0001"); if (S.has(key)) return false; S.add(key); return true; }); }
      sortOut(out, ord);
      var total = out.length;
      if (q.limit) {
        var end = q.limit.off + q.limit.n;
        if (q.limit.ties && end > 0 && out.length > end) { while (end < out.length && same(out[end].o, out[end - 1].o)) end++; }   /* az Access csúcsértéke a holtversenyt is mutatja */
        out = out.slice(q.limit.off, end);
      }
      return { cols: cols, rows: out.map(function (x) { return x.v; }), keys: ord.length ? out.map(function (x) { return x.o; }) : null, total: total, warn: warn, envs: opt && opt.envs ? out.map(function (x) { return x.en; }) : null, distinct: !!q.distinct, limited: !!q.limit };
    }
    W.concat(allOn(q.from)).forEach(function () {});
    return { cols: cols, run: run, corr: !!sc.corr || !!gscCorr(), sc: sc };
    function gscCorr() { return [sel, W, grp || [], hav ? [hav] : [], ord.map(function (o) { return o.c; }), allOn(q.from)].some(function (L) { return L.some(function (c) { return c.o; }); }); }
    function allOn(n) { return !n || !n.j ? [] : (n.on2 || []).concat(allOn(n.l), allOn(n.r)); }
  }
  function same(a, b) { return a.every(function (x, i) { return groupKey(x) === groupKey(b[i]); }); }
  function strip(e) { return JSON.parse(JSON.stringify(e, function (k, v) { return k === "p" || k === "raw" || k === "par" || k === "br" ? undefined : k === "q" ? undefined : k === "n" && typeof v === "string" ? v.toLowerCase() : v; })); }
  function hasAgg(e) { return !!e && typeof e === "object" && (e.k === "fn" && AGG[e.n] ? true : e.k === "sub" || e.sel || e.sub ? false : Object.keys(e).some(function (k) { return Array.isArray(e[k]) ? e[k].some(hasAgg) : hasAgg(e[k]); })); }
  function cmpVal(a, b) { if (a === null || b === null) return a === b ? 0 : a === null ? -1 : 1; return typeof a === "number" && typeof b === "number" ? a - b : strCmp(str(a), str(b)); }
  function sortOut(out, ord) {
    if (!ord.length) return;
    out.forEach(function (x, i) { x.i = i; });
    out.sort(function (a, b) { for (var k = 0; k < ord.length; k++) { var c = cmpVal(a.o[k], b.o[k]); if (c) return ord[k].d ? -c : c; } return a.i - b.i; });
  }
  function agg(a, rs, env) {
    if (a.star) return rs.length;
    var V = [], S = a.distinct ? new Set() : null;
    rs.forEach(function (r) {
      env.r = r;
      var v = a.n === "GROUP_CONCAT" ? a.a.map(function (c) { return c.f(env); }) : a.a[0].f(env);
      if (a.n === "GROUP_CONCAT") { if (anyNull(v)) return; var s = v.map(str).join(""); if (S) { var k0 = groupKey(s); if (S.has(k0)) return; S.add(k0); } V.push({ v: s, o: (a.ord || []).map(function (o) { return o.c.f(env); }) }); return; }
      if (v === null) return;
      if (S) { var k = groupKey(v); if (S.has(k)) return; S.add(k); }
      V.push(v);
    });
    var n = V.length;
    switch (a.n) {
      case "COUNT": return n;
      case "GROUP_CONCAT": if (a.ord) sortOut(V, a.ord); return n ? V.map(function (x) { return x.v; }).join(a.sep) : null;
      case "MIN": case "MAX": if (!n) return null; return V.reduce(function (x, y) { var c = cmpVal(y, x); return (a.n === "MIN" ? c < 0 : c > 0) ? y : x; });
      case "FIRST": return n ? V[0] : null;
      case "LAST": return n ? V[n - 1] : null;
    }
    if (!n) return null;
    var sum = V.reduce(function (x, y) { return x + num(y, a.t); }, 0);
    if (a.n === "SUM") return clean(sum);
    if (a.n === "AVG") return clean(sum / n);
    var av = sum / n, vr = V.reduce(function (x, y) { return x + Math.pow(num(y, a.t) - av, 2); }, 0) / n;
    return clean(a.n === "VARIANCE" ? vr : Math.sqrt(vr));
  }
  function planUnion(q, db, parent) {
    var A = plan(q.a, db, parent), B = plan(q.b, db, parent);
    if (A.cols.length !== B.cols.length) fail(1222, "The used SELECT statements have a different number of columns", "A <code>UNION</code> két oldalán ugyanannyi oszlopnak kell lennie.");
    return { cols: A.cols, corr: A.corr || B.corr, run: function (penv) {
      var out = A.run(penv).rows.concat(B.run(penv).rows).map(function (v) { return { v: v, o: [] }; });
      if (!q.all) { var S = new Set(); out = out.filter(function (x) { var k = x.v.map(groupKey).join("\u0001"); if (S.has(k)) return false; S.add(k); return true; }); }
      var ord = (q.order || []).map(function (o) { var i = o.e.k === "lit" ? o.e.v - 1 : A.cols.findIndex(function (c) { return c.n.toLowerCase() === String(o.e.n).toLowerCase(); }); if (i < 0) fail(1054, "Unknown column '" + o.e.n + "' in 'order clause'", "A <code>UNION</code> után csak az első <code>SELECT</code> oszlopneveire rendezhetsz."); return { i: i, d: o.d }; });
      out.forEach(function (x) { x.o = ord.map(function (o) { return x.v[o.i]; }); });
      sortOut(out, ord);
      var tot = out.length;
      if (q.limit) out = out.slice(q.limit.off, q.limit.off + q.limit.n);
      return { cols: A.cols, rows: out.map(function (x) { return x.v; }), keys: ord.length ? out.map(function (x) { return x.o; }) : null, total: tot, warn: [], limited: !!q.limit };
    } };
  }
  /* az egyenlőségek megjelölése a hash-kapcsoláshoz */
  var comp0 = comp;
  comp = function (e, sc) {
    var c = comp0(e, sc);
    if (e.k === "bin" && e.op === "=" && c.d && !c.agg) { var a = comp0(e.a, sc), b = comp0(e.b, sc); if (a.t === b.t || /^(int|dec|bool)$/.test(a.t) && /^(int|dec|bool)$/.test(b.t)) c.eq = [a, b]; }
    return c;
  };

  /* ---------- táblák, adatmódosítás ---------- */
  var DN = { int: "int(11)", dec: "double", str: "varchar", date: "date", time: "time", datetime: "datetime", bool: "tinyint(1)" };
  function typeName(c) { return c.dt === "DECIMAL" ? "decimal(" + (c.len || 10) + "," + (c.sc || 0) + ")" : c.dt === "TEXT" ? "text" : c.dt === "CHAR" ? "char(" + (c.len || 1) + ")" : c.t === "str" ? "varchar(" + (c.len || 255) + ")" : DN[c.t]; }
  function coerce(v, c, t, rn) {
    if (v === null) return null;
    var ref = "`" + (t.db || "db") + "`.`" + t.name + "`.`" + c.n + "`", inc = function (w) { fail(w === "date" || w === "time" || w === "datetime" ? 1292 : 1366, "Incorrect " + w + " value: '" + v + "' for column " + ref + " at row " + rn, "A(z) <code>" + c.n + "</code> mezőbe (" + typeName(c) + ") nem írható be ez az érték: <code>" + v + "</code>." + (w === "date" ? " A dátum alakja: <code>'2024-05-01'</code>." : "")); };
    switch (c.t) {
      case "int": case "bool": case "dec":
        if (typeof v === "string") { if (!/^\s*[-+]?(\d+\.?\d*|\.\d+)\s*$/.test(v)) inc(c.t === "dec" ? "double" : "integer"); v = parseFloat(v); }
        return c.t === "dec" ? (c.dt === "DECIMAL" ? round(v, c.sc || 0) : v) : round(v, 0);
      case "str": v = str(v); if (c.len && v.length > c.len) fail(1406, "Data too long for column '" + c.n + "' at row " + rn, "Túl hosszú szöveg: a(z) <code>" + c.n + "</code> mezőbe legfeljebb " + c.len + " karakter fér."); return v;
      case "date": var d = normDate(String(v)); if (!d) inc("date"); return d;
      case "time": var m = timePart(String(v)); if (!m) inc("time"); return m;
      case "datetime": var z = normDT(String(v)); if (!z) inc("datetime"); return z;
    }
    return v;
  }
  function colI(t, n, p, cl) { var i = t.cols.findIndex(function (c) { return c.n.toLowerCase() === n.toLowerCase(); }); if (i < 0) { var s = similar(n, t.cols.map(function (c) { return c.n; })); fail(1054, "Unknown column '" + n + "' in '" + (cl || "field list") + "'", "A(z) <code>" + t.name + "</code> táblában nincs <code>" + n + "</code> mező." + (s ? " Nem a(z) <code>" + s + "</code> mezőre gondoltál?" : ""), p); } return i; }
  function idxs(t, L) { return L.map(function (n) { return colI(t, n); }); }
  function checkKeys(t, rows) {
    [["PRIMARY", t.pk]].concat((t.uq || []).map(function (u) { return [u[0], u]; })).forEach(function (K) {
      if (!K[1].length) return;
      var ix = idxs(t, K[1]), S = new Set();
      rows.forEach(function (r) {
        if (K[0] === "PRIMARY") ix.forEach(function (i) { if (r[i] === null) fail(1048, "Column '" + t.cols[i].n + "' cannot be null", "Az elsődleges kulcs (<code>" + t.cols[i].n + "</code>) nem maradhat üresen."); });
        else if (ix.some(function (i) { return r[i] === null; })) return;
        var k = ix.map(function (i) { return groupKey(r[i]); }).join("\u0001");
        if (S.has(k)) fail(1062, "Duplicate entry '" + ix.map(function (i) { return r[i]; }).join("-") + "' for key '" + K[0] + "'", "Ez a kulcsérték már szerepel a(z) <code>" + t.name + "</code> táblában. Az elsődleges kulcsnak minden sorban <b>egyedinek</b> kell lennie.");
        S.add(k);
      });
    });
  }
  function checkFk(db, t, rows) {
    t.fks.forEach(function (fk) {
      var rt = db.tables.get(fk.rt.toLowerCase()); if (!rt) return;
      var ix = idxs(t, fk.c), rx = idxs(rt, fk.rc), S = new Set((rt === t ? rows : rt.rows).map(function (r) { return rx.map(function (i) { return groupKey(r[i]); }).join("\u0001"); }));
      rows.forEach(function (r) { if (ix.some(function (i) { return r[i] === null; })) return; if (!S.has(ix.map(function (i) { return groupKey(r[i]); }).join("\u0001"))) fail(1452, "Cannot add or update a child row: a foreign key constraint fails (`" + db.name + "`.`" + t.name + "`, CONSTRAINT `" + (fk.cn || t.name + "_ibfk_1") + "` FOREIGN KEY (`" + fk.c.join("`, `") + "`) REFERENCES `" + rt.name + "` (`" + fk.rc.join("`, `") + "`))", "Az idegen kulcs olyan értékre mutatna, amely nincs a(z) <code>" + rt.name + "</code> táblában (<code>" + fk.c.join(", ") + " = " + ix.map(function (i) { return r[i]; }).join(", ") + "</code>). Előbb a hivatkozott rekordot kell felvenni."); });
    });
  }
  function onDelete(db, t, gone) {   /* a törölt sorokra hivatkozók: hiba, kaszkádolt törlés vagy NULL */
    if (!gone.length) return;
    db.tables.forEach(function (ch) { ch.fks.forEach(function (fk) {
      if (fk.rt.toLowerCase() !== t.name.toLowerCase()) return;
      var rx = idxs(t, fk.rc), ix = idxs(ch, fk.c), S = new Set(gone.map(function (r) { return rx.map(function (i) { return groupKey(r[i]); }).join("\u0001"); }));
      var hit = ch.rows.filter(function (r) { return gone.indexOf(r) < 0 && S.has(ix.map(function (i) { return groupKey(r[i]); }).join("\u0001")); });
      if (!hit.length) return;
      if (fk.del === "CASCADE") { ch.rows = ch.rows.filter(function (r) { return hit.indexOf(r) < 0; }); onDelete(db, ch, hit); }
      else if (fk.del === "SET NULL") hit.forEach(function (r) { var q = r.slice(); ix.forEach(function (i) { q[i] = null; }); ch.rows[ch.rows.indexOf(r)] = q; });
      else fail(1451, "Cannot delete or update a parent row: a foreign key constraint fails (`" + db.name + "`.`" + ch.name + "`, CONSTRAINT `" + (fk.cn || ch.name + "_ibfk_1") + "` FOREIGN KEY (`" + fk.c.join("`, `") + "`) REFERENCES `" + t.name + "` (`" + fk.rc.join("`, `") + "`))", "Ezt a rekordot nem lehet törölni vagy a kulcsát átírni, mert a(z) <code>" + ch.name + "</code> tábla hivatkozik rá. Előbb a hivatkozó rekordokat kell törölni.");
    }); });
  }
  function addCon(db, t, c) {
    if (!c || c.ix) return;
    if (c.pk) {
      if (t.pk.length) fail(1068, "Multiple primary key defined", "Egy táblának csak <b>egy</b> elsődleges kulcsa lehet. Összetett kulcsnál a mezőket egy zárójelbe írd: <code>PRIMARY KEY (a, b)</code>.");
      c.pk.forEach(function (n) { colK(t, n).nn = true; }); t.pk = c.pk.slice();
      checkKeys(t, t.rows);
    } else if (c.uq) { t.uq.push(c.uq); checkKeys(t, t.rows); }
    else if (c.fk) {
      var f = c.fk, rt = f.rt.toLowerCase() === t.name.toLowerCase() ? t : db.tables.get(f.rt.toLowerCase()), bad = function (hu) { fail(1005, "Can't create table `" + db.name + "`.`" + t.name + "` (errno: 150 \"Foreign key constraint is incorrectly formed\")", hu); };
      f.c.forEach(function (n) { colK(t, n); });
      if (!rt) bad("A hivatkozott <code>" + f.rt + "</code> tábla nem létezik. Előbb azt a táblát kell létrehozni, amelyre az idegen kulcs mutat.");
      f.rc.forEach(function (n, i) {
        var a = colK(t, f.c[i]), b = colK(rt, n);
        if (a.t !== b.t) bad("Az idegen kulcs és a hivatkozott mező <b>típusa eltér</b> (<code>" + a.n + "</code>: " + typeName(a) + ", <code>" + b.n + "</code>: " + typeName(b) + "). Egyeznie kell.");
      });
      if (rt.pk.slice(0, f.rc.length).join().toLowerCase() !== f.rc.join().toLowerCase() && !rt.uq.some(function (u) { return u.join().toLowerCase() === f.rc.join().toLowerCase(); })) bad("A hivatkozott <code>" + rt.name + "." + f.rc.join(", ") + "</code> mező nem elsődleges kulcs, ezért nem lehet rá hivatkozni.");
      f.rt = rt.name; checkFkT(db, t, f); t.fks.push(f);
    }
  }
  function checkFkT(db, t, f) { var o = t.fks; t.fks = [f]; try { checkFk(db, t, t.rows); } finally { t.fks = o; } }
  function colK(t, n) { var c = t.cols.filter(function (x) { return x.n.toLowerCase() === n.toLowerCase(); })[0]; if (!c) fail(1072, "Key column '" + n + "' doesn't exist in table", "A kulcsnak megadott <code>" + n + "</code> mező nincs a(z) <code>" + t.name + "</code> táblában."); return c; }

  function Session(srv, cur, opt) { this.srv = srv; this.cur = cur; this.opt = opt || {}; }
  Session.prototype = {
    db: function () { return this.cur ? this.srv.get(this.cur) : null; },
    parse: function (s) { return new Parser(s, false).script(); },
    /* egy vagy több utasítás; hibánál az e.done a hiba előtt lefutottak eredménye */
    run: function (s) {
      var L = this.parse(s), out = [], self = this;
      L.forEach(function (st) {
        try { out.push(self.exec(st)); } catch (e) { e.done = out; e.stmt = st; throw e; }
      });
      return out;
    },
    select: function (ast) { return this.exec(ast); },
    exec: function (st) {
      var old = { access: MODE.access, now: MODE.now };
      MODE.access = !!this.opt.access; MODE.now = this.opt.now || null;
      try { return this.exec1(st); } finally { MODE.access = old.access; MODE.now = old.now; }
    },
    exec1: function (st) {
      var db = this.db(), t, n = 0, self = this, need = function (nm) { var x = lookup(db, nm, st.at); if (x.view) fail(1288, "The target table " + nm + " of the statement is not updatable", "Ez egy nézet, nem tábla."); return x; };
      if (st.k === "select" || st.k === "union") { var pl = plan(st, db, null), r = pl.run(null); r.src = st.src; return r; }
      switch (st.k) {
        case "nop": return { ok: "Rendben.", src: st.src };
        case "createdb":
          if (this.srv.has(st.n.toLowerCase())) { if (st.ine) return { ok: "Az adatbázis már létezett.", src: st.src }; fail(1007, "Can't create database '" + st.n + "'; database exists", "Már van <code>" + st.n + "</code> nevű adatbázis."); }
          if (st.co && !/^(utf8|latin2|cp1250)/i.test(st.co)) fail(1273, "Unknown collation: '" + st.co + "'", "Nincs ilyen rendezés. A magyar: <code>utf8_hungarian_ci</code> (vagy <code>utf8mb4_hungarian_ci</code>).");
          if (st.cs && st.co && st.co.toLowerCase().indexOf(st.cs.toLowerCase().replace("utf8mb3", "utf8") + "_") !== 0) fail(1253, "COLLATION '" + st.co + "' is not valid for CHARACTER SET '" + st.cs + "'", "A karakterkódolás és a rendezés nem illik össze.");
          this.srv.set(st.n.toLowerCase(), { name: st.n, tables: new Map(), views: new Map(), cs: st.cs, co: st.co });
          return { ok: "Az adatbázis létrejött: " + st.n, src: st.src };
        case "dropdb": if (!this.srv.has(st.n.toLowerCase())) { if (st.ie) return { ok: "Nem volt ilyen adatbázis.", src: st.src }; fail(1008, "Can't drop database '" + st.n + "'; database doesn't exist", "Nincs ilyen nevű adatbázis."); }
          this.srv.delete(st.n.toLowerCase()); if (this.cur === st.n.toLowerCase()) this.cur = null; return { ok: "Az adatbázis törölve: " + st.n, src: st.src };
        case "use": if (!this.srv.has(st.n.toLowerCase())) fail(1049, "Unknown database '" + st.n + "'", "Nincs <code>" + st.n + "</code> nevű adatbázis. Hozd létre a <code>CREATE DATABASE</code> utasítással, vagy ellenőrizd a nevét.", st.at); this.cur = st.n.toLowerCase(); return { ok: "Az aktuális adatbázis: " + st.n, src: st.src };
        case "showd": var D = []; this.srv.forEach(function (d) { D.push([d.name]); }); return { cols: [{ n: "Database", t: "str" }], rows: D, warn: [], src: st.src };
        case "showt": lookupDb(db); var L = []; db.tables.forEach(function (x) { L.push([x.name]); }); db.views.forEach(function (_, k) { L.push([k]); }); L.sort(function (a, b) { return strCmp(a[0], b[0]); }); return { cols: [{ n: "Tables_in_" + db.name, t: "str" }], rows: L, warn: [], src: st.src };
        case "desc": t = need(st.n); return { cols: ["Field", "Type", "Null", "Key", "Default", "Extra"].map(function (x) { return { n: x, t: "str" }; }), rows: t.cols.map(function (c) { return [c.n, typeName(c), c.nn ? "NO" : "YES", t.pk.some(function (p) { return p.toLowerCase() === c.n.toLowerCase(); }) ? "PRI" : t.fks.some(function (f) { return f.c[0].toLowerCase() === c.n.toLowerCase(); }) ? "MUL" : "", c.def == null ? null : String(c.def), c.ai ? "auto_increment" : ""]; }), warn: [], src: st.src };
        case "view": lookupDb(db); if ((db.views.has(st.n.toLowerCase()) && !st.or) || db.tables.has(st.n.toLowerCase())) fail(1050, "Table '" + st.n + "' already exists", "Már van ilyen nevű tábla vagy nézet."); plan(st.sel, db, null); db.views.set(st.n.toLowerCase(), st.sel); return { ok: "A nézet létrejött: " + st.n, src: st.src };
        case "dropview": if (!db.views.delete(st.n.toLowerCase()) && !st.ie) fail(4092, "Unknown VIEW: '" + db.name + "." + st.n + "'", "Nincs ilyen nézet."); return { ok: "A nézet törölve.", src: st.src };
        case "create":
          lookupDb(db);
          if (db.tables.has(st.n.toLowerCase())) { if (st.ine) return { ok: "A tábla már létezett.", src: st.src }; fail(1050, "Table '" + st.n + "' already exists", "Már van <code>" + st.n + "</code> nevű tábla. Töröld (<code>DROP TABLE</code>), vagy adj más nevet."); }
          t = { name: st.n, cols: [], rows: [], pk: [], fks: [], uq: [], ai: 1, db: db.name };
          if (st.sel) { var R = plan(st.sel, db, null).run(null); t.cols = R.cols.map(function (c) { return { n: c.n, t: c.t, len: c.t === "str" ? 255 : undefined }; }); t.rows = R.rows; n = R.rows.length; }
          else {
            st.cols.forEach(function (c) { addCol(t, c); });
            st.cols.forEach(function (c) { if (c.pk) addCon(db, t, { pk: [c.n] }); if (c.uq) t.uq.push([c.n]); });
            st.cons.filter(function (c) { return !c.fk; }).forEach(function (c) { addCon(db, t, c); });
            st.cons.filter(function (c) { return c.fk; }).forEach(function (c) { addCon(db, t, c); });
            t.cols.forEach(function (c) { if (c.ai && t.pk[0] !== c.n && t.pk.map(low).indexOf(low(c.n)) !== 0) fail(1075, "Incorrect table definition; there can be only one auto column and it must be defined as a key", "Az <code>AUTO_INCREMENT</code> mezőnek kulcsnak (<code>PRIMARY KEY</code>) kell lennie."); });
          }
          db.tables.set(st.n.toLowerCase(), t);
          return { ok: "A tábla létrejött: " + st.n, n: n, src: st.src };
        case "drop":
          lookupDb(db);
          st.n.forEach(function (nm) {
            var k = nm.toLowerCase();
            if (!db.tables.has(k)) { if (st.ie) return; fail(1051, "Unknown table '" + db.name + "." + nm + "'", "Nincs <code>" + nm + "</code> nevű tábla, így törölni sem lehet."); }
            db.tables.forEach(function (o) { if (o.name.toLowerCase() !== k && st.n.map(low).indexOf(low(o.name)) < 0 && o.fks.some(function (f) { return low(f.rt) === k; })) fail(1451, "Cannot delete or update a parent row: a foreign key constraint fails", "Ez a tábla nem törölhető, mert a(z) <code>" + o.name + "</code> tábla idegen kulcsa hivatkozik rá. Előbb azt töröld."); });
            db.tables.delete(k);
          });
          return { ok: "A tábla törölve: " + st.n.join(", "), src: st.src };
        case "truncate": t = need(st.n); if (someRef(db, t)) fail(1701, "Cannot truncate a table referenced in a foreign key constraint", "Idegen kulcs hivatkozik erre a táblára, ezért nem üríthető így."); n = t.rows.length; t.rows = []; t.ai = 1; return { ok: "A tábla kiürítve.", src: st.src };
        case "alter": t = need(st.n); st.acts.forEach(function (a) { alter(db, t, a); }); return { ok: "A tábla szerkezete módosult: " + t.name, src: st.src };
        case "insert": {
          t = need(st.n);
          var ci = st.cols ? st.cols.map(function (x) { return colI(t, x, st.at); }) : t.cols.map(function (_, i) { return i; }), add = [], src = st.sel ? plan(st.sel, db, null).run(null).rows : st.rows.map(function (r, k) { if (r.length !== ci.length) cnt(k + 1); return r.map(function (e) { return e === null ? undefined : comp(e, { srcs: [], db: db, clause: "field list" }).f({ r: [] }); }); });
          function cnt(k) { fail(1136, "Column count doesn't match value count at row " + k, "Nem ugyanannyi értéket adtál meg, mint ahány mező van (" + ci.length + "). Számold össze őket a(z) " + k + ". sorban!"); }
          if (st.sel && src.length && src[0].length !== ci.length) cnt(1);
          var ai = t.ai;
          src.forEach(function (r, k) {
            var o = t.cols.map(function (c) { return undefined; });
            ci.forEach(function (i, j) { o[i] = r[j]; });
            o = o.map(function (v, i) {
              var c = t.cols[i];
              if (c.ai && (v === undefined || v === null || v === 0)) return ai++;
              if (v === undefined) { if (c.def != null) return c.def; if (c.nn) fail(1364, "Field '" + c.n + "' doesn't have a default value", "A(z) <code>" + c.n + "</code> mezőnek kötelező értéket adni."); return null; }
              if (v === null && c.nn) fail(1048, "Column '" + c.n + "' cannot be null", "A(z) <code>" + c.n + "</code> mező nem maradhat üresen.");
              v = coerce(v, c, t, k + 1);
              if (c.ai && v >= ai) ai = v + 1;
              return v;
            });
            add.push(o);
          });
          var nr = t.rows.concat(add); checkKeys(t, nr); checkFkRows(db, t, nr, add); t.rows = nr; t.ai = ai;
          return { ok: add.length + " sor beszúrva.", n: add.length, src: st.src };
        }
        case "update": {
          var names = [], up = { k: "select", items: [{ e: { k: "lit", v: 1, t: "int" }, as: "x" }], from: st.from, where: st.where, p: st.at }, P = plan(up, db, null), targets = {};
          var sets = st.set.map(function (s) {
            var hit = resolve({ q: s.q, n: s.n, p: s.p }, Object.assign(Object.create(P.sc), { clause: "field list" }));
            return { i: hit.i, j: hit.j, c: comp(s.e, Object.assign(Object.create(P.sc), { clause: "field list", parent: null })) };
          });
          var ens = P.run(null, { envs: true }).envs, plans = new Map(), m = 0;
          ens.forEach(function (en) {
            sets.forEach(function (s) {
              var tb = P.sc.srcs[s.i].table, row = en.r[s.i];
              if (!tb) fail(1288, "The target table is not updatable", "Csak valódi tábla módosítható.");
              if (!row) return;
              var pm = plans.get(tb); if (!pm) plans.set(tb, pm = new Map());
              var nw = pm.get(row); if (!nw) { pm.set(row, nw = row.slice()); }
              var c = tb.cols[s.j], v = s.c.f({ r: en.r.map(function (r, q2) { return q2 === s.i ? nw : r; }), p: null });
              if (v === null && c.nn) fail(1048, "Column '" + c.n + "' cannot be null", "A(z) <code>" + c.n + "</code> mező nem maradhat üresen.");
              nw[s.j] = coerce(v, c, tb, 1);
            });
          });
          plans.forEach(function (pm, tb) {
            var nr2 = tb.rows.map(function (r) { return pm.get(r) || r; }), ch = [], pkI = idxs(tb, tb.pk);
            checkKeys(tb, nr2); checkFkRows(db, tb, nr2, Array.from(pm.values()));
            pm.forEach(function (nw, r) { if (nw.some(function (v, i) { return v !== r[i]; })) m++; if (pkI.some(function (i) { return nw[i] !== r[i]; })) ch.push(r); });
            onDelete(db, tb, ch); tb.rows = nr2;
          });
          return { ok: m + " sor módosult" + (m < ens.length ? " (a feltételnek " + ens.length + " sor felelt meg)" : "") + ".", n: m, src: st.src };
        }
        case "delete": {
          var DP2 = plan({ k: "select", items: [{ e: { k: "lit", v: 1, t: "int" }, as: "x" }], from: st.from, where: st.where, p: st.at }, db, null), si = st.t ? DP2.sc.srcs.findIndex(function (s) { return low(s.as) === low(st.t); }) : 0;
          if (si < 0) fail(1109, "Unknown table '" + st.t + "' in MULTI DELETE", "A <code>DELETE</code> után annak a táblának a neve áll, amelyből törölsz, és a <code>FROM</code>-ban is szerepelnie kell.");
          if (!st.t && st.from.j) fail(1064, "You have an error in your SQL syntax", "Ha több táblát használsz, a <code>DELETE</code> után meg kell adni, melyikből törölsz: <code>DELETE tabla FROM tabla JOIN …</code>.");
          t = DP2.sc.srcs[si].table; var g = new Set(DP2.run(null, { envs: true }).envs.map(function (en) { return en.r[si]; })); g.delete(undefined);
          var gone = Array.from(g); onDelete(db, t, gone); t.rows = t.rows.filter(function (r) { return !g.has(r); });
          return { ok: gone.length + " sor törölve.", n: gone.length, src: st.src };
        }
      }
      throw new Error("?" + st.k);
      function lookupDb(d) { if (!d) lookup(null, "", st.at); }
    }
  };
  function low(s) { return s.toLowerCase(); }
  function someRef(db, t) { var r = false; db.tables.forEach(function (o) { if (o !== t && o.fks.some(function (f) { return low(f.rt) === low(t.name); })) r = true; }); return r; }
  function checkFkRows(db, t, all, some) { t.fks.forEach(function (f) { var o = t.fks, rt = low(f.rt) === low(t.name); t.fks = [f]; var keep = t.rows; try { if (rt) checkFk(db, t, all); else checkFk(db, t, some); } finally { t.fks = o; t.rows = keep; } }); }
  function addCol(t, c, at) {
    if (t.cols.some(function (x) { return low(x.n) === low(c.n); })) fail(1060, "Duplicate column name '" + c.n + "'", "Már van <code>" + c.n + "</code> nevű mező a táblában.");
    var d = { n: c.n, t: c.t, len: c.len, sc: c.dt === "DECIMAL" ? c.sc : undefined, dt: c.dt, nn: !!c.nn, ai: !!c.ai };
    if (c.def) d.def = c.def.v === null ? null : coerce(c.def.v, d, t, 1);
    if (at == null) t.cols.push(d); else t.cols.splice(at, 0, d);
    return d;
  }
  function alter(db, t, a) {
    var i, c;
    if (a.con) return addCon(db, t, a.con);
    if (a.add) {
      var at = a.add.first ? 0 : a.add.after ? colI(t, a.add.after) + 1 : t.cols.length; c = addCol(t, a.add, at);
      t.rows = t.rows.map(function (r, k) { var o = r.slice(); o.splice(at, 0, c.ai ? k + 1 : c.def != null ? c.def : c.nn ? (/int|dec|bool/.test(c.t) ? 0 : c.t === "str" ? "" : c.t === "date" ? "0000-00-00" : "00:00:00") : null); return o; });
      if (a.add.pk) addCon(db, t, { pk: [c.n] });
      if (c.ai) t.ai = t.rows.length + 1;
      return;
    }
    if (a.drop) {
      i = t.cols.findIndex(function (x) { return low(x.n) === low(a.drop); });
      if (i < 0) fail(1091, "Can't DROP COLUMN `" + a.drop + "`; check that it exists", "Nincs ilyen mező a táblában.");
      if (t.fks.some(function (f) { return f.c.map(low).indexOf(low(a.drop)) >= 0; })) fail(1553, "Cannot drop index '" + a.drop + "': needed in a foreign key constraint", "Ez a mező idegen kulcs, előbb a kapcsolatot kell törölni.");
      t.cols.splice(i, 1); t.pk = t.pk.filter(function (x) { return low(x) !== low(a.drop); }); t.rows = t.rows.map(function (r) { var o = r.slice(); o.splice(i, 1); return o; }); return;
    }
    if (a.droppk) { t.pk = []; return; }
    if (a.dropfk) { t.fks = t.fks.filter(function (f, k) { return low(f.cn || t.name + "_ibfk_" + (k + 1)) !== low(a.dropfk); }); return; }
    if (a.ren) { db.tables.delete(low(t.name)); db.tables.forEach(function (o) { o.fks.forEach(function (f) { if (low(f.rt) === low(t.name)) f.rt = a.ren; }); }); t.name = a.ren; db.tables.set(low(a.ren), t); return; }
    i = colI(t, a.old, null, "ALTER"); c = a.mod;
    var nc = { n: c.n, t: c.t, len: c.len, sc: c.dt === "DECIMAL" ? c.sc : undefined, dt: c.dt, nn: !!c.nn || t.pk.map(low).indexOf(low(a.old)) >= 0, ai: !!c.ai, def: c.def ? c.def.v : undefined };
    t.rows = t.rows.map(function (r, k) { var o = r.slice(); o[i] = coerce(o[i], nc, t, k + 1); return o; });
    if (nc.ai) t.ai = t.rows.reduce(function (m, r) { return Math.max(m, r[i]); }, 0) + 1;
    t.cols[i] = nc; t.pk = t.pk.map(function (x) { return low(x) === low(a.old) ? c.n : x; }); t.fks.forEach(function (f) { f.c = f.c.map(function (x) { return low(x) === low(a.old) ? c.n : x; }); });
    if (c.pk && !t.pk.length) addCon(db, t, { pk: [c.n] });
  }

  /* ---------- adatbázis összerakása a js/data/db.js leírásából ---------- */
  /* D = { n: név, t: { tábla: { c: ["id int pk", "nev str 50", "ideid int >masik.id", "x date?"], r: [[…]] } } } */
  function parseCol(s) {
    var p = s.split(" "), c = { n: p[0], t: p[1].replace("?", ""), nn: false };
    p.slice(2).forEach(function (x) { if (x === "pk") c.pk = true; else if (x === "ai") c.ai = true; else if (/^\d+\??$/.test(x)) c.len = parseInt(x); else if (x[0] === ">") c.ref = x.slice(1).split("."); });
    return c;
  }
  function make(D, vary) {
    var db = { name: D.n, tables: new Map(), views: new Map() };
    Object.keys(D.t).forEach(function (n) {
      var T = D.t[n], t = { name: n, cols: [], rows: T.r, pk: [], fks: [], uq: [], ai: 1, db: D.n };
      T.c.forEach(function (s) { var c = parseCol(s); t.cols.push({ n: c.n, t: c.t, len: c.len || (c.t === "str" ? 50 : undefined), nn: !!c.pk, ai: !!c.ai }); if (c.pk) t.pk.push(c.n); if (c.ref) t.fks.push({ c: [c.n], rt: c.ref[0], rc: [c.ref[1]] }); });
      t.ai = T.r.reduce(function (m, r) { return typeof r[0] === "number" ? Math.max(m, r[0]) : m; }, 0) + 1;
      db.tables.set(n.toLowerCase(), t);
    });
    if (vary) varyDb(db, vary);
    return db;
  }
  /* Változat az ellenőrzéshez: véletlen sorokat kihagy (a rájuk hivatkozókat is), és összekeveri a sorrendet. */
  function varyDb(db, seed) {
    var x = seed * 7919 + 13, rnd = function () { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; };
    db.tables.forEach(function (t) {
      var keep = t.rows.length < 6 ? 1 : 0.72;
      t.rows = t.rows.filter(function () { return rnd() < keep; });
      for (var i = t.rows.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), y = t.rows[i]; t.rows[i] = t.rows[j]; t.rows[j] = y; }
    });
    for (var ch = true; ch;) {
      ch = false;
      db.tables.forEach(function (t) { t.fks.forEach(function (f) {
        var rt = db.tables.get(low(f.rt)), S = new Set(rt.rows.map(function (r) { return r[colI(rt, f.rc[0])]; })), i = colI(t, f.c[0]), n = t.rows.length;
        t.rows = t.rows.filter(function (r) { return r[i] === null || S.has(r[i]); });
        if (t.rows.length !== n) ch = true;
      }); });
    }
    return db;
  }
  /* új munkamenet: dbs = egy vagy több adatbázis (make eredménye); opt: {access, now, none: nincs kiválasztott adatbázis} */
  function open(dbs, opt) {
    var srv = new Map(); [].concat(dbs || []).forEach(function (d) { srv.set(low(d.name), d); });
    var f = srv.size && !(opt && opt.none) ? srv.keys().next().value : null;
    return new Session(srv, f, opt);
  }
  /* az adatbázis SQL-szkriptje (letöltéshez, a XAMPP-ba importálható) */
  function dump(db, create) {
    var q = function (v) { return v === null ? "NULL" : typeof v === "number" ? String(v) : "'" + v.replace(/\\/g, "\\\\").replace(/'/g, "''") + "'"; };
    var o = create ? "CREATE DATABASE IF NOT EXISTS " + db.name + "\n  DEFAULT CHARACTER SET utf8 COLLATE utf8_hungarian_ci;\nUSE " + db.name + ";\n\n" : "", done = {}, L = [], names = [];
    db.tables.forEach(function (t) { names.push(t); });
    while (L.length < names.length) { var k = L.length; names.forEach(function (t) { if (!done[t.name] && t.fks.every(function (f) { return f.rt === t.name || done[f.rt]; })) { done[t.name] = 1; L.push(t); } }); if (k === L.length) break; }
    L.forEach(function (t) {
      var ty = function (c) { return c.t === "str" ? "VARCHAR(" + (c.len || 255) + ")" : c.dt === "DECIMAL" ? "DECIMAL(" + c.len + "," + c.sc + ")" : { int: "INT", dec: "DOUBLE", date: "DATE", time: "TIME", datetime: "DATETIME", bool: "BOOLEAN" }[c.t]; };
      o += "CREATE TABLE " + t.name + " (\n" + t.cols.map(function (c) { return "  " + c.n + " " + ty(c) + (c.nn ? " NOT NULL" : "") + (c.ai ? " AUTO_INCREMENT" : ""); }).concat(t.pk.length ? ["  PRIMARY KEY (" + t.pk.join(", ") + ")"] : [], t.fks.map(function (f) { return "  FOREIGN KEY (" + f.c.join(", ") + ") REFERENCES " + f.rt + "(" + f.rc.join(", ") + ")"; })).join(",\n") + "\n);\n\n";
    });
    L.forEach(function (t) { if (t.rows.length) o += "INSERT INTO " + t.name + " (" + t.cols.map(function (c) { return c.n; }).join(", ") + ") VALUES\n" + t.rows.map(function (r) { return "  (" + r.map(q).join(", ") + ")"; }).join(",\n") + ";\n\n"; });
    return o;
  }
  /* egy érték megjelenítése */
  function show(v, c, access) {
    if (v === null) return null;
    if (typeof v !== "number") return access && c.t === "date" ? v.replace(/^(\d+)-(\d+)-(\d+)$/, "$1. $2. $3.") : access && c.t === "time" ? v.replace(/^0(\d)/, "$1").replace(/:00$/, "") : access && c.t === "datetime" ? v.replace(/^(\d+)-(\d+)-(\d+) (.*)$/, "$1. $2. $3. $4") : v;
    if (access) return c.t === "bool" ? (v ? "☑" : "☐") : String(clean(v)).replace(".", ",");
    if (c.t === "dec" && c.sc != null) return round(v, c.sc).toFixed(Math.min(c.sc, 12));
    return String(clean(v));
  }

  return { open: open, make: make, vary: varyDb, dump: dump, show: show, SqlError: SqlError, Parser: Parser, lex: lex, plan: plan, KW: KW, KWS: KWS, FN: FN, ALIAS: ALIAS, AGG: AGG, UNITS: UNITS, typeName: typeName, similar: similar,
    groupKey: groupKey, normDate: normDate, normTime: normTime, normDT: normDT, days: days, clean: clean, round: round, fail: fail, strCmp: strCmp, fold: foldStr, MODE: MODE };
})();
if (typeof module !== "undefined") module.exports = SQL;
