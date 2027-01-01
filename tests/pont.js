/* Az érettségi mód tételes pontozásának ellenőrzése (js/pont.js): node tests/pont.js
   Minden mintamegoldás minden tétele jó legyen, a rontott megoldások pedig pontosan a megfelelő tételeket veszítsék el. */
const fs = require("fs"), R = __dirname + "/../js/";
const SQL = (global.SQL = require(R + "engine/sql.js")), QBE = (global.QBE = require(R + "engine/access.js")), DBS = (global.DBS = require(R + "data/db.js"));
global.CHK = require(R + "check.js");
const PONT = require(R + "pont.js"), EX = new Function(fs.readFileSync(R + "data/erettsegi.js", "utf8") + ";return EX")();
let bad = 0, n = 0;
const fail = (s) => { bad++; console.log("  ✘ " + s); }, strip = (s) => s.replace(/<[^>]+>/g, "");
const find = (id, nm) => EX.find((e) => e.id === id).parts.find((q) => q.n === nm), grid = (q, m, vw) => { const db = SQL.make(DBS[q.db]); if (vw) CHK.addViews(db, { vw }); return QBE.parse(m, db); };

for (const e of EX.filter((x) => x.g === "k")) for (const q of e.parts) {
  n++; const M = grid(q, q.m), s = PONT.score(Object.assign({}, q, { al: ["nincs_ilyen_nev"] }), M, false);   /* a hamis oszlopnév miatt a tételek egyenként futnak le */
  s.L.forEach((t, i) => { if (!s.got[i]) fail(e.id + " " + q.n + " mintája elbukik ezen: " + strip(t.t)); });
  if (!s.exact) fail(e.id + " " + q.n + ": a minta mezői nem pontosak");
  if (q.p !== s.L.length) fail(e.id + " " + q.n + ": " + q.p + " pont, de " + s.L.length + " tétel");
}
/* [feladatsor, lekérdezés, a megoldás, elvesztett tételek kulcsai, pontosak-e a mezők, segédlekérdezések] */
const T = [
  ["k1-futoverseny", "2nok", "T futo\nnev\nszulev | >2000\nnem @hid | nő", "o", 1],
  ["k1-futoverseny", "2nok", "T futo\nnev @asc\nszulev | >=2000\nnem @hid | nő", "f", 1],                       /* az egyenlőség */
  ["k1-futoverseny", "2nok", "T futo\nnev @asc\nszulev | >2000 |\nnem @hid | | nő", "f", 1],                    /* VAGY az ÉS helyett */
  ["k1-futoverseny", "2nok", "T futo\nnev @asc\nszulev | >=2000\nnem @hid | férfi", "ff", 1],
  ["k1-futoverseny", "2nok", "T futo\nnev @desc\nszulev | >2000\nnem | nő", "o", 0],
  ["k1-futoverseny", "2nok", "T futo\nnev @asc\nszulev | >2000\nnem | nő", "", 0],                             /* csak felesleges mező */
  ["k1-futoverseny", "2nok", "T futo, eredmeny\nnev @asc\nszulev | >2000\nnem @hid | nő", "m", 1],              /* felesleges tábla */
  ["k1-futoverseny", "2nok", "T futo\nnev @asc\nszulev | >2000 és", "ff", 1],                                  /* hibaüzenettel áll le */
  ["k1-futoverseny", "4tizes", "T! futo, eredmeny, tav\nfuto.nev @asc\negyesulet\nrajt\ntav.nev @hid | Tízes", "m", 1],   /* nincs kapcsolat */
  ["k1-futoverseny", "5gyors", "T futo, eredmeny, tav\nfuto.nev\nPerc: DateDiff(\"n\";[rajt];[cel]) @asc\ntav.nev @hid | Ötös\nTOP 1", "f", 1],   /* az üres értékek */
  ["k1-futoverseny", "6bevetel", "T tav, eredmeny\nnev @group\nBevétel: dij @count,desc", "ao", 1],
  ["k1-futoverseny", "6bevetel", "T tav, eredmeny\nnev @group\ndij @group\nBevétel: dij @sum,desc", "", 0],
  ["k1-futoverseny", "6bevetel", "T tav, eredmeny\nnev\nBevétel: dij @desc", "gao", 0],
  ["k2-pizzeria", "6draga", "T pizza\nnev\nar | >2500", "sf", 1],                                             /* kézzel beírt érték */
  ["k2-pizzeria", "6draga", "T pizza\nnev\nar | <(SELECT Avg(ar) FROM pizza)", "f", 1],
  ["k2-pizzeria", "6draga", "T! pizza, 6s\nnev\npizza.ar | <[6s].[atlag]", "f", 1, { "6s": "T pizza\natlag: ar @avg" }],
  ["k2-pizzeria", "6draga", "T! pizza, 6s\nnev\npizza.ar | >[6s].[atlag]", "", 1, { "6s": "T pizza\natlag: ar @avg" }],
  ["k2-pizzeria", "6draga", "", "msf", 0, { "6s": "T pizza\natlag: ar @avg" }],
  ["k3-taborok", "5befizetes", "T tabor, jelentkezes\nnev @group\nBefizetés: befizetve @sum | >900000", "h", 1],
  ["k3-taborok", "6legtobb", "T tabor, jelentkezes\nnev @group\nhelyszin @group\nJelentkezők: diakid @count,desc", "t", 1],
  ["k4-mozi", "4javor", "T film, vetites, terem\nmufaj\nterem.nev @hid | Jávor", "d", 1],
  ["k4-mozi", "5termek", "T terem, vetites\nnev @group\nVetítések: vetites.id @count\nÁtlag: nezo @sum", "a", 1],
  ["k9-bajnoksag", "3nullnulla", "T! merkozes\ndatum\nhazaigol | 0\nvendeggol | 0", "f", 1],                      /* ÉS a VAGY helyett */
  ["k10-idojaras", "2kekes", "T naplo\n*", "ffo", 0],
];
for (const [id, nm, m, lost, exact, vw] of T) {
  n++; const q = find(id, nm), g = m ? grid(q, m, vw) : QBE.empty();
  if (vw) { g.vw = {}; Object.keys(vw).forEach((k) => { g.vw[k] = grid(q, vw[k]); }); }
  const s = PONT.score(q, g, !m), L = s.L.filter((_, i) => !s.got[i]).map((t) => t.k).join("");
  if (L !== lost || !!exact !== s.exact || s.cut) fail(id + " " + nm + " «" + m.replace(/\n/g, " / ") + "»: elveszett „" + L + "” (várt: „" + lost + "”), pontos mezők: " + s.exact + ", levonás: " + (s.cut || 0));
}
/* ---- emelt szint: SQL ---- */
for (const e of EX.filter((x) => x.g === "e")) {
  let tot = 2;
  for (const q of e.parts) {
    n++; tot += q.p; const s = PONT.score(Object.assign({}, q, { al: ["nincs_ilyen_nev"] }), q.m, false);
    s.L.forEach((t, i) => { if (!s.got[i] && t.k !== "n") fail(e.id + " " + q.n + " mintája elbukik ezen: " + strip(t.t)); });
    if (!s.exact) fail(e.id + " " + q.n + ": a minta mezői nem pontosak");
    if (q.p !== PONT.sum(PONT.items(q))) fail(e.id + " " + q.n + ": " + q.p + " pont, de a tételek összege " + PONT.sum(PONT.items(q)));
    if (PONT.score(q, q.m, false).n !== q.p) fail(e.id + " " + q.n + ": a minta nem teljes értékű");
    if (q.st && PONT.score(q, q.st, false).n >= q.p) fail(e.id + " " + q.n + ": a kiegészítendő lekérdezés teljes pontot ér");
  }
  if (tot < 35 || tot > 42) fail(e.id + ": " + tot + " feladatpont");
}
/* [feladatsor, lekérdezés, a megoldás, elvesztett tételek kulcsai, pontosak-e a mezők] */
const FV = "vendeg INNER JOIN foglalas ON vendeg.id = foglalas.vendegid", MA = "erkezes BETWEEN '2026-05-01' AND '2026-05-31'", SZ = "SELECT szam, tipus FROM szoba WHERE id ";
const T2 = [
  ["e1-szalloda", "2csaladi", "SELECT szam, tipus, ar FROM szoba WHERE ferohely > 3 AND ar < 40000 ORDER BY ar, szam", "f", 1],
  ["e1-szalloda", "2csaladi", "SELECT szam, tipus, ar FROM szoba WHERE ferohely >= 3 AND ar < 40000 ORDER BY ar", "o", 1],
  ["e1-szalloda", "2csaladi", "SELECT szam, tipus, ar FROM szoba WHERE ferohely >= 3 OR ar < 40000 ORDER BY ar, szam", "f", 1],
  ["e1-szalloda", "2csaladi", "SELECT * FROM szoba WHERE ferohely >= 3 AND ar < 40000 ORDER BY 6, szam", "", 0],
  ["e1-szalloda", "2csaladi", "SELECT szam tipus, ar FROM szoba WHERE ferohely >= 3 AND ar < 40000 ORDER BY ar, szam", "m", 0],   /* hiányzó vessző */
  ["e1-szalloda", "2csaladi", "SELECT szam, tipus, ar FROM szoba WHERE ferohely >= 3 AND ar << 40000 ORDER BY ar, szam", "f", 1],   /* nem fut le */
  ["e1-szalloda", "2csaladi", "SELECT szam, tipus, ar FROM szoba WHERE ORDER BY ar, szam;", "ff", 1],
  ["e1-szalloda", "2csaladi", "ez nem is lekérdezés", "mffoo", 0],
  ["e1-szalloda", "3majus", "SELECT nev, orszag, erkezes FROM vendeg, foglalas WHERE orszag <> 'Magyarország' AND " + MA, "m", 1],   /* nincs kapcsolat */
  ["e1-szalloda", "3majus", "SELECT nev, orszag, erkezes FROM vendeg v, foglalas f WHERE v.id = f.vendegid AND orszag != 'Magyarország' AND erkezes >= '2026-05-01' AND erkezes < '2026-06-01'", "", 1],
  ["e1-szalloda", "3majus", "SELECT nev, orszag, erkezes FROM vendeg, foglalas, szoba WHERE vendeg.id = vendegid AND orszag <> 'Magyarország' AND " + MA, "m", 1],   /* felesleges tábla */
  ["e1-szalloda", "3majus", "SELECT nev, orszag FROM " + FV + " WHERE orszag <> 'Magyarország' AND " + MA, "m", 0],
  ["e1-szalloda", "4orszagok", "SELECT orszag, COUNT(vendegid) FROM " + FV + " GROUP BY orszag", "a", 0],
  ["e1-szalloda", "5szamla", "SELECT nev, szam, DATEDIFF(tavozas, erkezes) * ar AS fizetendo FROM " + FV + " INNER JOIN szoba ON szobaid = szoba.id ORDER BY fizetendo DESC LIMIT 5", "m", 1],   /* rossz képlet, a rendezés pontja megmarad */
  ["e1-szalloda", "7ures", "SELECT szam, tipus FROM szoba WHERE id NOT IN (???);", "sf", 1],
  ["e1-szalloda", "7ures", SZ + "NOT IN (SELECT szobaid FROM foglalas WHERE erkezes LIKE '2026-03%')", "", 1],
  ["e1-szalloda", "7ures", SZ + "IN (SELECT szobaid FROM foglalas WHERE erkezes LIKE '2026-03%')", "f", 1],
  ["e1-szalloda", "7ures", SZ + "NOT IN (SELECT szobaid FROM foglalas)", "sf", 1],
  ["e2-autoberlo", "4bevetel", "SELECT marka, SUM(DATEDIFF(vege, kezdete) * napidij) AS b FROM auto INNER JOIN berles ON auto.rendszam = berles.rendszam WHERE vege IS NOT NULL GROUP BY marka ORDER BY b DESC", "a", 0],
  ["e2-autoberlo", "6raktar", "SELECT rendszam, marka, tipus FROM auto WHERE rendszam NOT IN (SELECT rendszam FROM berles)", "", 1],
  ["e2-autoberlo", "9atlag", "SELECT rendszam, tipus, napidij FROM auto WHERE gyartva > 2022 AND napidij > 15000", "sf", 1],   /* kézzel beírt érték */
  ["e3-bajnoksag", "5sima", "SELECT datum, a.nev, b.nev, CONCAT(hazaigol, ':', vendeggol) AS eredmeny FROM csapat a, csapat b, merkozes WHERE a.id = hazaiid AND b.id = vendegid AND hazaigol - vendeggol >= 4", "f", 1],
  ["e3-bajnoksag", "8masodik", "SELECT nev, szuletett FROM jatekos ORDER BY szuletett LIMIT 2", "t", 1],
  ["e4-webshop", "4fuzet", "SELECT vevo.nev, varos FROM vevo, rendeles, tetel, termek WHERE vevo.id = vevoid AND rendeles.id = rendelesid AND termek.id = termekid AND kategoria = 'füzet'", "d", 1],
  ["e4-webshop", "6keves", "SELECT nev, keszlet, SUM(db) FROM termek INNER JOIN tetel ON termek.id = termekid WHERE db > keszlet GROUP BY termek.id", "h", 1],
  ["e5-mozi", "6telt", "SELECT nev, ROUND(SUM(nezo) / SUM(ferohely) * 100, 1) AS telt FROM terem INNER JOIN vetites ON terem.id = teremid GROUP BY nev", "n", 1],
  ["e5-mozi", "9nagyi", "SELECT cim, datum, nezo FROM film INNER JOIN vetites ON film.id = filmid WHERE nezo > ALL (SELECT nezo FROM film INNER JOIN vetites ON film.id = filmid WHERE cim = 'Nagyi titkos élete')", "", 1],
];
for (const [id, nm, x, lost, exact] of T2) {
  n++; const s = PONT.score(find(id, nm), x, false), L = s.L.filter((_, i) => !s.got[i]).map((t) => t.k).join("");
  if (L !== lost || !!exact !== s.exact || s.cut) fail(id + " " + nm + " «" + x + "»: elveszett „" + L + "” (várt: „" + lost + "”), pontos mezők: " + s.exact + ", levonás: " + (s.cut || 0));
}
/* a rácsban csak a magyar gép alapértelmezett dátumalakja jó, a segédlekérdezés SQL-kódjában viszont a nem magyar alak is */
for (const d of ["#03/20/2026#", "#2026.03.20.#", "2026.03.20.", "#2026-03-20#", "2026-03-20", "#2026. 3. 20.#", "#2026. 03. 20#", "#2026. 02. 30.#", "Between #2026. 03. 01.# And #2026.03.05.#"]) { n++; const db = SQL.make(DBS.meteo); let m = ""; try { QBE.run(QBE.parse("T naplo\nid\ndatum @hid | " + d, db), db); } catch (e) { m = e.message; } if (m !== "Érvénytelen dátum") fail("elfogadta: " + d + " " + m); }
for (const d of ["#2026. 03. 20.#", "2026. 03. 20.", "In (SELECT datum FROM naplo WHERE datum=#03/20/2026#)", "=(SELECT Max(datum) FROM naplo WHERE datum<=#2026-03-20#)"]) { n++; const db = SQL.make(DBS.meteo), r = QBE.run(QBE.parse("T naplo\nid\ndatum @hid | " + d, db), db).res; if (r.rows.length !== 4) fail("dátum " + d + ": " + r.rows.length + " sor"); }
console.log(n + " vizsgálat, " + bad + " hiba");
process.exit(bad ? 1 : 0);
