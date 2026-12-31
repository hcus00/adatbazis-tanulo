# Számított értékek
## Kifejezések a SELECT részben
```sql webshop
SELECT nev, ar, ar * keszlet AS ertek
FROM termek;
```
| Művelet | Jele | Példa | Eredmény
| négy alapművelet | `+ - * /` | `7 / 2` | 3.5000
| egész osztás | `DIV` | `7 DIV 2` | 3
| maradék | `MOD` vagy `%` | `7 MOD 2` | 1
Az osztás eredménye két egész szám esetén is **tizedes tört**. Nullával osztva `NULL` az eredmény, nem hiba.
## Számfüggvények
| Függvény | Mit ad? | Példa
| `ROUND(x, n)` | kerekítés n tizedesre | `ROUND(3.146, 2)` → 3.15
| `FLOOR(x)` | lefelé kerekítés | `FLOOR(3.9)` → 3
| `CEIL(x)` | felfelé kerekítés | `CEIL(3.1)` → 4
| `ABS(x)` | abszolút érték | `ABS(-5)` → 5
| `RAND()` | véletlen szám 0 és 1 között |
```sql webshop
SELECT nev, ar, ROUND(ar / 1.27) AS netto
FROM termek
ORDER BY netto DESC;
```
@kulcs Kerekíteni csak a legvégén szabad: a részeredmények kerekítése összeadódó hibát okoz.
## Feltételes érték: IF és CASE
`IF(feltétel, ha igaz, ha hamis)`:
```sql webshop
SELECT nev, keszlet, IF(keszlet = 0, 'elfogyott', 'kapható') AS allapot
FROM termek;
```
Több eset közül választ a `CASE`. Az első igaz feltétel számít:
```sql mozi
SELECT cim, perc,
  CASE
    WHEN perc < 90 THEN 'rövid'
    WHEN perc <= 120 THEN 'átlagos'
    ELSE 'hosszú'
  END AS hossz
FROM film;
```
## Számított érték a feltételben
A `WHERE` nem ismeri az új oszlopnevet, a kifejezést kell megismételni:
```sql mozi
SELECT datum, kezdes, nezo, ferohely
FROM vetites INNER JOIN terem ON vetites.teremid = terem.id
WHERE nezo / ferohely > 0.9;
```
@hiba !mozi SELECT nezo / ferohely AS arany FROM vetites INNER JOIN terem ON vetites.teremid = terem.id WHERE arany > 0.9; || A `WHERE` a `SELECT` előtt fut le. || Ismételd meg a kifejezést, vagy használj `HAVING` záradékot (ezt csak a MariaDB és a MySQL engedi meg csoportosítás nélkül).
## Összefoglalás
- `/` tizedes törtet ad, `DIV` egészet, `MOD` maradékot.
- `ROUND`, `FLOOR`, `CEIL`.
- `IF` két eset, `CASE` több eset.
- `WHERE`: kifejezés, `ORDER BY`: lehet az új név.

%% beiros
Mennyi `135 DIV 60`?
+ 2
~ Hány egész óra van 135 percben?
= 2 egész óra, a maradék `135 MOD 60` = 15 perc.
%% teszt
Mennyi `5 / 2` értéke MariaDB-ben?
- 2
+ 2.5000
- 3
- hibát jelez
= Az osztás akkor is tizedes törtet ad, ha mindkét szám egész.
%% beiros
17 embert kell 5 fős csónakokba ültetni. Melyik függvénnyel kapod meg a csónakok számát: `____(17 / 5)`?
+ CEIL | CEILING
~ 3,4 csónak nincs, 3 kevés.
= Felfelé kell kerekíteni: 4 csónak.
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.suti
```sql mini
SELECT nev, IF(ar >= 800, 'drága', 'olcsó') AS szint
FROM suti
WHERE dios = 0;
```
%% teszt
Mit ad, ha `perc` = 90: `CASE WHEN perc < 90 THEN 'A' WHEN perc <= 120 THEN 'B' ELSE 'C' END`?
- A
+ B
- C
- A és B
= A 90 nem kisebb 90-nél, de legfeljebb 120.
%% teszt
Melyik ad helyes, egész forintra kerekített 27%-os áfát tartalmazó árat a `netto` mezőből?
- `ROUND(netto) * 1.27`
+ `ROUND(netto * 1.27)`
- `ROUND(netto * 27)`
- `netto * ROUND(1.27)`
= A kerekítés a legutolsó lépés.
%% sql mozi
Írd ki a filmek hosszát **óra:perc** alakban! Például 128 perc: `2:08`. A `cim` és az `ido` oszlop kell.
```sql
SELECT cim, CONCAT(perc DIV 60, ':', LPAD(perc MOD 60, 2, '0')) AS ido
FROM film;
```
nevek: ido
~ `LPAD(szám, 2, '0')`: két karakterre egészít ki, elölről nullával.
~ Órák: `perc DIV 60`, percek: `perc MOD 60`.
%% sql mozi
Mennyi volt a vetítések **bevétele**? Írd ki a film címét, a dátumot és a `bevetel` oszlopot a **2026. március 7-i** vetítésekhez, bevétel szerint csökkenően!
```sql
SELECT cim, datum, jegyar * nezo AS bevetel
FROM film INNER JOIN vetites ON film.id = vetites.filmid
WHERE datum = '2026-03-07'
ORDER BY bevetel DESC;
```
nevek: bevetel
~ Jegyár szorozva a nézők számával.
%% sql bajnoksag
Ki nyert? A **3. forduló** mérkőzéseihez írd ki a dátumot, a két gólszámot és a `gyoztes` oszlopot: `hazai`, `vendég` vagy `döntetlen`!
```sql
SELECT datum, hazaigol, vendeggol,
  CASE
    WHEN hazaigol > vendeggol THEN 'hazai'
    WHEN hazaigol < vendeggol THEN 'vendég'
    ELSE 'döntetlen'
  END AS gyoztes
FROM merkozes
WHERE fordulo = 3;
```
nevek: gyoztes
~ Három eset van: `CASE WHEN … THEN … WHEN … THEN … ELSE … END`.
%% sql futas
Kik futották a **Tízes** távot **50 percen belül**? A nevük és a `perc` oszlop jelenjen meg: a futás ideje percben, egy tizedesre kerekítve, a leggyorsabbal kezdve!
```sql
SELECT futo.nev, ROUND(TIME_TO_SEC(TIMEDIFF(cel, rajt)) / 60, 1) AS perc
FROM futo
  INNER JOIN eredmeny ON futo.id = eredmeny.futoid
  INNER JOIN tav ON eredmeny.tavid = tav.id
WHERE tav.nev = 'Tízes' AND TIME_TO_SEC(TIMEDIFF(cel, rajt)) < 50 * 60
ORDER BY perc;
```
nevek: perc
~ Időtartam másodpercben: `TIME_TO_SEC(TIMEDIFF(cel, rajt))`.
%% sql mozi fo
A mozi elemzi a kihasználtságot. Írd ki minden **este 8-kor vagy később** kezdődő vetítéshez a **film címét**, a **dátumot**, a `telitettseg` oszlopot (a nézők aránya a férőhelyhez, **egész százalékra** kerekítve) és a `minosites` oszlopot: **80%-tól** `kiváló`, **40%-tól** `megfelelő`, alatta `gyenge`! Telítettség szerint csökkenően, azon belül dátum, majd cím szerint!
```sql
SELECT cim, datum, ROUND(nezo / ferohely * 100) AS telitettseg,
  CASE
    WHEN nezo / ferohely >= 0.8 THEN 'kiváló'
    WHEN nezo / ferohely >= 0.4 THEN 'megfelelő'
    ELSE 'gyenge'
  END AS minosites
FROM film
  INNER JOIN vetites ON film.id = vetites.filmid
  INNER JOIN terem ON vetites.teremid = terem.id
WHERE kezdes >= '20:00'
ORDER BY telitettseg DESC, datum, cim;
```
nevek: telitettseg, minosites
~ Három tábla kell: a férőhely a teremhez tartozik.
~ A minősítést a kerekítetlen arányból számítsd!
