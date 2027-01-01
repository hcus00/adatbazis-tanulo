/* A lekérdezéstervező felülete az Access mintájára: táblák és kapcsolatok fent, a tervezőrács lent, alatta az élő SQL-fordítás.
   A fordítást és a futtatást a js/engine/access.js végzi. Ugyanez a felület adja a Kapcsolatok ablakot is (opt.rel).

   qbHtml(rács vagy rövid leírás vagy null, { db, task: [p, j], q, cb, ck: ellenőrzés gomb, free: szabad műhely, rel: Kapcsolatok ablak }) */
function qbHtml(g, opt) {
  var id = "qb" + (++RN_N), D = SQL.make(DBS[opt.db]), dk = opt.task ? qkeyS(opt.task) : opt.dk ? opt.dk + "g" : null, q = opt.q || {};
  var E = editors[id] = { qb: 1, D: D, dbn: opt.db, task: opt.task || null, q: opt.q || null, cb: opt.cb || null, rel: opt.rel, free: opt.free, sv: opt.free || q.sv || opt.help, help: opt.help, view: "d", my: true, dk: dk, vw: {} };
  if (opt.rel) { E.fk = QBE.autoJoins(relAll(), D); D.tables.forEach(function (t) { t.fks = []; }); }
  function relAll() { var x = QBE.empty(); D.tables.forEach(function (t) { x.tables.push({ name: t.name, alias: t.name }); }); return x; }
  if (q.vw) CHK.addViews(D, q);
  E.g0 = opt.rel ? relAll() : typeof g === "string" ? QBE.parse(g, D) : g || QBE.empty();
  if (opt.rel) { var ord = dbOrder(E.g0.tables.map(function (t) { return t.alias; }), E.fk.map(function (f) { return [f.a, f.b]; })); E.g0.tables.sort(function (x, y) { return ord.indexOf(x.alias) - ord.indexOf(y.alias); }); }
  E.g = dk && DRAFT[dk] ? DRAFT[dk] : QBE.clone(E.g0);
  if (E.g.vw) CHK.addViews(D, E.g);
  var b = function (act, txt, ttl, cls) { return '<button type="button" class="qbt ' + (cls || "") + '" onclick="' + act + "('" + id + '\')"' + (ttl ? ' title="' + ttl + '"' : "") + ">" + txt + "</button>"; };
  return '<div class="rn qb' + (opt.rel ? " rel" : "") + '" id="' + id + '"><div class="qbb" role="toolbar" aria-label="' + (opt.rel ? "Kapcsolatok" : "Lekérdezéstervezés") + '">' +
    (opt.rel ? b("qbJoinNew", "🔗 Kapcsolat létrehozása", "Két mező összekötése listából választva") :
      '<span class="qbv" role="group" aria-label="Nézet">' + [["d", "Tervező"], ["ds", "Adatlap"], ["sql", "SQL"]].map(function (v) { return '<button type="button" class="qbt" data-v="' + v[0] + '" onclick="qbView(\'' + id + "','" + v[0] + "')\">" + v[1] + "</button>"; }).join("") + "</span>" +
      b("qbTabAdd", "＋ Tábla", "Táblák hozzáadása: tábla vagy mentett lekérdezés") + b("qbJoinNew", "🔗 Illesztés", "Két tábla összekapcsolása listából választva") + b("qbTot", "Σ Összesítés", "Az Összesítés sor be- és kikapcsolása", "tot") +
      b("qbDist", "Egyedi értékek", "Az ismétlődő sorok elhagyása. Az Accessben: Tulajdonságlap → Egyedi értékek: Igen", "dst") + '<label class="qbtop" title="Az Accessben: Tulajdonságlap → Csúcsérték">Csúcsérték <input type="number" min="0" max="999" placeholder="összes" onchange="qbTop(\'' + id + '\',this.value)" aria-label="Csúcsérték: ennyi sort mutasson"></label>') +
    '</div><div class="qbd"><div class="qba"><svg class="qbl"></svg><div class="qbc"></div></div>' + (opt.rel ? "" : '<div class="qbg" tabindex="-1"></div>') + "</div>" +
    (opt.rel ? "" : '<div class="qbs"></div>') + '<div class="qbo"></div>' + (opt.help ? '<div class="qbh dbt"></div>' : "") +
    '<div class="rb">' + (opt.rel ? "" : '<button class="btn" onclick="qbView(\'' + id + '\',\'ds\')">▶ Futtatás</button>') + (opt.ck ? '<button class="btn ck" onclick="qbCheck(\'' + id + '\')">✔ Ellenőrzés</button>' : "") +
    '<button class="btn gh" onclick="qbReset(\'' + id + '\')">↺ Újrakezdem</button>' + (E.sv ? '<button class="btn gh" onclick="qbSave(\'' + id + '\')">💾 ' + (opt.help ? "Mentés segédlekérdezésként" : "Lekérdezés mentése") + "</button>" : "") +
    (opt.free ? '<button class="btn gh" onclick="qbShare(\'' + id + '\')">🔗 Megosztás linkkel</button>' : "") + '</div><div class="rres" aria-live="polite"></div><div class="rout2"></div></div>';
}
function qbKeep(id) { var E = editors[id]; if (E.dk) DRAFT[E.dk] = E.g; }
function qbReset(id) { var E = editors[id], vw = E.help && E.g.vw; E.g = QBE.clone(E.g0); if (vw) E.g.vw = vw; E.view = "d"; qbKeep(id); sqOut(id, "", ""); qbDraw(id); }
function qbFieldsOf(E, t) { return QBE.source(E.D, t.name).cols; }
function qbTab(E, a) { return E.g.tables.filter(function (t) { return t.alias === a; })[0]; }

/* ---- kirajzolás ---- */
function qbDraw(id) {
  var E = editors[id], r = $(id); if (!r) return;
  r.querySelectorAll("[data-v]").forEach(function (b) { b.classList.toggle("on", b.dataset.v === E.view); b.setAttribute("aria-pressed", b.dataset.v === E.view); });
  r.querySelector(".qbd").hidden = E.view !== "d";
  if (E.help) qbHelp(id);
  if (E.rel) { qbTabs(id); return; }
  var t = r.querySelector(".tot"), d = r.querySelector(".dst"); t.classList.toggle("on", E.g.totals); t.setAttribute("aria-pressed", !!E.g.totals); d.classList.toggle("on", E.g.distinct); d.setAttribute("aria-pressed", !!E.g.distinct);
  r.querySelector(".qbtop input").value = E.g.top || "";
  if (E.view === "d") { qbTabs(id); qbGrid(id); }
  qbSql(id);
}
/* a táblák kártyái */
function qbTabs(id) {
  var E = editors[id], r = $(id), box = r.querySelector(".qbc");
  box.innerHTML = E.g.tables.length ? E.g.tables.map(function (t, i) {
    var S = QBE.source(E.D, t.name), T = S.table;
    return '<div class="qbk' + (S.view ? " vw" : "") + '" data-a="' + esc(t.alias) + '" style="left:' + (t.x || 0) + "px;top:" + (t.y || 0) + 'px"><div class="qkh" data-i="' + i + '"><b>' + esc(t.alias) + "</b>" +
      (E.rel ? "" : '<button type="button" onclick="qbTabDel(\'' + id + "'," + i + ')" aria-label="A(z) ' + esc(t.alias) + ' tábla eltávolítása" title="Tábla eltávolítása">✕</button>') + "</div><ul>" +
      (E.rel ? "" : '<li data-f="*"><span>*</span><button type="button" onclick="qbAdd(\'' + id + "','" + esc(t.alias) + '\',\'*\')" aria-label="Az összes mező a rácsba" title="A rácsba">＋</button></li>') +
      S.cols.map(function (c) { return '<li data-f="' + esc(c.n) + '"><span>' + (T && T.pk.indexOf(c.n) >= 0 ? '<span class="pk" title="elsődleges kulcs">🔑</span>' : "") + esc(c.n) + "</span>" + (E.rel ? "" : '<button type="button" onclick="qbAdd(\'' + id + "','" + esc(t.alias) + "','" + esc(c.n) + '\')" aria-label="' + esc(t.alias + "." + c.n) + ' a rácsba" title="A rácsba">＋</button>') + "</li>"; }).join("") + "</ul></div>";
  }).join("") : '<p class="qbe0">Kezdd a <b>＋ Tábla</b> gombbal: add hozzá azokat a táblákat, amelyekre szükséged van!</p>';
  qbLayout(id);
}
/* automatikus elhelyezés (amíg a diák nem húzza odébb a kártyákat), majd a kapcsolatok vonalai */
function qbLayout(id) {
  var E = editors[id], a = $(id).querySelector(".qba"), W = a.clientWidth, x = 12, y = 12, rowH = 0, max = 90;
  if (!W) return;
  a.querySelectorAll(".qbk").forEach(function (k, i) {
    var t = E.g.tables[i], w = k.offsetWidth, h = k.offsetHeight;
    if (!t.mv) { if (x + w > W - 8 && x > 12) { x = 12; y += rowH + 26; rowH = 0; } t.x = x; t.y = y; x += w + (W > 620 ? 70 : 34); rowH = Math.max(rowH, h); }
    t.x = Math.max(0, Math.min(t.x, W - w - 4)); t.y = Math.max(0, t.y);
    k.style.left = t.x + "px"; k.style.top = t.y + "px";
    max = Math.max(max, t.y + h + 14);
  });
  a.style.height = max + "px";
  qbLines(id);
}
function qbPt(a, al, f) {
  var k = [].filter.call(a.querySelectorAll(".qbk"), function (x) { return x.dataset.a === al; })[0], li = k && [].filter.call(k.querySelectorAll("li"), function (x) { return x.dataset.f === f; })[0];
  if (!li) return null;
  var A = a.getBoundingClientRect(), K = k.getBoundingClientRect(), L = li.getBoundingClientRect();
  return { l: K.left - A.left, r: K.right - A.left, y: L.top + L.height / 2 - A.top };
}
function qbLines(id, tmp) {
  var E = editors[id], a = $(id).querySelector(".qba"), s = a.querySelector(".qbl"), h = '<defs><marker id="' + id + 'm" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" class="ah"/></marker></defs>';
  s.setAttribute("width", a.clientWidth); s.setAttribute("height", a.clientHeight);
  E.g.joins.forEach(function (j, i) {
    var p = qbPt(a, j.a, j.af), q = qbPt(a, j.b, j.bf); if (!p || !q) return;
    var st = 14, x1, x2, d1, d2;
    if (q.l - p.r > 10) { x1 = p.r; x2 = q.l; d1 = 1; d2 = -1; } else if (p.l - q.r > 10) { x1 = p.l; x2 = q.r; d1 = -1; d2 = 1; } else { x1 = p.r; x2 = q.r; d1 = d2 = 1; st = 20; }
    var d = "M" + x1 + " " + p.y + "h" + d1 * st + "L" + (x2 + d2 * st) + " " + q.y + "H" + x2, lab = esc(j.a + "." + j.af + " – " + j.b + "." + j.bf);
    h += '<path d="' + d + '" class="ln"' + (+j.type === 2 ? ' marker-end="url(#' + id + 'm)"' : +j.type === 3 ? ' marker-start="url(#' + id + 'm)"' : "") + "/>";
    var K = function (t, f, r) { var T = E.D.tables.get(qbTab(E, t).name.toLowerCase()); return E.rel && !r ? "" : T ? (T.pk.length === 1 && T.pk[0] === f ? "1" : E.rel || T.fks.some(function (x) { return x.c[0] === f; }) ? "∞" : "") : ""; };
    h += '<text x="' + (x1 + d1 * 8) + '" y="' + (p.y - 5) + '">' + K(j.a, j.af, j.ref) + '</text><text x="' + (x2 + d2 * 8) + '" y="' + (q.y - 5) + '">' + K(j.b, j.bf, j.ref) + "</text>";
    h += '<path d="' + d + '" class="hit" tabindex="0" role="button" aria-label="Kapcsolat: ' + lab + ', tulajdonságok" onclick="qbJoin(\'' + id + "'," + i + ')" onkeydown="if(event.key===\'Enter\')qbJoin(\'' + id + "'," + i + ')"><title>' + lab + " (kattints a tulajdonságaihoz)</title></path>";
  });
  if (tmp) h += '<path d="M' + tmp.join(" ") + '" class="tmp"/>';
  s.innerHTML = h;
}
addEventListener("resize", function () { document.querySelectorAll(".qb").forEach(function (r) { if (editors[r.id] && editors[r.id].view === "d") qbLayout(r.id); }); });

/* ---- egér, érintés: kártya mozgatása, mező húzása egy másik mezőre (illesztés) vagy a rácsba ---- */
addEventListener("pointerdown", function (e) {
  if (e.button || !e.target.closest || e.target.closest("button")) return;
  var h = e.target.closest(".qkh"), li = e.target.closest(".qbk li"), r = e.target.closest(".qb");
  if (!r || !h && !li) return;
  var id = r.id, E = editors[id], a = r.querySelector(".qba"), k = e.target.closest(".qbk"), t = qbTab(E, k.dataset.a), x0 = e.clientX, y0 = e.clientY, tx = t.x, ty = t.y, moved = false, A = a.getBoundingClientRect(), hov = null;
  e.preventDefault();
  function mv(ev) {
    if (!moved && Math.abs(ev.clientX - x0) + Math.abs(ev.clientY - y0) < 6) return;
    moved = true;
    if (h) { t.mv = 1; t.x = Math.max(0, Math.min(tx + ev.clientX - x0, a.clientWidth - k.offsetWidth - 2)); t.y = Math.max(0, ty + ev.clientY - y0); k.style.left = t.x + "px"; k.style.top = t.y + "px"; if (t.y + k.offsetHeight + 14 > a.clientHeight) a.style.height = t.y + k.offsetHeight + 14 + "px"; qbLines(id); return; }
    var sc = a.getBoundingClientRect(), el = document.elementFromPoint(ev.clientX, ev.clientY), z = el && el.closest && (el.closest(".qbk li") || el.closest(".qbg td[data-c]"));
    r.classList.add("drg"); li.classList.add("src");
    if (hov !== z) { if (hov) hov.classList.remove("over"); hov = z && r.contains(z) && z !== li ? z : null; if (hov) hov.classList.add("over"); }
    var L = li.getBoundingClientRect();
    qbLines(id, [L.left + L.width / 2 - sc.left, L.top + L.height / 2 - sc.top, "L", ev.clientX - sc.left, ev.clientY - sc.top]);
  }
  function up() {
    removeEventListener("pointermove", mv); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
    r.classList.remove("drg"); if (li) li.classList.remove("src"); if (hov) hov.classList.remove("over");
    if (li && moved) {
      if (hov && hov.matches("td")) qbAdd(id, t.alias, li.dataset.f, +hov.dataset.c);
      else if (hov) { var k2 = hov.closest(".qbk"); if (k2 !== k && hov.dataset.f !== "*" && li.dataset.f !== "*") qbLink(id, t.alias, li.dataset.f, k2.dataset.a, hov.dataset.f); }
      if ($(id)) qbLines(id);
    }
    if (moved) qbKeep(id);
  }
  addEventListener("pointermove", mv); addEventListener("pointerup", up); addEventListener("pointercancel", up);
});
addEventListener("dblclick", function (e) {
  var li = e.target.closest && e.target.closest(".qbk li"), r = li && li.closest(".qb");
  if (r && !editors[r.id].rel && !e.target.closest("button")) qbAdd(r.id, li.closest(".qbk").dataset.a, li.dataset.f);
});

/* ---- táblák ---- */
function qbDlg(html, label) {
  qbDlgX();
  var m = document.createElement("div"); m.className = "fbm"; m.id = "qbm";
  m.innerHTML = '<div class="fbc" role="dialog" aria-modal="true" aria-label="' + label + '">' + html + "</div>";
  m.ret = document.activeElement;
  m.addEventListener("click", function (e) { if (e.target === m) qbDlgX(); });
  m.addEventListener("keydown", function (e) { if (e.key === "Escape") qbDlgX(); });
  document.body.appendChild(m);
  var f = m.querySelector("select,input,button"); if (f) f.focus();
}
function qbDlgX() { var m = $("qbm"); if (m) { m.remove(); if (m.ret && m.ret.isConnected) m.ret.focus({ preventScroll: true }); } }
function qbTabAdd(id) {
  var E = editors[id], b = function (n) { return '<button type="button" class="btn gh" onclick="qbTabPut(\'' + id + "','" + esc(n) + '\')">' + esc(n) + "</button>"; }, V = [];
  E.D.views.forEach(function (_, k) { V.push(k); });
  qbDlg("<h2>Táblák hozzáadása</h2><p class=\"mut\">Ugyanazt a táblát többször is hozzáadhatod, ilyenkor a második példány neve például <code>diak_1</code> lesz.</p><h3>Táblák</h3><div class=\"rb\">" + Object.keys(DBS[E.dbn].t).map(b).join("") + "</div>" +
    (V.length ? "<h3>Lekérdezések</h3><div class=\"rb\">" + V.map(b).join("") + "</div>" : "") + '<div class="rb"><button type="button" class="btn" onclick="qbDlgX()">Kész</button></div>', "Táblák hozzáadása");
}
function qbTabPut(id, n) {
  var E = editors[id], t = QBE.addTable(E.g, n);
  if (E.g.tables.length > 12) { E.g.tables.pop(); return toast("Ennyi táblára biztosan nincs szükség."); }
  var A = QBE.autoJoins(E.g, E.D, t.alias), J = A;
  /* érettségi módban csak az a kapcsolat kínálja fel magát, amelyet a tanuló az 1. feladatban létrehozott */
  if (E.help && window.examState && examState.rel) {
    var R = editors[examState.rel].g.joins, nm = function (a) { return qbTab(E, a).name.toLowerCase(); }, at = function (a, f) { return nm(a) + "." + f; };
    J = A.filter(function (j) { var x = at(j.a, j.af), y = at(j.b, j.bf); return R.some(function (r) { var u = r.a.toLowerCase() + "." + r.af, v = r.b.toLowerCase() + "." + r.bf; return u === x && v === y || u === y && v === x; }); });
  }
  J.forEach(function (j) { E.g.joins.push(j); });
  E.view = "d"; qbKeep(id); qbDraw(id); toast("Hozzáadva: " + t.alias + (J.length < A.length ? ". Nincs beállított kapcsolat: hozd létre az 1. feladatnál, vagy kösd össze itt a táblákat!" : ""));
}
function qbTabDel(id, i) {
  var E = editors[id], a = E.g.tables[i].alias;
  E.g.tables.splice(i, 1);
  E.g.joins = E.g.joins.filter(function (j) { return j.a !== a && j.b !== a; });
  E.g.cols = E.g.cols.filter(function (c) { return c.t !== a; });
  qbKeep(id); qbDraw(id);
}

/* ---- illesztések, kapcsolatok ---- */
function qbLink(id, a, af, b, bf) {
  var E = editors[id], T = function (al, f) { return QBE.source(E.D, qbTab(E, al).name).cols.filter(function (c) { return c.n === f; })[0].t; }, num = function (t) { return /int|dec|bool/.test(t) ? "n" : t; };
  if (num(T(a, af)) !== num(T(b, bf))) return toast("Nem köthetők össze: a két mező adattípusa különböző.");
  if (E.g.joins.some(function (j) { return j.a === a && j.af === af && j.b === b && j.bf === bf || j.a === b && j.af === bf && j.b === a && j.bf === af; })) return toast("Ez a két mező már össze van kötve.");
  if (E.rel) return qbRelDlg(id, a, af, b, bf);
  E.g.joins.push({ a: a, af: af, b: b, bf: bf, type: 1 });
  qbKeep(id); qbDraw(id);
}
function qbJoinNew(id) {
  var E = editors[id], T = E.g.tables;
  if (T.length < 2) return toast("Előbb legalább két táblát adj hozzá!");
  var o = T.map(function (t) { return '<optgroup label="' + esc(t.alias) + '">' + qbFieldsOf(E, t).map(function (c) { return '<option value="' + esc(t.alias + "|" + c.n) + '">' + esc(t.alias + "." + c.n) + "</option>"; }).join("") + "</optgroup>"; });
  qbDlg("<h2>" + (E.rel ? "Kapcsolat létrehozása" : "Új illesztés") + '</h2><p class="mut">Egérrel gyorsabb: húzd az egyik tábla mezőjét a másik tábla megfelelő mezőjére.</p><label class="rl" for="qj1">Az egyik mező</label><select id="qj1" class="o">' + o.join("") +
    '</select><label class="rl" for="qj2">A másik mező</label><select id="qj2" class="o">' + o.slice(1).concat(o.slice(0, 1)).join("") + '</select><div class="rb"><button type="button" class="btn" onclick="qbJoinPut(\'' + id + '\')">' + (E.rel ? "Tovább" : "Létrehozás") + '</button><button type="button" class="btn gh" onclick="qbDlgX()">Mégse</button></div>', "Kapcsolat");
}
function qbJoinPut(id) {
  var a = $("qj1").value.split("|"), b = $("qj2").value.split("|");
  if (a[0] === b[0]) return toast("Két különböző tábla mezőjét válaszd!");
  qbDlgX(); qbLink(id, a[0], a[1], b[0], b[1]);
}
function qbJoin(id, i) {
  var E = editors[id], j = E.g.joins[i];
  if (E.rel) return qbDlg("<h2>Kapcsolat</h2><p><code>" + esc(j.a + "." + j.af) + "</code> – <code>" + esc(j.b + "." + j.bf) + "</code></p><p>" + (j.ref ? "A hivatkozási integritás megőrzése be van kapcsolva." : "Hivatkozási integritás nélkül.") + '</p><div class="rb"><button type="button" class="btn" onclick="qbJoinDel(\'' + id + "'," + i + ')">Kapcsolat törlése</button><button type="button" class="btn gh" onclick="qbDlgX()">Mégse</button></div>', "Kapcsolat");
  var A = "<b>" + esc(j.a) + "</b>", B = "<b>" + esc(j.b) + "</b>";
  qbDlg("<h2>Illesztési tulajdonságok</h2><p><code>" + esc(j.a + "." + j.af) + "</code> = <code>" + esc(j.b + "." + j.bf) + "</code></p>" +
    [["Csak azok a rekordok, ahol a két tábla illesztett mezője megegyezik.", "INNER JOIN"], ["A(z) " + A + " tábla összes rekordja, a(z) " + B + " táblából pedig csak az egyezők.", "LEFT JOIN"], ["A(z) " + B + " tábla összes rekordja, a(z) " + A + " táblából pedig csak az egyezők.", "RIGHT JOIN"]].map(function (x, k) {
      return '<label class="qjt"><input type="radio" name="qjt" value="' + (k + 1) + '"' + ((+j.type || 1) === k + 1 ? " checked" : "") + "> <span>" + (k + 1) + ". " + x[0] + " <small>(" + x[1] + ")</small></span></label>";
    }).join("") + '<div class="rb"><button type="button" class="btn" onclick="qbJoinSet(\'' + id + "'," + i + ')">OK</button><button type="button" class="btn gh" onclick="qbJoinDel(\'' + id + "'," + i + ')">Illesztés törlése</button><button type="button" class="btn gh" onclick="qbDlgX()">Mégse</button></div>', "Illesztési tulajdonságok");
}
function qbJoinSet(id, i) { var x = document.querySelector("input[name=qjt]:checked"); editors[id].g.joins[i].type = +x.value; qbDlgX(); qbKeep(id); qbDraw(id); }
function qbJoinDel(id, i) { editors[id].g.joins.splice(i, 1); qbDlgX(); qbKeep(id); qbDraw(id); }
/* Kapcsolatok ablak: hivatkozási integritás */
function qbRelDlg(id, a, af, b, bf) {
  var E = editors[id], pk = function (t, f) { var T = E.D.tables.get(t.toLowerCase()); return T.pk.length === 1 && T.pk[0] === f; };
  if (!pk(a, af) && pk(b, bf)) return qbRelDlg(id, b, bf, a, af);   /* az elsődleges tábla legyen elöl */
  E.nw = { a: a, af: af, b: b, bf: bf, type: 1 };
  qbDlg('<h2>Kapcsolatok szerkesztése</h2><table class="exp"><tr><th>Tábla/lekérdezés</th><th>Kapcsolt tábla</th></tr><tr><td>' + esc(a + "." + af) + "</td><td>" + esc(b + "." + bf) + '</td></tr></table><label class="qjt"><input type="checkbox" id="qri" checked> <span>Hivatkozási integritás megőrzése</span></label><p class="mut">Kapcsolattípus: <b>' +
    (pk(a, af) ? (pk(b, bf) ? "egy az egyhez" : "egy a többhöz") : "meghatározatlan") + '</b></p><p class="fb" id="qre" role="alert"></p><div class="rb"><button type="button" class="btn" onclick="qbRelPut(\'' + id + '\')">Létrehozás</button><button type="button" class="btn gh" onclick="qbDlgX()">Mégse</button></div>', "Kapcsolatok szerkesztése");
}
function qbRelPut(id) {
  var E = editors[id], j = E.nw, ref = $("qri").checked, A = E.D.tables.get(j.a.toLowerCase()), B = E.D.tables.get(j.b.toLowerCase()), ia = A.cols.findIndex(function (c) { return c.n === j.af; }), ib = B.cols.findIndex(function (c) { return c.n === j.bf; });
  if (ref) {
    if (A.pk.length !== 1 || A.pk[0] !== j.af) { $("qre").innerHTML = "Az Access nem tudja létrehozni a kapcsolatot: az egyik oldalon <b>elsődleges kulcsnak</b> (egyedi mezőnek) kell állnia, de itt egyik mező sem az."; return; }
    var S = new Set(A.rows.map(function (r) { return r[ia]; })), w = B.rows.filter(function (r) { return r[ib] !== null && !S.has(r[ib]); })[0];
    if (w) { $("qre").innerHTML = "Az Access nem tudja megőrizni a hivatkozási integritást: a(z) <code>" + j.b + "." + j.bf + "</code> mezőben van olyan érték (" + esc(String(w[ib])) + "), amelyhez nincs rekord a(z) <code>" + j.a + "</code> táblában."; return; }
    j.ref = true;
  }
  E.g.joins.push(j); qbDlgX(); qbKeep(id); qbDraw(id);
}

/* ---- a rács ---- */
function qbAdd(id, a, f, at) {
  var E = editors[id], C = E.g.cols, c = { f: f, t: a, total: E.g.totals ? "group" : "", sort: "", show: true, crit: [] };
  if (at == null) { at = C.length; while (at > 0 && !C[at - 1].f && !qbUsed(C[at - 1])) at--; }
  while (C.length < at) C.push(qbNewCol(E));
  if (C[at] && !C[at].f) C[at] = c; else C.splice(at, 0, c);
  qbKeep(id); qbDraw(id);
}
function qbNewCol(E) { return { f: "", t: "", total: "", sort: "", show: true, crit: [] }; }
function qbUsed(c) { return c.f || c.sort || c.crit.some(function (x) { return x && x.trim(); }); }
function qbGrid(id) {
  var E = editors[id], g = E.g, C = g.cols, i, nr = 3, W = $(id).clientWidth;
  while (C.length && !qbUsed(C[C.length - 1])) C.pop();
  var n = Math.max(C.length + 1, 3, Math.floor((W - 130) / 132));   /* a rács kitölti a rendelkezésre álló helyet */
  C.forEach(function (c) { c.crit.forEach(function (x, r) { if (x && x.trim()) nr = Math.max(nr, r + 2); }); });
  var cell = function (k, h, cls) { return '<td data-c="' + k + '"' + (cls ? ' class="' + cls + '"' : "") + ">" + h + "</td>"; };
  var at = function (k, p, r, lab) { return ' data-c="' + k + '" data-p="' + p + '"' + (r != null ? ' data-r="' + r + '"' : "") + ' aria-label="' + (k + 1) + ". oszlop, " + lab + '" onchange="qbSet(\'' + id + '\',this)"'; };
  var v = function (s) { return esc(s || "").replace(/"/g, "&quot;"); };
  var row = function (lab, f, cls) { var h = '<tr' + (cls ? ' class="' + cls + '"' : "") + '><th scope="row">' + lab + "</th>"; for (var k = 0; k < n; k++) h += f(k, C[k] || qbNewCol(E)); return h + "</tr>"; };
  var w = []; for (i = 0; i < n; i++) { var c0 = C[i], m = c0 ? Math.max.apply(null, [c0.f.length].concat(c0.crit.map(function (x) { return (x || "").length; }))) : 0; w.push(Math.max(132, Math.min(340, m * 8 + 24))); }
  var sel = function (k, p, lab, L, cur) { return "<select" + at(k, p, null, lab) + ">" + L.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === cur ? " selected" : "") + ">" + esc(x[1]) + "</option>"; }).join("") + "</select>"; };
  var h = '<datalist id="' + id + 'dl">' + g.tables.map(function (t) { return ["*"].concat(qbFieldsOf(E, t).map(function (c) { return c.n; })).map(function (f) { return "<option>" + esc(t.alias + "." + f) + "</option>"; }).join(""); }).join("") + "</datalist>";
  h += '<table class="qbt2"><colgroup><col style="width:104px">' + w.map(function (x) { return '<col style="width:' + x + 'px">'; }).join("") + "</colgroup><tbody>" +
    '<tr class="qop"><th><span class="sr">Oszlopműveletek</span></th>' + w.map(function (_, k) { return "<td>" + (C[k] && qbUsed(C[k]) ? '<button type="button" onclick="qbMove(\'' + id + "'," + k + ',-1)" aria-label="' + (k + 1) + '. oszlop balra" title="Balra"' + (k ? "" : " disabled") + ">‹</button><button type=\"button\" onclick=\"qbDel('" + id + "'," + k + ')" aria-label="' + (k + 1) + '. oszlop törlése" title="Oszlop törlése">✕</button><button type="button" onclick="qbMove(\'' + id + "'," + k + ',1)" aria-label="' + (k + 1) + '. oszlop jobbra" title="Jobbra"' + (k < C.length - 1 ? "" : " disabled") + ">›</button>" : "") + "</td>"; }).join("") + "</tr>" +
    row("Mező:", function (k, c) { return cell(k, '<input list="' + id + 'dl" value="' + v(c.f) + '"' + at(k, "f", null, "mező") + ' spellcheck="false" autocapitalize="off" autocomplete="off">'); }) +
    row("Tábla:", function (k, c) { return cell(k, sel(k, "t", "tábla", [["", ""]].concat(g.tables.map(function (t) { return [t.alias, t.alias]; })), c.t)); }) +
    (g.totals ? row("Összesítés:", function (k, c) { return cell(k, c.f ? sel(k, "total", "összesítés", QBE.TOTALS, c.total || "group") : ""); }, "qto") : "") +
    row("Rendezés:", function (k, c) { return cell(k, sel(k, "sort", "rendezés", [["", ""], ["asc", "Növekvő"], ["desc", "Csökkenő"]], c.sort)); }) +
    row("Megjelenítés:", function (k, c) { return cell(k, '<input type="checkbox"' + (c.show !== false && c.f ? " checked" : "") + (c.f ? "" : " disabled") + at(k, "show", null, "megjelenítés") + ">", "ce"); });
  for (i = 0; i < nr; i++) (function (r) { h += row(r ? "vagy:" : "Feltétel:", function (k, c) { return cell(k, '<input value="' + v(c.crit[r]) + '"' + at(k, "crit", r, r ? "vagy, " + r + ". sor" : "feltétel") + ' spellcheck="false" autocapitalize="off" autocomplete="off">'); }, "qcr"); })(i);
  var box = $(id).querySelector(".qbg"), ae = document.activeElement, foc = ae && box.contains(ae) && ae.dataset.p ? [ae.dataset.c, ae.dataset.p, ae.dataset.r, ae.selectionStart, ae.selectionEnd, ae.value, ae.defaultValue] : null, sl = box.scrollLeft;
  box.innerHTML = h + "</tbody></table>"; box.scrollLeft = sl;
  if (foc) { var e2 = [].filter.call(box.querySelectorAll("[data-p]"), function (x) { return x.dataset.c === foc[0] && x.dataset.p === foc[1] && x.dataset.r === foc[2]; })[0]; if (e2) { if (foc[5] !== foc[6] && e2.type !== "checkbox" && e2.tagName === "INPUT") e2.value = foc[5]; e2.focus({ preventScroll: true }); try { if (foc[3] != null) e2.setSelectionRange(foc[3], foc[4]); } catch (x) {} } }
}
/* egy cella új értéke */
function qbSet(id, el) {
  var E = editors[id], g = E.g, k = +el.dataset.c, p = el.dataset.p, v = el.type === "checkbox" ? el.checked : el.value, m, c;
  while (g.cols.length <= k) g.cols.push(qbNewCol(E));
  c = g.cols[k];
  if (p === "crit") { while (c.crit.length <= +el.dataset.r) c.crit.push(""); c.crit[+el.dataset.r] = v; }
  else if (p === "f") {
    v = v.trim();
    if ((m = /^\[?([\p{L}\d_ ]+)\]?\.(\[?[\p{L}\d_]+\]?|\*)$/u.exec(v)) && qbTab(E, m[1])) { c.t = m[1]; c.f = m[2].replace(/[\[\]]/g, ""); }
    else {
      c.f = v;
      if (/[:()+\-*\/&]/.test(v) && v !== "*") c.t = "";
      else if (v && !c.t) { var T = g.tables.filter(function (t) { return qbFieldsOf(E, t).some(function (x) { return x.n.toLowerCase() === v.toLowerCase(); }); }); if (T.length) c.t = T[0].alias; else if (v === "*" && g.tables[0]) c.t = g.tables[0].alias; }
      if (!v) { c.t = ""; }
    }
    if (g.totals && !c.total) c.total = "group";
    c.show = c.show !== false;
  } else if (p === "total") { if (c.total !== "where" && v === "where") c.show = false; if (c.total === "where" && v !== "where") c.show = true; c.total = v; }
  else c[p] = v;
  qbKeep(id);
  setTimeout(function () { if ($(id) && E.view === "d") { qbSql(id, true); qbGrid(id); } }, 0);
}
function qbMove(id, k, d) { var C = editors[id].g.cols, x = C[k]; C[k] = C[k + d]; C[k + d] = x; qbKeep(id); qbDraw(id); }
function qbDel(id, k) { editors[id].g.cols.splice(k, 1); qbKeep(id); qbDraw(id); }
function qbTot(id) { var g = editors[id].g; g.totals = !g.totals; g.cols.forEach(function (c) { if (g.totals && !c.total) c.total = "group"; }); if (editors[id].view !== "d") editors[id].view = "d"; qbKeep(id); qbDraw(id); }
function qbDist(id) { var g = editors[id].g; g.distinct = !g.distinct; qbKeep(id); qbDraw(id); }
function qbTop(id, v) { editors[id].g.top = Math.max(0, Math.round(+v) || 0); qbKeep(id); qbDraw(id); }

/* ---- élő SQL-fordítás ---- */
function qbViewsSql(E, my) {   /* a felhasznált mentett lekérdezések is kellenek a MariaDB-ben */
  var o = "", seen = {}, all = Object.assign({}, E.q && E.q.vw, E.g.vw);
  (function go(g) { g.tables.forEach(function (t) { var n = Object.keys(all).filter(function (x) { return x.toLowerCase() === t.name.toLowerCase(); })[0]; if (!n || seen[n]) return; seen[n] = 1; var v = typeof all[n] === "string" ? QBE.parse(all[n], E.D) : all[n]; go(v); var b = QBE.build(v, E.D); o += my ? "CREATE VIEW " + (/^[\p{L}_][\p{L}\d_]*$/u.test(n) ? n : "`" + n + "`") + " AS\n" + b.my + "\n\n" : ""; }); })(E.g);
  return o;
}
function qbSql(id, quiet) {
  var E = editors[id], box = $(id).querySelector(".qbs"), b, h;
  if (!E.g.cols.some(function (c) { return c.f; })) { box.innerHTML = E.view === "sql" ? '<p class="mut">Az SQL-utasítás a rács kitöltésével együtt születik meg.</p>' : ""; return; }
  try {
    b = QBE.build(E.g, E.D);
    if (E.view === "d") b.crit.forEach(function (L, k) { L.forEach(function (d, r) { if (d && E.g.cols[k]) E.g.cols[k].crit[r] = d; }); });   /* az Access is átírja a feltételeket */
    h = '<div class="qsh"><b>SQL-re fordítva</b><span class="qbv" role="group" aria-label="Nyelvjárás"><button type="button" class="qbt' + (E.my ? " on" : "") + '" aria-pressed="' + E.my + '" onclick="qbLang(\'' + id + '\',1)">MariaDB</button><button type="button" class="qbt' + (E.my ? "" : " on") + '" aria-pressed="' + !E.my + '" onclick="qbLang(\'' + id + '\',0)">Access</button></span></div><pre class="qsq">' +
      highlight(E.my ? qbViewsSql(E, true) + b.my : b.ac) + "</pre>" + b.notes.map(function (n) { return '<p class="qnt">💡 ' + n + "</p>"; }).join("");
  } catch (e) {
    if (!(e instanceof SQL.SqlError)) throw e;
    h = '<p class="qnt er">✏️ ' + (e.col != null ? (e.col + 1) + ". oszlop: " : "") + (e.hu || esc(e.message)) + "</p>";
  }
  box.innerHTML = h;
}
function qbLang(id, my) { editors[id].my = !!my; qbSql(id); }
function qbView(id, v) {
  var E = editors[id]; E.view = v; sqOut(id, "", "");
  $(id).querySelector(".qbs").hidden = v === "ds";
  qbDraw(id);
  if (v !== "ds") return;
  State.rn = (State.rn || 0) + 1; checkBadges(); save();
  try { var r = QBE.run(E.g, E.D); sqOut(id, "", dbTable(r.res, true) + r.notes.filter(function (n) { return /^⚠️/.test(n); }).map(function (n) { return '<p class="qnt er">' + n + "</p>"; }).join("")); }
  catch (e) { if (!(e instanceof SQL.SqlError)) throw e; E.view = "d"; $(id).querySelector(".qbs").hidden = false; qbDraw(id); sqOut(id, "", dbErr(e, true)); qbMark(id, e); }
}
function qbMark(id, e) { if (e.col == null) return; var x = $(id).querySelector('.qbg [data-c="' + e.col + '"][data-p="' + (e.part || "f") + '"]' + (e.row != null ? '[data-r="' + e.row + '"]' : "")); if (x) x.classList.add("bad"); }

/* ---- ellenőrzés, mentés, megosztás ---- */
function qbCheck(id) {
  var E = editors[id];
  if (E.task && locked(E.task[0], E.task[1]) && !reviewMode) return;
  if (E.rel) return dbVerdict(id, relCheck(E), true);
  if (!E.g.cols.some(function (c) { return c.f; })) { sqOut(id, '<span class="bd">Még üres a rács: adj hozzá mezőket!</span>', ""); return; }
  var r = CHK.task(E.q, E.g);
  if (r.err) { E.view = "d"; $(id).querySelector(".qbs").hidden = false; qbDraw(id); }
  dbVerdict(id, r, true);
  if (r.err) qbMark(id, r.err);
}
function relCheck(E, noref) {   /* noref: a hivatkozási integritás nem feltétel */
  var J = E.g.joins, F = E.fk, eq = function (j, f) { return j.a === f.a && j.af === f.af && j.b === f.b && j.bf === f.bf || j.a === f.b && j.af === f.bf && j.b === f.a && j.bf === f.af; };
  var x = J.filter(function (j) { return !F.some(function (f) { return eq(j, f); }); })[0], m = F.filter(function (f) { return !J.some(function (j) { return eq(j, f); }); });
  if (x) return { ok: false, msg: "A(z) <code>" + x.a + "." + x.af + "</code> és a(z) <code>" + x.b + "." + x.bf + "</code> mező nem tartozik össze. A kapcsolat az egyik tábla elsődleges kulcsát köti össze a másik tábla rá hivatkozó idegen kulcsával." };
  if (m.length) return { ok: false, msg: "Még " + m.length + " kapcsolat hiányzik." + (J.length ? "" : " Nézd meg, melyik mező neve árulkodik arról, hogy egy másik tábla azonosítóját tárolja!") };
  if (!noref && J.some(function (j) { return !j.ref; })) return { ok: false, msg: "A kapcsolatok jók, de nem mindegyiknél kapcsoltad be a <b>Hivatkozási integritás megőrzését</b>. Töröld, és hozd létre újra!" };
  return { ok: true };
}
var QSV = {};   /* a műhelyben mentett lekérdezések adatbázisonként */
try { QSV = JSON.parse(localStorage.getItem("adt-qs")) || {}; } catch (e) {}
function qbSave(id) {
  var E = editors[id];
  try { QBE.build(E.g, E.D); } catch (e) { return toast("Előbb javítsd ki a hibát a rácsban!"); }
  qbDlg('<h2>Lekérdezés mentése</h2><p class="mut">A mentett lekérdezés ezután ugyanúgy hozzáadható forrásként, mint egy tábla.</p><label class="rl" for="qsn">A lekérdezés neve</label><input id="qsn" class="o" maxlength="40" value="' + esc(E.nm || "") + '" onkeydown="if(event.key===\'Enter\')qbSavePut(\'' + id + '\')"><p class="fb" id="qre" role="alert"></p><div class="rb"><button type="button" class="btn" onclick="qbSavePut(\'' + id + '\')">Mentés</button><button type="button" class="btn gh" onclick="qbDlgX()">Mégse</button></div>', "Lekérdezés mentése");
}
function qbSavePut(id) {
  var E = editors[id], n = $("qsn").value.trim(), g = QBE.clone(E.g), vw = E.g.vw || {};
  if (!/^[\p{L}\d_ ]+$/u.test(n)) { $("qre").textContent = "A név betűkből, számokból és szóközből állhat."; return; }
  if (E.D.tables.has(n.toLowerCase())) { $("qre").textContent = "Már van ilyen nevű tábla, válassz más nevet."; return; }
  if (g.tables.some(function (t) { return t.name.toLowerCase() === n.toLowerCase(); })) { $("qre").textContent = "A lekérdezés nem hivatkozhat önmagára, válassz más nevet."; return; }
  delete g.vw; vw[n] = g; E.nm = n;
  E.D.views.set(n.toLowerCase(), QBE.build(g, E.D).ast);
  if (E.free) { (QSV[E.dbn] = QSV[E.dbn] || {})[n] = g; try { localStorage.setItem("adt-qs", JSON.stringify(QSV)); } catch (e) {} State.sv = (State.sv || 0) + 1; checkBadges(); save(); E.g.vw = vw; qbDlgX(); if (window.wsQs) wsQs(); }
  else { E.g = QBE.empty(); E.g.vw = vw; E.nm = ""; E.view = "d"; qbDlgX(); sqOut(id, "", ""); qbDraw(id); }
  qbKeep(id); toast("Mentve: " + n + (E.free ? "" : ". A ＋ Tábla gombbal most már forrásként is hozzáadhatod."));
}
/* az érettségi módban mentett segédlekérdezések: megnyithatók módosításra, és törölhetők */
function qbHelp(id) {
  var L = Object.keys(editors[id].g.vw || {});
  $(id).querySelector(".qbh").innerHTML = L.length ? '<span class="mut">Segédlekérdezések:</span>' + L.map(function (n, i) { return '<span class="qsv"><button type="button" class="chip" onclick="qbHelpOpen(\'' + id + "'," + i + ')" title="Megnyitás módosításra">📄 ' + esc(n) + '</button><button type="button" class="chip" onclick="qbHelpDel(\'' + id + "'," + i + ')" aria-label="' + esc(n) + ' törlése" title="Törlés">✕</button></span>'; }).join("") : "";
}
function qbHelpOpen(id, i) {
  var E = editors[id], vw = E.g.vw, n = Object.keys(vw)[i];
  if (E.g.cols.some(function (c) { return c.f; }) && !confirm("A rácson lévő lekérdezés elvész. Megnyitod helyette ezt: " + n + "?")) return;
  E.g = QBE.clone(vw[n]); E.g.vw = vw; E.nm = n; E.view = "d"; qbKeep(id); sqOut(id, "", ""); qbDraw(id);
}
function qbHelpDel(id, i) {
  var E = editors[id], vw = E.g.vw, n = Object.keys(vw)[i], uses = function (g) { return g.tables.some(function (t) { return t.name.toLowerCase() === n.toLowerCase(); }); };
  if (uses(E.g) || Object.keys(vw).some(function (k) { return k !== n && uses(vw[k]); })) return toast("Nem törölhető: egy másik lekérdezés erre épül.");
  delete vw[n]; E.D.views.delete(n.toLowerCase()); qbKeep(id); qbDraw(id);
}
function qbShare(id) { if (DBS[editors[id].dbn].own) return toast("Saját adatbázisra épülő lekérdezés nem osztható meg linkkel, mert az adatok csak nálad vannak meg."); copyLink("#g=" + b64e(JSON.stringify({ d: editors[id].dbn, g: editors[id].g }))); }
