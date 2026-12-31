/*
 * Digitális feladatlap: a tanár a Feladatlap generátorból linket készít, a tanuló a linket megnyitva a lapot az oldalon oldja meg,
 * azonnali ellenőrzéssel (vagy, ha a tanár úgy kéri, csak a beadás után értékelve). A link a lap beállításait tartalmazza (nincs szerver), a feladatok a generátor ugyanazon összeállításából jönnek.
 * A feladatok egy virtuális témában (TOPICS["0-0"]) élnek, hogy a lecke-feladatok megjelenítői és ellenőrzői használhatók legyenek;
 * a válaszokat a onCorrect() / bad() a lapOk() / lapBad() függvényekhez irányítja, a haladást, XP-t és jelvényeket nem érintik.
 */
var LAP = null;
var LAPQ = "0-0";

/* ---- tanári oldal: link készítése ---- */
function lapLink(gi) {
  var c = sheetCfg, o = { t: c.title, s: c.sub, g: c.g, n: c.n, p: c.p, grp: c.grp, ord: c.order, seed: c.seed, b: c.band, bd: c.bands, gi: gi || 0, pl: sheetDoc ? sheetDoc.pool.length : 0, nf: c.nofb ? 1 : 0, rr: c.rr };
  return location.href.split("#")[0] + "#lap=" + b64e(JSON.stringify(o));
}
function lapCopy(gi) {
  if (!sheetDoc || !sheetDoc.groups[0].L.length) { toast("Előbb jelölj be témákat és feladatokat."); return; }
  var url = lapLink(gi), done = function () { toast("A link a vágólapra került. Küldd el a tanulóknak (például a naplóban vagy e-mailben)."); };
  var fb = function () {
    var e = $("shlkb");
    if (e) { e.innerHTML = '<input class="o shin" readonly value="' + shEsc(url) +
        '" aria-label="A tanulóknak szánt link" onfocus="this.select()">'; var i = e.querySelector("input"); i.focus(); i.select(); }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fb); else fb();
}
function lapLinks() {
  var e = $("shlk");
  if (!e) return;
  var g2 = sheetCfg.grp > 1;
  e.innerHTML = '<button class="btn gh" onclick="lapCopy(0)">🔗 Digitális változat' + (g2 ? " (A)" : "") + "</button>" +
      (g2 ? btnHtml("🔗 Digitális változat (B)", "lapCopy(1)", "gh") : "");
}

/* ---- tanulói oldal ---- */
function lapOpen(b64) {
  var o;
  try { o = JSON.parse(b64d(b64)); } catch (e) { o = null; }
  if (!o || !Array.isArray(o.g) || !o.n || !o.p) { toast("A feladatlap linkje sérült."); return false; }
  lapStart(o);
  return true;
}
function lapStart(o, gi) {
  var c = shDefault();
  c.title = String(o.t || c.title).slice(0, 80); c.sub = String(o.s || "").slice(0, 80);
  c.g = o.g.filter(function (k) { return TOPICS[k]; });
  SHEET_TYPES.forEach(function (t) { if (typeof o.n[t.k] === "number") c.n[t.k] = Math.max(0, Math.min(30, o.n[t.k])); if (typeof o.p[t.k] === "number") c.p[t.k] = Math.max(0, Math.min(50, o.p[t.k])); });
  c.grp = o.grp > 1 ? 2 : 1; c.order = o.ord || "tipus"; c.seed = String(o.seed || c.seed).replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 12);
  if (Array.isArray(o.b) && o.b.length === 4) c.band = o.b.map(function (x) { return Math.max(1, Math.min(100, +x || 50)); });
  c.bands = o.bd !== false;
  c.rr = shRrClean(o.rr);
  var D = shBuild(c);
  gi = gi == null ? (o.gi | 0) : gi;
  if (!D.groups[gi]) gi = 0;
  var L = D.groups[gi].L;
  if (!L.length) { setV('<div class="card"><h2 class="pgt">📝 Feladatlap</h2><p>Ebből a linkből nem jött ki feladat. Kérj új linket a tanárodtól.</p><p class="acts">' +
      btnHtml("Az oldal kezdőlapja", "home()", "gh") + '</p></div>', "nar lap"); return; }
  TOPICS[LAPQ] = { n: c.title, s: [], t: L.map(function (x) { return x.it.q; }) };
  Object.keys(DRAFT).forEach(function (k) { if (k.indexOf(LAPQ + "/") === 0) delete DRAFT[k]; });
  LAP = { c: c, D: D, gi: gi, L: L, o: o, ok: {}, bad: {}, name: (LAP && LAP.name) || "", fin: false, nf: !!o.nf, sel: {} };
  lapView();
}
function lapPts(j) { return LAP.c.p[LAP.L[j].it.kind] || 0; }
function lapTotal() { return LAP.L.reduce(function (a, x) { return a + (LAP.c.p[x.it.kind] || 0); }, 0); }
function lapEarned() { var s = 0; LAP.L.forEach(function (x, j) { if (LAP.ok[j] && !LAP.bad[j]) s += lapPts(j); }); return s; }
function lapDone() { return Object.keys(LAP.ok).length; }
function lapGrade(pc) { var b = LAP.c.band; return pc >= b[3] ? 5 : pc >= b[2] ? 4 : pc >= b[1] ? 3 : pc >= b[0] ? 2 : 1; }

function lapTask(x, j) {
  var q = x.it.q, kind = x.it.kind, pt = LAP.c.p[kind] || 0;
  var pill = pt ? ' <span class="lappt">(' + pt + " pont)</span>" : "";
  return taskHtml(q, LAPQ, j, j + 1).replace("</b></p><button", "</b>" + pill + "</p><button");
}
function lapView() {
  var c = LAP.c, N = LAP.L.length, g2 = LAP.D.groups.length > 1;
  var stale = LAP.o.pl && LAP.D.pool.length !== LAP.o.pl;
  setV('<div class="card lapv"><h2 class="pgt">📝 ' + shEsc(c.title) + (g2 ? " – " + LAP.D.groups[LAP.gi].n + " csoport" : "") + "</h2>" +
    (c.sub ? '<p class="mut">' + shEsc(c.sub) + "</p>" : "") +
    (LAP.nf ? '<p>Oldd meg a feladatokat. A válaszaid helyességét <b>most még nem látod</b>: a lap végén a <b>Beadom</b> gombra ' +
        'kapod meg az értékelést, addig bármikor módosíthatod a válaszaidat. Ez a lap <b>nem számít bele</b> a tanulási haladásodba és az XP-dbe.</p>' :
      '<p>Oldd meg a feladatokat, és minden válaszod után azonnal látod, jó-e. A pontot az <b>elsőre helyes</b> megoldások érik. Ez a lap <b>nem számít bele</b> a tanulási haladásodba és az XP-dbe.</p>') +
    (stale ? '<p class="fb shr">Az oldal feladatbankja azóta bővült, ezért ez a lap eltérhet attól, amit a tanár a link készítésekor látott.</p>' : "") +
    '<div class="lapbar"><label for="lapn">Neved:</label><input id="lapn" class="o shin" maxlength="40" autocomplete="off" value="' +
      shEsc(LAP.name) + '" oninput="LAP.name=this.value">' +
    (g2 ? '<div class="seg" role="radiogroup" aria-label="Csoport">' +
      LAP.D.groups.map(function (g, i) { return '<label><input type="radio" name="lapg" value="' + i + '"' +
      (i === LAP.gi ? " checked" : "") + ' onchange="lapGroup(' + i + ')"><span>' + g.n + " csoport</span></label>"; }).join("") + "</div>" : "") + "</div>" +
    '<p class="lapst" id="lapst" aria-live="polite"></p><div class="bar" aria-hidden="true"><i id="lapbar" style="width:0%"></i></div></div>' +
    '<div class="card lapv" id="lapt">' + (LAP.L.map(function (x, j) { return '<div class="lapq" data-j="' +
      j + '">' + lapTask(x, j) + "</div>"; }).join("")) + "</div>" +
    '<div class="card lapv" id="lapres"><button class="btn" id="lapfin" onclick="lapFinish()">' +
        (LAP.nf ? "Beadom, mutasd az eredményt" : "Befejezem, mutasd az eredményt") +
        '</button><div id="lapout" aria-live="polite"></div></div>', "nar lap" + (LAP.nf ? " lapnf" : ""));
  rnInit();
  if (LAP.nf) { var lt = $("lapt"); ["input", "click", "change"].forEach(function (ev) { lt.addEventListener(ev, function () { setTimeout(lapStatus, 0); }); }); }
  lapStatus();
}
function lapGroup(i) {
  if (i === LAP.gi) return;
  if (LAP.nf ? lapAnsN() : (lapDone() || Object.keys(LAP.bad).length)) {
    document.querySelector('input[name=lapg][value="' + LAP.gi + '"]').checked = true;
    toast("Már elkezdted a lapot, ezért a csoport nem váltható.");
    return;
  }
  lapStart(LAP.o, i);
}
function lapStatus() {
  var N = LAP.L.length, d = LAP.nf && !LAP.fin ? lapAnsN() : lapDone();
  var e = $("lapst"); if (e) e.textContent = LAP.nf && !LAP.fin ? d + " / " + N + " feladatra van válaszod · összesen " +
      lapTotal() + " pont" : d + " / " + N + " feladat megoldva · pont: " + lapEarned() + " / " + lapTotal();
  var b = $("lapbar"); if (b) b.style.width = (d / N * 100) + "%";
}
function lapOk(j) {
  if (!LAP.ok[j]) LAP.ok[j] = 1;
  var box = $("f_" + elemId(LAPQ, j));
  if (box) { box.textContent = LAP.bad[j] ? "Helyes! (de nem elsőre, így nem jár érte pont)" : "Helyes! 🎉" + (lapPts(j) ? " +" + lapPts(j) + " pont" : ""); }
  var q = LAP.L[j].it.q;
  if (box && q.e && !q.k) box.innerHTML += '<br><span style="font-weight:400">' + q.e + "</span>";
  lapStatus();
}
function lapBad(j) {
  if (!LAP.ok[j]) LAP.bad[j] = (LAP.bad[j] || 0) + 1;
  var b = $("f_" + elemId(LAPQ, j));
  if (b && !reduced()) fxTask(b.parentNode, "shk");
}
/* ---- „csak a beadás után” mód: a válaszok a beadáskor értékelődnek ---- */
function lapBox(j) { return document.querySelector('#lapt .lapq[data-j="' + j + '"]'); }
function lapSel(j, k, b) {
  LAP.sel[j] = k;
  b.parentNode.querySelectorAll(".o").forEach(function (x) { x.classList.remove("sel"); x.setAttribute("aria-pressed", "false"); });
  b.classList.add("sel"); b.setAttribute("aria-pressed", "true");
}
function lapNz(x) { return String(x).trim().toLowerCase().replace(/\s+/g, " "); }
function lapAnswered(j) {
  var q = LAP.L[j].it.q, b = lapBox(j), f = elemId(LAPQ, j), e;
  if (!b) return false;
  if (q.k) return lapFilled(b.querySelector(".rn"), q);
  if (q.pz) return true;
  if (q.tr) return [].some.call(b.querySelectorAll("input.tc"), function (i) { return i.value.trim() !== ""; });
  if (q.o) return LAP.sel[j] != null;
  e = $("in_" + f);
  return !!e && e.value.trim() !== "";
}
function lapAnsN() { var n = 0; LAP.L.forEach(function (_, j) { if (lapAnswered(j)) n++; }); return n; }
/* van-e megoldás a lekérdezéses feladat szerkesztőjében */
function lapFilled(r, q) {
  var E = r && editors[r.id]; if (!E) return false;
  if (q.k === "sql") return sqVal(r.id).trim() !== "" && sqVal(r.id).trim() !== (q.st || "").trim();
  if (q.k === "racs") return E.g.cols.some(function (c) { return c.f; });
  return q.k === "kapcsolat" ? E.g.joins.length > 0 : E.R.some(function (x) { return x.t; });
}
/* az Ellenőrzés gomb a „csak a beadás után” módban: a válasz rögzítve, a helyességét nem áruljuk el */
function lapTry(j, ok, r) { var b = lapBox(j).querySelector(".rn"); sqOut(b.id, r.err ? "" : '<span class="mut">A válaszod megvan, a helyességét a beadás után látod.</span>', r.err ? dbErr(r.err, !!editors[b.id].qb) : ""); }
function lapEvalOne(j) {
  var q = LAP.L[j].it.q, b = lapBox(j), f = elemId(LAPQ, j), e;
  if (!b) return Promise.resolve(false);
  if (q.k) {
    e = b.querySelector(".rn"); if (!e || !lapFilled(e, q)) return Promise.resolve(false);
    var E = editors[e.id];
    return Promise.resolve(q.k === "sql" ? CHK.task(q, sqVal(e.id)).ok : q.k === "racs" ? CHK.task(q, E.g).ok : q.k === "kapcsolat" ? relCheck(E).ok : !tdEval(E).length);
  }
  if (q.pz) {
    var tx = [].map.call($("pz_" + f).querySelectorAll(".pl"), function (x) { return x.textContent; });
    if (tx.every(function (t, i) { return t === q.pz[i]; })) return Promise.resolve(true);
    return Promise.resolve(false);
  }
  if (q.tr) {
    return Promise.resolve([].every.call(b.querySelectorAll("input.tc"), function (i) { return i.value.trim() !== "" && trNz(i.value) === trNz(q.tr.rows[+i.dataset.r][+i.dataset.c]); }));
  }
  if (q.o) return Promise.resolve(LAP.sel[j] === q.a);
  e = $("in_" + f);
  return Promise.resolve(!!e && q.i.some(function (a) { return lapNz(a) === lapNz(e.value); }));
}
function lapEvalAll() {
  var V = [], go = function (j) {
    if (j >= LAP.L.length) return Promise.resolve(V);
    return lapEvalOne(j).then(function (v) { V.push(!!v); return go(j + 1); });
  };
  return go(0);
}
function lapChips() {
  return '<div class="lapchips" role="list" aria-label="Feladatonként">' + LAP.L.map(function (x, j) {
    var ok = !!LAP.ok[j];
    return '<span role="listitem" class="lapchip ' + (ok ? "y" : "n") + '"><b>' + (j + 1) + ".</b> " + (ok ? "✓ helyes" : "✗ nem jó") + "</span>";
  }).join("") + "</div>";
}
function lapFinish() {
  if (!LAP.nf || LAP.fin) return lapRender();
  var b = $("lapfin"), out = $("lapout");
  if (b) b.disabled = true;
  out.textContent = "Értékelés…";
  lapEvalAll().then(function (V) {
    LAP.ok = {}; LAP.bad = {}; LAP.fin = true;
    V.forEach(function (v, j) {
      if (v) LAP.ok[j] = 1;
      var fb = $("f_" + elemId(LAPQ, j));
      if (fb) fb.innerHTML = v ? "✅ Helyes" + (lapPts(j) ? " (+" + lapPts(j) + " pont)" : "") : "❌ Nem helyes";
    });
    var t = $("lapt"); if (t) t.inert = true;
    if (b) b.hidden = true;
    lapStatus(); lapRender();
  }, function () { out.textContent = "Az értékelés nem sikerült . Próbáld újra."; if (b) b.disabled = false; });
}
function lapRender() {
  var tot = lapTotal(), got = lapEarned(), pc = tot ? Math.round(got / tot * 100) : 0, N = LAP.L.length, d = lapDone();
  var nm = (LAP.name || "").trim() || "(név nélkül)";
  var txt = LAP.c.title + (LAP.D.groups.length > 1 ? " – " + LAP.D.groups[LAP.gi].n + " csoport" : "") + " (azonosító: " +
      LAP.c.seed + ")\nNév: " + nm + "\nPont: " + got + " / " + tot + " (" + pc + "%)" +
    (LAP.c.bands ? "\nJegy: " + lapGrade(pc) : "") + "\n" + (LAP.nf ? "Helyes válasz" : "Megoldott feladat") + ": " + d + " / " + N;
  LAP.txt = txt;
  $("lapout").innerHTML = '<div class="lapres"><div class="lapbig">' + got + " / " + tot + " pont</div><p>" + pc + "%" +
      (LAP.c.bands ? " · érdemjegy: <b>" + lapGrade(pc) + "</b>" : "") + " · " + (LAP.nf ? "helyes válasz" : "megoldott feladat") + ": " + d + " / " + N +
    (d < N && !LAP.nf ? ' <span class="mut">(' + (N - d) + " feladat megoldatlan)</span>" : "") + "</p>" +
    '<p class="mut">Az eredményt a tanárod kérésére küldd el neki: másold ki a szöveget, vagy készíts róla képernyőképet.</p>' +
    '<pre class="lapt">' + esc(txt) + '</pre>' + btnHtml("📋 Eredmény másolása", "lapCopyRes()") + ' ' +
        btnHtml("Kilépek a feladatlapból", "home()", "gh") + '</div>' + (LAP.nf ? lapChips() : "");
  $("lapout").scrollIntoView({ block: "nearest" });
}
function lapCopyRes() {
  var done = function () { toast("Az eredmény a vágólapra került."); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(LAP.txt).then(done, function () { toast("A vágólap nem érhető el: jelöld ki és másold a szöveget."); }); else toast("A vágólap nem érhető el: jelöld ki és másold a szöveget.");
}
