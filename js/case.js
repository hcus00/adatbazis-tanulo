/* Adatnyomozó: tíz egymásra épülő nyomozati lépés a „rejtely” adatbázisban. Minden szint megoldható a rácson vagy SQL-ben is.
   Szint: {id, t (cím), s (történet), q (feladat), g (a rács mintája), m (SQL-minta), tip}. Haladás: State.cs = {id: csillag}, State.csv: megvan a tettes.
   Csillagok: 3 = elsőre, tipp nélkül; 2 = tippel vagy egy hibával; 1 = egyébként. */
var CASES = [
  { id: "c1", t: "A helyszín", s: "Csütörtök délután eltűnt az iskola vándorkupája a <b>Kupaszobából</b>! A portás átadta neked a beléptetőrendszer adatbázisát. Kezdjük az alapokkal: hol is van ez a terem?",
    q: "Jelenjen meg a „Kupaszoba” nevű terem <b>azonosítója</b> és <b>emelete</b>! Az azonosítóra később is szükséged lesz.",
    g: "T terem\nid\nemelet\nnev @hid | Kupaszoba", m: "SELECT id, emelet\nFROM terem\nWHERE nev = 'Kupaszoba';", tip: "Egyetlen tábla kell: <code>terem</code>. A név csak a feltételhez szükséges." },
  { id: "c2", t: "A csütörtöki napló", s: "A kupa szerdán még megvolt. Nézzük meg, ki járt a teremben a lopás napján, <b>2026. május 14-én</b>!",
    q: "Listázd ki a Kupaszobába (a 6-os terembe) ezen a napon történt belépések <b>tanulóazonosítóját</b> és <b>idejét</b>, időrendben!",
    g: "T belepes\ntanuloid\nido @asc\nteremid @hid | 6\ndatum @hid | #2026. 05. 14.#", m: "SELECT tanuloid, ido\nFROM belepes\nWHERE teremid = 6 AND datum = '2026-05-14'\nORDER BY ido;", tip: "Két feltételnek egyszerre kell teljesülnie." },
  { id: "c3", t: "A kritikus negyedóra", s: "A gondnok 15:30-kor még látta a kupát, 15:45-kor viszont már üres volt a vitrin.",
    q: "Kik léptek be a 6-os terembe 2026. május 14-én <b>15:30 és 15:45 között</b>? A tanulók <b>azonosítója</b> és a belépés <b>ideje</b> jelenjen meg!",
    g: "T belepes\ntanuloid\nido | Between #15:30:00# And #15:45:00#\nteremid @hid | 6\ndatum @hid | #2026. 05. 14.#", m: "SELECT tanuloid, ido\nFROM belepes\nWHERE teremid = 6 AND datum = '2026-05-14'\n  AND ido BETWEEN '15:30:00' AND '15:45:00';", tip: "A <code>BETWEEN … AND …</code> a két határt is beleérti." },
  { id: "c4", t: "Nevek a számok mögött", s: "Két azonosító maradt. De kik ők? Az azonosítóból nevet kell varázsolni!",
    q: "Az előző lekérdezés eredményében most a tanulók <b>neve</b> és <b>osztálya</b> jelenjen meg!",
    g: "T tanulo, belepes\nnev\nosztaly\nido @hid | Between #15:30:00# And #15:45:00#\nteremid @hid | 6\ndatum @hid | #2026. 05. 14.#", m: "SELECT nev, osztaly\nFROM tanulo INNER JOIN belepes ON tanulo.id = belepes.tanuloid\nWHERE teremid = 6 AND datum = '2026-05-14'\n  AND ido BETWEEN '15:30:00' AND '15:45:00';", tip: "Kapcsold össze a <code>tanulo</code> és a <code>belepes</code> táblát." },
  { id: "c5", t: "A szemtanú", s: "Jelentkezett egy szemtanú! A folyosón egy <b>vörös hajú, 170 cm-nél magasabb</b> diákot látott futni, de a nevét nem tudja.",
    q: "Listázd ki a leírásnak megfelelő tanulók <b>nevét</b>, <b>osztályát</b> és <b>magasságát</b> a legmagasabbal kezdve!",
    g: "T tanulo\nnev\nosztaly\nmagassag @desc | >170\nhaj @hid | vörös", m: "SELECT nev, osztaly, magassag\nFROM tanulo\nWHERE haj = 'vörös' AND magassag > 170\nORDER BY magassag DESC;", tip: "A magasság a feltételben és a rendezésben is szerepel." },
  { id: "c6", t: "Zöld vagy kék?", s: "Egy másik diák a táskára figyelt: <b>zöld vagy kék</b> volt, a félhomályban nem látta pontosan.",
    q: "Szűkítsd a gyanúsítottakat! Kik azok a vörös hajú tanulók, akiknek a táskája zöld <b>vagy</b> kék? A <b>név</b> és a <b>táska</b> színe jelenjen meg!",
    g: "T tanulo\nnev\ntaska | zöld Or kék\nhaj @hid | vörös", m: "SELECT nev, taska\nFROM tanulo\nWHERE haj = 'vörös' AND (taska = 'zöld' OR taska = 'kék');", tip: "Az ÉS erősebb, mint a VAGY: SQL-ben kell a zárójel, vagy használd az <code>IN</code> műveletet." },
  { id: "c7", t: "Vegyszerszag", s: "A vitrin zárján <b>vegyszer</b> nyomait találták. Ilyesmihez csak a Kémia szakkör tagjai férnek hozzá.",
    q: "Kik a „Kémia” szakkör tagjai? A <b>nevük</b> és az <b>osztályuk</b> jelenjen meg, név szerinti ábécérendben!",
    g: "T tanulo, tag, szakkor\ntanulo.nev @asc\nosztaly\nszakkor.nev @hid | Kémia", m: "SELECT tanulo.nev, osztaly\nFROM tanulo\n  INNER JOIN tag ON tanulo.id = tag.tanuloid\n  INNER JOIN szakkor ON tag.szakkorid = szakkor.id\nWHERE szakkor.nev = 'Kémia'\nORDER BY tanulo.nev;", tip: "Három tábla kell: a <code>tag</code> köti össze a tanulókat a szakkörökkel." },
  { id: "c8", t: "Törzsvendégek", s: "Az igazgató szerint a tettes sokat őgyelgett az iskolában. Igaz lehet ez?",
    q: "Számold meg, hány belépése volt az egyes tanulóknak a héten! A <b>név</b> és a belépések száma (<b>db</b>) jelenjen meg, de csak azoknál, akiknek <b>legalább 10</b> belépésük volt!",
    al: ["db"], g: "T tanulo, belepes\ntanulo.id @group,hid\nnev @group\ndb: belepes.id @count | >=10", m: "SELECT nev, COUNT(*) AS db\nFROM tanulo INNER JOIN belepes ON tanulo.id = belepes.tanuloid\nGROUP BY tanulo.id, nev\nHAVING COUNT(*) >= 10;", tip: "Csoportosíts tanulónként. A darabszámra vonatkozó feltétel a csoportosítás után érvényes (<code>HAVING</code>)." },
  { id: "c9", t: "Az alibi", s: "Aki egyetlen szakkörnek sem tagja, délután hazament, így nem lehet tettes.",
    q: "Listázd ki ábécérendben azoknak a tanulóknak a <b>nevét</b>, akik <b>egyetlen szakkörre sem</b> járnak!",
    g: "T tanulo, tag\nJ tanulo.id => tag.tanuloid\nnev @asc\ntag.tanuloid @hid | Is Null", m: "SELECT nev\nFROM tanulo LEFT JOIN tag ON tanulo.id = tag.tanuloid\nWHERE tag.tanuloid IS NULL\nORDER BY nev;", tip: "Az összes tanuló kell az egyik oldalról (<code>LEFT JOIN</code>), és azok közül, akikhez nem tartozik szakkör." },
  { id: "c10", t: "A tettes", s: "Minden nyom megvan. Rakd össze őket egyetlen lekérdezésben!",
    q: "Ki az a <b>vörös hajú</b>, 170 cm-nél magasabb tanuló, aki a <b>Kémia</b> szakkör tagja, és 2026. május 14-én 15:30 és 15:45 között belépett a <b>6-os</b> terembe? Csak a <b>neve</b> jelenjen meg!",
    g: "T tanulo, belepes, tag, szakkor\ntanulo.nev\nhaj @hid | vörös\nmagassag @hid | >170\nszakkor.nev @hid | Kémia\nteremid @hid | 6\ndatum @hid | #2026. 05. 14.#\nido @hid | Between #15:30:00# And #15:45:00#", m: "SELECT tanulo.nev\nFROM tanulo\n  INNER JOIN belepes ON tanulo.id = belepes.tanuloid\n  INNER JOIN tag ON tanulo.id = tag.tanuloid\n  INNER JOIN szakkor ON tag.szakkorid = szakkor.id\nWHERE haj = 'vörös' AND magassag > 170 AND szakkor.nev = 'Kémia'\n  AND teremid = 6 AND datum = '2026-05-14'\n  AND ido BETWEEN '15:30:00' AND '15:45:00';", tip: "Négy tábla kell, középen a <code>tanulo</code> áll. A feltételek mind az előző szintekről ismerősek." }
];
function csStars(id) { return (State.cs && State.cs[id]) || 0; }
function csTotal() { return CASES.reduce(function (s, l) { return s + csStars(l.id); }, 0); }
function csDoneN() { return CASES.filter(function (l) { return csStars(l.id) > 0; }).length; }
function csOpen(i) { return i === 0 || csStars(CASES[i - 1].id) > 0; }
function csStarHtml(n) {
  var s = "";
  for (var i = 0; i < 3; i++) s += '<span class="rbs' + (i < n ? " on" : "") + '">⭐</span>';
  return '<span class="rbst" role="img" aria-label="' + n + ' csillag a 3-ból">' + s + "</span>";
}
function cases() {
  reviewMode = false; scrollTo(0, 0);
  setV(pgCard("", "🕵️ Adatnyomozó", "home()", "Összes téma") +
    "<p>Eltűnt az iskola vándorkupája! A nyomok az adatbázisban vannak: táblák, belépések, szakkörök. Minden szinten egy <b>lekérdezéssel</b> jutsz közelebb a tetteshez, és <b>te döntöd el</b>, hogy a tervezőrácson vagy SQL-ben dolgozol. A következő szint akkor nyílik meg, ha az előzőt megoldottad.</p>" +
    '<p class="mut">' + csDoneN() + "/" + CASES.length + " szint kész · " + csTotal() + "/" + CASES.length * 3 + " csillag (3 csillag: elsőre és tipp nélkül)" + (State.csv ? " · 🏆 a tettes megvan" : "") + "</p>" +
    '<div class="rbl">' + CASES.map(function (l, i) {
      var op = csOpen(i), st = csStars(l.id);
      return '<button class="rbc' + (st ? " d" : "") + '"' + (op ? ' onclick="caseLevel(' + i + ')"' : " disabled") + '><b class="rbn" aria-hidden="true">' + (i + 1) + '</b><span class="rbt">' + esc(l.t) + "</span>" +
        (op ? csStarHtml(st) : '<span class="rbk">🔒 zárva</span><span class="sr">: előbb az előző szintet oldd meg</span>') + "</button>";
    }).join("") + "</div>" + dbBox("rejtely", curGrade === 1, false) + "</div>", "nar");
}
var CS = { i: 0, err: 0, tip: 0, my: null };
function caseLevel(i, keep) {
  var l = CASES[i], my = CS.my == null ? curGrade === 2 : CS.my;
  if (!l || !csOpen(i)) return cases();
  reviewMode = false; if (!keep) { scrollTo(0, 0); CS.i = i; CS.err = 0; CS.tip = 0; }
  var q = { k: my ? "sql" : "racs", db: "rejtely", m: my ? l.m : l.g, al: l.al, v: l.v }, o = { db: "rejtely", q: q, ck: true, cb: caseDone, dk: "cs" + l.id };
  setV(pgCard("", "🕵️ " + (i + 1) + ". szint: " + esc(l.t), "cases()", "Adatnyomozó") + '<div id="csst">' + csStarHtml(csStars(l.id)) + '</div><div class="csst"><p>' + l.s + "</p></div><p>" + l.q + "</p>" +
    '<details class="rbtip" ontoggle="CS.tip=1"><summary>💡 Tipp</summary><p>' + l.tip + "</p></details>" +
    '<div class="tabs" role="group" aria-label="Hogyan oldod meg?"><button class="' + (my ? "" : "on") + '" aria-pressed="' + !my + '" onclick="CS.my=false;caseLevel(' + i + ',true)">Tervezőrács</button><button class="' + (my ? "on" : "") + '" aria-pressed="' + my + '" onclick="CS.my=true;caseLevel(' + i + ',true)">SQL</button></div>' +
    dbBox("rejtely", !my) + (my ? sqHtml("", o) : qbHtml(null, o)) + '<div id="csnx" aria-live="polite"></div></div>', "nar wide");
  rnInit();
}
function caseDone(r, id) {
  var l = CASES[CS.i], ac = !!editors[id].qb, tab = r.res ? dbTable(r.res, ac) : "";
  if (!r.ok) { CS.err++; sfx("bad"); sqOut(id, r.err ? "" : '<div class="bdm"><b>Még nem jó.</b> ' + r.msg + "</div>", (r.err ? dbErr(r.err, ac) : "") + tab); return; }
  var st = CS.err === 0 && !CS.tip ? 3 : CS.err + CS.tip <= 1 ? 2 : 1, old = csStars(l.id), nx = CS.i + 1;
  sqOut(id, '<span class="gd">✔ Helyes nyom! ' + st + " csillag</span>", tab);
  if (st > old) { (State.cs = State.cs || {})[l.id] = st; var xp = gain((st - old) * 5 + (old ? 0 : 10)); toast("+" + xp + " XP"); }
  touch(); checkBadges(); save(); updateHeader(); sfx("ok");
  $("csst").innerHTML = csStarHtml(Math.max(st, old));
  $("csnx").innerHTML = CASES[nx] ? '<p class="acts">' + btnHtml("Következő szint →", "caseLevel(" + nx + ")") + "</p>" :
    '<div class="kb"><b>🔎 Ki vitte el a kupát?</b><p>Írd be a tettes teljes nevét!</p><input id="csn" class="o" autocomplete="off" aria-label="A tettes neve"><p class="acts">' + btnHtml("Leleplezés", "caseEnd()") + '</p><p class="fb" id="csf" aria-live="polite"></p></div>';
}
function caseEnd() {
  if (SQL.fold($("csn").value.trim()) !== "torok kornel") { $("csf").textContent = "Nem ő volt! Nézd meg újra a lekérdezésed eredményét."; return; }
  $("csf").innerHTML = "🏆 Így van! Török Kornél a kémialaborban akarta kifényesíteni a kupát meglepetésnek a tanévzáróra. A kupa megvan, csillog, és Kornél a folyosói rohangálásért kapott csak egy intést.";
  if (!State.csv) { State.csv = 1; gain(50); checkBadges(); save(); updateHeader(); celebrate({ i: "🏆", t: "Ügy lezárva!", s: "Megtaláltad a kupát. +50 XP", big: 2 }); }
}
if (typeof module !== "undefined") module.exports = CASES;
