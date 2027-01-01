/* Az adatbázisos felület közös elemei: eredménytábla, adatbázis-ábra (táblák és kapcsolatok), adatlap (rendezés, szűrés, keresés)
   és az SQL-szerkesztő. A lekérdezéstervező-rács a js/qbe.js-ben van. */

/* ---- eredménytábla ---- */
var DB_MAX = 100;
function dbCells(res, ac, a, b) {
  return res.rows.slice(a, b).map(function (r) {
    return "<tr>" + r.map(function (v, i) {
      var c = res.cols[i], s = SQL.show(v, c, ac), num = c.t === "int" || c.t === "dec";
      return '<td class="' + (num ? "nu" : "") + (v === null ? " nl" : "") + '">' + (v === null ? (ac ? "" : "NULL") : c.t === "bool" && ac ? '<span aria-label="' + (v ? "Igaz" : "Hamis") + '">' + s + "</span>" : esc(s)) + "</td>";
    }).join("") + "</tr>";
  }).join("");
}
var dbRes = [];   /* a kirakott eredmények a „További sorok” gombhoz */
function dbTable(res, ac, cap) {
  dbRes.push(res);
  var k = dbRes.length - 1, n = res.rows.length;
  return '<div class="rtw" tabindex="0" role="region" aria-label="' + (cap || "Eredménytábla") + '"><table class="rt"><thead><tr>' + res.cols.map(function (c) { return '<th scope="col">' + esc(c.n) + "</th>"; }).join("") +
    "</tr></thead><tbody>" + dbCells(res, ac, 0, DB_MAX) + '</tbody></table></div><p class="rtn">' + (n ? n + " " + (ac ? "rekord" : "sor") : ac ? "Nincs találat (0 rekord)." : "Üres eredmény (0 sor).") +
    (n > DB_MAX ? ', ebből ' + DB_MAX + ' látszik. <button type="button" class="lnk" onclick="dbMore(this,' + k + "," + (ac ? 1 : 0) + ')">Az összes mutatása</button>' : "") + "</p>";
}
function dbMore(b, k, ac) {
  var p = b.parentNode, r = dbRes[k];
  p.previousElementSibling.querySelector("tbody").insertAdjacentHTML("beforeend", dbCells(r, ac, DB_MAX, 5000));
  p.textContent = r.rows.length + (ac ? " rekord" : " sor");
}

/* ---- az adatbázis szerkezete ---- */
function dbCol(s) { var p = s.split(" "); return { n: p[0], t: p[1].replace("?", ""), len: (/ (\d+)\??/.exec(s) || [])[1], pk: / pk/.test(s), ai: / ai/.test(s), ref: (/>(\S+)/.exec(s) || [])[1] }; }
var AC_TYPE = { int: "Szám", dec: "Szám (dupla)", str: "Rövid szöveg", date: "Dátum/Idő", time: "Dátum/Idő", datetime: "Dátum/Idő", bool: "Igen/Nem" };
var MY_TYPE = { int: "INT", dec: "DOUBLE", str: "VARCHAR", date: "DATE", time: "TIME", datetime: "DATETIME", bool: "BOOLEAN" };
function dbType(c, ac) { return ac ? (c.ai && ac !== 2 ? "Számláló" : AC_TYPE[c.t]) : MY_TYPE[c.t] + (c.t === "str" ? "(" + (c.len || 50) + ")" : ""); }
/* a táblák nevei láncban: az összekapcsoltak egymás mellé kerülnek, így a vonal ritkán fut egy harmadik mögött. L: [[tábla, tábla], …] */
function dbOrder(T, L) {
  var nb = function (n) { return L.filter(function (f) { return f[0] !== f[1] && (f[0] === n || f[1] === n); }).map(function (f) { return f[0] === n ? f[1] : f[0]; }); }, seen = [];
  var walk = function (n) { if (seen.indexOf(n) >= 0) return; seen.push(n); nb(n).forEach(walk); };
  T.slice().sort(function (x, y) { return nb(x).length - nb(y).length; }).forEach(walk);
  return seen;
}
/* a táblák kártyái, közöttük a meglévő kapcsolatok vonalai (1 – ∞). norel: a kapcsolatok nem látszanak (ahol azokat a diáknak kell létrehoznia) */
function dbSchema(d, ac, norel) {
  var D = DBS[d], L = [];
  Object.keys(D.t).forEach(function (n) { D.t[n].c.forEach(function (s) { var c = dbCol(s); if (c.ref) L.push([n, c.ref.split(".")[0]]); }); });
  return '<div class="sch">' + (norel ? "" : '<svg class="qbl" aria-hidden="true"></svg>') + dbOrder(Object.keys(D.t), norel ? [] : L).map(function (n) {
    return '<div class="sct"><b class="scn">' + n + '</b><ul>' + D.t[n].c.map(function (s, i) {
      var c = dbCol(s);
      return '<li data-f="' + n + "." + c.n + '"' + (c.ref && !norel ? ' data-r="' + c.ref + '"' : "") + ' title="' + esc(D.t[n].i[i]) + '"><span class="scf">' + (c.pk ? '<span class="pk" title="elsődleges kulcs">🔑</span>' : "") + "<code>" + c.n + "</code></span><small>" + dbType(c, ac) +
        (c.ref && !norel ? '</small><small class="fk">→ ' + c.ref : "") + "</small></li>";
    }).join("") + "</ul></div>";
  }).join("") + "</div>";
}
function dbLines(b) {
  var s = b.querySelector(".qbl"); if (!s || !b.clientWidth) return;
  var A = b.getBoundingClientRect(), h = "", lane = 0, C = [].map.call(b.querySelectorAll(".sct"), function (x) { return x.getBoundingClientRect(); });
  var pt = function (li) { var K = li.closest(".sct").getBoundingClientRect(), L = li.getBoundingClientRect(); return { l: K.left - A.left, r: K.right - A.left, t: K.top, y: L.top - A.top + 13 }; };
  b.querySelectorAll("li[data-r]").forEach(function (li) {
    var z = b.querySelector('li[data-f="' + li.dataset.r + '"]'); if (!z) return;
    var p = pt(z), q = pt(li), d, dp = 1, dq = 1;   /* p: az „1”, q: a „∞” oldal */
    if (Math.abs(p.t - q.t) < 2 && p.l !== q.l) { if (p.r < q.l) dq = -1; else dp = -1; }
    var x1 = dp > 0 ? p.r : p.l, x2 = dq > 0 ? q.r : q.l;
    if (dp !== dq) d = "M" + x1 + " " + p.y + "h" + dp * 14 + "L" + (x2 + dq * 14) + " " + q.y + "H" + x2;
    else {   /* egymás alatti kártyák vagy önmagára mutató tábla: a vonal a kártyák jobb szélén kerül */
      var y0 = Math.min(p.y, q.y) + A.top, y1 = Math.max(p.y, q.y) + A.top, m = 0;
      C.forEach(function (c) { if (c.bottom > y0 && c.top < y1 && c.right - A.left >= Math.min(p.l, q.l)) m = Math.max(m, c.right - A.left); });
      if (z.parentNode === li.parentNode) m = p.r + 6;
      m = Math.min(m + 18 + 6 * (lane++ % 3), b.clientWidth - 1);
      d = "M" + x1 + " " + p.y + "H" + m + "V" + q.y + "H" + x2;
    }
    h += '<path class="ln" d="' + d + '"/><text x="' + (x1 + dp * 8) + '" y="' + (p.y - 4) + '">1</text><text x="' + (x2 + dq * 8) + '" y="' + (q.y - 4) + '">∞</text>';
  });
  s.innerHTML = h;
}
/* a frissen megjelenő ábrák megrajzolása, és újrarajzolás, ha változik a méretük (kinyitás, ablakméret, nyomtatás) */
if (window.ResizeObserver) {
  var SCH_RO = new ResizeObserver(function (L) { L.forEach(function (x) { dbLines(x.target); }); });
  new MutationObserver(function () { document.querySelectorAll(".sch:not([data-ro])").forEach(function (b) { b.dataset.ro = 1; SCH_RO.observe(b); }); }).observe(document.documentElement, { childList: true, subtree: true });
}
/* Az adatbázis doboza a feladatok fölött: a táblák neve (kattintásra felugró ablakban nyílnak meg) és a lenyitható szerkezet */
var TBI = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M1.5 2.5h13v11h-13zM1.5 6h13M1.5 9.7h13M6 6v7.5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
function dbBox(d, ac, open, norel) {
  if (!d) return "";
  var D = DBS[d];
  return '<div class="dbx"><div class="dbh"><b>🗄️ ' + esc(D.c) + '</b><span class="dbts" role="group" aria-label="Táblák megnyitása">' + Object.keys(D.t).map(function (n) { return '<button type="button" class="tbt" onclick="dbWin(\'' + d + "','" + n + "'," + (ac ? 1 : 0) + ')" title="A(z) ' + n + ' tábla adatai külön ablakban">' + TBI + n + "</button>"; }).join("") +
    '</span></div><details' + (open ? " open" : "") + '><summary>Az adatbázis szerkezete' + (norel ? "" : " és kapcsolatai") + "</summary><p>" + esc(D.d) + "</p>" + dbSchema(d, ac, norel) + "</details></div>";
}
/* ---- a táblák adatai felugró ablakban: nem takarja le az oldalt, a címsoránál fogva arrébb húzható, így megoldás közben is nyitva maradhat ---- */
var DBW = { x: null, y: null };   /* az ablak utolsó helye */
function dbWin(d, n, ac) {
  var w = $("dbw"), D = DBS[d], T = Object.keys(D.t), ret = document.activeElement;
  if (!w || w.dataset.d !== d || w.dataset.ac !== String(ac)) {
    if (w) w.remove();
    w = document.createElement("div"); w.id = "dbw"; w.className = "dbw"; w.dataset.d = d; w.dataset.ac = ac;
    w.setAttribute("role", "dialog"); w.setAttribute("aria-label", D.c + ": a táblák adatai");
    w.innerHTML = '<div class="dbwh"><b>🗄️ ' + esc(D.c) + '</b><button type="button" class="dbwx" onclick="dbWinX()" aria-label="Az ablak bezárása" title="Bezárás (Esc)">✕</button></div><div class="dbwt" role="group" aria-label="Táblák">' +
      T.concat("").map(function (t) { return '<button type="button" data-t="' + t + '" onclick="dbWinT(\'' + t + '\')">' + (t ? TBI + t : "ℹ️ A mezők jelentése") + "</button>"; }).join("") + '</div><div class="dbwb">' + T.concat("").map(function (t) { return '<div data-p="' + t + '" hidden></div>'; }).join("") + "</div>";
    w.addEventListener("keydown", function (e) { if (e.key === "Escape") dbWinX(); });
    document.body.appendChild(w); dbWinDrag(w);
    if (DBW.x != null) { w.style.left = Math.max(0, Math.min(DBW.x, innerWidth - w.offsetWidth)) + "px"; w.style.top = Math.max(0, Math.min(DBW.y, innerHeight - 120)) + "px"; w.style.right = w.style.bottom = "auto"; }
  }
  if (!w.contains(ret)) w.ret = ret;
  dbWinT(n);
  w.querySelector('.dbwt [aria-pressed="true"]').focus({ preventScroll: true });
}
function dbWinT(n) {
  var w = $("dbw"), d = w.dataset.d, D = DBS[d], b = w.querySelector('[data-p="' + n + '"]'); dsMenuX();
  if (!b.innerHTML) b.innerHTML = n ? dsHtml(d, n, +w.dataset.ac) : Object.keys(D.t).map(function (t) { return "<p><b>" + t + "</b></p><ul>" + D.t[t].c.map(function (s, i) { return "<li><code>" + s.split(" ")[0] + "</code>: " + esc(D.t[t].i[i]) + "</li>"; }).join("") + "</ul>"; }).join("");
  w.querySelectorAll("[data-p]").forEach(function (x) { x.hidden = x !== b; });
  w.querySelectorAll("[data-t]").forEach(function (x) { var on = x.dataset.t === n; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
}
function dbWinX() { var w = $("dbw"); if (!w) return; w.remove(); if (w.ret && w.ret.isConnected) w.ret.focus({ preventScroll: true }); }
function dbWinDrag(w) {
  var h = w.querySelector(".dbwh");
  h.addEventListener("pointerdown", function (e) {
    if (e.button || e.target.closest("button") || innerWidth <= 700) return;
    var r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; e.preventDefault();
    function mv(ev) { DBW.x = Math.max(0, Math.min(ev.clientX - dx, innerWidth - r.width)); DBW.y = Math.max(0, Math.min(ev.clientY - dy, innerHeight - 50)); w.style.left = DBW.x + "px"; w.style.top = DBW.y + "px"; w.style.right = w.style.bottom = "auto"; }
    function up() { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); }
    addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  });
}

/* ---- adatlap: egy tábla adatai rendezéssel, szűréssel és kereséssel, mint az Access Adatlap nézetében ---- */
var DS = {}, DSN = 0;
function dsHtml(d, n, ac) {
  var T = DBS[d].t[n], id = "ds" + (++DSN), cols = T.c.map(dbCol);
  DS[id] = { cols: cols, all: T.r, ac: ac, s: -1, desc: false, f: {}, q: "", n: n };
  return '<div class="ds" id="' + id + '"><div class="dsb"><label>🔍 <input type="search" class="o" placeholder="Keresés a táblában…" oninput="dsQ(\'' + id + '\',this.value)"></label>' +
    '<button type="button" class="btn gh" onclick="dsClear(\'' + id + '\')">Szűrők törlése</button></div><div class="dsv">' + dsBody(id) + "</div></div>";
}
/* egy mező szűrője: o.f[i] = { in: [megengedett értékek] vagy null, op: feltétel, v: érték }; a hiányzó érték egyik feltételnek sem felel meg */
var DS_OPS = { str: [["=", "egyenlő"], ["<>", "nem egyenlő"], ["kezd", "ezzel kezdődik"], ["veg", "erre végződik"], ["tart", "tartalmazza"], ["ntart", "nem tartalmazza"]],
  num: [["=", "egyenlő"], ["<>", "nem egyenlő"], ["<", "kisebb, mint"], ["<=", "legfeljebb"], [">", "nagyobb, mint"], [">=", "legalább"]],
  date: [["=", "egyenlő"], ["<>", "nem egyenlő"], ["<", "korábbi, mint"], ["<=", "legkésőbb"], [">", "későbbi, mint"], [">=", "legkorábban"]] };
function dsKind(c) { return /int|dec/.test(c.t) ? "num" : /date|time/.test(c.t) ? "date" : c.t === "bool" ? "" : "str"; }
function dsVal(c, v) {   /* a beírt érték a tárolt alakban, vagy null, ha nem értelmezhető */
  v = v.trim(); if (!v) return null;
  if (dsKind(c) === "num") { v = v.replace(/\s/g, "").replace(",", "."); return isNaN(v) ? null : +v; }
  if (dsKind(c) === "date") { v = v.replace("T", " "); return /:\d\d$/.test(v) && !/:\d\d:\d\d$/.test(v) ? v + ":00" : v; }
  return v;
}
function dsHit(c, F, v) {
  if (F.in && F.in.indexOf(String(v)) < 0) return false;
  if (!F.op) return true;
  if (v === null) return false;
  var w = F.v, a = String(v).toLowerCase(), b = String(w).toLowerCase(), d = typeof v === "number" ? v - w : dsKind(c) === "str" ? SQL.strCmp(v, w) : v < w ? -1 : v > w ? 1 : 0;
  switch (F.op) {
    case "=": return d === 0; case "<>": return d !== 0; case "<": return d < 0; case "<=": return d <= 0; case ">": return d > 0; case ">=": return d >= 0;
    case "kezd": return a.indexOf(b) === 0; case "veg": return a.slice(-b.length) === b; case "tart": return a.indexOf(b) >= 0; default: return a.indexOf(b) < 0;
  }
}
function dsRows(o) {
  var R = o.all.filter(function (r) {
    if (o.q && !r.some(function (v, i) { return v !== null && SQL.fold(SQL.show(v, o.cols[i], 1)).indexOf(SQL.fold(o.q)) >= 0; })) return false;
    if (!o.off) for (var k in o.f) if (!dsHit(o.cols[k], o.f[k], r[k])) return false;
    return true;
  });
  if (o.s >= 0) R = R.slice().sort(function (a, b) { var x = a[o.s], y = b[o.s], c = x === null || y === null ? (x === y ? 0 : x === null ? -1 : 1) : typeof x === "number" ? x - y : SQL.strCmp(x, y); return o.desc ? -c : c; });
  return R;
}
function dsBody(id) {
  var o = DS[id], R = dsRows(o), nf = Object.keys(o.f).length;
  return '<div class="rtw" tabindex="0" role="region" aria-label="A(z) ' + o.n + ' tábla adatai"><table class="rt"><thead><tr>' + o.cols.map(function (c, i) {
    var on = o.f[i] && !o.off;
    return '<th scope="col" aria-sort="' + (o.s === i ? (o.desc ? "descending" : "ascending") : "none") + '"><span class="dshw"><button type="button" class="dsh" onclick="dsSort(\'' + id + "'," + i + ')" title="Rendezés a(z) ' + c.n + ' mező szerint">' + c.n + '<span aria-hidden="true">' + (o.s === i ? (o.desc ? " ↓" : " ↑") : "") + '</span></button><button type="button" class="dsa' + (on ? " on" : "") + '" data-i="' + i + '" onclick="dsMenu(\'' + id + "'," + i + ',this)" aria-haspopup="dialog" aria-label="' + c.n + ": rendezés és szűrés" + (on ? " (szűrve)" : "") + '" title="Rendezés és szűrés"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="' + (on ? "M2 3h12L9.5 8.5V13l-3 1.5v-6z" : "M4 6l4 5 4-5z") + '" fill="currentColor"/></svg></button></span></th>';
  }).join("") + "</tr></thead><tbody>" + R.slice(0, 200).map(function (r) {
    return "<tr>" + r.map(function (v, i) { var c = o.cols[i]; return '<td class="' + (/int|dec/.test(c.t) ? "nu" : "") + (v === null ? " nl" : "") + (o.f[i] && !o.off ? " fl" : "") + '" ondblclick="dsF(\'' + id + "'," + i + ',this)" data-v="' + esc(String(v)).replace(/"/g, "&quot;") + '" title="Dupla kattintás: szűrés erre az értékre">' + (v === null ? (o.ac ? "" : "NULL") : esc(SQL.show(v, c, o.ac))) + "</td>"; }).join("") + "</tr>";
  }).join("") + '</tbody></table></div><p class="rtn">Rekord: ' + R.length + " / " + o.all.length + " · " + (nf ? '<button type="button" class="dst' + (o.off ? "" : " on") + '" aria-pressed="' + !o.off + '" onclick="dsTog(\'' + id + '\')" title="Szűrő váltása">' + (o.off ? "Nincs szűrve" : "Szűrt") + "</button>" : "Nincs szűrő") + (R.length > 200 ? " (az első 200 látszik)" : "") + "</p>";
}
function dsUp(id) { var e = $(id); if (e) { var w = e.querySelector(".rtw"), l = w ? w.scrollLeft : 0; e.querySelector(".dsv").innerHTML = dsBody(id); e.querySelector(".rtw").scrollLeft = l; } }
function dsSort(id, i) { var o = DS[id]; if (o.s === i) { if (o.desc) o.s = -1; else o.desc = true; } else { o.s = i; o.desc = false; } dsUp(id); }
function dsF(id, i, td) { var o = DS[id], v = td.dataset.v, F = o.f[i]; if (F && !F.op && F.in && F.in.length === 1 && F.in[0] === v) delete o.f[i]; else o.f[i] = { in: [v], op: "", v: "" }; o.off = false; dsUp(id); }
function dsQ(id, v) { DS[id].q = v; dsUp(id); }
function dsTog(id) { DS[id].off = !DS[id].off; dsUp(id); var b = $(id).querySelector(".dst"); if (b) b.focus(); }
function dsClear(id) { var o = DS[id]; o.f = {}; o.off = false; o.q = ""; o.s = -1; $(id).querySelector("input").value = ""; dsMenuX(); dsUp(id); }

/* a mezőnév melletti nyíl menüje: rendezés, feltétel és értéklista, mint az Accessben */
function dsMenuX(back) {
  var m = $("dsm"); if (!m) return;
  var e = $(m.dataset.d), b = back && e && e.querySelector('.dsa[data-i="' + m.dataset.i + '"]'); m.remove(); if (b) b.focus();
}
function dsMenu(id, i, b) {
  var was = $("dsm"), same = was && was.dataset.d === id && +was.dataset.i === i; dsMenuX(); if (same) return;
  var o = DS[id], c = o.cols[i], F = o.f[i] || { in: null, op: "", v: "" }, K = dsKind(c), S = {}, V = [], call = function (f) { return ' onclick="' + f + "('" + id + "'," + i; };
  o.all.forEach(function (r) { var k = String(r[i]); if (!S[k]) { S[k] = 1; V.push(r[i]); } });
  V.sort(function (x, y) { return x === null ? -1 : y === null ? 1 : typeof x === "number" ? x - y : SQL.strCmp(x, y); });
  var nm = K === "num" ? ["Kicsitől a nagyig", "Nagytól a kicsiig", "Számszűrő"] : K === "date" ? ["Régebbitől az újabbig", "Újabbtól a régebbiig", "Dátumszűrő"] : ["Rendezés A–Z", "Rendezés Z–A", "Szövegszűrő"];
  var ty = c.t === "date" ? "date" : c.t === "time" ? "time" : c.t === "datetime" ? "datetime-local" : "text";
  var m = document.createElement("div"); m.id = "dsm"; m.className = "dsm"; m.dataset.d = id; m.dataset.i = i;
  m.setAttribute("role", "dialog"); m.setAttribute("aria-label", c.n + ": rendezés és szűrés");
  m.innerHTML = '<button type="button" class="dsi"' + call("dsSet") + ',false)">↑ ' + nm[0] + '</button><button type="button" class="dsi"' + call("dsSet") + ',true)">↓ ' + nm[1] + "</button>" +
    '<button type="button" class="dsi"' + (o.f[i] ? "" : " disabled") + call("dsDrop") + ')">✕ A(z) ' + c.n + " szűrőjének törlése</button>" +
    (K ? '<p class="rl">' + nm[2] + '</p><select id="dsmo" class="o" aria-label="Feltétel"><option value="">– nincs feltétel –</option>' + DS_OPS[K].map(function (x) { return '<option value="' + esc(x[0]).replace(/"/g, "&quot;") + '"' + (x[0] === F.op ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + '</select><input id="dsmv" class="o" type="' + ty + '"' + (ty.indexOf("time") >= 0 ? ' step="1"' : "") + (K === "num" ? ' inputmode="decimal"' : "") + ' aria-label="Érték" placeholder="érték" value="' + esc(F.op ? String(F.v).replace(ty === "datetime-local" ? " " : "\u0000", "T").replace(K === "num" ? "." : "\u0000", ",") : "").replace(/"/g, "&quot;") + '">' : "") +
    '<p class="rl">Megjelenő értékek</p><div class="dsl"><label><input type="checkbox" id="dsma"' + (F.in ? "" : " checked") + '> <span>(Az összes kijelölése)</span></label>' + V.map(function (v) { return '<label><input type="checkbox" class="dsc" value="' + esc(String(v)).replace(/"/g, "&quot;") + '"' + (!F.in || F.in.indexOf(String(v)) >= 0 ? " checked" : "") + "> <span>" + (v === null ? "(Üres)" : c.t === "bool" ? (v ? "Igaz" : "Hamis") : esc(SQL.show(v, c, o.ac)) || "(üres szöveg)") + "</span></label>"; }).join("") + "</div>" +
    '<p class="fb" id="dsme" role="alert"></p><div class="rb"><button type="button" class="btn"' + call("dsOk") + ')">OK</button><button type="button" class="btn gh" onclick="dsMenuX(1)">Mégse</button></div>';
  var e = $(id), box = e.getBoundingClientRect(), r = b.getBoundingClientRect(); e.appendChild(m);
  m.style.top = r.bottom - box.top + 4 + "px"; m.style.left = Math.max(0, Math.min(r.right - box.left - 40, box.width - m.offsetWidth)) + "px";
  m.addEventListener("change", function (ev) {
    var L = [].slice.call(m.querySelectorAll(".dsc"));
    if (ev.target.id === "dsma") L.forEach(function (x) { x.checked = ev.target.checked; });
    else if (ev.target.className === "dsc") $("dsma").checked = L.every(function (x) { return x.checked; });
    else if (ev.target.id === "dsmo" && ev.target.value) $("dsmv").focus();
  });
  m.addEventListener("keydown", function (ev) { if (ev.key === "Escape") { ev.stopPropagation(); dsMenuX(1); } else if (ev.key === "Enter" && ev.target.tagName === "INPUT") { ev.preventDefault(); dsOk(id, i); } });
  m.querySelector("button").focus({ preventScroll: true });
}
addEventListener("pointerdown", function (e) { var m = $("dsm"); if (m && !m.contains(e.target) && !(e.target.closest && e.target.closest(".dsa"))) dsMenuX(); });
function dsBack(id, i) { dsMenuX(); dsUp(id); var b = $(id).querySelector('.dsa[data-i="' + i + '"]'); if (b) b.focus({ preventScroll: true }); }
function dsSet(id, i, desc) { DS[id].s = i; DS[id].desc = desc; dsBack(id, i); }
function dsDrop(id, i) { delete DS[id].f[i]; dsBack(id, i); }
function dsOk(id, i) {
  var o = DS[id], c = o.cols[i], L = [].slice.call($("dsm").querySelectorAll(".dsc")), X = L.filter(function (x) { return x.checked; }).map(function (x) { return x.value; }), op = $("dsmo") ? $("dsmo").value : "", raw = $("dsmv") ? $("dsmv").value : "", v = op ? dsVal(c, raw) : "";
  if (op && v === null) { $("dsme").textContent = dsKind(c) === "num" ? "Írj be egy számot a feltételhez!" : "Add meg a feltételhez tartozó értéket!"; $("dsmv").focus(); return; }
  if (!op && raw.trim()) { $("dsme").textContent = "Válassz feltételt az értékhez!"; $("dsmo").focus(); return; }
  if (!X.length) { $("dsme").textContent = "Legalább egy értéket jelölj ki!"; return; }
  if (X.length === L.length && !op) delete o.f[i]; else o.f[i] = { in: X.length === L.length ? null : X, op: op, v: v };
  o.off = false; dsBack(id, i);
}

/* ---- hibaüzenet: az eredeti szöveg és „emberi nyelven” ---- */
function dbErr(e, ac) {
  return '<div class="hb er" role="alert"><b>⚠️ ' + (ac ? "Az Access hibaüzenete" : "A MariaDB hibaüzenete") + '</b><code class="hbe">' + esc(ac ? e.message : "#" + e.code + " - " + e.en) + "</code>" + (e.hu ? "<p><span>Emberi nyelven:</span> " + e.hu + "</p>" : "") + "</div>";
}

/* ---- SQL-szerkesztő ---- */
var editors = {}, RN_N = 0, DRAFT = {};   /* DRAFT: a félbehagyott megoldások, amíg az oldal nyitva van */
var QUICK_KEYS = [["SELECT ", "SELECT"], ["FROM ", "FROM"], ["WHERE ", "WHERE"], ["*", "*"], ["=", "="], ["<", "<"], [">", ">"], ["'", "'"], ["%", "%"], ["(", "("], [")", ")"], [",", ","], [".", "."], [";", ";"], ["_", "_"]];
/* opt: { db: adatbázis neve vagy "", task: [p, j], q: feladat, cb: függvény(eredmény), free: szabad szerkesztő (az adatbázis megőrzi az állapotát), ck: ellenőrzés gomb } */
function sqHtml(code, opt) {
  opt = opt || {};
  var id = "rn" + (++RN_N), dk = opt.task ? qkeyS(opt.task) : opt.dk || null, cur = dk && DRAFT[dk] != null ? DRAFT[dk] : code;
  editors[id] = { orig: code, task: opt.task || null, q: opt.q || null, db: opt.db || "", cb: opt.cb || null, free: opt.free, S: opt.S || null, dk: dk };
  return '<div class="rn sqe" id="' + id + '"><div class="ed"><pre class="hlp" aria-hidden="true"></pre>' +
    '<textarea wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="SQL-utasítás" aria-describedby="' + id + 'h" rows="' + Math.max(5, Math.min(16, cur.split("\n").length + 1)) +
      '" oninput="rnSync(\'' + id + '\')" onscroll="rnScroll(\'' + id + '\')" onkeydown="rnKey(event,\'' + id + '\')">' + esc(cur) + "</textarea></div>" +
    '<p class="kbh" id="' + id + 'h">Ctrl+Enter: futtatás · Tab: behúzás (Esc után a Tab továbblép)</p>' +
    '<div class="qk" role="toolbar" aria-label="Gyorsbillentyűk">' + QUICK_KEYS.map(function (q, n) { return '<button type="button" onmousedown="event.preventDefault()" onclick="rnQuick(\'' + id + "'," + n + ')">' + esc(q[1]) + "</button>"; }).join("") + "</div>" +
    '<div class="rb"><button class="btn" onclick="sqRun(\'' + id + '\')">▶ Futtatás</button>' +
    (opt.ck ? '<button class="btn ck" onclick="sqCheck(\'' + id + '\')">✔ Ellenőrzés</button>' : "") +
    '<button class="btn gh" onclick="rnReset(\'' + id + '\')">↺ Eredeti</button>' +
    (opt.free ? '<button class="btn gh" onclick="sqSave(\'' + id + '\')" title="Letöltés .sql fájlként">💾 Letöltés</button><label class="btn gh fl" title="Saját .sql fájl megnyitása">📎 Megnyitás<input type="file" accept=".sql,.txt,text/plain" onchange="sqFile(event,\'' + id + '\')" hidden></label><button class="btn gh" onclick="sqShare(\'' + id + '\')">🔗 Megosztás linkkel</button>' : "") +
    '</div><div class="rres" aria-live="polite"></div><div class="rout2"></div></div>';
}
function qkeyS(t) { return t[0] === "0-0" || t[0] === "0-1" ? t.join("/") : qkey(t[0], t[1]); }
function rnSync(id) { var r = $(id), t = r.querySelector("textarea"); r.querySelector(".hlp").innerHTML = highlight(t.value) + "\n"; rnScroll(id); if (editors[id].dk) DRAFT[editors[id].dk] = t.value; }
function rnScroll(id) { var r = $(id), t = r.querySelector("textarea"), h = r.querySelector(".hlp"); h.scrollTop = t.scrollTop; h.scrollLeft = t.scrollLeft; }
function rnPut(t, s) { t.focus(); if (!document.execCommand || !document.execCommand("insertText", false, s)) { var a = t.selectionStart; t.value = t.value.slice(0, a) + s + t.value.slice(t.selectionEnd); t.selectionStart = t.selectionEnd = a + s.length; } }
function rnQuick(id, n) { rnPut($(id).querySelector("textarea"), QUICK_KEYS[n][0]); rnSync(id); }
function rnKey(e, id) {
  var E = editors[id], t = e.target;
  if (e.key === "Escape") { E.esc = 1; return; }
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); sqRun(id); return; }
  if (e.key === "Tab" && !E.esc && !e.shiftKey) { e.preventDefault(); rnPut(t, "  "); rnSync(id); }
  E.esc = 0;
}
function rnInit(root) { (root || document).querySelectorAll(".sqe").forEach(function (r) { if (editors[r.id]) rnSync(r.id); }); (root || document).querySelectorAll(".qb").forEach(function (r) { qbDraw(r.id); }); }
function rnReset(id) { $(id).querySelector("textarea").value = editors[id].orig; rnSync(id); sqOut(id, "", ""); }
function sqVal(id) { return $(id).querySelector("textarea").value; }
function sqOut(id, a, b) { var r = $(id); r.querySelector(".rres").innerHTML = a; r.querySelector(".rout2").innerHTML = b; }
/* több utasítás eredménye egymás után */
function sqResults(L) {
  return L.map(function (x, i) {
    var h = L.length > 1 ? '<pre class="sqs">' + highlight(x.src || "") + "</pre>" : "";
    if (x.ok) return h + '<p class="okl">✅ ' + esc(x.ok) + "</p>";
    return h + dbTable(x) + (x.warn && x.warn.length ? '<p class="wnl">⚠️ A(z) <code>' + x.warn.map(esc).join("</code>, <code>") + "</code> mező sem a <code>GROUP BY</code>-ban, sem aggregáló függvényben nem szerepel: a MariaDB csoportonként egy <b>tetszőleges</b> értéket mutat belőle.</p>" : "");
  }).join("");
}
function sqSess(E) { return SQL.open(E.db ? [SQL.make(DBS[E.db])] : []); }
function sqRun(id) {
  var E = editors[id], s = sqVal(id), S = E.free ? E.S || (E.S = sqSess(E)) : sqSess(E);
  if (!s.trim()) { sqOut(id, '<span class="bd">Még nem írtál utasítást.</span>', ""); return; }
  State.rn = (State.rn || 0) + 1; checkBadges(); save();
  try {
    var L = S.run(s), dml = !E.free && L.some(function (x) { return x.ok; });
    sqOut(id, "", sqResults(L) + (dml ? '<p class="kbh">Minden futtatás az eredeti adatbázisból indul, így nyugodtan kísérletezhetsz.' + (L.some(function (x) { return x.cols; }) ? "" : " Ha látni szeretnéd a változást, írj a végére egy <code>SELECT</code>-et is.") + "</p>" : ""));
    if (E.free && window.sqFreeUp) sqFreeUp(E);
  } catch (e) {
    if (!(e instanceof SQL.SqlError)) throw e;
    sqOut(id, "", (e.done ? sqResults(e.done) : "") + dbErr(e)); sqMark(id, e);
    if (E.free && window.sqFreeUp) sqFreeUp(E);
  }
}
/* a kurzor a hiba helyére ugrik */
function sqMark(id, e) { if (e.pos > 0) { var t = $(id).querySelector("textarea"); try { t.setSelectionRange(e.pos, Math.min(t.value.length, e.pos + 1)); } catch (x) {} } }
function sqCheck(id) {
  var E = editors[id], s = sqVal(id);
  if (E.task && locked(E.task[0], E.task[1]) && !reviewMode) return;
  if (!s.trim()) { sqOut(id, '<span class="bd">Még nem írtál megoldást.</span>', ""); return; }
  dbVerdict(id, CHK.task(E.q, s), false);
}
/* az ellenőrzés eredményének kiírása; helyes válasznál a feladat lezárása */
function dbVerdict(id, r, ac) {
  var E = editors[id], tab = r.res ? dbTable(r.res, ac) : "";
  if (E.cb) return E.cb(r, id);
  if (E.task && E.task[0] === "0-0" && LAP && LAP.nf) { lapTry(E.task[1], r.ok, r); return; }
  if (r.ok) { sqOut(id, '<span class="gd">✔ Helyes megoldás! Több különböző adattal is kipróbáltam.</span>', tab); if (E.task) onCorrect(E.task[0], E.task[1]); }
  else { if (E.task) bad(E.task[0], E.task[1]); sqOut(id, r.err ? "" : '<div class="bdm"><b>Még nem jó.</b> ' + r.msg + "</div>", (r.err ? dbErr(r.err, ac) : "") + tab); }
}
function dlFile(name, txt, type) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: type || "text/plain;charset=utf-8" })); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }
function sqSave(id) { State.sv = (State.sv || 0) + 1; checkBadges(); save(); dlFile("lekerdezes.sql", sqVal(id)); toast("Letöltve: lekerdezes.sql"); }
function sqFile(e, id) { var f = e.target.files[0]; e.target.value = ""; if (!f) return; if (f.size > 2e6) return toast("Ez a fájl túl nagy (legfeljebb 2 MB)."); f.text().then(function (t) { $(id).querySelector("textarea").value = t.replace(/\r/g, ""); rnSync(id); toast("Megnyitva: " + f.name); }); }
function b64e(t) { var b = new TextEncoder().encode(t), s = ""; b.forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function b64d(t) { var s = atob(t.replace(/-/g, "+").replace(/_/g, "/")), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new TextDecoder().decode(b); }
function copyLink(h) { var u = location.href.split("#")[0] + h; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { toast("A link a vágólapra került."); }).catch(function () { prompt("Másold ki a linket:", u); }); }
function sqShare(id) { if (editors[id].db && DBS[editors[id].db].own) return toast("Saját adatbázisra épülő kód nem osztható meg linkkel, mert az adatok csak nálad vannak meg."); copyLink("#q=" + b64e(JSON.stringify({ d: editors[id].db, s: sqVal(id) }))); }
/* „Kipróbálom” gomb a példák alatt: a szerkesztő az alsó gombbal (és ugyanezzel a gombbal is) bezárható */
function rnTry(b, k) {
  var x = tryCodes[k], box = b.closest(".trys").nextElementSibling;
  if (box.innerHTML) return rnTryX(box);
  box.innerHTML = (x.k === "racs" ? qbHtml(x.g, { db: x.db }) + dbBox(x.db, 1) : sqHtml(x.s, { db: x.db }) + dbBox(x.db, 0)) + '<div class="rb"><button type="button" class="btn gh" onclick="rnTryX(this.closest(\'.rnbox\'))">✕ Bezárás</button></div>';
  b.textContent = "✕ Bezárás"; b.setAttribute("aria-expanded", "true");
  rnInit(box);
  if (x.k === "racs") qbView(box.querySelector(".qb").id, "ds"); else sqRun(box.querySelector(".rn").id);
}
function rnTryX(box) {
  var b = box.previousElementSibling.querySelector(".try");
  box.innerHTML = ""; b.textContent = "▶ Kipróbálom"; b.setAttribute("aria-expanded", "false");
  b.focus({ preventScroll: true });
  if (b.getBoundingClientRect().top < 0) b.scrollIntoView({ block: "center" });
}
