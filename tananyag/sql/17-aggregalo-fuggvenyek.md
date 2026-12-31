# Aggregáló függvények
## Összesítés az egész táblára
```sql konyvtar
SELECT COUNT(*) AS darab, AVG(oldal) AS atlag, MAX(oldal) AS leghosszabb
FROM konyv;
```
| Függvény | Mit számol?
| `COUNT(*)` | a sorok száma
| `COUNT(mezo)` | ahány sorban **nem** `NULL` a mező
| `COUNT(DISTINCT mezo)` | hány különböző érték van
| `SUM`, `AVG` | összeg, átlag
| `MIN`, `MAX` | legkisebb, legnagyobb (szövegre és dátumra is)
A függvény neve és a nyitó zárójel közé ne tegyél szóközt: `COUNT (*)` a MariaDB-ben hibát okoz.
@hiba !konyvtar SELECT cim, MAX(oldal) FROM konyv WHERE oldal = MAX(oldal); || Aggregáló függvény nem állhat a `WHERE` részben: ott még egyenként vizsgáljuk a sorokat. || Rendezés és `LIMIT 1`, vagy segédlekérdezés: `WHERE oldal = (SELECT MAX(oldal) FROM konyv)`.
Alattomos hiba: a `SELECT cim, MAX(oldal) FROM konyv;` **lefut**, de a cím nem a leghosszabb könyvé, hanem egy tetszőleges sorból való.
## GROUP BY: csoportonként
```sql konyvtar
SELECT mufaj, COUNT(*) AS darab
FROM konyv
GROUP BY mufaj
ORDER BY darab DESC;
```
@kulcs Csoportosításnál a `SELECT` részben csak a `GROUP BY` mezői és aggregáló függvények állhatnak.
Más adatbázis-kezelő hibát jelez, ha ezt megszeged. A MariaDB alapbeállítással nem szól, csak rossz adatot ad.
Azonos nevű emberek ne olvadjanak össze: az **azonosító** szerint is csoportosíts!
```sql konyvtar
SELECT nev, COUNT(*) AS db
FROM diak INNER JOIN kolcsonzes ON diak.id = kolcsonzes.diakid
GROUP BY diak.id, nev
ORDER BY db DESC, nev
LIMIT 5;
```
## HAVING: feltétel a csoportokra
| | `WHERE` | `HAVING`
| mire vonatkozik? | sorokra | csoportokra
| mikor fut? | csoportosítás előtt | csoportosítás után
| lehet benne `COUNT`, `SUM`…? | nem | igen
Műfajok, amelyekből legalább 3 darab **1900 utáni** könyv van:
```sql konyvtar
SELECT mufaj, COUNT(*) AS darab
FROM konyv
WHERE ev > 1900
GROUP BY mufaj
HAVING darab >= 3;
```
@hiba !konyvtar SELECT mufaj, COUNT(*) FROM konyv WHERE COUNT(*) >= 3 GROUP BY mufaj; || A darabszám csak a csoportosítás után derül ki. || `… GROUP BY mufaj HAVING COUNT(*) >= 3;`
## A nullás csoportok
Hány vetítése van az **összes** filmnek, azoknak is, amelyeket nem vetítenek? `LEFT JOIN` és `COUNT(mezo)` kell:
```sql mozi
SELECT cim, COUNT(vetites.id) AS db
FROM film LEFT JOIN vetites ON film.id = vetites.filmid
GROUP BY film.id, cim
ORDER BY db, cim;
```
A `COUNT(*)` itt 1-et adna a nem vetített filmekre, hiszen egy sor (tele `NULL`-lal) hozzájuk is tartozik.
## Összefoglalás
- `COUNT(*)` sorokat, `COUNT(mezo)` kitöltött értékeket számol.
- `WHERE` → `GROUP BY` → `HAVING` → `ORDER BY`.
- Rekordra `WHERE`, csoportra `HAVING`.
- Nullák is kellenek: `LEFT JOIN` + `COUNT(másik.id)`.

%% teszt
Mi a különbség a `COUNT(*)` és a `COUNT(email)` között a `vevo` táblában?
- Nincs különbség.
+ Az első minden vevőt számol, a második csak azokat, akiknek ismert az e-mail-címe.
- Az első csak a kitöltött sorokat számolja.
- A második hibás.
= A `COUNT(mezo)` kihagyja a `NULL` értékeket.
%% teszt
„Mely osztályokba jár **legalább 6** diák?” Hova kerül a feltétel?
- `WHERE COUNT(*) >= 6`
+ `HAVING COUNT(*) >= 6`
- `LIMIT 6`
- `ORDER BY COUNT(*) >= 6`
= A csoport létszámára vonatkozik, ezért csoportosítás utáni feltétel.
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.eladas
```sql mini
SELECT sutiid, SUM(db) AS ossz
FROM eladas
GROUP BY sutiid
HAVING ossz >= 8
ORDER BY sutiid;
```
%% sorrend
Állítsd össze: településenként a 2010 után született diákok száma, ha legalább ketten vannak.
> SELECT telepules, COUNT(*) AS fo
> FROM diak
> WHERE YEAR(szuletett) > 2010
> GROUP BY telepules
> HAVING fo >= 2
> ORDER BY fo DESC;
%% teszt
Mit ad: `SELECT COUNT(DISTINCT mufaj) FROM konyv;`?
- a könyvek számát
- minden műfajt felsorol
+ hány különböző műfaj van
- műfajonként a könyvek számát
= Az ismétlődő értékeket egyszer számolja.
%% teszt
Miért félrevezető: `SELECT nev, MAX(ar) FROM termek;`?
- Mert az `ar` nem szám.
+ Mert a név nem feltétlenül a legdrágább termékhez tartozik.
- Mert hibaüzenetet ad.
- Mert mindig az első terméket adja.
= Helyette: `ORDER BY ar DESC LIMIT 1`.
%% sql konyvtar
**Osztályonként** hány diák van? Az osztály és a `letszam` jelenjen meg, osztály szerint!
```sql
SELECT osztaly, COUNT(*) AS letszam
FROM diak
GROUP BY osztaly
ORDER BY osztaly;
```
nevek: letszam
~ „…nként”: `GROUP BY`.
%% sql mozi
Mennyi volt **naponta** a mozi **összbevétele**? A dátum és a `bevetel` jelenjen meg, dátum szerint!
```sql
SELECT datum, SUM(jegyar * nezo) AS bevetel
FROM vetites
GROUP BY datum
ORDER BY datum;
```
nevek: bevetel
~ Egy vetítés bevétele: `jegyar * nezo`. Ezt kell naponta összegezni.
%% sql menhely
Hány **különböző fajú** és összesen hány állat van a menhelyen, és mennyi az átlagos tömegük **egy tizedesre** kerekítve? Egyetlen sorban: `fajok`, `osszesen`, `atlag`!
```sql
SELECT COUNT(DISTINCT faj) AS fajok, COUNT(*) AS osszesen, ROUND(AVG(tomeg), 1) AS atlag
FROM allat;
```
nevek: fajok, osszesen, atlag
~ Csoportosítás nem kell, az egész táblát összesítjük.
%% sql bajnoksag
Csapatonként hány gólt szereztek **hazai pályán**? A csapat neve és a `golok` jelenjen meg, de csak azok a csapatok, amelyek **legalább 10** gólt szereztek! A legeredményesebb legyen elöl.
```sql
SELECT nev, SUM(hazaigol) AS golok
FROM csapat INNER JOIN merkozes ON csapat.id = merkozes.hazaiid
GROUP BY csapat.id, nev
HAVING golok >= 10
ORDER BY golok DESC;
```
nevek: golok
~ Az összegre vonatkozó feltétel a `HAVING` részbe kerül.
%% sql webshop hiba
A cél: **kategóriánként** az **1000 forintnál drágább** termékek száma. Javítsd ki!
```start
SELECT kategoria, COUNT(*) AS db
FROM termek
GROUP BY kategoria
HAVING ar > 1000;
```
```sql
SELECT kategoria, COUNT(*) AS db
FROM termek
WHERE ar > 1000
GROUP BY kategoria;
```
hely: Rossz helyen van a feltétel.
~ Az ár az egyes termékek tulajdonsága, nem a csoporté.
%% sql webshop fo
Kik a **legjobb vásárlók**? Írd ki azoknak a vevőknek a nevét, a `rendelesek` számát (hány **különböző** rendelésük volt) és az `osszeg` értékét (mennyit költöttek), akik **legalább 4 rendelést** adtak le! Összeg szerint csökkenően!
```sql
SELECT vevo.nev, COUNT(DISTINCT rendeles.id) AS rendelesek, SUM(ar * tetel.db) AS osszeg
FROM vevo
  INNER JOIN rendeles ON vevo.id = rendeles.vevoid
  INNER JOIN tetel ON rendeles.id = tetel.rendelesid
  INNER JOIN termek ON tetel.termekid = termek.id
GROUP BY vevo.id, vevo.nev
HAVING rendelesek >= 4
ORDER BY osszeg DESC;
```
nevek: rendelesek, osszeg
~ Egy rendelésnek több tétele is lehet, ezért a sima `COUNT` túl sokat számolna.
~ `COUNT(DISTINCT rendeles.id)`
