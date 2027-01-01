/* Szabad munkaterületek (Access műhely, SQL-szerkesztő) és a különleges feladattípusok: táblatervezés, importálás; a rács nyomtatható képe. */

function dbSel(cur, fn, none) {
  return '<label class="rl" for="wdb">Adatbázis</label><div class="dbsr"><select id="wdb" class="o" onchange="' + fn + '(this.value)">' + (none ? '<option value="">– üres kiszolgáló (saját adatbázis létrehozásához) –</option>' : "") +
    [[0, "Gyakorló adatbázisok"], [1, "Saját adatbázisok"]].map(function (g) {
      var h = Object.keys(DBS).filter(function (d) { return !DBS[d].game && !DBS[d].own === !g[0]; }).map(function (d) { return '<option value="' + d + '"' + (d === cur ? " selected" : "") + ">" + esc(DBS[d].c) + " (" + d + ")</option>"; }).join("");
      return h && '<optgroup label="' + g[1] + '">' + h + "</optgroup>";
    }).join("") + "</select>" + ownBar(cur) + "</div>";
}
/* a gyakorló adatbázisok letöltése a valódi programokhoz */
function dbDl(d, ac) {
  if (!d || DBS[d].own) return "";
  return '<p class="mut dbdl">Valódi programban is kipróbálnád? ' + (ac ? "Accessbe importálható szövegfájlok (UTF-8, tabulátorral tagolt): " + Object.keys(DBS[d].t).map(function (t) { return '<a href="adatok/' + d + "/" + t + '.txt" download>' + t + ".txt</a>"; }).join(", ") : 'Importáld a phpMyAdminban: <a href="adatok/' + d + '.sql" download>' + d + ".sql</a>") + "</p>";
}

/* ---- Műhely: két fül, az Access műhely és az SQL-szerkesztő. Fülváltáskor mindkettő megőrzi a munkát (az oldal elhagyásáig) ---- */
var MUH = { t: "", ws: null, play: null };
function muhely() { muhOpen(MUH.t || (curGrade === 2 ? "play" : "ws")); }
function muhOpen(t) {
  var x = MUH[t];
  if (t === "ws") return x ? ws(x.d, x.g) : ws();
  play(x ? x.d : null, x ? x.s : null);
  if (x && x.S) { editors[PLAY].S = x.S; sqFreeUp(editors[PLAY]); }
}
function muhTab(t) {
  if (t === MUH.t) return;
  var e = document.querySelector("#v .rn"), E = e && editors[e.id];
  if (E && E.qb) MUH.ws = { d: E.dbn, g: E.g }; else if (E) MUH.play = { d: E.db || "", s: sqVal(e.id), S: E.S };
  muhOpen(t);
}
function muhTabs(t) {
  MUH.t = t;
  return '<div class="tabs" role="group" aria-label="Szerkesztő">' + [["ws", "Access műhely"], ["play", "SQL-szerkesztő"]].map(function (x) { return '<button class="' + (x[0] === t ? "on" : "") + '" aria-pressed="' + (x[0] === t) + '" onclick="muhTab(\'' + x[0] + '\')">' + x[1] + "</button>"; }).join("") + "</div>";
}

/* ---- Access műhely ---- */
function ws(d, g, shared) {
  reviewMode = false; scrollTo(0, 0);
  State.pl = 1; checkBadges(); save();
  d = d || "konyvtar";
  var vw = QSV[d];
  g = g || QBE.empty(); if (vw) g.vw = Object.assign({}, vw, g.vw);
  setV(pgCard("", "🗃️ Műhely", "home()", "Összes téma") + muhTabs("ws") + (shared ? '<p class="fb shr">🔗 Ezt a lekérdezést linken kaptad. Nyugodtan módosítsd, a küldő példánya nem változik.</p>' : "") +
    '<div class="tx"><p>Szabad gyakorlás a lekérdezéstervezővel: válassz adatbázist, add hozzá a táblákat, és húzd (vagy a <b>＋</b> gombbal tedd) a mezőket a rácsba. Az SQL-fordítás folyamatosan frissül. A mentett lekérdezések más lekérdezések forrásai is lehetnek. <a href="#" onclick="info(\'sze\');return false">Részletek</a></p></div>' +
    dbSel(d, "ws") + '<div id="wsq"></div>' + dbBox(d, 1) + qbHtml(g, { db: d, free: true }) + dbDl(d, 1) + "</div>", "nar wide");
  ws.d = d; wsQs(); rnInit();
}
function wsQs() {
  var L = Object.keys(QSV[ws.d] || {}), e = $("wsq");
  if (e) e.innerHTML = L.length ? '<p class="rl">Mentett lekérdezések</p><div class="dbt">' + L.map(function (n, i) { return '<span class="qsv"><button type="button" class="chip" onclick="wsOpen(' + i + ')">📄 ' + esc(n) + '</button><button type="button" class="chip" onclick="wsDel(' + i + ')" aria-label="' + esc(n) + ' törlése" title="Törlés">✕</button></span>'; }).join("") + "</div>" : "";
}
function wsOpen(i) { var n = Object.keys(QSV[ws.d])[i]; ws(ws.d, QBE.clone(QSV[ws.d][n])); editors[document.querySelector(".qb").id].nm = n; toast("Megnyitva: " + n); }
function wsDel(i) {
  var Q = QSV[ws.d], n = Object.keys(Q)[i], u = Object.keys(Q).filter(function (k) { return k !== n && Q[k].tables.some(function (t) { return t.name.toLowerCase() === n.toLowerCase(); }); })[0];
  if (u) return toast("Nem törölhető: a(z) " + u + " lekérdezés erre épül.");
  delete Q[n]; try { localStorage.setItem("adt-qs", JSON.stringify(QSV)); } catch (e) {}
  toast("Törölve: " + n); ws(ws.d);
}

/* ---- SQL-szerkesztő ---- */
var PLAY = null;
function play(d, s, shared) {
  reviewMode = false; scrollTo(0, 0);
  State.pl = 1; checkBadges(); save();
  if (d == null) d = "konyvtar";
  var st = s != null ? s : d ? "SELECT *\nFROM " + Object.keys(DBS[d].t)[0] + "\nLIMIT 10;" : "CREATE DATABASE proba\n  CHARACTER SET utf8 COLLATE utf8_hungarian_ci;\nUSE proba;\n\nCREATE TABLE nevek (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  nev VARCHAR(50)\n);\nINSERT INTO nevek (nev) VALUES ('Anna'), ('Bence');\nSELECT * FROM nevek;";
  setV(pgCard("", "🗃️ Műhely", "home()", "Összes téma") + muhTabs("play") + (shared ? '<p class="fb shr">🔗 Ezt az SQL-kódot linken kaptad. Futtasd, módosítsd, a küldő példánya nem változik.</p>' : "") +
    '<div class="tx"><p>Itt bármilyen utasítást kipróbálhatsz, akár többet is egyszerre, pontosvesszővel elválasztva. A szerkesztő a MariaDB nyelvjárását és hibaüzeneteit követi. Az adatbázis <b>megőrzi a változásokat</b>, amíg vissza nem állítod vagy el nem hagyod az oldalt. <a href="#" onclick="info(\'sze\');return false">Részletek</a></p></div>' +
    dbSel(d, "play", true) + dbBox(d, 0) + sqHtml(st, { db: d, free: true }) + '<div id="plst"></div><p><button class="btn gh" onclick="plReset()">🔄 Az adatbázis visszaállítása</button> <button class="btn gh" onclick="plDump()">📥 Az adatbázis mentése .sql fájlba</button></p>' + dbDl(d, 0) + "</div>", "nar wide");
  rnInit();
  PLAY = document.querySelector(".sqe").id;
}
/* az aktuális állapot: adatbázisok és tábláik */
function sqFreeUp(E) {
  var e = $("plst"); if (!e || !E.S) return;
  var h = []; E.S.srv.forEach(function (d, k) { var T = []; d.tables.forEach(function (t) { T.push("<code>" + esc(t.name) + "</code> (" + t.rows.length + ")"); }); d.views.forEach(function (_, v) { T.push("<code>" + esc(v) + "</code> (nézet)"); }); h.push("<li>" + (k === E.S.cur ? "<b>" : "") + "🗄️ " + esc(d.name) + (k === E.S.cur ? "</b> (aktuális)" : "") + ": " + (T.join(", ") || "még nincs táblája") + "</li>"); });
  e.innerHTML = '<p class="rl">A kiszolgáló tartalma (a rekordok számával)</p><ul class="mut">' + (h.join("") || "<li>nincs adatbázis</li>") + "</ul>";
}
function plReset() { editors[PLAY].S = null; sqOut(PLAY, "", ""); $("plst").innerHTML = ""; toast("Az adatbázis újra az eredeti állapotban van."); }
function plDump() { var E = editors[PLAY], S = E.S || (E.S = sqSess(E)), d = S.db(); if (!d) return toast("Nincs kiválasztott adatbázis."); dlFile(d.name + ".sql", SQL.dump(d, true)); toast("Letöltve: " + d.name + ".sql"); }

/* ---- a kitöltött rács képe (példákhoz, megoldásokhoz, feladatlaphoz) ---- */
function qbStatic(g, d, vw, blank) {
  var D = SQL.make(DBS[d]);
  if (vw) CHK.addViews(D, { vw: vw });
  g = typeof g === "string" ? QBE.parse(g, D) : g;
  var C = g.cols, row = function (l, f) { return '<tr><th scope="row">' + l + "</th>" + C.map(function (c, i) { return "<td>" + (blank ? "&nbsp;" : f(c, i)) + "</td>"; }).join("") + (blank ? "<td>&nbsp;</td>" : '<td class="fil"></td>') + "</tr>"; }, TT = {}, nr = 1;
  QBE.TOTALS.forEach(function (t) { TT[t[0]] = t[1]; });
  C.forEach(function (c) { nr = Math.max(nr, c.crit.length); });
  if (blank) nr = 2;
  var h = '<div class="rtw"><table class="qst' + (blank ? " bl" : "") + '">' + row("Mező:", function (c) { return esc(c.f); }) + row("Tábla:", function (c) { return esc(c.t); }) + (g.totals || blank ? row("Összesítés:", function (c) { return TT[c.total] || ""; }) : "") +
    row("Rendezés:", function (c) { return { asc: "Növekvő", desc: "Csökkenő" }[c.sort] || ""; }) + row("Megjelenítés:", function (c) { return c.show !== false ? "☑" : "☐"; });
  for (var r = 0; r < nr; r++) (function (r) { h += row(r ? "vagy:" : "Feltétel:", function (c) { return esc(c.crit[r] || ""); }); })(r);
  if (blank) return h + "</table></div>";
  var X = [], jt = ["", "", " (a(z) $a összes rekordja)", " (a(z) $b összes rekordja)"];
  X.push("Táblák: " + g.tables.map(function (t) { return "<b>" + esc(t.alias) + "</b>"; }).join(", "));
  if (g.joins.length) X.push("Illesztés: " + g.joins.map(function (j) { return "<code>" + esc(j.a + "." + j.af) + " – " + esc(j.b + "." + j.bf) + "</code>" + jt[+j.type || 1].replace("$a", esc(j.a)).replace("$b", esc(j.b)); }).join(", "));
  if (g.top) X.push("Csúcsérték: <b>" + g.top + "</b>");
  if (g.distinct) X.push("<b>Egyedi értékek</b> bekapcsolva");
  return '<div class="qstw"><p class="qsi">' + X.join(" · ") + "</p>" + h + "</table></div></div>";
}

/* ---- táblatervezés (Tervező nézet): q.sol = [[mezőnév, [elfogadott típusok], kulcs-e], …] ---- */
var TD_TYPES = ["Rövid szöveg", "Szám", "Dátum/Idő", "Igen/Nem", "Pénznem", "Számláló"];
function tdHtml(o) {
  var id = "td" + (++RN_N), dk = qkeyS(o.task);
  editors[id] = { q: o.q, task: o.task, dk: dk, R: DRAFT[dk] || o.q.sol.map(function (s) { return { n: s[0], t: "", k: false }; }) };
  return '<div class="rn td" id="' + id + '"><div class="rtw"><table class="rt"><thead><tr><th scope="col">Kulcs</th><th scope="col">Mezőnév</th><th scope="col">Adattípus</th></tr></thead><tbody>' + editors[id].R.map(function (r, i) {
    return '<tr><td class="ce"><label title="Elsődleges kulcs"><input type="checkbox" data-i="' + i + '"' + (r.k ? " checked" : "") + ' onchange="tdSet(\'' + id + '\',this)" aria-label="' + r.n + ': elsődleges kulcs">🔑</label></td><td><code>' + r.n + '</code></td><td><select class="o" data-i="' + i + '" onchange="tdSet(\'' + id + '\',this)" aria-label="' + r.n + ' adattípusa"><option value="">– válassz –</option>' +
      TD_TYPES.map(function (t) { return "<option" + (t === r.t ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></td></tr>";
  }).join("") + '</tbody></table></div><div class="rb"><button class="btn ck" onclick="tdCheck(\'' + id + '\')">✔ Ellenőrzés</button></div><div class="rres" aria-live="polite"></div><div class="rout2"></div></div>';
}
function tdSet(id, e) { var r = editors[id].R[+e.dataset.i]; if (e.type === "checkbox") r.k = e.checked; else r.t = e.value; DRAFT[editors[id].dk] = editors[id].R; }
function tdEval(E) {
  var m = [];
  E.q.sol.forEach(function (s, i) {
    var r = E.R[i];
    if (!r.t) m.push("A(z) <code>" + s[0] + "</code> mezőnek még nincs típusa.");
    else if (s[1].indexOf(r.t) < 0) m.push("A(z) <code>" + s[0] + "</code> mezőhöz a(z) „" + r.t + "” nem a legjobb választás." + (s[3] ? " " + s[3] : ""));
  });
  var K = E.R.filter(function (r) { return r.k; }).map(function (r) { return r.n; }).join(), W = E.q.sol.filter(function (s) { return s[2]; }).map(function (s) { return s[0]; }).join();
  if (K !== W) m.push(K ? "Az elsődleges kulcs nem jó: olyan mező (vagy mezőpár) kell, amely <b>minden rekordban különböző</b>." : "Még nem jelöltél ki elsődleges kulcsot.");
  return m;
}
function tdCheck(id) { var E = editors[id]; if (locked(E.task[0], E.task[1]) && !reviewMode) return; var m = tdEval(E); wgOut(id, m); }
function wgOut(id, m) {
  var E = editors[id];
  if (E.task[0] === "0-0" && LAP && LAP.nf) return;
  if (!m.length) { sqOut(id, '<span class="gd">✔ Minden beállítás jó!</span>', ""); onCorrect(E.task[0], E.task[1]); }
  else { bad(E.task[0], E.task[1]); sqOut(id, '<div class="bdm"><b>Még nem jó.</b><ul>' + m.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul></div>", ""); }
}

/* ---- Szövegimportáló varázsló: q.imp = { f: fájlnév, txt, sep, hdr, enc: "utf8" | "cp1250", types: [mezőnként típus], key: a mező sorszáma (0-tól), "auto" vagy "none" } ----
   Az érettségi mód is ezt használja (o.ex): ott nincs ellenőrző gomb, az értékelés a beadáskor, az imEval-lal történik. */
var IM_TYPES = ["Rövid szöveg", "Hosszú egész", "Dupla", "Dátum/Idő", "Igen/Nem"];
var IM_SEP = [["tab", "tabulátor", "\t"], [";", "pontosvessző", ";"], [",", "vessző", ","], [" ", "szóköz", " "]];
function imHtml(o) {
  var id = "im" + (++RN_N), dk = o.ex ? o.dk : qkeyS(o.task), q = o.q.imp, n = q.types.length;
  editors[id] = { q: o.q, task: o.task || null, dk: dk, grp: o.grp, R: DRAFT[dk] || { sep: ";", hdr: false, enc: "cp1250", t: q.types.map(function () { return "Rövid szöveg"; }), key: "" } };
  if (q.sep === ";" && !DRAFT[dk]) editors[id].R.sep = ",";
  return '<div class="rn im" id="' + id + '"><p class="rl">A fájl neve: <code>' + esc(q.f) + "</code></p><pre class=\"exmin\">" + esc(q.txt.split("\n").slice(0, 6).join("\n")).replace(/\t/g, '<span class="tabc">→\t</span>') + "\n…</pre><p class=\"mut\"><small>A <code>→</code> a tabulátor (láthatatlan) helyét jelzi.</small></p>" +
    '<div class="imf"></div>' + (o.ex ? "" : '<div class="rb"><button class="btn ck" onclick="imCheck(\'' + id + '\')">✔ Importálás</button></div>') + '<div class="rres" aria-live="polite"></div><div class="rout2"></div></div>' + (o.ex ? "" : '<img src="data:," alt="" hidden onerror="imDraw(\'' + id + '\')">');
}
/* rossz kódlappal olvasva az UTF-8 fájl ékezetei két-két furcsa jellé esnek szét, és fordítva */
function imEnc(s, real, sel) {
  if (real === sel) return s;
  if (real === "utf8") return s.replace(/[áéíóöőúüűÁÉÍÓÖŐÚÜŰ]/g, function (c) { return { á: "Ăˇ", é: "Ă©", í: "Ă­", ó: "Ăł", ö: "Ă¶", ő: "Ĺ‘", ú: "Ăş", ü: "ĂĽ", ű: "Ĺ±", Á: "Ă", É: "Ă‰", Í: "ĂŤ", Ó: "Ă“", Ö: "Ă–", Ő: "Ĺ", Ú: "Ăš", Ü: "Ăś", Ű: "Ĺ°" }[c]; });
  return s.replace(/[áéíóöőúüűÁÉÍÓÖŐÚÜŰ]/g, "�");
}
function imDraw(id) {
  var E = editors[id], R = E.R, q = E.q.imp, box = $(id).querySelector(".imf"), sp = IM_SEP.filter(function (x) { return x[0] === R.sep; })[0][2];
  var L = q.txt.split("\n").map(function (l) { return imEnc(l, q.enc, R.enc).split(sp); }), n = Math.max.apply(null, L.map(function (l) { return l.length; })), hd = R.hdr ? L.shift() : null, good = n === q.types.length, nm = [];
  for (var i = 0; i < n; i++) nm.push(hd ? hd[i] || "Mező" + (i + 1) : "Mező" + (i + 1));
  var rad = function (name, cur, O) { return '<div class="seg">' + O.map(function (o) { return '<label><input type="radio" name="' + id + name + '" value="' + esc(o[0]) + '"' + (o[0] === cur ? " checked" : "") + ' onchange="imSet(\'' + id + "','" + name + '\',this.value)"><span>' + o[1] + "</span></label>"; }).join("") + "</div>"; };
  box.innerHTML = '<div class="shrow"><b>1. Mezőhatároló</b>' + rad("sep", R.sep, IM_SEP) + '</div><div class="shrow"><b>2. A fájl kódolása (Kódlap)</b>' + rad("enc", R.enc, [["cp1250", "Közép-európai (Windows)"], ["utf8", "Unicode (UTF-8)"]]) + "</div>" +
    '<div class="shsws">' + '<label class="shsw"><span>3. Az első sor tartalmazza a mezőneveket</span><input type="checkbox" role="switch"' + (R.hdr ? " checked" : "") + ' onchange="imSet(\'' + id + '\',\'hdr\',this.checked)"></label></div>' +
    '<p class="rl">4. Előnézet' + (good ? ", mezőtípusok" : "") + '</p><div class="rtw"><table class="rt"><thead><tr>' + nm.map(function (x) { return "<th>" + esc(x) + "</th>"; }).join("") + "</tr>" +
    (good ? "<tr>" + nm.map(function (x, i) { return '<th><select class="o" aria-label="' + esc(x) + ' típusa" onchange="imType(\'' + id + "'," + i + ',this.value)">' + IM_TYPES.map(function (t) { return "<option" + (R.t[i] === t ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select></th>"; }).join("") + "</tr>" : "") + "</thead><tbody>" +
    L.slice(0, 5).map(function (l) { return "<tr>" + nm.map(function (_, i) { return "<td>" + esc(l[i] == null ? "" : l[i]) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>" +
    (good ? '<label class="rl">5. Elsődleges kulcs</label><select class="o" onchange="imSet(\'' + id + '\',\'key\',this.value)"><option value="">– válassz –</option><option value="auto"' + (R.key === "auto" ? " selected" : "") + ">Az Access adja (új Számláló mező)</option>" + '<option value="none"' + (R.key === "none" ? " selected" : "") + ">Ne legyen elsődleges kulcs</option>" + nm.map(function (x, i) { return '<option value="' + i + '"' + (R.key === String(i) ? " selected" : "") + ">" + esc(x) + "</option>"; }).join("") + "</select>" + (q.nk && R.key === "auto" ? '<label class="rl" for="' + id + 'kn">6. Az új mező neve (importálás után, Tervező nézetben átnevezhető)</label><input id="' + id + 'kn" class="o" autocomplete="off" spellcheck="false" value="' + esc(R.kn == null ? "Azonosító" : R.kn).replace(/"/g, "&quot;") + '" oninput="imKn(\'' + id + '\',this.value)">' : "") : '<p class="qnt er">✏️ Az előnézetben a mezők még nincsenek szétválasztva: próbálj más határolót!</p>');
}
function imSet(id, k, v) {
  var E = editors[id]; E.R[k] = v; E.R.u = 1; DRAFT[E.dk] = E.R; imDraw(id);
  /* több fájl importálásakor a még érintetlen fájlok átveszik az elválasztást, a kódolást és a fejlécet */
  if (E.grp && k !== "key") E.grp.forEach(function (x) { var F = editors[x]; if (x !== id && !F.R.u) { F.R[k] = v; DRAFT[F.dk] = F.R; imDraw(x); } });
}
function imKn(id, v) { var E = editors[id]; E.R.kn = v; E.R.u = 1; DRAFT[E.dk] = E.R; }
function imType(id, i, v) { var E = editors[id]; E.R.t[i] = v; E.R.u = 1; DRAFT[E.dk] = E.R; }
/* a hibák két csoportban: i = maga a beolvasás, t = a típusok és a kulcs */
function imEval(E) {
  var R = E.R, q = E.q.imp, m = { i: [], t: [] };
  if (R.sep !== q.sep) m.i.push("A <b>mezőhatároló</b> nem jó: nézd meg a fájlban, mi választja el az értékeket.");
  if (R.enc !== q.enc) m.i.push("A <b>kódlap</b> nem jó: az előnézetben hibásan jelennek meg az ékezetes betűk.");
  if (R.hdr !== q.hdr) m.i.push(q.hdr ? "Az első sor a <b>mezőneveket</b> tartalmazza, ezt jelezni kell, különben rekordként kerül a táblába." : "Az első sorban már adat van, nem mezőnév, így elveszne egy rekord.");
  if (R.sep !== q.sep) return m;
  q.types.forEach(function (t, i) { if (R.t[i] !== t) m.t.push("A(z) " + (i + 1) + ". mező" + (q.cols ? " (<code>" + q.cols[i] + "</code>)" : "") + " típusa nem „" + R.t[i] + "”: nézd meg az értékeit!"); });
  if (q.nk && R.key === "auto") { var kn = (R.kn == null ? "Azonosító" : R.kn).trim(); if (kn.toLowerCase() !== q.nk.toLowerCase()) m.t.push("Az új kulcsmező neve <code>" + q.nk + "</code> legyen, nem <code>" + esc(kn) + "</code>. Az Access magától az „Azonosító” nevet adja, ezt Tervező nézetben lehet átírni."); }
  if (R.key !== String(q.key)) m.t.push(q.nk ? "A fájlban nincs azonosító: kérd meg az Accesst, hogy adjon hozzá egy új <b>Számláló</b> mezőt, és legyen ez a kulcs!" : q.key === "auto" ? "Egyik mező sem egyedi, ezért az Accessre kell bízni a kulcsot." : q.key === "none" ? "Itt két mező <b>együtt</b> a kulcs, ezt a varázslóban nem lehet megadni: válaszd azt, hogy ne legyen elsődleges kulcs, és később, Tervező nézetben állítsd be!" : "Az <b>elsődleges kulcs</b> az a mező legyen, amely minden rekordban más.");
  return m;
}
function imCheck(id) {
  var E = editors[id], m;
  if (locked(E.task[0], E.task[1]) && !reviewMode) return;
  m = imEval(E); wgOut(id, m.i.concat(m.t));
}
/* egy gyakorló tábla importálása feladatként, a letölthető szövegfájl első soraival; own: a kulcs nincs a fájlban, a tanulónak kell létrehoznia */
function imFromDb(d, n, own) {
  var T = DBS[d].t[n], A = T.c.map(dbCol), pk = A.filter(function (c) { return c.pk; }), ix = A.map(function (_, i) { return i; }).filter(function (i) { return !own || A[i] !== pk[0]; }), C = ix.map(function (i) { return A[i]; });
  return { nk: own ? pk[0].n : "", f: n + ".txt", sep: "tab", hdr: true, enc: "utf8", cols: C.map(function (c) { return c.n; }), key: own ? "auto" : pk.length === 1 ? C.indexOf(pk[0]) : "none",
    types: C.map(function (c) { return { int: IM_TYPES[1], dec: IM_TYPES[2], str: IM_TYPES[0], bool: IM_TYPES[4] }[c.t] || IM_TYPES[3]; }),
    txt: [C.map(function (c) { return c.n; })].concat(T.r.slice(0, 7).map(function (r) { return ix.map(function (i) { return r[i]; }).map(function (v, i) { return v === null ? "" : C[i].t === "bool" ? (v ? -1 : 0) : C[i].t === "dec" ? String(v).replace(".", ",") : /^date/.test(C[i].t) ? SQL.show(v, C[i], 1) : v; }); })).map(function (r) { return r.join("\t"); }).join("\n") };
}
