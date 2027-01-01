/* Érettségi mód: az érettségi adatbázis-kezelés feladatához hasonló feladatsorok időmérővel, beadás utáni, szempontonkénti részpontozással.
   Mint a hivatalos útmutatókban, tételenként feladatpontokat adunk, és ezeket váltjuk át lefelé kerekítve vizsgapontra (js/pont.js).
   Középszint (g = "k"): 15 vizsgapont, 30 perc. Az 1. feladat az adatbázis létrehozása és az importálás (2), a 2.-tól névvel ellátott lekérdezések a tervezőrácson, és 1 jár, ha legalább három lekérdezés készült, és mindegyikben pontosan a kért mezők láthatók.
   Emelt szint (g = "e"): 35 vizsgapont, 70 perc. Az 1. feladat a kész .sql fájl futtatása (0 pont, itt már kész), a 2.-tól névvel ellátott SELECT-ek; 1 pont a legalább négy elkészült megoldásért, 1 pont, ha mindegyikben pontosan a kért mezők láthatók.
   Az adatok: EX (js/data/erettsegi.js, a tananyag/erettsegi/*.md fájlokból generálva): {id, n, g, db, t (perc), d, parts: [feladat + p (feladatpont) + n (a lekérdezés neve)], ak: az a tábla, amelynek a kulcsát a tanulónak kell létrehoznia}. */
var examState = null;   /* az éppen futó feladatsor állapota */
var EXTAB = "";

function exInfo(id) { return (State.ex && State.ex[id]) || null; }
var EXK = { k: 3, e: 2 }, EXV = { k: 15, e: 35 }, EXN = { k: 3, e: 4 };   /* EXK: a lekérdezéseken felüli feladatpontok (k: importálás, típusok és kulcsok, pontosan a kért mezők; e: elkészült megoldások, pontosan a kért mezők), EXV: vizsgapont, EXN: ennyi lekérdezés kell a közös pontokhoz */
function exRaw(e) { return e.parts.reduce(function (a, p) { return a + p.p; }, EXK[e.g]); }
function exTotal(e) { return EXV[e.g]; }
function exOff(e) { return e.g === "k" ? 1 : 0; }   /* középszinten az első fül az importálás; az emelt szintű 1. feladatnak nincs füle, a lekérdezések mindkét szinten 2-től számozódnak */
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
    '<br><small class="mut">' + exTotal(e) + " pont · " + (e.g === "k" ? "importálás + " : "") + e.parts.length + " lekérdezés · " + e.t + " perc" + (r ? " · legjobb eredményed: " + r.b + "/" + r.tot : "") + "</small></span></button>";
}
function exams(tab) {
  reviewMode = false; scrollTo(0, 0);
  if (!State.ex) State.ex = {};
  EXTAB = tab || EXTAB || (curGrade === 2 ? "e" : "k");
  var m = EXTAB === "e", n = 0;
  setV(pgCard("", "🎓 Érettségi mód", "home()", "Összes téma") + '<div class="tabs" role="group" aria-label="Szint">' +
    [["k", "Középszint"], ["e", "Emelt szint"]].map(function (t) { return '<button class="' + (t[0] === EXTAB ? "on" : "") + '" aria-pressed="' + (t[0] === EXTAB) + '" onclick="exams(\'' + t[0] + '\')">' + t[1] + "</button>"; }).join("") + "</div>" +
    '<div class="tx">' + (m ?
      "<p>Az emelt szintű digitális kultúra gyakorlati vizsgája 240 perces, három feladatból áll, összesen 120 pontért. Az <b>adatbázis-kezelés a 2. feladat: 35 pontot ér</b>, és 70 perc az ajánlott ideje. A feladatsorok az eddigi vizsgák felépítését követik:</p><ul><li><b>1. feladat:</b> lefuttatod a kapott <code>.sql</code> fájlt, amely létrehozza az adatbázist, a táblákat és az adatokat. Ezért nem jár pont, és itt már kész van.</li><li><b>A 2. feladattól:</b> lekérdezések <b>SQL-nyelven</b>, mindegyik a zárójelben megadott néven. A vizsgán csak a mentett <code>.sql</code> fájlok tartalmát értékelik, a futás eredményét nem.</li><li><b>Pontosan a kért mezők</b> jelenjenek meg, se több, se kevesebb!</li>" :
      "<p>A középszintű gyakorlati vizsga 180 perces, 100 pontos. Az <b>adatbázis-kezelés 15 pontot ér</b>, és 30 perc az ajánlott ideje. A feladatsorok az eddigi vizsgák felépítését követik:</p><ul><li><b>1. feladat:</b> létrehozod az adatbázist, és importálod a szövegfájlokat a megfelelő típusokkal és kulcsokkal, majd beállítod a táblák közötti kapcsolatokat (ezt elég egyszer, az elején).</li><li><b>A 2. feladattól:</b> lekérdezések a tervezőrácson, mindegyik a zárójelben megadott néven.</li><li><b>Pontosan a kért mezők</b> jelenjenek meg, se több, se kevesebb!</li><li>Ha segédlekérdezés kell, a <b>💾 Mentés segédlekérdezésként</b> gombbal elmentheted, majd forrásként hozzáadhatod.</li>") +
    "<li>Beadáskor <b>más adatokkal</b> is lefuttatjuk a lekérdezéseidet, ezért ne írj bele kézzel kiolvasott eredményt.</li><li>" + "A pontozás <b>tételes</b>: a hibás lekérdezés jó részletei is pontot érnek, ezért félkész megoldást is érdemes beadni." + "</li><li>Az idő lejártakor a megoldás automatikusan beadásra kerül.</li></ul><p class=\"mut\"><small>A feladatok saját készítésűek, nem hivatalos érettségi feladatok. " + "A pontozás a 2022 és 2026 közötti hivatalos javítási-értékelési útmutatók tételeit követi, de gép végzi, ezért egy tanár néha másként döntene." + "</small></p>" + exStat(EXTAB) + (m ? exRuleE() : exRule()) + "</div>" +
    EX.map(function (e, i) { return e.g === EXTAB ? exItem(e, i, ++n) : ""; }).join("") + "</div>", "nar");
}

/* Mit kérnek a vizsgán? Középszinten a 2022 májusa és 2026 októbere közötti 15, emelt szinten a 2022 októbere és 2026 októbere közötti 12 feladat áttekintése: [hány feladatsorban szerepelt, mi, hogyan hangzik, témák (1-N)] */
var EXST = { k: [
  [15, "Rendezés", "„ábécérendben”, „csökkenő sorrendben”", [9]],
  [14, "Csoportosítás, darabszám, összeg", "„hány… tartozik az egyes…”, „összesen”", [14]],
  [13, "Két vagy három tábla összekapcsolása", "a kért adatok több táblában vannak", [11, 12]],
  [11, "Az első néhány rekord", "„a legmagasabb”, „a három legtöbb”", [10]],
  [7, "Szövegrészlet keresése", "„szerepel benne”, „kezdődik”", [7]],
  [7, "Ismétlődés kiszűrése", "„mindegyik csak egyszer jelenjen meg”", [11]],
  [6, "Feltétel a csoportra", "„nyolcnál többen”, „többször is”", [14]],
  [6, "Dátum és idő a feltételben", "„2022-ben”, „9:00 órától”", [8]],
  [6, "Segédlekérdezés vagy kétszer felvett tábla", "„vele azonos évben”, „még ennél is többször”", [15]],
  [5, "Számított mező", "„a feladók aránya”, „összesített pontszám”", [13]]
], e: [
  [12, "Két vagy több tábla összekapcsolása", "a kért adatok több táblában vannak", [13]],
  [12, "Csoportosítás, összesítő függvények", "„csapatonként hány…”, „összesen”", [16]],
  [12, "Feltétel a csoportra (<code>HAVING</code>)", "„legalább öt…”, „többször is”", [16]],
  [12, "Segédlekérdezés", "„ugyanakkor, mint…”, „az átlagosnál több”", [17]],
  [12, "Rendezés", "„ábécérendben”, „csökkenő sorrendben”", [11]],
  [10, "Az első néhány rekord (<code>LIMIT</code>)", "„a legtöbb”, „a három legjobb”, „a második”", [12]],
  [9, "Ismétlődés kiszűrése (<code>DISTINCT</code>)", "„mindenki csak egyszer jelenjen meg”", [6, 16]],
  [8, "Szövegrészlet keresése (<code>LIKE</code>)", "„szerepel benne”, „kezdődik”", [9]],
  [8, "Ugyanaz a tábla kétszer", "„ugyanabban az évben, mint…”, „közös filmben”", [14]],
  [7, "Dátum vagy idő a feltételben", "„2021-ben”, „két időpont között”", [10]],
  [6, "Arány, hányados, százalék", "„mekkora hányada”, „hány százaléka”", [15, 16]],
  [5, "Hiányzó kapcsolat (<code>NOT IN</code>, <code>LEFT JOIN</code>)", "„egyszer sem”, „nem adott be”", [18]],
  [4, "Elágazás (<code>IF</code>), többnyire összegzésen belül", "„csak félig számít”, „a férfiak száma”", [15, 16]]
] };
function exStat(g) {
  var e = g === "e", n = e ? 12 : 15;
  return '<details class="exst"><summary>📊 Mit kérnek ' + (e ? "az emelt " : "a közép") + 'szintű vizsgán?</summary><p>' + (e ?
      "A 2022 októbere és 2026 októbere közötti 12 emelt szintű feladat és a javítási útmutatók mintamegoldásai alapján. Mindegyik egy <b>kész <code>.sql</code> fájl futtatásával</b> kezdődött, amely létrehozta a táblákat (többnyire hármat vagy négyet) az adatokkal együtt, utána 8–10 lekérdezés következett. Táblát létrehozni vagy adatot módosítani egyikben sem kellett, de a követelményekben ez is szerepel, ezért a <b>3–5. fejezetet</b> se hagyd ki! Kétszer egy félkész lekérdezést kellett kiegészíteni a <code>???</code> helyén." :
      "A 2022 májusa és 2026 októbere közötti 15 középszintű feladat alapján. Mindegyik <b>új adatbázis létrehozásával</b> és <b>tabulátorral tagolt, UTF-8 kódolású szövegfájlok importálásával</b> kezdődött, többnyire két táblával, utána 4–7, leggyakrabban 5 lekérdezés következett.") +
    ' Ennyi feladatsorban fordultak elő:</p><div class="rtw"><table class="rt exstt"><thead><tr><th scope="col">Mi kell hozzá?</th><th scope="col">Hány feladatsorban?</th><th scope="col">Így ismered fel</th><th scope="col">Téma</th></tr></thead><tbody>' +
    EXST[g].map(function (x) { return '<tr><td>' + x[1] + '</td><td class="exsb"><span class="bp" aria-hidden="true"><i style="width:' + Math.round(x[0] / n * 100) + '%"></i></span> ' + x[0] + "</td><td>" + x[2] + "</td><td>" + x[3].map(function (i) { return '<button class="lnk" onclick="openL(' + (e ? 2 : 1) + "," + i + ')">' + (i + 1) + ". fejezet</button>"; }).join(", ") + "</td></tr>"; }).join("") +
    "</tbody></table></div></details>";
}

/* a 12 emelt szintű útmutató (és a megjegyzéseik) tanulságai */
function exRuleE() {
  return '<details class="exst"><summary>📝 Hogyan pontoznak?</summary><p>A 12 javítási-értékelési útmutató alapján. A javító tételenként <b>feladatpontokat</b> ad. Az összegük 35 és 42 között van, ezt váltják át lefelé kerekítve <b>35 vizsgapontra</b>. Itt is így számolunk.</p>' +
    "<h3>A közös tételek: 2 pont</h3><ul><li><b>1 pont</b> a megadott nevű <code>.sql</code> fájlokért. Nem jár, ha négynél kevesebb jó nevű, SQL-kódot tartalmazó fájl készült. Itt a nevet az oldal adja, de legalább négy megoldás kell.</li><li><b>1 pont</b>, ha <b>minden</b> elkészített lekérdezésben pontosan a kért mezők látszanak. Ehhez is legalább négy lekérdezés kell (néhány útmutatóban három elég). Egy bent felejtett segédmező is elviszi.</li></ul>" +
    "<h3>A lekérdezések: többnyire 2–7 pont</h3><ul><li><b>Megjelenítés és kapcsolat:</b> a mezők látszanak, és pontosan a szükséges táblák vannak jól összekötve.</li><li><b>Szűrés:</b> több feltételnél már egy jó feltétel is ér pontot, a teljes feltétel még egyet.</li><li><b>Csoportosítás</b>, <b>számítás</b>, <b>csoportszűrés</b>, <b>rendezés</b>, <b>LIMIT</b>, <b>ismétlődések kiszűrése</b>, <b>a kért oszlopnév</b>: külön tételek.</li><li><b>Segédlekérdezés:</b> külön pont, hogy jó értéket ad, és külön, hogy jól építetted be. Az utóbbi gyakran <b>2 pontos</b>, és nem bontható.</li></ul>" +
    "<h3>Amin gyakran elúszik a pont</h3><ul><li><b>Nem mented el</b> a megoldást, mert hibát jelez. Csak a fájl tartalma számít, ezért a félkész lekérdezést is mentsd el!</li><li><b>Felesleges tábla</b> a <code>FROM</code> után: ugyanaz a sor többször is megjelenik.</li><li><b>Kimarad az egyenlőség:</b> a „legalább 5” feltétele <code>&gt;= 5</code>, nem <code>&gt; 5</code>.</li><li><b>Szó elejét keresed</b>, de csak <code>LIKE '%rab%'</code> áll ott: ez a szavak belsejében is talál. Ez kell: <code>LIKE 'rab%' OR … LIKE '% rab%'</code>.</li><li>Az <code>AND</code> és az <code>OR</code> keverésénél <b>lemarad a zárójel</b>.</li></ul>" +
    "<p><b>Több jó út van.</b> A legnagyobb érték megtalálható rendezéssel és <code>LIMIT</code>-tel vagy segédlekérdezéssel, a táblák összeköthetők <code>INNER JOIN</code>-nal vagy a <code>WHERE</code> feltételeként. Ha egy számítás hibás, a rá épülő csoportosítás és rendezés pontja ettől még megjár.</p></details>";
}

/* Hogyan pontoznak? A 15 középszintű javítási-értékelési útmutató (és a megjegyzéseik) tanulságai */
function exRule() {
  return '<details class="exst"><summary>📝 Hogyan pontoznak?</summary><p>A 15 javítási-értékelési útmutató alapján. A javító <b>feladatpontokat</b> ad, tételenként egyet-egyet. Az összegük 15 és 25 között van, ezt váltják át lefelé kerekítve <b>15 vizsgapontra</b>. Itt is így számolunk.</p>' +
    "<h3>Az importálás: 2 tétel</h3><ul><li><b>1 pont</b> az adatbázisért és a beolvasásért. Nem jár, ha rossz az adatbázis vagy bármelyik tábla neve, vagy hibásak az ékezetes betűk.</li><li><b>1 pont</b> a típusokért, a kulcsokért és a kapcsolatokért. Nem jár, ha egyetlen kulcs is hiányzik, vagy felesleges mezőt vettél fel. (Ha a feladat kéri, hogy adj hozzá azonosítót, az természetesen nem felesleges.) A hivatalos útmutatókban a kapcsolatoknak nincs külön tételük: ott a lekérdezéseknél derül ki, hogy jók-e. Itt ezért ehhez a ponthoz számítjuk.</li></ul>" +
    "<h3>A kért mezők: 1 tétel</h3><ul><li>A legtöbb útmutatóban külön pont jár azért, ha <b>minden</b> elkészített lekérdezésben pontosan a kért mezők látszanak, és legalább három lekérdezés készült. Egy bent felejtett segédmező is elviszi: vedd ki a pipát a <b>Megjelenítés</b> sorból!</li></ul>" +
    "<h3>A lekérdezések: többnyire 2–5 tétel</h3><ul><li><b>Megjelenítés és kapcsolat:</b> a mezők látszanak, a táblák jól vannak összekötve.</li><li><b>Szűrés:</b> több feltételnél már egy jó feltétel is ér pontot, a teljes feltétel még egyet.</li><li><b>Csoportosítás</b>, <b>számítás</b> (darab, összeg, legkisebb érték), <b>csoportszűrés</b>, <b>rendezés</b>, <b>az első néhány rekord</b>, <b>ismétlődések kiszűrése</b>: külön tételek.</li><li><b>Segédlekérdezés:</b> külön pont, hogy jó értéket ad, és külön, hogy jól építetted be.</li></ul>" +
    "<h3>Amin gyakran elúszik a pont</h3><ul><li><b>Felesleges tábla</b> a lekérdezésben: ugyanaz a név többször is megjelenik.</li><li><b>Kimarad az egyenlőség:</b> a „legalább 500” feltétele <code>&gt;=500</code>, nem <code>&gt;500</code>.</li><li><b>Név alapján azonosítasz</b> valakit, pedig lehet két azonos nevű: használd az azonosítóját!</li><li><b>Az üres értékek</b> bekeverednek: növekvő rendezésnél az Access ezeket teszi előre, ezért a „legrégebbi” kereséséhez kell az <code>Is Not Null</code>.</li><li>Egy szövegrészlet keresésénél kimarad a <code>*</code> valamelyik oldalról, és a mező közepén lévő találat elvész.</li></ul>" +
    "<p><b>Több jó út van.</b> A „legnagyobb” megtalálható rendezéssel és Csúcsértékkel, segédlekérdezéssel vagy allekérdezéssel is, mindegyik teljes pontot ér.</p></details>";
}

/* ---- beállítások a kezdés előtt ---- */
function exSetup(i) {
  var e = EX[i], r = exInfo(e.id), opts = (e.g === "e" ? [50, 70, 90, 120] : [20, 30, 45, 60]);
  scrollTo(0, 0);
  setV(pgCard("", "🎓 " + esc(e.n), "exams()", "Érettségi mód") + '<div class="tx"><p>' + exTotal(e) + " pontos, " + (e.g === "e" ? "emelt" : "közép") + "szintű feladatsor, " + (e.g === "k" ? "importálás és " : "") + e.parts.length + " lekérdezés" + ". A feladat szövege az indítás után jelenik meg.</p></div>" +
    '<p><label for="exmin"><b>Időkorlát</b></label><br><select id="exmin" class="o" style="width:auto">' +
    opts.map(function (m) { return '<option value="' + m + '"' + (m === e.t ? " selected" : "") + ">" + m + " perc" + (m === e.t ? " (ajánlott)" : "") + "</option>"; }).join("") +
    '<option value="0">időkorlát nélkül (gyakorlás)</option></select></p>' + (r ? '<p class="mut">Eddigi legjobb eredményed: <b>' + r.b + "/" + r.tot + "</b> pont.</p>" : "") +
    '<p class="acts"><button class="btn" onclick="exRun(' + i + ')">▶ Indítás</button></p></div>', "nar");
}

/* ---- a feladatsor megoldása: bal oldalt a leírás, jobb oldalt a kiválasztott részfeladat szerkesztője ---- */
/* a középszintű 1. feladat: új adatbázis, majd a szövegfájlok importálása egyesével */
function exImpText(e) {
  var T = Object.keys(DBS[e.db].t), one = T.length === 1;
  return "Hozzon létre új adatbázist <code>" + e.db + "</code> néven, majd importálja " + (one ? "a mellékelt szövegfájlt" : "a mellékelt " + ["", "", "két", "három", "négy"][T.length] + " szövegfájlt") + " (" + T.map(function (t) { return "<code>" + t + ".txt</code>"; }).join(", ") + ") a " + (one ? "fájl" : "fájlok") + " nevével egyező táblá" + (one ? "ba" : "kba") + "! A " + (one ? "fájl tabulátorral tagolt" : "fájlok tabulátorral tagoltak") + ", UTF-8 kódolású" + (one ? "" : "ak") + ", az első sor" + (one ? "" : "uk") + " a mezőneveket tartalmazza. " + (e.ak ? "A <code>" + e.ak + "</code> táblához adjon hozzá <code>" + exKey(e) + "</code> néven egyedi azonosítót! " : "") + "Állítsa be a megfelelő típusokat és kulcsokat!" + (exRels(e) ? " Ezután hozza létre a táblák közötti kapcsolatokat!" : "");
}
/* hány kapcsolatot kell létrehozni (az egytáblás feladatsorban egyet sem) */
function exRels(e) { var n = 0, T = DBS[e.db].t; Object.keys(T).forEach(function (t) { T[t].c.forEach(function (s) { if (dbCol(s).ref) n++; }); }); return n; }
/* annak a kulcsmezőnek a neve, amelyet a szövegfájl nem tartalmaz */
function exKey(e) { return DBS[e.db].t[e.ak].c.map(dbCol).filter(function (c) { return c.pk; })[0].n; }
function exImport(e) {
  var T = Object.keys(DBS[e.db].t), H = T.map(function (t, k) { return '<div class="eximt"' + (k ? " hidden" : "") + ">" + imHtml({ ex: 1, q: { imp: imFromDb(e.db, t, t === e.ak) }, dk: "ex" + e.id + "-i" + k }) + "</div>"; }).join("");
  return '<div class="exp1" id="exp0"><p><b>1. ' + exImpText(e) + '</b></p><label class="rl" for="exdb">Üres adatbázis létrehozása: a fájl neve</label><input id="exdb" class="o" autocomplete="off" spellcheck="false" placeholder="Adatbázis1">' +
    '<p class="rl">Külső adatok → Új adatforrás → Fájlból → Szövegfájl</p><div class="dbt" role="group" aria-label="Importálandó fájlok és kapcsolatok">' + T.map(function (t) { return "📄 " + t + ".txt"; }).concat(exRels(e) ? ["🔗 Kapcsolatok"] : []).map(function (t, k) { return '<button type="button" class="chip' + (k ? "" : " on") + '" aria-pressed="' + !k + '" onclick="exImTab(' + k + ')">' + t + "</button>"; }).join("") + "</div>" + H +
    (exRels(e) ? '<div class="eximt" id="exrel" hidden><p class="rl">Adatbáziseszközök → Kapcsolatok</p><p class="mut"><small>Húzd az elsődleges kulcsot a másik tábla hozzá tartozó mezőjére, vagy használd a 🔗 gombot! Elég egyszer beállítani: a táblák ezután minden lekérdezésben maguktól összekapcsolódnak. Ha egy kapcsolat kimarad, az illesztést lekérdezésenként neked kell létrehoznod.</small></p>' + qbHtml(null, { db: e.db, dk: "ex" + e.id + "-r", rel: 1 }) + "</div>" : "") +
    (T.length > 1 ? '<p class="mut"><small>A határolót, a kódlapot és a fejlécet elég az első fájlnál beállítani, a többi átveszi. A típusokat és a kulcsot minden fájlnál neked kell megadni.</small></p>' : "") + "</div>";
}
function exImTab(k) {
  document.querySelectorAll(".eximt").forEach(function (x, i) { x.hidden = i !== k; if (i === k && x.id === "exrel") qbDraw(x.querySelector(".qb").id); });
  document.querySelectorAll("#exp0 .dbt .chip").forEach(function (b, i) { b.classList.toggle("on", i === k); b.setAttribute("aria-pressed", i === k); });
}
/* a táblák leírása úgy, ahogy a feladatlapon áll (em: emelt szint, az idegen kulcsokkal) */
function exTabs(d, ak, em) {
  var TY = { int: "szám", dec: "valós szám", str: "szöveg", date: "dátum", time: "idő", datetime: "dátum és idő", bool: "logikai" };
  return '<details class="exfld" open><summary><b>Táblák</b></summary>' + Object.keys(DBS[d].t).map(function (n) {
    var T = DBS[d].t[n], C = T.c.map(dbCol), pk = C.filter(function (c) { return c.pk; });
    return "<p><b>" + n + "</b> (<i>" + C.map(function (c) { return c.n; }).join(", ") + "</i>)</p><dl>" + C.map(function (c, i) { return "<dt>" + c.n + "</dt><dd>" + esc(T.i[i]) + " (" + (c.pk && n === ak ? "számláló" : TY[c.t]) + ")" + (c.pk && pk.length === 1 ? ", ez a" + (em ? "z elsődleges" : "") + " kulcs" : "") + (em && c.ref ? ", idegen kulcs (<i>" + c.ref + "</i>)" : "") + "</dd>"; }).join("") + "</dl>" + (pk.length > 1 ? (em ? "<p>Az elsődleges" : "<p>A") + " kulcs a <i>" + pk.map(function (c) { return c.n; }).join("</i> és a <i>") + "</i> mező együtt.</p>" : "");
  }).join("") + "</details>";
}
/* az emelt szintű 1. feladat: a kapott .sql fájl futtatása */
function exSqlText(e) { return 'Futtassa az SQL-kiszolgálón a <a href="adatok/' + e.db + '.sql" download><code>' + e.db + ".sql</code></a> parancsfájlt, amely létrehozza a(z) <code>" + e.db + "</code> adatbázist, a tábláit és az adatokat! A továbbiakban ebben az adatbázisban dolgozzon!"; }
function exRun(i) {
  var e = EX[i], min = +$("exmin").value, dk = "ex" + e.id + "-", em = e.g === "e", of = exOff(e), nm = function (q, j) { return q.n ? " (<b><i>" + q.n + "</i></b>)" : ""; };
  Object.keys(DRAFT).forEach(function (k) { if (k.indexOf(dk) === 0) delete DRAFT[k]; });
  var P = (of ? exImport(e) : "") + e.parts.map(function (q, j) {
    var o = { db: q.db, q: q, dk: dk + j, help: of };
    return '<div class="exp1" id="exp' + (j + of) + '"' + (j + of ? " hidden" : "") + '><p><b>' + (j + 2) + ". " + q.q + "</b>" + nm(q) + "</p>" + (q.k === "racs" ? qbHtml(null, o) : sqHtml(q.st || "", o)) + "</div>";
  }).join("");
  var go = function (t) { return ' <button class="lnk" onclick="exTab(' + t + ')">megoldom</button></li>'; };
  setV('<div class="exbar"><span id="extimer" role="timer" aria-live="off"></span><span class="mut">Összesen ' + exTotal(e) + " pont</span>" + btnHtml("📤 Beadás és értékelés", "exAsk()") + "</div>" +
    '<div class="exsplit"><section class="card exleft" tabindex="0" role="region" aria-label="A feladat leírása"><h2>🎓 ' + esc(e.n) + '</h2><div class="tx">' + textHtml(e.d) + "</div>" +
    (of ? '<ol class="exl2"><li>' + exImpText(e) + go(0) + "</ol>" : "") + exTabs(e.db, e.ak, em) + (e.db ? dbBox(e.db, em ? 0 : 2, true) : "") +
    (of ? "<p>A lekérdezéseket a zárójelben látható néven kell menteni (itt ezt az oldal elvégzi helyetted). Ügyelj arra, hogy <b>pontosan a kért mezők</b> jelenjenek meg!</p>" : '<ol class="exl2"><li>' + exSqlText(e) + ' <b>✔ kész</b></li></ol><p>A lekérdezéseket a zárójelben megadott nevű, <code>.sql</code> kiterjesztésű fájlokba kell menteni (itt ezt az oldal elvégzi helyetted). Ügyelj arra, hogy <b>pontosan a kért mezők</b> jelenjenek meg!</p>') + '<ol class="exl2" start="2">' + e.parts.map(function (p, j) { return "<li>" + p.q + nm(p) + go(j + of); }).join("") + "</ol>" +
    (em ? '<p class="mut"><small>Minden lekérdezés a kapott adatbázison fut. Ha egy szerkesztőben több utasítás van, az utolsó lekérdezés számít.</small></p>' : '<p class="mut"><small>A lekérdezések a hibátlanul importált adatbázison futnak, így az 1. feladat hibája nem viszi magával a többit.</small></p>') + '</section><section class="card exright" aria-label="Szerkesztő és értékelés"><div class="tabs extabs" role="group" aria-label="Részfeladatok">' +
    (of ? [{ n: "1. import" }] : []).concat(e.parts).map(function (q, j) { return '<button class="' + (j ? "" : "on") + '" aria-pressed="' + !j + '" onclick="exTab(' + j + ')">' + q.n + "</button>"; }).join("") + "</div>" + P +
    '<div id="exres" aria-live="polite"></div><button class="fbl" onclick="fbOpen(\'ex\')">💬 Visszajelzés erről a feladatról</button></section></div>');
  examState = { i: i, end: min ? Date.now() + min * 60000 : 0, over: false, warned: false, ids: e.parts.map(function (_, j) { return $("exp" + (j + of)).querySelector(".rn").id; }), im: [].map.call(document.querySelectorAll(".eximt .im"), function (x) { return x.id; }), rel: $("exrel") ? $("exrel").querySelector(".qb").id : null };
  examState.im.forEach(function (x) { editors[x].grp = examState.im; imDraw(x); });
  rnInit(); scrollTo(0, 0);
  clearInterval(exTick.h); exTick(); exTick.h = setInterval(exTick, 1000);
}
function exTab(t) {
  var j = t - exOff(EX[examState.i]);
  document.querySelectorAll(".exp1").forEach(function (x, k) { x.hidden = k !== t; });
  document.querySelectorAll(".extabs button").forEach(function (b, k) { b.classList.toggle("on", k === t); b.setAttribute("aria-pressed", k === t); });
  if (j < 0) return;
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
function exEmpty(j) { var x = exIn(j); return typeof x === "string" ? !x.trim() || x.trim() === (EX[examState.i].parts[j].st || "").trim() : !x.cols.some(function (c) { return c.f; }); }
function exAsk() {
  var e = EX[examState.i], of = exOff(e), L = e.parts.map(function (_, j) { return j; }).filter(exEmpty).map(function (j) { return j + 2; });
  if (of && !$("exdb").value.trim() && !examState.im.some(function (x) { return editors[x].R.u; }) && !(examState.rel && editors[examState.rel].g.joins.length)) L.unshift(1);
  if (L.length && !confirm("Még üres: " + L.map(function (j) { return j + "."; }).join(", ") + " feladat. Így is beadod?")) return;
  exSubmit();
}

/* ---- értékelés ---- */
/* egy lekérdezés tételes értékelése (js/pont.js) */
function exGrid(q, x, empty) {
  var s = PONT.score(q, x, empty), r = s.r, ok = !!r && r.ok;
  s.h = empty ? "Nem készült megoldás." : ok ? "Minden tétel teljesült." : (r.err ? dbErr(r.err, q.k === "racs") : "<p>" + r.msg + "</p>") +
    '<ul class="exit">' + s.L.map(function (t, i) { return '<li class="' + (s.got[i] ? "ok" : "no") + '"><b aria-hidden="true">' + (s.got[i] ? "✔" : "✘") + '</b><span class="sr">' + (s.got[i] ? "teljesült: " : "nem teljesült: ") + "</span><span>" + t.t + (t.w > 1 ? " <small>(" + t.w + " pont, nem bontható)</small>" : "") + "</span></li>"; }).join("") + "</ul>" +
    (s.cut ? "<p>A részletek külön-külön jók, de a lekérdezés egésze még nem, ezért 1 pontot levontunk.</p>" : s.n === s.L.length ? "<p>Csak felesleges mező van benne, ez a „pontosan a kért mezők” tételnél számít.</p>" : "");
  return s;
}
function exLi(x, max, ttl, more) {
  var cls = x >= max ? "ok" : x ? "mid" : "no";
  return '<li class="' + cls + '"><b>' + (cls === "ok" ? "✔" : cls === "no" ? "✘" : "◐") + " " + ttl + ": " + x + "/" + max + " pont</b><br>" + more + "</li>";
}
/* az 1. feladat: 1 pont az adatbázisért és a hibátlan beolvasásért, 1 pont a típusokért, a kulcsokért és a kapcsolatokért */
function exImPts(e) {
  var nm = $("exdb").value.trim().replace(/\.accdb$/i, ""), I = [], T = [];
  if (nm.toLowerCase() !== e.db) I.push(nm ? "Az adatbázis neve <code>" + e.db + "</code> legyen, nem <code>" + esc(nm) + "</code>." : "Nem adtad meg az adatbázis nevét.");
  examState.im.forEach(function (id) { var E = editors[id], m = imEval(E), f = "<code>" + E.q.imp.f + "</code>: "; m.i.forEach(function (x) { I.push(f + x); }); if (m.i.length) T.push(f + "a hibás beolvasás miatt a típusok sem lehetnek jók."); else m.t.forEach(function (x) { T.push(f + x); }); });
  if (examState.rel) { var rc = relCheck(editors[examState.rel], true); if (!rc.ok) T.push("Kapcsolatok: " + rc.msg); }
  return [I, T];
}
function exSubmit(auto) {
  var st = examState; if (!st) return;
  var e = EX[st.i], pts = 0, total = exTotal(e), em = e.g === "e", of = exOff(e), nq = 0, nx = 0, pre = "", post = "";
  var ul = function (L) { return "<ul>" + L.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>"; };
  if (of) { var M = exImPts(e), a = M[0].length ? 0 : 1, b = M[1].length ? 0 : 1; pts = a + b; pre = exLi(a, 1, "1. feladat, adatbázis és importálás", a ? "Jó név, hibátlan beolvasás." : ul(M[0])) + exLi(b, 1, "1. feladat, típusok, kulcsok" + (st.rel ? " és kapcsolatok" : ""), b ? "Minden mező típusa és minden kulcs jó" + (st.rel ? ", a táblák is jól vannak összekapcsolva." : ".") : ul(M[1])); }
  var li = e.parts.map(function (q, j) {
    var mt = '<details><summary>Mintamegoldás</summary>' + (q.k === "racs" ? qbStatic(q.m, q.db, q.vw) : "<pre>" + highlight(q.m) + "</pre>") + "</details>", ttl = (j + 2) + ". feladat" + (q.n ? " (" + q.n + ")" : "");
    var g = exGrid(q, exIn(j), exEmpty(j)); pts += g.n; if (!exEmpty(j)) nq++; if (g.exact) nx++;
    return exLi(g.n, q.p, ttl, g.h + mt);
  }).join("");
  var need = EXN[e.g], f = nq >= need && nx === nq ? 1 : 0, nw = ["", "", "", "három", "négy"][need], raw, rt = exRaw(e), V = EXV[e.g];
  pts += f;
  if (em) { var fl = nq >= need ? 1 : 0; pts += fl; pre = exLi(fl, 1, "Az .sql fájlok elkészítése", fl ? "Elkészült legalább négy megoldás." : "Ehhez legalább négy megoldás kell, nálad " + nq + " készült."); }
  post = exLi(f, 1, "Pontosan a kért mezők", nq < need ? "Ehhez legalább " + nw + " lekérdezés kell, nálad " + nq + " készült." : f ? "Mindegyik lekérdezésedben pontosan a kért mezők látszanak." : "Ehhez mindegyik elkészített lekérdezésnek jónak kell lennie, nálad " + nq + " közül " + nx + " ilyen.");
  raw = pts; pts = Math.floor(raw * V / rt);
  pre = '<li class="mid"><b>Feladatpontok: ' + raw + "/" + rt + "</b><br>Átváltás: " + raw + " · " + V + " / " + rt + ", lefelé kerekítve <b>" + pts + " vizsgapont</b>.</li>" + pre;
  li = pre + li + post;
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
