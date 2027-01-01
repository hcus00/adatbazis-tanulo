/* A középszintű érettségi tételes pontozásának ellenőrzése (js/pont.js): node tests/pont.js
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
/* a hivatalos megoldásokban előforduló dátumalakok */
for (const d of ["#03/20/2026#", "#20/3/2026#", "#2026.03.20.#", "#2026-03-20#"]) { n++; const db = SQL.make(DBS.meteo), r = QBE.run(QBE.parse("T naplo\nid\ndatum @hid | " + d, db), db).res; if (r.rows.length !== 4) fail("dátum " + d + ": " + r.rows.length + " sor"); }
console.log(n + " vizsgálat, " + bad + " hiba");
process.exit(bad ? 1 : 0);
