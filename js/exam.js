/* Érettségi mód: az érettségi adatbázis-kezelés feladatához hasonló feladatsorok időmérővel, beadás utáni, szempontonkénti részpontozással.
   Középszint (g = "k"): 15 pont, ajánlott idő 30 perc, tervezőrácson. Emelt szint (g = "e"): 35 pont, ajánlott idő 70 perc, SQL-ben, rács nélkül.
   Az adatok: EX (js/data/erettsegi.js, a tananyag/erettsegi/*.md fájlokból generálva): {id, n, g, db, t (perc), d, parts: [feladat + p (pont)]}. */
var examState = null;   /* az éppen futó feladatsor állapota */
var EXTAB = "";

function exInfo(id) { return (State.ex && State.ex[id]) || null; }
function exTotal(e) { return e.parts.reduce(function (a, p) { return a + p.p; }, 0); }
function exCount() { return Object.keys(State.ex || {}).length; }
function exBest(frac) { return EX.some(function (e) { var r = exInfo(e.id); return r && r.b >= frac * exTotal(e); }); }
/* az érettségi százalékhatárai: középszint 25 / 40 / 60 / 80, emelt szint 25 / 33 / 47 / 60 (az alsó határok) */
function exJegy(pc, emelt) {
  if (emelt) return pc >= 60 ? 5 : pc >= 47 ? 4 : pc >= 33 ? 3 : pc >= 25 ? 2 : 1;
  return pc >= 80 ? 5 : pc >= 60 ? 4 : pc >= 40 ? 3 : pc >= 25 ? 2 : 1;
}

/* ---- a feladatsorok listája ---- */
function exItem(e, i, n) {
  var r = exInfo(e.id), f = r && r.b >= exTotal(e);
  return '<button class="tp' + (f ? " d" : "") + '" onclick="exSetup(' + i + ')"><b>' + (f ? "✓" : n) + "</b><span>" + esc(e.n) +
    '<br><small class="mut">' + exTotal(e) + " pont · " + e.parts.length + " részfeladat · " + e.t + " perc" + (r ? " · legjobb eredményed: " + r.b + "/" + r.tot : "") + "</small></span></button>";
}
function exams(tab) {
  reviewMode = false; scrollTo(0, 0);
  if (!State.ex) State.ex = {};
  EXTAB = tab || EXTAB || (curGrade === 2 ? "e" : "k");
  var m = EXTAB === "e", n = 0;
  setV(pgCard("", "🎓 Érettségi mód", "home()", "Összes téma") + '<div class="tabs" role="group" aria-label="Szint">' +
    [["k", "Középszint"], ["e", "Emelt szint"]].map(function (t) { return '<button class="' + (t[0] === EXTAB ? "on" : "") + '" aria-pressed="' + (t[0] === EXTAB) + '" onclick="exams(\'' + t[0] + '\')">' + t[1] + "</button>"; }).join("") + "</div>" +
    '<div class="tx">' + (m ?
      "<p>Az emelt szintű digitális kultúra gyakorlati vizsgája 240 perces, három feladatból áll, összesen 120 pontért. Az <b>adatbázis-kezelés 35 pontot ér</b>, és nagyjából 70 perc jut rá. A megoldást <b>SQL-utasításokkal</b> kell elkészíteni, tervezőrács nem használható.</p><ul><li>Az adatbázist vagy valamelyik táblát gyakran neked kell létrehoznod, és adatokat is kell módosítani.</li><li>A lekérdezéseknél pontosan a kért mezők jelenjenek meg, a kért néven és sorrendben.</li><li>Az igazi vizsgán az utasításokat egy szöveges állományba kell menteni a feladat sorszáma alá, itt minden részfeladatnak saját szerkesztője van.</li>" :
      "<p>A középszintű gyakorlati vizsga 180 perces, 100 pontos. Az <b>adatbázis-kezelés 15 pontot ér</b>, és nagyjából fél óra jut rá. A lekérdezéseket itt a tervezőrácson készítheted el, ugyanúgy, mint az Accessben.</p><ul><li>Minden részfeladat egy-egy lekérdezés, saját rácson.</li><li>Pontosan a kért mezők jelenjenek meg: a felesleges oszlop pontlevonás.</li>") +
    "<li>Beadáskor <b>más adatokkal</b> is lefuttatjuk a lekérdezéseidet, ezért ne írj bele kézzel kiolvasott eredményt.</li><li>Részpontot is kaphatsz: ha a szükséges táblák, a mezők vagy a feltételek egy része jó, de például a rendezés hiányzik.</li><li>Az idő lejártakor a megoldás automatikusan beadásra kerül.</li></ul><p class=\"mut\"><small>A feladatok saját készítésűek, nem hivatalos érettségi feladatok. A részpontozás közelítés: a hivatalos útmutatók feladatonként eltérnek.</small></p></div>" +
    EX.map(function (e, i) { return e.g === EXTAB ? exItem(e, i, ++n) : ""; }).join("") + "</div>", "nar");
}

/* ---- beállítások a kezdés előtt ---- */
function exSetup(i) {
  var e = EX[i], r = exInfo(e.id), opts = (e.g === "e" ? [50, 70, 90, 120] : [20, 30, 45, 60]);
  scrollTo(0, 0);
  setV(pgCard("", "🎓 " + esc(e.n), "exams()", "Érettségi mód") + '<div class="tx"><p>' + exTotal(e) + " pontos, " + (e.g === "e" ? "emelt" : "közép") + "szintű feladatsor, " + e.parts.length + " részfeladat. A feladat szövege az indítás után jelenik meg.</p></div>" +
    '<p><label for="exmin"><b>Időkorlát</b></label><br><select id="exmin" class="o" style="width:auto">' +
    opts.map(function (m) { return '<option value="' + m + '"' + (m === e.t ? " selected" : "") + ">" + m + " perc" + (m === e.t ? " (ajánlott)" : "") + "</option>"; }).join("") +
    '<option value="0">időkorlát nélkül (gyakorlás)</option></select></p>' + (r ? '<p class="mut">Eddigi legjobb eredményed: <b>' + r.b + "/" + r.tot + "</b> pont.</p>" : "") +
    '<p class="acts"><button class="btn" onclick="exRun(' + i + ')">▶ Indítás</button></p></div>', "nar");
}

/* ---- a feladatsor megoldása: bal oldalt a leírás, jobb oldalt a kiválasztott részfeladat szerkesztője ---- */
function exRun(i) {
  var e = EX[i], min = +$("exmin").value, dk = "ex" + e.id + "-", em = e.g === "e";
  Object.keys(DRAFT).forEach(function (k) { if (k.indexOf(dk) === 0) delete DRAFT[k]; });
  var P = e.parts.map(function (q, j) {
    var o = { db: q.db, q: q, dk: dk + j };
    return '<div class="exp1" id="exp' + j + '"' + (j ? " hidden" : "") + '><p><b>' + (j + 1) + ". " + q.q + "</b> <small>(" + q.p + " pont)</small></p>" + (q.k === "racs" ? qbHtml(null, o) : sqHtml("", o)) + "</div>";
  }).join("");
  setV('<div class="exbar"><span id="extimer" role="timer" aria-live="off"></span><span class="mut">Összesen ' + exTotal(e) + " pont</span>" + btnHtml("📤 Beadás és értékelés", "exAsk()") + "</div>" +
    '<div class="exsplit"><section class="card exleft" tabindex="0" role="region" aria-label="A feladat leírása"><h2>🎓 ' + esc(e.n) + '</h2><div class="tx">' + textHtml(e.d) + "</div>" + (e.db ? dbBox(e.db, !em, true) : "") +
    '<h3>Feladatok</h3><ol class="exl2">' + e.parts.map(function (p, j) { return "<li>" + p.q + ' <button class="lnk" onclick="exTab(' + j + ')">megoldom</button></li>'; }).join("") + "</ol>" +
    (em ? '<p class="mut"><small>Minden részfeladat az eredeti (a leírásban megadott) állapotú adatbázisból indul, így egy hibás utasítás nem rontja el a többit.</small></p>' : "") + '</section><section class="card exright" aria-label="Szerkesztő és értékelés"><div class="tabs extabs" role="group" aria-label="Részfeladatok">' +
    e.parts.map(function (_, j) { return '<button class="' + (j ? "" : "on") + '" aria-pressed="' + !j + '" onclick="exTab(' + j + ')">' + (j + 1) + ".</button>"; }).join("") + "</div>" + P +
    '<div id="exres" aria-live="polite"></div><button class="fbl" onclick="fbOpen(\'ex\')">💬 Visszajelzés erről a feladatról</button></section></div>');
  examState = { i: i, end: min ? Date.now() + min * 60000 : 0, over: false, warned: false, ids: e.parts.map(function (_, j) { return $("exp" + j).querySelector(".rn").id; }) };
  rnInit(); scrollTo(0, 0);
  clearInterval(exTick.h); exTick(); exTick.h = setInterval(exTick, 1000);
}
function exTab(j) {
  document.querySelectorAll(".exp1").forEach(function (x, k) { x.hidden = k !== j; });
  document.querySelectorAll(".extabs button").forEach(function (b, k) { b.classList.toggle("on", k === j); b.setAttribute("aria-pressed", k === j); });
  var r = $(examState.ids[j]); if (r.classList.contains("qb")) qbDraw(r.id); else rnSync(r.id);
}
function exTick() {
  var el = $("extimer");
  if (!el || !examState) { clearInterval(exTick.h); return; }
  if (!examState.end) { el.textContent = "⏱ időkorlát nélkül"; return; }
  var left = Math.max(0, Math.round((examState.end - Date.now()) / 1000));
  el.textContent = "⏱ " + String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0");
  el.classList.toggle("warn", left <= 300);
  if (left <= 300 && left > 0 && !examState.warned) { examState.warned = true; toast("⏱ Még 5 perced van."); }
  if (left <= 0 && !examState.over) { examState.over = true; el.textContent = "⏱ Lejárt az idő"; clearInterval(exTick.h); toast("⏱ Lejárt az idő, a megoldásod beadásra került."); exSubmit(true); }
}
function exIn(j) { var E = editors[examState.ids[j]]; return E.qb ? E.g : sqVal(examState.ids[j]); }
function exEmpty(j) { var x = exIn(j); return typeof x === "string" ? !x.trim() : !x.cols.some(function (c) { return c.f; }); }
function exAsk() {
  var L = EX[examState.i].parts.map(function (_, j) { return j; }).filter(exEmpty);
  if (L.length && !confirm("Még üres: " + L.map(function (j) { return j + 1 + "."; }).join(", ") + " feladat. Így is beadod?")) return;
  exSubmit();
}

/* ---- értékelés ---- */
function exTables(q, x) {   /* a megoldásban használt táblák nevei */
  var L = Object.keys(DBS[q.db] ? DBS[q.db].t : {});
  if (typeof x !== "string") return x.tables.map(function (t) { return t.name.toLowerCase(); }).filter(function (n, i, a) { return a.indexOf(n) === i; }).sort().join();
  var b = x.toLowerCase().replace(/'[^']*'/g, "");
  return L.filter(function (t) { return new RegExp("(from|join|into|update|,)\\s+`?" + t + "\\b", "i").test(b); }).sort().join();
}
/* egy részfeladat pontja: [pont, szempontok: [[szöveg, pont, max]], visszajelzés, CHK-eredmény] */
function exPart(q, x, empty) {
  if (empty) return [0, "Nem készült megoldás.", null];
  var r = CHK.task(q, x), sel = CHK.isQuery(q), p = 0, why = "", tb;
  if (r.ok) return [q.p, "Teljes értékű megoldás.", r];
  tb = sel && exTables(q, x) === exTables(q, q.k === "racs" ? QBE.parse(q.m, SQL.make(DBS[q.db])) : q.m);
  if (r.err) { p = tb && q.p >= 4 ? 1 : 0; why = p ? "Hibaüzenettel áll le, de a szükséges táblákat jól választottad ki." : "Hibaüzenettel áll le."; }
  else if (!sel) { p = q.p >= 4 ? 1 : 0; why = "Az utasítás lefut, de az eredménye eltér a várttól."; }
  else if (r.kind === "names" || r.kind === "order" || r.kind === "need") { p = Math.max(1, q.p - 1); why = r.kind === "names" ? "Csak az oszlop neve nem jó." : r.kind === "order" ? "Csak a sorrend nem jó." : "Az eredmény jó, de nem a kért eszközzel készült."; }
  else if (r.kind === "variant") { p = Math.floor(q.p / 2); why = "A mostani adatokkal jó, másokkal nem."; }
  else if (r.kind === "cols") { p = tb ? Math.floor(q.p / 2) : 0; why = "Nem a kért oszlopok jelennek meg."; }
  else { p = tb ? Math.max(q.p > 2 ? 1 : 0, Math.floor(q.p / 3)) : 0; why = "A megjelenő sorok nem jók" + (tb ? ", de a szükséges táblákat használtad." : "."); }
  return [Math.min(p, q.p - 1), why, r];
}
function exSubmit(auto) {
  var st = examState; if (!st) return;
  var e = EX[st.i], pts = 0, total = exTotal(e), em = e.g === "e";
  var li = e.parts.map(function (q, j) {
    var x = exPart(q, exIn(j), exEmpty(j)), cls = x[0] === q.p ? "ok" : x[0] ? "mid" : "no", r = x[2]; pts += x[0];
    return '<li class="' + cls + '"><b>' + (cls === "ok" ? "✔" : cls === "no" ? "✘" : "◐") + " " + (j + 1) + ". részfeladat: " + x[0] + "/" + q.p + " pont</b><br>" + x[1] +
      (r && !r.ok ? r.err ? dbErr(r.err, !em) : "<p>" + r.msg + "</p>" : "") + '<details><summary>Mintamegoldás</summary>' + (q.k === "racs" ? qbStatic(q.m, q.db, q.vw) : "<pre>" + highlight(q.m) + "</pre>") + "</details></li>";
  }).join("");
  var pc = Math.round(pts / total * 100), jegy = exJegy(pc, em), msg;
  if (!st.over || auto) {
    var r = (State.ex = State.ex || {})[e.id] || { b: 0, tot: total, n: 0 }, old = r.b;
    r.n++; r.tot = total;
    if (pts > r.b) { gain((pts - r.b) * 2); r.b = pts; msg = "Új legjobb eredmény! +" + (pts - old) * 2 + " XP"; }
    State.ex[e.id] = r; touch(); checkBadges(); save(); updateHeader();
  } else msg = "Ez már időn túli próba, ezért nem számít bele a legjobb eredményedbe.";
  if (!st.over && !auto) { st.over = true; clearInterval(exTick.h); $("extimer").textContent = "⏱ Beadva"; }
  $("exres").innerHTML = "<h3>" + (auto ? "Lejárt az idő – " : "") + "Eredményed: " + pts + "/" + total + " pont (" + pc + '%)</h3><p class="exj">Ha a vizsga többi része is ilyen arányú lenne, az eredmény ' + jegy + "-" + (jegy === 5 ? "ös" : jegy === 3 ? "as" : "es") + " jegynek felelne meg (az alsó határok: " + (em ? "25, 33, 47, 60" : "25, 40, 60, 80") + "%). " + (msg || "") + "</p>" +
    '<ul class="exl">' + li + '</ul><div class="rb"><button class="btn gh" onclick="exSetup(' + st.i + ')">Új próba</button>' + btnHtml("Másik feladatsor", "exams()", "gh") + "</div>";
  $("exres").scrollIntoView({ block: "start" });
}

/* Az Eredmények oldal érettségi része: kis csempék, mint a jelvények */
function exSummary() {
  if (!EX.length) return "";
  function tile(e) {
    var r = exInfo(e.id), tot = r ? r.tot : exTotal(e), pc = r && tot ? Math.round(r.b / tot * 100) : 0;
    return '<div class="bg' + (r ? " got t" + (pc >= 80 ? 3 : pc >= 60 ? 2 : 1) : "") + '"><i aria-hidden="true">' + (e.g === "e" ? "🎓" : "📝") + "</i><b>" + esc(e.n) + "</b>" +
      (r ? "<span>" + r.b + "/" + r.tot + " pont (" + pc + "%) · " + r.n + " próba" + (pc >= 100 ? " ✓" : "") + '</span><div class="bp" role="img" aria-label="' + pc + '%"><i style="width:' + pc + '%"></i></div>' : "<span>még nem próbáltad</span>") + "</div>";
  }
  return [["k", "Középszintű feladatsorok"], ["e", "Emelt szintű feladatsorok"]].map(function (g) { return "<h3>" + g[1] + '</h3><div class="bdg">' + EX.filter(function (e) { return e.g === g[0]; }).map(tile).join("") + "</div>"; }).join("");
}
