/*
 * Információ oldal: mi ez az oldal, hogyan épül fel, hogyan működnek a szerkesztők, az adatok kezelése, újdonságok.
 * Új újdonság: írj egy új elemet a NEWS tömb ELEJÉRE (v: a verzió, általában a dátum; a legfelső elem verziója jelenik meg a visszajelzésben,
 * és ettől látják a diákok az „új” jelzést az Információ gombon, amíg meg nem nyitják az Újdonságok lapot).
 */
var NEWS = [
  { v: "2027.01.01/4", d: "2027. január 1.", t: "Új név, saját adatbázis, kényelmesebb táblák", i: [
    "🦭 Az oldal új neve <b>Fókadatbázis</b>, Fóki, a kabala után. A haladásod és a régi linkek megmaradtak.",
    "📥 A Műhelybe <b>saját adatbázist</b> is betölthetsz szövegfájlokból vagy <code>.sql</code> fájlból, és új mezőt, például számláló kulcsot is adhatsz a táblákhoz.",
    "🗄️ A táblák adatai <b>felugró ablakban</b> nyílnak meg, amelyet arrébb húzhatsz, és megoldás közben is nyitva hagyhatsz.",
    "🔗 A középszintű érettségi módban importálás után a <b>kapcsolatokat</b> is be kell állítani (egyszer, az elején). Az importálásról szóló leckében ez is benne van.",
    "📅 Az Access-rácsban a dátumot úgy kell írni, ahogy a magyar gépek várják: <code>#2027. 01. 01.#</code>, az első két pont után szóközzel.",
    "✕ A leckék kipróbálható példái egy gombbal <b>be is zárhatók</b>."] },
  { v: "2027.01.01/3", d: "2027. január 1.", t: "Megújult az emelt szintű érettségi mód is", i: [
    "🎓 Az emelt szintű feladatsorok az igazi vizsgákhoz igazodnak: kapsz egy <b>kész adatbázist</b>, és 8–9, névvel ellátott lekérdezést írsz SQL-ben. 35 pont, 70 perc.",
    "➕ Két új emelt szintű feladatsor: <b>Filmszínház</b> és <b>Iskolai könyvtár</b>, a másik négy lekérdezéseit is átdolgoztuk.",
    "📝 Az emelt szintű pontozás is <b>tételes</b>: a hibás, akár hibaüzenettel leálló SQL jó részletei is pontot érnek.",
    "📊 <b>Mit kérnek?</b> és <b>Hogyan pontoznak?</b> összefoglaló az eddigi 12 emelt szintű feladat és javítási útmutató alapján."] },
  { v: "2027.01.01/2", d: "2027. január 1.", t: "Megújult érettségi mód", i: [
    "📝 A középszintű pontozás már <b>tételes</b>, mint a hivatalos javítási-értékelési útmutatókban: a hibás lekérdezés jó részletei is pontot érnek. Az Érettségi módban a <b>Hogyan pontoznak?</b> rész összefoglalja a szabályokat.",
    "🎓 A középszintű feladatsorok az igazi vizsgákhoz igazodnak: az első feladat az <b>adatbázis létrehozása és az importálás</b>, utána névvel ellátott lekérdezések jönnek. 15 pont, 30 perc.",
    "➕ Négy új középszintű feladatsor: kölcsönautók, szálloda, bajnokság és egy egytáblás időjárási napló.",
    "📊 <b>Mit kérnek a vizsgán?</b> Áttekintés az eddigi 15 középszintű feladat alapján, a hozzájuk tartozó témákkal.",
    "🗃️ Az Access-leckék menüi és ablaknevei pontosabbak, új rész szól a tábla létrehozásáról és a rekordok javításáról, törléséről."] },
  { v: "2027.01.01", d: "2027. január 1.", t: "Kapcsolatvonalak és közös Műhely", i: [
    "🔗 Az adatbázisok ábráján <b>vonal</b> köti össze a kapcsolódó mezőket.",
    "🗃️ Az Access műhely és az SQL-szerkesztő egy helyen, a <b>Műhely</b> két fülén található.",
    "📚 A szöveges feltételeknél megjelent a <b>relációs jelek</b> használata, új feladatokkal.",
    "🔍 A tábláknál a mezőnév melletti nyíllal <b>szűrhetsz</b> is: feltétellel vagy az értékek kipipálásával."] },
  { v: "2026.12.31", d: "2026. december 31.", t: "Elindult az oldal, akkor még AdatTanuló néven", i: [
    "🗃️ <b>Access blokk</b> (középszint): lekérdezéstervező-rács, kapcsolatok, importálás, és minden rácshoz azonnali <b>SQL-fordítás</b>.",
    "💻 <b>SQL blokk</b> (emelt szint): a XAMPP-ban lévő MariaDB nyelvjárása és hibaüzenetei, táblák létrehozásától a segédlekérdezésekig.",
    "🎓 <b>Érettségi mód</b> mindkét szinten, időmérővel és részpontozással.",
    "🕵️ <b>Adatnyomozó</b>: derítsd ki lekérdezésekkel, ki vitte el a kupát!",
    "📝 Tanároknak: <b>Feladatlap generátor</b>, digitális feladatlap és kivetítős kvíz."] }
];

var INFO_TABS = [["uj", "🆕 Újdonságok"], ["rol", "Az oldalról"], ["fel", "Felépítés"], ["sze", "Szerkesztők"], ["tan", "Tanároknak"], ["adat", "Adatok"]];

function infoNew() { try { return !!(window.NEWS && NEWS.length && State.nv !== NEWS[0].v); } catch (e) { return false; } }
function infoDot() { var b = $("infob"); if (b) b.classList.toggle("nw", infoNew()); if (window.menuDot) menuDot(); }

function infoPanel(id) {
  var nT = 0, nQ = 0, c = {};
  GRADES.forEach(function (y) { topics(y).forEach(function (e) { nT++; nQ += e.t.length; }); });
  EX.forEach(function (e) { c[e.g] = (c[e.g] || 0) + 1; });
  if (id === "uj") return NEWS.map(function (n) {
    return "<h3>" + esc(n.t) + ' <small class="mut">· ' + esc(n.d) + "</small></h3><ul>" + n.i.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>";
  }).join("");
  if (id === "rol") return "<p>A <b>Fókadatbázis</b> magyar nyelvű, interaktív <b>adatbázis-kezelés-tanuló oldal</b> középiskolásoknak, a PyTanuló testvére. A tananyag a NAT 2020 szerinti digitális kultúra tantárgyat és a 2024-től érvényes érettségit követi. Két blokkból áll: az <b>Access</b> a középszintre, az <b>SQL</b> az emelt szintre készít fel.</p>" +
    "<p>Összesen <b>" + nT + " témát</b> és <b>több mint " + (Math.floor(nQ / 50) * 50) + " feladatot</b> találsz itt. A lekérdezéseket a böngésződ futtatja, az Ellenőrzés gomb pedig az eredményt hasonlítja össze a helyessel, <b>több különböző adattal</b> is. Ezért nem baj, ha a megoldásod nem szóról szóra egyezik a mintával.</p>" +
    "<h3>Hogyan érdemes használni?</h3><ol><li>Olvasd át a lecke magyarázatát, és próbáld ki a példákat a <b>▶ Kipróbálom</b> gombbal.</li><li>Oldd meg a gyakorló feladatokat. Az elrontottakat később a <b>🔁 Ismétlőben</b> veheted elő.</li><li>Készítsd el a lekérdezéseket: ezekből áll az érettségi.</li><li>Ha már magabiztos vagy, jöhet az <b>🎓 Érettségi mód</b>.</li><li>Közben a <b>valódi programot</b> is használd: a gyakorló adatbázisokat az Access műhely és az SQL-szerkesztő alján letöltheted.</li></ol>" +
    "<h3>Mennyire hasonlít a valódira?</h3><p>A rács az Access tervező nézetét, az SQL-szerkesztő a MariaDB viselkedését követi, de egyik sem a teljes program. A feladatokhoz szükséges utasítások és függvények működnek, a ritkábbak nem mind. Az Access hibaüzenetei egyszerűsítettek.</p>" +
    "<h3>Készítők</h3><p>Az oldalt <b>Horváth Bence</b>, a Kalocsai Szent István Gimnázium tanára készítette a Claude AI segítségével. A hibákat és az ötleteket a <b>💬 Visszajelzés</b> gombbal jelezheted.</p>";
  if (id === "fel") return "<h3>Blokkok és témák</h3><p>A kezdőlapon az <b>Access</b> és az <b>SQL</b> blokk között válthatsz, és kereshetsz a tananyagban. A témákat lista vagy térkép nézetben láthatod. A két blokk nagyjából ugyanazokon a témákon megy végig, így az SQL-nél már ismerős lesz a gondolatmenet.</p>" +
    "<h3>Feladattípusok</h3><ul><li><b>Teszt</b> és <b>beírós</b> kérdések.</li><li><b>🧩 Sorbarendezős:</b> az utasítás sorait kell a helyes sorrendbe tenni.</li><li><b>🔍 Eredménytábla:</b> te vagy az adatbázis-kezelő: töltsd ki a lekérdezés eredményét!</li><li><b>Lekérdezéses:</b> tervezőrácson vagy SQL-ben, automatikus ellenőrzéssel.</li><li><b>🐞 Hibakereső:</b> egy hibás lekérdezést kell kijavítani.</li><li><b>Kapcsolatok, táblatervezés, importálás:</b> az Access megfelelő ablakainak mintájára.</li><li><b>⚔️ Főfeladat:</b> a téma végén, 40 XP-ért.</li></ul><p>A téma a gyakorló feladatok megoldásával teljesül, a lekérdezéses feladatok külön XP-t érnek.</p>" +
    "<h3>💡 Tippek</h3><p>A lekérdezéses feladatoknál a tippek fokozatosan nyílnak: tipp, a megoldás szerkezete, a megoldás eleje, végül a teljes minta. Az utolsók megnyitása után a feladat már nem számít „elsőre” megoldottnak.</p>" +
    "<h3>🎓 Érettségi mód</h3><p>" + (c.k || 0) + " középszintű (15 pontos) és " + (c.e || 0) + " emelt szintű (35 pontos) feladatsor, időmérővel. A középszintű sorok első feladata az adatbázis létrehozása a szövegfájlok importálása és a kapcsolatok beállítása, utána 5–6 lekérdezés következik. Az emelt szintű sorokban kész adatbázisból kell 8–9 lekérdezést írni SQL-ben. Mindegyik <b>saját készítésű</b>, a vizsga felépítését követi, de nem hivatalos feladat. A tételes pontozás mindkét szinten a hivatalos útmutatókat követi.</p>" +
    "<h3>🕵️ Adatnyomozó</h3><p>Tíz egymásra épülő szint: egy iskolai beléptetőrendszer adataiból kell kideríteni, ki vitte el a kupát. Rácson és SQL-ben is játszható.</p>" +
    "<h3>🧠 Napi rejtvény és 🧩 Mini-projektek</h3><p>Minden nap egy rövid feladat, mindenkinek ugyanaz. A mini-projektek kész lekérdezések, amelyeket átírhatsz, bővíthetsz.</p>" +
    "<h3>🏅 Eredmények, 🦭 kabala, 🛍️ XP-bolt</h3><p>A helyes megoldás XP-t ér, az XP-ből szintek lesznek. Az Eredmények oldalon látod a jelvényeidet és a kabaládat, Fókit (a MariaDB jelképe is egy fóka). Az XP-boltban felszerelést vehetsz neki, a szinted ettől nem csökken.</p>";
  if (id === "sze") return "<h3>🗃️ A tervezőrács</h3><ul><li><b>＋ Tábla:</b> hozzáadod a szükséges táblákat. A kapcsolatok maguktól megjelennek.</li><li><b>Mező a rácsba:</b> húzd, kattints rá duplán, nyomd meg a <b>＋</b> gombot, vagy írd be a nevét.</li><li><b>Illesztés:</b> húzd az egyik mezőt a másik táblában lévő párjára. A vonalra kattintva (az Accessben duplán) az illesztés típusát állíthatod.</li><li><b>Σ Összesítés, Egyedi értékek, Csúcsérték:</b> az eszköztáron. Az Accessben az utóbbi kettőt a lekérdezés Tulajdonságlapján állítod be, a csúcsértéket a szalag Visszatérés listájában is.</li><li><b>Tervező / Adatlap / SQL:</b> a nézetek váltása.</li></ul>" +
    "<h3>Élő SQL-fordítás</h3><p>A rács alatt azonnal látod, milyen SQL-utasítás tartozik hozzá. A <b>MariaDB</b> és az <b>Access</b> nyelvjárása között válthatsz: más a dátumok, a helyettesítő karakterek és néhány függvény írásmódja.</p>" +
    "<h3>Feltételek a rácsban</h3><p>Az Access magyar szokásait követi: a függvények paramétereit <code>;</code> választja el, a tizedesjel a vessző, a dátum <code>#2026. 05. 01.#</code> alakú. Az Access a dátumot a gép területi beállítása szerint olvassa, magyar gépen ez az alapértelmezett alak: az első két pont után szóköz van. Ugyanabban a sorban álló feltételek között ÉS, a külön sorokban állók között VAGY kapcsolat van.</p>" +
    "<h3>⌨️ Az SQL-szerkesztő</h3><ul><li><kbd>Ctrl</kbd>+<kbd>Enter</kbd>: futtatás; <kbd>Tab</kbd>: behúzás (<kbd>Esc</kbd> után továbblép).</li><li>Több utasítást pontosvesszővel válassz el.</li><li>A leckék feladataiban minden futtatás az eredeti adatbázisból indul. A szabad SQL-szerkesztőben a változások megmaradnak, és az egész adatbázist .sql fájlba mentheted.</li><li>A nyelvjárás a XAMPP-ban lévő MariaDB-é: az üzenetek angolul jelennek meg, alattuk magyar magyarázattal.</li></ul>" +
    "<h3>📥 Saját adatbázis</h3><p>A Műhelyben, az adatbázis-választó alatt tölthetsz be szövegfájlokat (<code>.txt</code>, <code>.csv</code>) vagy egy <code>.sql</code> fájlt. Minden szövegfájlból egy tábla lesz. A típusokat és a kulcsokat az oldal felismeri, de ellenőrizd, és add meg a táblák közötti kapcsolatokat is! Új mezőt is felvehetsz, például számláló típusú kulcsot. Az adatbázist csak ez a böngésző tárolja, a fájlok nem kerülnek fel sehova.</p>" +
    "<h3>🔗 Megosztás linkkel</h3><p>A szabad szerkesztőkben a lekérdezésedet a link végébe kódoljuk, így szerver nélkül is elküldheted másoknak.</p>";
  if (id === "tan") return "<h3>📝 Feladatlap generátor</h3><p>A <b>☰ Menü</b> alatt. Témákat, feladattípusokat és darabszámot választasz, a lap és a megoldókulcs azonnal megjelenik. A <b>Nyomtatás</b> gombnál a <b>Mentés PDF-ként</b> célt is választhatod.</p><ul><li><b>Hét feladattípus</b>, köztük üres tervezőrács kitöltése és SQL-írás papíron.</li><li><b>A és B csoport</b> azonos szerkezettel, más feladatokkal.</li><li><b>Megoldókulcs</b> pontozási javaslattal.</li><li><b>Érdemjegy-táblázat:</b> alapból a középszintű érettségi határaival (25, 40, 60, 80%), átírhatod.</li><li><b>Azonosító:</b> ugyanazzal az azonosítóval és beállításokkal ugyanaz a lap jön ki, amíg a tananyag nem változik. A fontos lapot mentsd el PDF-ben is.</li></ul>" +
    "<h3>🔗 Digitális változat</h3><p>A gombbal linket kapsz, amelyet elküldhetsz a tanulóknak. A lap azonnali ellenőrzéssel vagy csak a beadás után értékelve is működik. A tanuló a végén kimásolhatja az eredményét. Szerver nincs, ezért az eredmény <b>nem érkezik meg hozzád automatikusan</b>, és nem is hamisíthatatlan: számonkéréshez papíron vagy felügyelettel érdemes használni.</p>" +
    "<h3>📽️ Kivetítős kvíz</h3><p>Nagy betűs, projektorra szánt kérdéssor a kiválasztott témákból, időkorláttal. Billentyűkkel is vezérelhető.</p>" +
    "<h3>🧾 Puska</h3><p>A leckék kulcsgondolatai blokkonként, két hasábban nyomtatható formában.</p>" +
    "<h3>Gyakorló adatbázisok</h3><p>Az Access műhely és az SQL-szerkesztő alján az adatbázisok <b>.txt</b> (Access-importhoz) és <b>.sql</b> (phpMyAdminhoz) formában is letölthetők, így ugyanazokkal az adatokkal dolgozhattok a valódi programokban.</p>";
  if (id === "adat") return "<h3>Hol van a haladásom?</h3><p>A haladásod <b>ebben a böngészőben, ezen az eszközön</b> van. Nincs fiók és nincs szerver, ezért másik eszközön nem látszik, és ha törlöd a böngésző adatait, elvész. Személyes adatot az oldal nem gyűjt.</p>" +
    "<h3>Offline használat</h3><p>Az első megnyitás után az oldal internet nélkül is működik, és alkalmazásként telepíthető.</p>" + (window.offBtn ? offBtn() : "") +
    "<h3>A gyakorló adatok</h3><p>A személyek, cégek, állatok és filmek kitaláltak. A könyvtár könyvei valódi művek, az oldalszámok hozzávetőlegesek.</p>" +
    "<h3>Hozzáférhetőség</h3><p>Az oldal billentyűzettel, telefonon és gépen is használható, világos és sötét témával. A rácsba a mezőket húzás nélkül, gombbal is felveheted. A mozgásokat a rendszer „mozgáscsökkentés” beállítása kikapcsolja.</p>";
  return "";
}

function info(tab) {
  reviewMode = false;
  scrollTo(0, 0);
  var cur = tab || (infoNew() ? "uj" : "rol");
  setV(pgCard("info", "ℹ️ Információ", "home()", "Összes téma") +
    '<div class="tabs itabs" role="group" aria-label="Az Információ lapjai">' + INFO_TABS.map(function (t) {
      return '<button id="it_' + t[0] + '" class="' + (t[0] === cur ? "on" : "") + (t[0] === "uj" && infoNew() ? " nw" : "") + '" aria-pressed="' + (t[0] === cur) + '" onclick="infoTab(\'' + t[0] + '\')">' + t[1] + "</button>";
    }).join("") + "</div>" +
    INFO_TABS.map(function (t) { return '<div class="tx ipn" id="ip_' + t[0] + '"' + (t[0] === cur ? "" : " hidden") + ">" + infoPanel(t[0]) + "</div>"; }).join("") +
    '</div>', "nar");
  if (cur === "uj") infoSeen();
}
function infoTab(id) {
  INFO_TABS.forEach(function (t) {
    $("ip_" + t[0]).hidden = t[0] !== id;
    var b = $("it_" + t[0]);
    b.classList.toggle("on", t[0] === id); b.setAttribute("aria-pressed", t[0] === id);
  });
  if (id === "uj") infoSeen();
}
function infoSeen() {
  if (NEWS.length && State.nv !== NEWS[0].v) { State.nv = NEWS[0].v; save(); menuDot(); }
  var b = $("it_uj"); if (b) b.classList.remove("nw");
}
