/* A gyakorló adatbázisok előállítása (véletlenszerűnek tűnő, de mindig ugyanaz):  node tools/db.mjs
   Kimenet: js/data/db.js (az oldal), adatok/<név>.sql (XAMPP-ba importálható) és adatok/<név>/<tábla>.txt (Accessbe importálható).
   Az adatok kitaláltak; a könyvek valódi művek, az oldalszámok hozzávetőlegesek. */
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
const SQL = createRequire(import.meta.url)("../js/engine/sql.js");
let sd = 1;
const seed = n => { sd = n; };
const R = () => { sd = (Math.imul(sd, 1103515245) + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
for (let i = 0; i < 5; i++) R();
const int = (a, b) => a + Math.floor(R() * (b - a + 1));
const pick = L => L[Math.floor(R() * L.length)];
const D0 = 864e5, day = (s, n = 0) => new Date(Date.parse(s) + n * D0).toISOString().slice(0, 10);
const between = (a, b) => day(a, int(0, Math.round((Date.parse(b) - Date.parse(a)) / D0)));
const p2 = n => String(n).padStart(2, "0"), tm = m => `${p2(Math.floor(m / 60))}:${p2(m % 60)}:00`;
const VN = "Kovács,Szabó,Tóth,Nagy,Horváth,Varga,Kiss,Molnár,Németh,Farkas,Balogh,Papp,Lakatos,Takács,Juhász,Oláh,Mészáros,Simon,Rácz,Fekete,Szilágyi,Török,Fehér,Balázs,Gál,Kis,Szűcs,Orsós,Kocsis,Fodor,Pintér,Szalai,Sipos,Magyar,Lukács,Gulyás,Bíró,Katona,Király,László,Ács,Őri".split(",");
const LN = "Anna,Hanna,Zoé,Luca,Emma,Léna,Boglárka,Lili,Zsófia,Nóra,Kata,Réka,Dorina,Eszter,Fanni,Petra,Viktória,Csenge,Kinga,Ágnes".split(",");
const FN = "Bence,Máté,Levente,Dominik,Ádám,Dávid,Balázs,Gergő,Marcell,Áron,Botond,Zalán,Kristóf,Péter,Tamás,Márk,Milán,Zoltán,Ákos,Kornél".split(",");
const names = n => { const S = new Set(), L = []; while (L.length < n) { const f = R() < .5, x = pick(VN) + " " + pick(f ? LN : FN); if (!S.has(x)) { S.add(x); L.push([x, f]); } } return L; };
const DB = {};

/* ---- 1. Iskolai könyvtár ---- */
seed(11);
{
  const books = `Egri csillagok|Gárdonyi Géza|regény|1901|560;A Pál utcai fiúk|Molnár Ferenc|regény|1906|220;Abigél|Szabó Magda|regény|1970|430;Toldi|Arany János|elbeszélő költemény|1846|120;A kis herceg|Antoine de Saint-Exupéry|mese|1943|96;Harry Potter és a bölcsek köve|J. K. Rowling|fantasy|1997|336;Harry Potter és a Titkok Kamrája|J. K. Rowling|fantasy|1998|320;A hobbit|J. R. R. Tolkien|fantasy|1937|310;A Gyűrűk Ura|J. R. R. Tolkien|fantasy|1954|1200;Tüskevár|Fekete István|regény|1957|380;Vuk|Fekete István|regény|1965|140;Az ember tragédiája|Madách Imre|dráma|1861|200;Bánk bán|Katona József|dráma|1820|150;Dűne|Frank Herbert|sci-fi|1965|680;Galaxis útikalauz stopposoknak|Douglas Adams|sci-fi|1979|240;Az ajtó|Szabó Magda|regény|1987|300;Az arany ember|Jókai Mór|regény|1872|540;A kőszívű ember fiai|Jókai Mór|regény|1869|620;Légy jó mindhalálig|Móricz Zsigmond|regény|1920|290;Árvácska|Móricz Zsigmond|regény|1941|180;Édes Anna|Kosztolányi Dezső|regény|1926|260;Pacsirta|Kosztolányi Dezső|regény|1924|190;Sorstalanság|Kertész Imre|regény|1975|330;Rómeó és Júlia|William Shakespeare|dráma|1597|140;Hamlet|William Shakespeare|dráma|1603|190;Alapítvány|Isaac Asimov|sci-fi|1951|270;Én, a robot|Isaac Asimov|sci-fi|1950|250;Solaris|Stanisław Lem|sci-fi|1961|230;Állatfarm|George Orwell|regény|1945|130;1984|George Orwell|regény|1949|350;János vitéz|Petőfi Sándor|elbeszélő költemény|1845|90;A helység kalapácsa|Petőfi Sándor|elbeszélő költemény|1844|70;Micimackó|A. A. Milne|mese|1926|180;Pinokkió kalandjai|Carlo Collodi|mese|1883|210;Alice Csodaországban|Lewis Carroll|mese|1865|160;Utas és holdvilág|Szerb Antal|regény|1937|280;A Pendragon legenda|Szerb Antal|regény|1934|270;Ábel a rengetegben|Tamási Áron|regény|1932|240;Szent Péter esernyője|Mikszáth Kálmán|regény|1895|230;A két koldusdiák|Mikszáth Kálmán|regény|1885|170`.split(";").map((x, i) => { const p = x.split("|"); return [i + 1, p[0], p[1], p[2], +p[3], +p[4]]; });
  const TEL = "Kalocsa,Kalocsa,Kalocsa,Foktő,Hajós,Solt,Dusnok,Bátya,Fajsz,Homokmégy,Uszód".split(","), OS = "9.A,9.B,10.A,10.B,11.A,11.B,12.A,12.C".split(",");
  const N = names(48);
  const diak = N.map(([n], i) => { const o = pick(OS), y = 2026 - 15 - (parseInt(o) - 9); return [i + 1, n, o, pick(TEL), between(`${y - 1}-09-01`, `${y}-08-31`)]; });
  const w = books.map(b => Math.pow(R(), 1.6) + .05); w[31] = w[27] = w[33] = 0;
  const wp = () => { let s = R() * w.reduce((a, b) => a + b); for (let i = 0; i < w.length; i++) if ((s -= w[i]) < 0) return i + 1; return 1; };
  const L = [];
  for (let i = 0; i < 190; i++) { const k = between("2025-09-08", "2026-05-29"), n = int(3, 45), v = day(k, n); L.push([0, int(1, 44), wp(), k, v > "2026-05-31" || R() < .04 ? null : v]); }
  L.sort((a, b) => a[3] < b[3] ? -1 : 1).forEach((r, i) => r[0] = i + 1);
  DB.konyvtar = { n: "konyvtar", c: "Iskolai könyvtár", d: "Egy középiskola könyvtárának adatai: a diákok, a könyvek és a 2025/2026-os tanév kölcsönzései (2026. május végéig).", t: {
    diak: { c: ["id int pk ai", "nev str 50", "osztaly str 5", "telepules str 40", "szuletett date"], r: diak, i: ["a diák azonosítója", "a diák neve", "az osztálya, például 10.B", "a lakóhelye", "a születési dátuma"] },
    konyv: { c: ["id int pk ai", "cim str 80", "szerzo str 50", "mufaj str 30", "ev int", "oldal int"], r: books, i: ["a könyv azonosítója", "a könyv címe", "a szerző neve", "a műfaja", "az első megjelenés éve", "az oldalak száma"] },
    kolcsonzes: { c: ["id int pk ai", "diakid int >diak.id", "konyvid int >konyv.id", "kivitel date", "visszahozta date?"], r: L, i: ["a kölcsönzés azonosítója", "melyik diák kölcsönzött", "melyik könyvet", "mikor vitte ki", "mikor hozta vissza (üres, ha még nála van)"] } } };
}
/* ---- 2. Mozi ---- */
seed(22);
{
  const F = `Csillagközi postás|sci-fi|128|12|1;A sárkány gyomra|fantasy|141|12|1;Nagyi titkos élete|vígjáték|96|0|0;Éjféli vonat|thriller|113|16|0;Pingvinek a sivatagban|animáció|84|0|1;Az utolsó sakkjátszma|dráma|122|12|0;Zűrös osztálykirándulás|vígjáték|101|6|0;Mélytengeri csend|thriller|118|16|1;Robotok nyara|animáció|92|6|1;Szerelem wifi nélkül|vígjáték|99|12|0;A Balaton kincse|kaland|107|6|0;Kód: Vörös|akció|132|16|1;Vihar a hegyen|dráma|137|12|1;Hóember kerestetik|animáció|79|0|1;Kalandor nagyapám|kaland|116|6|0;Zárt ajtók|horror|94|18|1;A tükör túloldala|fantasy|150|12|1;Villámfutam|akció|109|12|1;Szomszédok háborúja|vígjáték|103|12|0;Elfelejtett bolygó|sci-fi|155|16|1`.split(";").map((x, i) => { const p = x.split("|"); return [i + 1, p[0], p[1], +p[2], +p[3], +p[4]]; });
  const T = [[1, "Latabár", 180], [2, "Karády", 120], [3, "Jávor", 90], [4, "Páger", 60], [5, "Dajka", 40]];
  const V = [];
  for (let d = 0; d < 14; d++) for (const t of T.slice(0, 4)) { let m = pick([600, 630, 840, 870, 900]); while (m < 1320) { const f = pick(F.slice(0, 18)); const we = [5, 6].includes((new Date(Date.parse("2026-03-02") + d * D0)).getUTCDay()) || (new Date(Date.parse("2026-03-02") + d * D0)).getUTCDay() === 0; const ar = (m < 960 ? 1800 : 2300) + (we ? 300 : 0); V.push([0, f[0], t[0], day("2026-03-02", d), tm(m), ar, Math.round(t[2] * Math.min(1, (R() * .7 + (we ? .35 : .05))))]); m += Math.ceil((f[3] + 30) / 30) * 30 + pick([0, 0, 30, 120]); } }
  V.forEach((r, i) => r[0] = i + 1);
  DB.mozi = { n: "mozi", c: "Mozi", d: "Egy ötletes nevű termekkel rendelkező mozi filmjei és vetítései 2026. március 2. és 15. között. A filmek kitaláltak.", t: {
    film: { c: ["id int pk ai", "cim str 60", "mufaj str 20", "perc int", "korhatar int", "szinkronos bool"], r: F, i: ["a film azonosítója", "a film címe", "a műfaja", "a hossza percben", "a korhatár (0, 6, 12, 16 vagy 18)", "igaz, ha magyar szinkronnal vetítik"] },
    terem: { c: ["id int pk ai", "nev str 20", "ferohely int"], r: T, i: ["a terem azonosítója", "a terem neve", "a székek száma"] },
    vetites: { c: ["id int pk ai", "filmid int >film.id", "teremid int >terem.id", "datum date", "kezdes time", "jegyar int", "nezo int"], r: V, i: ["a vetítés azonosítója", "melyik filmet vetítik", "melyik teremben", "a vetítés napja", "a kezdés időpontja", "egy jegy ára (Ft)", "a nézők száma"] } } };
}
/* ---- 3. Állatmenhely ---- */
seed(33);
{
  const G = [[1, "Fehér Ágnes", "2015-03-01", null], [2, "Katona Péter", "2017-06-15", 1], [3, "Sipos Réka", "2019-09-01", 1], [4, "Gulyás Márk", "2021-02-10", 2], [5, "Balázs Nóra", "2022-05-02", 2], [6, "Orsós Dávid", "2023-10-01", 3], [7, "Ács Lili", "2025-01-15", 5], [8, "Rácz Tamás", "2025-11-03", null]];
  const K = "Bodri,Morzsi,Maxi,Bella,Rex,Lola,Buksi,Fifi,Zsömi,Pajti,Hógolyó,Szimat,Csoki,Mázli,Tódor,Kormos,Szikra,Berci,Panka,Dió,Mogyi,Füge,Bogáncs,Ropi,Vacak,Fickó,Rozi,Süti,Bandi,Málna".split(","), C = "Cirmi,Kormi,Mirci,Tigris,Pamacs,Szultán,Micó,Bársony,Vilma,Nyafi,Öcsi,Pötyi,Lukrécia,Gombóc,Folti,Füles,Szotyi,Árnyék".split(","), E = "Répa,Tapsi,Tüsi,Hópihe".split(",");
  const A = [];
  [...K.map(n => [n, "kutya"]), ...C.map(n => [n, "macska"]), ...E.map(n => [n, "nyúl"])].forEach(([n, f]) => { const er = between("2024-01-05", "2026-04-30"); const kg = f === "kutya" ? int(40, 380) / 10 : f === "macska" ? int(18, 65) / 10 : int(12, 34) / 10; A.push([0, n, f, pick(["hím", "nőstény"]), between(day(er, -3400), day(er, -60)), er, kg, R() < .72 ? 1 : 0, R() < .13 ? null : int(1, 7)]); });
  A.sort((a, b) => a[5] < b[5] ? -1 : 1).forEach((r, i) => r[0] = i + 1);
  const g = names(30), O = []; let last = 0;
  A.forEach(a => { if (R() < .56) { const d = day(a[5], int(6, 260)); if (d <= "2026-05-15") O.push([0, a[0], pick(g)[0], d, R() < .3 ? null : int(2, 30) * 1000]); } });
  O.sort((a, b) => a[3] < b[3] ? -1 : 1).forEach((r, i) => r[0] = i + 1);
  DB.menhely = { n: "menhely", c: "Állatmenhely", d: "Egy menhely lakói, a gondozók (mindenkinek lehet mentora egy másik gondozó) és az örökbefogadások 2024 eleje óta.", t: {
    gondozo: { c: ["id int pk ai", "nev str 50", "kezdes date", "mentorid int? >gondozo.id"], r: G, i: ["a gondozó azonosítója", "a neve", "mióta dolgozik itt", "a mentorának az azonosítója (üres, ha nincs mentora)"] },
    allat: { c: ["id int pk ai", "nev str 30", "faj str 20", "nem str 10", "szuletett date", "erkezett date", "tomeg dec", "oltott bool", "gondozoid int? >gondozo.id"], r: A, i: ["az állat azonosítója", "a neve", "kutya, macska vagy nyúl", "hím vagy nőstény", "a (becsült) születési dátuma", "mikor került a menhelyre", "a tömege kilogrammban", "igaz, ha megkapta az oltásait", "a gondozója (üres, ha még nincs)"] },
    orokbefogadas: { c: ["id int pk ai", "allatid int >allat.id", "gazda str 50", "datum date", "adomany int?"], r: O, i: ["az örökbefogadás azonosítója", "melyik állatot fogadták örökbe", "az új gazda neve", "az örökbefogadás napja", "az adomány összege (üres, ha nem adott)"] } } };
}
/* ---- 4. Focibajnokság ---- */
seed(44);
{
  const T = [["Kalocsai Paprikások", "Kalocsa", 1998], ["Bajai Halászok", "Baja", 2003], ["Solti Sólymok", "Solt", 2010], ["Pécsi Mecsekaljások", "Pécs", 1995], ["Szegedi Tiszagyöngye", "Szeged", 1992], ["Paksi Atomok", "Paks", 2001], ["Szekszárdi Szarvasok", "Szekszárd", 2007], ["Szegedi Szélvész", "Szeged", 2014]].map((x, i) => [i + 1, ...x]);
  const N = names(64), J = N.map(([n], i) => { const k = i % 8; return [i + 1, n, k === 0 ? "kapus" : k < 3 ? "védő" : k < 6 ? "középpályás" : "csatár", between("2008-01-01", "2011-12-31"), Math.floor(i / 8) + 1]; });
  const M = [], ids = T.map(t => t[0]); let rr = [...ids], pairs = [];
  for (let f = 0; f < 7; f++) { const L = []; for (let i = 0; i < 4; i++) L.push(f % 2 ? [rr[i], rr[7 - i]] : [rr[7 - i], rr[i]]); pairs.push(L); rr = [rr[0], rr[7], ...rr.slice(1, 7)]; }
  const all = pairs.concat(pairs.map(L => L.map(([a, b]) => [b, a]))), str = [0, .9, .6, .2, .5, 1, .4, .3, .7];
  const g = s => { let n = 0; for (let i = 0; i < 7; i++) if (R() < .1 + s * .28) n++; return n; };
  all.forEach((L, f) => L.forEach(([a, b], i) => { const pl = f < 12; M.push([0, f + 1, day("2025-09-06", f < 7 ? f * 14 : f * 14 + 84), tm(600 + i * 120), a, b, pl ? g(str[a] + .15) : null, pl ? g(str[b]) : null]); }));
  M.forEach((r, i) => r[0] = i + 1);
  DB.bajnoksag = { n: "bajnoksag", c: "Focibajnokság", d: "Nyolc diákcsapat bajnoksága: minden csapat kétszer játszik mindenkivel. Az utolsó két forduló még hátravan, ezért ott üres az eredmény.", t: {
    csapat: { c: ["id int pk ai", "nev str 40", "varos str 30", "alapitva int"], r: T, i: ["a csapat azonosítója", "a csapat neve", "a csapat városa", "az alapítás éve"] },
    jatekos: { c: ["id int pk ai", "nev str 50", "poszt str 20", "szuletett date", "csapatid int >csapat.id"], r: J, i: ["a játékos azonosítója", "a neve", "kapus, védő, középpályás vagy csatár", "a születési dátuma", "melyik csapatban játszik"] },
    merkozes: { c: ["id int pk ai", "fordulo int", "datum date", "kezdes time", "hazaiid int >csapat.id", "vendegid int >csapat.id", "hazaigol int?", "vendeggol int?"], r: M, i: ["a mérkőzés azonosítója", "hányadik forduló", "a mérkőzés napja", "a kezdés időpontja", "a hazai csapat azonosítója", "a vendégcsapat azonosítója", "a hazai csapat góljai (üres, ha még nem játszották le)", "a vendégcsapat góljai (üres, ha még nem játszották le)"] } } };
}
/* ---- 5. Webáruház ---- */
seed(55);
{
  const P = `Spirálfüzet A4|füzet|690|140;Spirálfüzet A5|füzet|490|210;Kockás füzet|füzet|290|320;Golyóstoll, kék|írószer|180|500;Golyóstoll, piros|írószer|180|45;Zselés toll|írószer|420|130;Grafitceruza HB|írószer|150|400;Szövegkiemelő szett|írószer|1490|60;Radír|írószer|210|0;Körző|geometria|1890|25;Vonalzó 30 cm|geometria|390|85;Szögmérő|geometria|350|70;Számológép|elektronika|5490|18;Pendrive 64 GB|elektronika|3290|40;Fülhallgató|elektronika|6990|12;Egér|elektronika|4590|0;Hátizsák|táska|14990|9;Tolltartó|táska|2990|33;Tornazsák|táska|2490|27;Vízfesték|művészet|1990|22;Ecsetkészlet|művészet|2290|16;Rajzlap A3|művészet|890|75;Iskolai naptár|egyéb|1290|50;Matricacsomag|egyéb|590|0`.split(";").map((x, i) => { const p = x.split("|"); return [i + 1, p[0], p[1], +p[2], +p[3]]; });
  const V = names(36).map(([n], i) => { const m = n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(" "); return [i + 1, n, R() < .15 ? null : `${m[1]}.${m[0]}@${pick(["posta", "iskola", "levelezo"])}.example`, pick("Kalocsa,Baja,Paks,Szeged,Pécs,Kecskemét,Solt,Budapest,Budapest".split(","))]; });
  const O = [], I = [];
  for (let i = 0; i < 120; i++) O.push([0, int(1, 32), between("2026-01-05", "2026-05-20"), tm(int(420, 1380)), 0]);
  O.sort((a, b) => a[2] + a[3] < b[2] + b[3] ? -1 : 1).forEach((r, i) => { r[0] = i + 1; r[4] = R() < .12 || r[2] > "2026-05-16" ? null : day(r[2], pick([0, 0, 0, 1, 2, 3, 5, 8])); const S = new Set(), n = pick([1, 1, 2, 2, 3, 4, 5]); while (S.size < n) S.add(int(1, 23)); [...S].sort((a, b) => a - b).forEach(t => I.push([r[0], t, P[t - 1][3] > 4000 ? 1 : pick([1, 1, 2, 3, 5, 10])])); });
  DB.webshop = { n: "webshop", c: "Sulibolt webáruház", d: "Iskolaszereket árusító webáruház: vevők, termékek, rendelések és a rendelések tételei 2026. januártól májusig.", t: {
    vevo: { c: ["id int pk ai", "nev str 50", "email str 80?", "varos str 30"], r: V, i: ["a vevő azonosítója", "a neve", "az e-mail-címe (üres, ha nem adta meg)", "a lakóhelye"] },
    termek: { c: ["id int pk ai", "nev str 50", "kategoria str 20", "ar int", "keszlet int"], r: P, i: ["a termék azonosítója", "a neve", "a kategóriája", "az egységára (Ft)", "hány darab van raktáron"] },
    rendeles: { c: ["id int pk ai", "vevoid int >vevo.id", "datum date", "ido time", "fizetve date?"], r: O, i: ["a rendelés azonosítója", "ki rendelt", "a rendelés napja", "a rendelés időpontja", "a fizetés napja (üres, ha még nem fizetett)"] },
    tetel: { c: ["rendelesid int pk >rendeles.id", "termekid int pk >termek.id", "db int"], r: I, i: ["melyik rendeléshez tartozik", "melyik termékből", "hány darabot rendeltek"] } } };
}
/* ---- 6. Futófesztivál (érettségi) ---- */
seed(66);
{
  const T = [[1, "Családi futam", 2.5, 1500], [2, "Ötös", 5, 3500], [3, "Tízes", 10, 5000], [4, "Félmaraton", 21.1, 8500]];
  const EG = ["Kalocsai FK", "Duna-parti Futók", "Bácska AC", "Napkelte SE", "Hajrá Paks"];
  const F = names(90).map(([n, f], i) => [i + 1, n, f ? "nő" : "férfi", int(1955, 2014), R() < .38 ? null : pick(EG)]), E = [];
  F.forEach(f => { const a = 2026 - f[3], L = a < 14 ? [1] : a > 60 ? pick([[1], [2]]) : pick([[2], [3], [4], [3], [2], [1, 3], [1, 2]]); L.forEach(t => { const start = { 1: 540, 2: 600, 3: 660, 4: 480 }[t] + pick([0, 0, 0, 5]), pace = 4.3 + R() * 3 + (t === 4 ? .5 : 0), min = T[t - 1][2] * pace, s = Math.round(start * 60 + min * 60); E.push([0, f[0], t, tm(start), R() < .07 ? null : `${p2(Math.floor(s / 3600))}:${p2(Math.floor(s / 60) % 60)}:${p2(s % 60)}`]); }); });
  E.forEach((r, i) => r[0] = i + 1);
  DB.futas = { n: "futas", c: "Futófesztivál", d: "Egy 2026-os városi futófesztivál nevezései és eredményei.", ex: 1, t: {
    futo: { c: ["id int pk ai", "nev str 50", "nem str 5", "szulev int", "egyesulet str 40?"], r: F, i: ["a futó azonosítója (rajtszáma)", "a neve", "nő vagy férfi", "a születési éve", "az egyesülete (üres, ha nincs)"] },
    tav: { c: ["id int pk ai", "nev str 30", "km dec", "dij int"], r: T, i: ["a táv azonosítója", "a táv neve", "a hossza kilométerben", "a nevezési díj (Ft)"] },
    eredmeny: { c: ["id int pk ai", "futoid int >futo.id", "tavid int >tav.id", "rajt time", "cel time?"], r: E, i: ["az azonosító", "ki futott", "melyik távon", "a rajt időpontja", "a célba érés időpontja (üres, ha feladta)"] } } };
}
/* ---- 7. Pizzéria (érettségi) ---- */
seed(77);
{
  const P = `Margherita|2190|1;Szalámis|2590|0;Sonkás-gombás|2690|0;Hawaii|2790|0;Négysajtos|2890|1;Vegetáriánus|2690|1;Csípős kolbászos|2890|0;Tonhalas|3190|0;Magyaros|2990|0;Zöldséges light|2490|1;Csokis desszertpizza|2290|1;Séf kedvence|3690|0`.split(";").map((x, i) => { const p = x.split("|"); return [i + 1, p[0], +p[1], +p[2]]; });
  const FU = [[1, "Bíró Kornél", "robogó"], [2, "Szalai Petra", "autó"], [3, "Magyar Zalán", "kerékpár"], [4, "Fodor Dominik", "autó"], [5, "Őri Csenge", "robogó"], [6, "Lukács Ákos", "kerékpár"]];
  const U = "Petőfi utca,Kossuth Lajos utca,Paprika köz,Duna sor,Rákóczi út,Malom utca,Szent István út,Akácfa utca,Vásár tér,Iskola utca".split(","), O = [];
  for (let d = 0; d < 21; d++) { const n = [5, 6].includes(new Date(Date.parse("2026-04-06") + d * D0).getUTCDay()) ? int(12, 16) : int(5, 9); const L = Array.from({ length: n }, () => int(660, 1300)).sort((a, b) => a - b); L.forEach(m => O.push([O.length + 1, int(1, 11), int(1, 5), `${pick(U)} ${int(1, 60)}.`, day("2026-04-06", d), tm(m), R() < .05 ? null : tm(m + int(18, 75)), pick([1, 1, 1, 2, 2, 3, 4])])); }
  DB.pizzeria = { n: "pizzeria", c: "Pizzéria", d: "Egy pizzéria házhoz szállításai 2026. április 6. és 26. között.", ex: 1, t: {
    pizza: { c: ["id int pk ai", "nev str 40", "ar int", "vega bool"], r: P, i: ["a pizza azonosítója", "a neve", "az ára (Ft)", "igaz, ha húsmentes"] },
    futar: { c: ["id int pk ai", "nev str 50", "jarmu str 20"], r: FU, i: ["a futár azonosítója", "a neve", "mivel szállít"] },
    rendeles: { c: ["id int pk ai", "pizzaid int >pizza.id", "futarid int >futar.id", "cim str 60", "datum date", "felvetel time", "atadas time?", "db int"], r: O, i: ["a rendelés azonosítója", "melyik pizzát kérték", "melyik futár vitte", "a szállítási cím", "a rendelés napja", "a rendelés felvétele", "az átadás időpontja (üres, ha nem sikerült átadni)", "hány darabot kértek"] } } };
}
/* ---- 8. Nyári táborok (érettségi) ---- */
seed(88);
{
  const T = `Kódfejtők|informatika|Kalocsa|2026-06-22|2026-06-27|48000|16;Vitorlás hét|sport|Balatonfüred|2026-07-06|2026-07-12|92000|20;Csillagvizsgáló|természettudomány|Zselic|2026-07-13|2026-07-17|64000|15;Színjátszó|művészet|Pécs|2026-06-29|2026-07-04|55000|24;Robotépítő|informatika|Szeged|2026-07-20|2026-07-25|69000|14;Lovas|sport|Solt|2026-07-06|2026-07-11|78000|12;Erdei túlélő|természettudomány|Mecsek|2026-08-03|2026-08-09|59000|22;Fotós|művészet|Kalocsa|2026-08-10|2026-08-14|45000|12;Kajakos|sport|Baja|2026-08-03|2026-08-08|62000|18;Játékfejlesztő|informatika|Budapest|2026-08-17|2026-08-22|85000|16;Régészeti|természettudomány|Fajsz|2026-08-17|2026-08-21|39000|10`.split(";").map((x, i) => { const p = x.split("|"); return [i + 1, p[0], p[1], p[2], p[3], p[4], +p[5], +p[6]]; });
  const N = names(85).map(([n], i) => [i + 1, n, between("2008-01-01", "2014-12-31"), pick("Kalocsa,Kalocsa,Baja,Solt,Pécs,Szeged,Paks,Budapest".split(","))]), J = [];
  const cnt = {}; N.forEach(d => { if (R() < .1) return; const S = new Set(), n = pick([1, 1, 1, 2, 2, 3]); while (S.size < n) { const t = int(1, 10); S.add(t); } S.forEach(t => { if ((cnt[t] = (cnt[t] || 0) + 1) <= T[t - 1][7]) J.push([d[0], t, between("2026-03-01", "2026-05-31"), R() < .6 ? T[t - 1][6] : R() < .7 ? 20000 : null]); }); });
  DB.tabor = { n: "tabor", c: "Nyári táborok", d: "Nyári táborok 2026-ban és a diákok jelentkezései. Egy diák több táborba is jelentkezhet.", ex: 1, t: {
    tabor: { c: ["id int pk ai", "nev str 40", "tema str 30", "helyszin str 30", "kezdet date", "veg date", "ar int", "ferohely int"], r: T, i: ["a tábor azonosítója", "a neve", "a témája", "hol tartják", "az első napja", "az utolsó napja", "a részvételi díj (Ft)", "legfeljebb hányan vehetnek részt"] },
    diak: { c: ["id int pk ai", "nev str 50", "szuletett date", "telepules str 30"], r: N, i: ["a diák azonosítója", "a neve", "a születési dátuma", "a lakóhelye"] },
    jelentkezes: { c: ["diakid int pk >diak.id", "taborid int pk >tabor.id", "datum date", "befizetve int?"], r: J, i: ["melyik diák jelentkezett", "melyik táborba", "a jelentkezés napja", "az eddig befizetett összeg (üres, ha még semmit)"] } } };
}
/* ---- 9. Szálloda (érettségi) ---- */
seed(99);
{
  const S = []; for (let e = 1; e <= 4; e++) for (let i = 1; i <= 6; i++) { const f = i < 3 ? 2 : i < 5 ? 3 : i === 5 ? 1 : 4, t = e === 4 ? "lakosztály" : i === 5 ? "standard" : pick(["standard", "superior"]); S.push([S.length + 1, e * 100 + i, e, f, t, (t === "standard" ? 18000 : t === "superior" ? 26000 : 42000) + f * 3500]); }
  const O = "Magyarország,Magyarország,Magyarország,Ausztria,Németország,Szlovákia,Csehország,Lengyelország".split(","), KF = { Ausztria: ["Lukas Gruber", "Anna Steiner", "Paul Wagner", "Eva Huber", "Max Moser", "Lena Bauer"], Németország: ["Jonas Becker", "Mia Fischer", "Felix Krause", "Laura Neumann", "Tim Schulz"], Szlovákia: ["Marek Novák", "Jana Kováčová", "Peter Hudák", "Lucia Baláž"], Csehország: ["Tomáš Dvořák", "Eva Černá", "Jan Svoboda", "Petra Malá"], Lengyelország: ["Adam Nowak", "Zofia Wójcik", "Piotr Mazur"] };
  const HU = names(40).map(x => x[0]), V = []; let h = 0;
  for (let i = 0; i < 60; i++) { let o = pick(O), n = o === "Magyarország" ? HU[h++] : KF[o].pop(); if (!n) { o = "Magyarország"; n = HU[h++]; } if (n) V.push([V.length + 1, n, o]); }
  const F = []; S.slice(0, 23).forEach(s => { let d = day("2026-03-01", int(0, 6)); while (d < "2026-06-20") { const n = pick([1, 2, 2, 3, 3, 4, 5, 7]); F.push([0, int(1, V.length - 2), s[0], d, day(d, n), int(1, s[3]), R() < .65 ? 1 : 0]); d = day(d, n + int(0, 16)); } });
  F.sort((a, b) => a[3] < b[3] ? -1 : 1).forEach((r, i) => r[0] = i + 1);
  DB.szalloda = { n: "szalloda", c: "Szálloda", d: "Egy négyemeletes szálloda szobái, vendégei és foglalásai 2026 tavaszán.", ex: 1, t: {
    szoba: { c: ["id int pk ai", "szam int", "emelet int", "ferohely int", "tipus str 20", "ar int"], r: S, i: ["a szoba azonosítója", "a szobaszám", "az emelet", "hányan aludhatnak benne", "standard, superior vagy lakosztály", "egy éjszaka ára (Ft)"] },
    vendeg: { c: ["id int pk ai", "nev str 50", "orszag str 30"], r: V, i: ["a vendég azonosítója", "a neve", "melyik országból érkezett"] },
    foglalas: { c: ["id int pk ai", "vendegid int >vendeg.id", "szobaid int >szoba.id", "erkezes date", "tavozas date", "fo int", "reggeli bool"], r: F, i: ["a foglalás azonosítója", "ki foglalt", "melyik szobát", "az érkezés napja", "a távozás napja", "hány fő érkezik", "igaz, ha reggelit is kértek"] } } };
}
/* ---- 10. Autókölcsönző (érettségi) ---- */
seed(110);
{
  const M = `Suzuki|Swift|benzin;Suzuki|Vitara|hibrid;Opel|Astra|benzin;Opel|Corsa|benzin;Toyota|Corolla|hibrid;Toyota|Yaris|hibrid;Skoda|Octavia|dízel;Skoda|Fabia|benzin;Ford|Focus|dízel;Renault|Zoe|elektromos;Nissan|Leaf|elektromos;Dacia|Duster|dízel;Kia|Ceed|benzin;Volkswagen|Transporter|dízel`.split(";").map(x => x.split("|")), A = [], S = new Set();
  M.forEach(m => { for (let i = 0, n = int(1, 3); i < n; i++) { let r; do r = "AA" + pick([..."ABCDEFGH"]) + pick([..."ABCDEFGHJK"]) + "-" + int(100, 999); while (S.has(r)); S.add(r); const ev = int(2017, 2025); A.push([r, m[0], m[1], ev, m[2], 9000 + (ev - 2017) * 700 + (m[2] === "elektromos" ? 4000 : m[2] === "hibrid" ? 2500 : 0) + (m[1] === "Transporter" ? 8000 : 0)]); } });
  const U = names(45).map(([n], i) => [i + 1, n, between("1990-01-01", "2025-06-30"), pick("Kalocsa,Baja,Pécs,Szeged,Budapest,Kecskemét".split(","))]), B = [];
  A.forEach((a, k) => { if (k === A.length - 1) return; let d = day("2026-01-02", int(0, 12)); while (d < "2026-05-20") { const n = pick([1, 1, 2, 3, 3, 5, 7, 10]), v = day(d, n), op = v > "2026-05-18"; B.push([0, a[0], int(1, 41), d, op ? null : v, op ? null : int(30, 260) * (n + 1)]); d = day(v, int(1, 14)); if (op) break; } });
  B.sort((a, b) => a[3] < b[3] ? -1 : 1).forEach((r, i) => r[0] = i + 1);
  DB.autoberlo = { n: "autoberlo", c: "Autókölcsönző", d: "Egy autókölcsönző autói, ügyfelei és 2026-os bérlései. A még vissza nem hozott autóknál a bérlés vége és a megtett út üres.", ex: 1, t: {
    auto: { c: ["rendszam str 10 pk", "marka str 20", "tipus str 20", "gyartva int", "uzemanyag str 20", "napidij int"], r: A, i: ["az autó rendszáma", "a gyártója", "a típusa", "a gyártás éve", "benzin, dízel, hibrid vagy elektromos", "a napi bérleti díj (Ft)"] },
    ugyfel: { c: ["id int pk ai", "nev str 50", "jogositvany date", "varos str 30"], r: U, i: ["az ügyfél azonosítója", "a neve", "mikor szerezte a jogosítványát", "a lakóhelye"] },
    berles: { c: ["id int pk ai", "rendszam str 10 >auto.rendszam", "ugyfelid int >ugyfel.id", "kezdete date", "vege date?", "km int?"], r: B, i: ["a bérlés azonosítója", "melyik autót", "ki bérelte", "a bérlés első napja", "a visszahozás napja (üres, ha még nála van)", "a megtett út kilométerben"] } } };
}
/* ---- Időjárási napló (érettségi, egy táblával) ---- */
seed(1212);
{
  const H = [["Kalocsa", 0], ["Szeged", .6], ["Pécs", .9], ["Kékestető", -5.5]], L = [], r1 = x => Math.round(x * 10) / 10;
  for (let d = 0; d < 90; d++) {
    const b = -2 + d * .13 + Math.sin(d / 5) * 3.5, wet = R() < .38;
    H.forEach(([n, k]) => { const mn = r1(b + k - 2 - R() * 4), mx = r1(mn + 2.5 + R() * (wet ? 5 : 11)), cs = wet && R() < .85 ? r1(.2 + R() * R() * 16) : 0, j = cs ? (mx < 3 ? "havazás" : R() < .8 ? "eső" : "zivatar") : R() < .12 ? "köd" : null; L.push([L.length + 1, day("2026-01-01", d), n, mn, mx, cs, j]); });
  }
  DB.meteo = { n: "meteo", c: "Időjárási napló", d: "Négy település napi időjárási adatai 2026 első három hónapjából. Az adatok kitaláltak.", ex: 1, t: {
    naplo: { c: ["id int pk ai", "datum date", "telepules str 30", "minimum dec", "maximum dec", "csapadek dec", "jelenseg str 20?"], r: L, i: ["a bejegyzés azonosítója", "a mérés napja", "a település neve", "a napi legalacsonyabb hőmérséklet (°C)", "a napi legmagasabb hőmérséklet (°C)", "a lehullott csapadék (mm)", "a nap jellemző jelensége, például köd (üres, ha nem volt)"] } } };
}
/* ---- 11. Rejtély (Adatnyomozó) ---- */
seed(121);
{
  const N = names(60), OS = "9.A,9.B,10.A,10.B,11.A,11.B,12.A,12.B".split(",");
  const H = ["barna", "barna", "szőke", "fekete", "vörös"], C = ["zöld", "kék", "piros", "fekete", "szürke"];
  const T = N.map(([n, f], i) => [i + 1, n, f ? "lány" : "fiú", pick(OS), int(152, 194), pick(H), pick(C), R() < .2 ? null : int(1, 80)]);
  const tettes = 37; T[36] = [37, "Török Kornél", "fiú", "11.B", 178, "vörös", "zöld", 58];
  for (const t of T) { if (t[0] !== 37 && t[5] === "vörös" && t[3].startsWith("11") && t[4] > 170) t[4] = 165; if (t[0] !== 37 && t[7] === 58) t[7] = 59; }
  const RM = [[1, "Aula", 0], [2, "Tornaterem", 0], [3, "Könyvtár", 1], [4, "Informatikaterem", 2], [5, "Kémialabor", 2], [6, "Kupaszoba", 1], [7, "Büfé", 0], [8, "Fizika szertár", 2]];
  const SZ = [[1, "Robotika", "hétfő"], [2, "Sakk", "kedd"], [3, "Énekkar", "szerda"], [4, "Röplabda", "csütörtök"], [5, "Kémia", "szerda"], [6, "Fotó", "péntek"]], TG = [];
  T.forEach(t => { const S = new Set(); for (let i = 0, n = pick([0, 1, 1, 2]); i < n; i++) S.add(int(1, 6)); if (t[0] === 37) { S.clear(); S.add(2); S.add(5); } S.forEach(s => TG.push([t[0], s])); });
  const B = [];
  for (let d = 0; d < 5; d++) for (let i = 0; i < 85; i++) B.push([0, int(1, 60), pick([1, 2, 3, 4, 5, 7, 7, 1, 8]), day("2026-05-11", d), tm(int(450, 960))]);
  const kup = [[12, 13, 482], [25, 13, 515], [8, 13, 640], [44, 14, 505], [19, 14, 822], [37, 14, 937], [51, 14, 921], [3, 14, 929], [16, 14, 944], [29, 15, 470]];
  /* a kupa csütörtökön (14.) 15:30 és 15:45 között tűnt el: ekkor 929 = 15:29 (nem), 937 = 15:37, 944 = 15:44 (Fekete/más, de 160 cm alatt) */
  T[15][4] = 158; T[15][5] = "barna"; T[50][4] = 183;
  kup.forEach(k => B.push([0, k[0], 6, `2026-05-${k[1]}`, tm(k[2])]));
  B.push([0, 37, 5, "2026-05-14", tm(951)]);
  B.sort((a, b) => a[3] + a[4] < b[3] + b[4] ? -1 : 1).forEach((r, i) => r[0] = i + 1);
  DB.rejtely = { n: "rejtely", c: "A kupa rejtélye", d: "Az Adatnyomozó játék adatbázisa: a tanulók, a termek, a szakkörök és a kártyás beléptetőrendszer naplója 2026. május 11. és 15. között.", game: 1, t: {
    tanulo: { c: ["id int pk ai", "nev str 50", "nem str 5", "osztaly str 5", "magassag int", "haj str 10", "taska str 10", "szekreny int?"], r: T, i: ["a tanuló azonosítója", "a neve", "fiú vagy lány", "az osztálya", "a magassága centiméterben", "a hajszíne", "a táskája színe", "a szekrénye száma (üres, ha nincs)"] },
    terem: { c: ["id int pk ai", "nev str 30", "emelet int"], r: RM, i: ["a terem azonosítója", "a neve", "melyik emeleten van (0: földszint)"] },
    belepes: { c: ["id int pk ai", "tanuloid int >tanulo.id", "teremid int >terem.id", "datum date", "ido time"], r: B, i: ["a belépés azonosítója", "ki lépett be", "melyik terembe", "melyik napon", "hány órakor"] },
    szakkor: { c: ["id int pk ai", "nev str 30", "nap str 10"], r: SZ, i: ["a szakkör azonosítója", "a neve", "melyik napon van"] },
    tag: { c: ["tanuloid int pk >tanulo.id", "szakkorid int pk >szakkor.id"], r: TG, i: ["melyik tanuló", "melyik szakkör tagja"] } } };
}

/* ---- 12. Mini cukrászda: kis táblák a fejben megoldható feladatokhoz ---- */
DB.mini = { n: "mini", c: "Mini cukrászda", d: "Néhány soros táblák a papíron, fejben megoldható feladatokhoz.", game: 1, t: {
  suti: { c: ["id int pk ai", "nev str 30", "ar int", "tomeg int?", "dios bool", "ota date"], r: [[1, "Krémes", 850, 120, 0, "2024-03-01"], [2, "Isler", 690, 80, 0, "2025-01-15"], [3, "Diós kocka", 790, 95, 1, "2023-11-20"], [4, "Kókuszgolyó", 390, null, 0, "2025-06-10"], [5, "Diós kifli", 450, 60, 1, "2024-09-05"], [6, "Dobostorta", 990, 130, 0, "2023-05-12"]], i: ["a sütemény azonosítója", "a neve", "az ára (Ft)", "a tömege (g), üres, ha nem mérték meg", "van-e benne dió", "mióta kapható"] },
  eladas: { c: ["id int pk ai", "sutiid int >suti.id", "nap str 10", "db int"], r: [[1, 1, "hétfő", 5], [2, 3, "hétfő", 2], [3, 5, "kedd", 8], [4, 1, "kedd", 3], [5, 6, "szerda", 4], [6, 3, "szerda", 6], [7, 1, "szerda", 2]], i: ["az eladás azonosítója", "melyik süteményből", "melyik napon", "hány darabot"] } } };

/* ---- kiírás ---- */
let out = "/* GENERÁLT FÁJL – a tools/db.mjs készíti, ne ezt szerkeszd. A gyakorló adatbázisok (c: mezők, r: rekordok, i: a mezők jelentése). */\nvar DBS = {\n";
out += Object.keys(DB).map(k => { const { t, ...m } = DB[k]; return JSON.stringify(k) + ":" + JSON.stringify(m).slice(0, -1) + ',"t":{\n' + Object.keys(t).map(n => ` ${JSON.stringify(n)}:{"c":${JSON.stringify(t[n].c)},"i":${JSON.stringify(t[n].i)},"r":[${t[n].r.map(r => JSON.stringify(r)).join(",")}]}`).join(",\n") + "}}"; }).join(",\n");
out += "\n};\nif (typeof module !== \"undefined\") module.exports = DBS;\n";
writeFileSync("js/data/db.js", out);
for (const k of Object.keys(DB)) {
  if (k === "mini") continue;
  const db = SQL.make(DB[k]);
  writeFileSync(`adatok/${k}.sql`, `-- ${DB[k].c}: ${DB[k].d}\n-- Importálás: phpMyAdmin > Importálás > fájl kiválasztása > Indítás. A szkript az adatbázist is létrehozza.\n\n` + SQL.dump(db, true));
  rmSync(`adatok/${k}`, { recursive: true, force: true }); mkdirSync(`adatok/${k}`, { recursive: true });
  for (const n of Object.keys(DB[k].t)) { const T = DB[k].t[n], bo = T.c.map(c => / bool/.test(c)), dc = T.c.map(c => / dec/.test(c)); writeFileSync(`adatok/${k}/${n}.txt`, T.c.map(c => c.split(" ")[0]).join("\t") + "\r\n" + T.r.map(r => r.map((v, i) => v === null ? "" : bo[i] ? (v ? -1 : 0) : dc[i] ? String(v).replace(".", ",") : v).join("\t")).join("\r\n") + "\r\n"); }
  console.log(k, Object.keys(DB[k].t).map(n => n + ":" + DB[k].t[n].r.length).join(" "));
}
