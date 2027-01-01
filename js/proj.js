/*
 * Mini-projektek: egy-egy adatbázis felfedezése kész, működő lekérdezésből kiindulva; a diák átírja, bővíti, és megoszthatja.
 * Egy projekt: {id, ic (jel), t (cím), k (fajta), lv (ajánlott előtte: a téma azonosítója), db, d (leírás), g (rács) vagy s (SQL), steps (próbáld ki), plus (bővítsd)}.
 */
var PROJECTS = [
  { id: "toplista", ic: "📊", t: "Könyvtári toplista", k: "Access", lv: "access/aggregalo-fuggvenyek", db: "konyvtar",
    d: "Melyik könyveket vitték ki a legtöbbször? Készíts toplistát, aztán alakítsd át a saját kérdéseidre.",
    g: "T konyv, kolcsonzes\ncim @group\nszerzo @group\nKölcsönzés: kolcsonzes.id @count,desc\nTOP 10",
    steps: ["Futtasd, és nézd meg, hány sor jelenik meg. Miért lehet több is tíznél?", "Cseréld a <code>cim</code> mezőt <code>mufaj</code>-ra (a szerzőt töröld): melyik műfaj a legnépszerűbb?", "Írj feltételt a darabszám alá, például <code>&gt;=5</code>."],
    plus: ["Készíts toplistát a legtöbbet olvasó diákokról.", "Melyik osztály kölcsönzött a legtöbbet?", "Melyik könyvet nem vitte ki soha senki?"] },
  { id: "karanten", ic: "🐾", t: "Menhelyi adatlapok", k: "Access", lv: "access/szamitott-ertekek", db: "menhely",
    d: "A gazdit kereső állatok adatlapja: kor, tömeg, gondozó. A menhely honlapjára szánjuk, legyen jól olvasható.",
    g: "T allat, gondozo\nÁllat: [allat].[nev] & \" (\" & [faj] & \")\" @asc\nÉrkezett: Year([erkezett])\ntomeg\nGondozó: gondozo.nev\noltott | Igaz",
    steps: ["Nézd meg az SQL-fordításban, mivé válik az <code>&amp;</code> összefűzés.", "Csak a kutyák jelenjenek meg: melyik mezőt kell hozzáadni?", "Vedd le a pipát az <code>oltott</code> megjelenítéséről: a feltétel attól még érvényes marad."],
    plus: ["Írd ki, hány napja él az állat a menhelyen egy kiválasztott naphoz képest.", "Azok az állatok is látsszanak, amelyeknek nincs gondozójuk.", "Készíts külön listát az örökbe fogadott állatokról."] },
  { id: "mozimusor", ic: "🎬", t: "Mozi heti műsora", k: "Access", lv: "access/adatok-tobb-tablabol", db: "mozi",
    d: "Három tábla adataiból egy átlátható műsor: melyik nap, hány órakor, melyik teremben mit vetítenek?",
    g: "T vetites, film, terem\ndatum @asc | #2026. 03. 07.#\nkezdes @asc\ncim\nTerem: terem.nev\nperc",
    steps: ["Írd át a dátumot egy másik napra (2026. március 2. és 15. között).", "Csak a délutáni, 14 óra utáni vetítések maradjanak!", "Csak a gyerekeknek is ajánlott, 0-s korhatárú filmek jelenjenek meg."],
    plus: ["Számítsd ki, mikor ér véget a vetítés.", "Hány százalékos volt a teltház? (nézők száma és férőhely)", "Melyik film hozta a legtöbb bevételt?"] },
  { id: "tabella", ic: "🏆", t: "Bajnoki góllista", k: "SQL", lv: "sql/aggregalo-fuggvenyek", db: "bajnoksag",
    d: "Hazai mérkőzések csapatonként: lőtt és kapott gólok. Innen már csak pár lépés a teljes tabella.",
    s: "SELECT nev, COUNT(hazaigol) AS meccs, SUM(hazaigol) AS lott, SUM(vendeggol) AS kapott\nFROM csapat INNER JOIN merkozes ON csapat.id = merkozes.hazaiid\nGROUP BY csapat.id, nev\nORDER BY lott DESC;",
    steps: ["Miért <code>COUNT(hazaigol)</code> áll benne, és nem <code>COUNT(*)</code>? Próbáld ki!", "Rendezd a gólkülönbség szerint.", "Cseréld a hazai mérkőzéseket vendégszereplésre."],
    plus: ["Számold ki a hazai pontokat: győzelem 3, döntetlen 1 pont (segít az <code>IF</code> függvény).", "Melyik fordulóban esett a legtöbb gól?", "Írd ki a mérkőzéseket „Hazai – Vendég 2:1” alakban."] },
  { id: "bevetel", ic: "🛒", t: "Webshop: bevételi jelentés", k: "SQL", lv: "sql/adatok-tobb-tablabol", db: "webshop",
    d: "Havi bevétel a rendelésekből. A főnök holnapra kéri, és biztosan lesz még kérdése.",
    s: "SELECT YEAR(datum) AS ev, MONTH(datum) AS ho, SUM(ar * tetel.db) AS bevetel\nFROM rendeles\n  INNER JOIN tetel ON rendeles.id = tetel.rendelesid\n  INNER JOIN termek ON tetel.termekid = termek.id\nGROUP BY ev, ho\nORDER BY ev, ho;",
    steps: ["Csak a kifizetett rendelések számítsanak (a <code>fizetve</code> mező ki van töltve).", "Bontsd tovább kategóriánként.", "Szűrd ki a gyenge hónapokat <code>HAVING</code> feltétellel."],
    plus: ["Kik a legtöbbet költő vásárlók?", "Melyik terméket nem rendelte meg még senki?", "Mennyi egy átlagos rendelés értéke? (segédlekérdezés kell hozzá)"] },
  { id: "sajat", ic: "🛠️", t: "Saját adatbázis: filmnapló", k: "SQL", lv: "sql/tablak-letrehozasa", db: "",
    d: "Hozz létre egy saját adatbázist a semmiből, töltsd fel, és kérdezz tőle. Aztán alakítsd át arra, ami téged érdekel: zenék, edzések, kártyák…",
    s: "CREATE DATABASE filmnaplo\n  CHARACTER SET utf8 COLLATE utf8_hungarian_ci;\nUSE filmnaplo;\n\nCREATE TABLE film (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  cim VARCHAR(80) NOT NULL,\n  ev INT\n);\nCREATE TABLE megnezve (\n  id INT PRIMARY KEY AUTO_INCREMENT,\n  filmid INT,\n  datum DATE,\n  pont INT,\n  FOREIGN KEY (filmid) REFERENCES film(id)\n);\n\nINSERT INTO film (cim, ev) VALUES\n  ('Liza, a rókatündér', 2015),\n  ('Macskafogó', 1986);\nINSERT INTO megnezve (filmid, datum, pont) VALUES\n  (1, '2026-01-10', 9),\n  (2, '2026-01-17', 10);\n\nSELECT cim, datum, pont\nFROM film INNER JOIN megnezve ON film.id = megnezve.filmid\nORDER BY pont DESC;",
    steps: ["Vegyél fel két saját filmet és a hozzájuk tartozó megtekintéseket.", "Próbálj olyan megtekintést rögzíteni, amelynek a filmje nem létezik. Mit mond az adatbázis?", "Bővítsd a <code>film</code> táblát egy <code>rendezo</code> mezővel (<code>ALTER TABLE</code>)."],
    plus: ["Tervezz harmadik táblát (például műfajok vagy nézőtársak).", "Írj lekérdezést, amely megadja a filmek átlagpontszámát.", "Az SQL-szerkesztőben <b>📥 .sql fájlba</b> is mentheted, és importálhatod a XAMPP-ba."] },
  { id: "foglaltsag", ic: "🏨", t: "Szállodai foglaltság", k: "SQL", lv: "sql/segedlekerdezesek", db: "szalloda",
    d: "Mely szobák voltak szabadon egy adott éjszakán? A foglalási rendszerek leggyakoribb kérdése segédlekérdezéssel.",
    s: "SELECT szam, tipus, ferohely, ar\nFROM szoba\nWHERE id NOT IN (\n  SELECT szobaid\n  FROM foglalas\n  WHERE erkezes <= '2026-06-20' AND tavozas > '2026-06-20'\n)\nORDER BY ar;",
    steps: ["Miért <code>&gt;</code> a távozásnál, és nem <code>&gt;=</code>?", "Írd át úgy, hogy legalább 3 férőhelyes szobát keressen.", "Futtasd külön a belső lekérdezést: mit ad vissza?"],
    plus: ["Mely szobák szabadok egy egész hétvégén?", "Mennyibe kerülne a tartózkodás? Számold ki az éjszakák számából!", "Melyik szoba a legkihasználtabb?"] },
  { id: "kapcsolatok", ic: "🗺️", t: "Tábor: ki hova jelentkezett?", k: "Access", lv: "access/egyedi-kapcsolatok", db: "tabor",
    d: "Több-több kapcsolat a gyakorlatban: egy diák több táborba is mehet, egy táborban sok diák van. A jelentkezés táblája köti össze őket.",
    g: "T diak, jelentkezes, tabor\nDiák: diak.nev @asc\nTábor: tabor.nev\nkezdet\njelentkezes.befizetve",
    steps: ["Csak a be nem fizetett jelentkezések látsszanak: <code>Is Null</code>.", "Töröld a rácsból a diák mezőjét, és kapcsold be az Egyedi értékeket: mit kaptál?", "Kapcsold be az Összesítést, és számold meg a jelentkezőket táboronként."],
    plus: ["Mely táborok teltek be? (férőhely és jelentkezők)", "Ki az, aki egyetlen táborba sem jelentkezett?", "Írj névsort egy kiválasztott tábor vezetőjének."] }
];

function pjDone(id) { return !!(State.pj && State.pj[id]); }
function projCount() { return Object.keys(State.pj || {}).length; }
function pjReq(p) {
  var lp = tpos(p.lv), g = p.lv.split("/")[0];   /* a projekt a téma stabil azonosítójára hivatkozik */
  if (!lp) return "";
  var ok = isDone(lp);
  return '<span class="pjr' + (ok ? " ok" : "") + '">' + (ok ? "✓ " : "") + "Ajánlott előtte: " + esc(refTitle(lp)) + " (" + (g === "sql" ? "SQL" : "Access") + ")</span>";
}
function projects() {
  reviewMode = false;
  scrollTo(0, 0);
  setV(pgCard("", "🧩 Mini-projektek", "home()", "Összes téma") + '<p>Kész, működő lekérdezések: <b>futtasd, értsd meg, írd át, bővítsd</b>, aztán válaszolj velük a saját kérdéseidre. Mindegyiknél ott van, melyik téma után érdemes elővenni (de bármikor kipróbálhatod).</p>' +
    '<p class="mut">' + projCount() + "/" + PROJECTS.length + ' projektet bővítettél ki.</p>' +
    '<div class="pjg">' + PROJECTS.map(function (p) {
      return '<button class="pjc' + (pjDone(p.id) ? " d" : "") + '" onclick="project(\'' + p.id + '\')"><span class="pji" aria-hidden="true">' + p.ic + '</span><b>' + esc(p.t) + "</b><span class=\"pjk\">" + p.k + (pjDone(p.id) ? " · ✓ kész" : "") + "</span><span class=\"pjd\">" + esc(p.d) + "</span>" + pjReq(p) + "</button>";
    }).join("") + '</div></div>', "nar");
}
function project(id) {
  var p = PROJECTS.filter(function (x) { return x.id === id; })[0];
  if (!p) return projects();
  reviewMode = false;
  scrollTo(0, 0);
  setV(pgCard("", p.ic + " " + esc(p.t), "projects()", "Mini-projektek") +
    '<p class="mut">' + p.k + " · " + pjReq(p) + "</p><p>" + esc(p.d) + "</p>" +
    '<h3>' + (p.g ? "A lekérdezés" : "Az SQL-kód") + "</h3>" + dbBox(p.db, !!p.g) + (p.g ? qbHtml(p.g, { db: p.db, free: true }) : sqHtml(p.s, { db: p.db, free: true })) +
    '<h3>Ezt próbáld ki</h3><ol>' + p.steps.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>" +
    '<h3>Bővítsd!</h3><ul>' + p.plus.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" +
    '<p class="mut">Ha elkészültél legalább egy bővítéssel, jelöld késznek. Ez csak neked szól, az oldal nem ellenőrzi.</p>' +
    '<p class="acts"><button class="btn" id="pjb" onclick="pjFinish(\'' + p.id + '\')"' + (pjDone(p.id) ? " disabled" : "") + ">" + (pjDone(p.id) ? "✓ Kész" : "✅ Kibővítettem") + '</button></p></div>', "nar");
  rnInit();
}
function pjFinish(id) {
  var p = PROJECTS.filter(function (x) { return x.id === id; })[0];
  if (!p || pjDone(id)) return;
  State.pj = State.pj || {}; State.pj[id] = 1;
  var xp = gain(30);
  touch(); checkBadges(); save(); updateHeader();
  var b = $("pjb"); if (b) { b.disabled = true; b.textContent = "✓ Kész"; }
  celebrate({ i: p.ic, t: "Mini-projekt kész!", s: p.t + " (+" + xp + " XP)", big: true });
}
if (typeof module !== "undefined") module.exports = PROJECTS;
