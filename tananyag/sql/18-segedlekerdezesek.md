# Segédlekérdezések
## Lekérdezés a lekérdezésben
A segédlekérdezés (*subquery*) zárójelben álló `SELECT`. A kiszolgáló előbb ezt számolja ki, az eredménye pedig a külső lekérdezésbe kerül.
```sql mozi
SELECT cim, perc
FROM film
WHERE perc > (SELECT AVG(perc) FROM film);
```
@kulcs Írd meg és futtasd le **külön** a belső lekérdezést! Ha jó, zárójelbe téve illeszd be, a pontosvessző nélkül.
| Mit ad vissza? | Hol használható?
| egy érték | `=`, `<`, `>` után, a `SELECT` részben is
| egy oszlop | `IN`, `NOT IN` után
| egész tábla | `FROM` után, álnévvel
## Egy érték
Kik születtek ugyanabban az évben, mint a legfiatalabb diák?
```sql konyvtar
SELECT nev, szuletett
FROM diak
WHERE YEAR(szuletett) = (SELECT YEAR(MAX(szuletett)) FROM diak);
```
@hiba !konyvtar SELECT nev FROM diak WHERE osztaly = (SELECT osztaly FROM diak WHERE telepules = 'Kalocsa'); || A belső lekérdezés több sort adott, az `=` viszont egyetlen értéket vár. || Használj `IN`-t: `WHERE osztaly IN (SELECT …)`.
## Lista: IN, NOT IN
Kik vittek már ki sci-fit?
```sql konyvtar
SELECT nev
FROM diak
WHERE id IN (
  SELECT diakid
  FROM kolcsonzes INNER JOIN konyv ON kolcsonzes.konyvid = konyv.id
  WHERE mufaj = 'sci-fi'
);
```
A `NOT IN` a „soha”, „egyszer sem” kérdések eszköze: kik **nem** vittek ki sci-fit?
@kulcs Ha a `NOT IN` listájában `NULL` is van, az eredmény **mindig üres**. Szűrd ki: `WHERE mezo IS NOT NULL`.
Melyik gondozóhoz nem tartozik állat? Van olyan állat, amelynek még nincs gondozója, ezért a szűrés nélkülözhetetlen:
```sql menhely
SELECT nev
FROM gondozo
WHERE id NOT IN (SELECT gondozoid FROM allat WHERE gondozoid IS NOT NULL);
```
## Segédlekérdezés a FROM után
Az eredménytáblát tovább lehet kérdezni. Itt **kötelező** az álnév. Átlagosan hány könyvet vitt ki egy (kölcsönző) diák?
```sql konyvtar
SELECT AVG(db) AS atlag
FROM (
  SELECT diakid, COUNT(*) AS db
  FROM kolcsonzes
  GROUP BY diakid
) AS darabok;
```
## A külső sorra hivatkozó segédlekérdezés
A belső lekérdezés felhasználhatja a külső lekérdezés aktuális sorát. Minden műfaj leghosszabb filmje:
```sql mozi
SELECT mufaj, cim, perc
FROM film AS f
WHERE perc = (SELECT MAX(perc) FROM film WHERE mufaj = f.mufaj)
ORDER BY mufaj;
```
A belső `SELECT` minden filmre újra lefut, az `f.mufaj` helyére az adott film műfaja kerül. Hasonlóan működik az `EXISTS (SELECT …)`: igaz, ha a belső lekérdezésnek van legalább egy sora.
## Összefoglalás
- Belülről kifelé építkezz, és a részeket külön is próbáld ki.
- Egy érték: `=`. Lista: `IN`, `NOT IN`. Tábla: `FROM ( … ) AS nev`.
- `NOT IN` és `NULL`: veszélyes páros.
- Részeredményt soha ne írj be kézzel.

%% teszt
Hibaüzenet: `Subquery returns more than 1 row`. Mi a megoldás?
+ `=` helyett `IN`, vagy a belső lekérdezés szűkítése
- `IN` helyett `=`
- a belső lekérdezés elé `DISTINCT`
- pontosvessző a belső lekérdezés végére
= Az `=` egyetlen értékkel tud összehasonlítani.
%% teszt
Mi hiányzik? `SELECT MAX(db) FROM (SELECT mufaj, COUNT(*) AS db FROM film GROUP BY mufaj);`
- `WHERE`
+ a zárójel után egy álnév
- `ORDER BY`
- egy illesztés
= Minden származtatott táblának kell név: `… ) AS t;`
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.suti
```sql mini
SELECT nev, ar
FROM suti
WHERE ar < (SELECT ar FROM suti WHERE nev = 'Isler');
```
%% teszt
Egy lista: `(3, 7, NULL)`. Mit ad a `WHERE id NOT IN (3, 7, NULL)`?
- mindenkit, akinek az azonosítója nem 3 és nem 7
+ egyetlen sort sem
- hibaüzenetet
- csak a `NULL` azonosítójúakat
= Nem dönthető el, hogy az azonosító különbözik-e az ismeretlentől, ezért a feltétel sosem lesz igaz.
%% sorrend
Állítsd össze: könyvek, amelyek hosszabbak a Dűnénél.
> SELECT cim, oldal
> FROM konyv
> WHERE oldal > (
>   SELECT oldal
>   FROM konyv
>   WHERE cim = 'Dűne'
> );
%% beiros
Melyik szó való a `WHERE id ____ (SELECT filmid FROM vetites)` helyére, ha a **vetített** filmeket keressük?
+ IN
~ Szerepel-e a listában?
= A `NOT IN` a nem vetítetteket adná.
%% sql webshop
Mely termékek kerülnek **többe**, mint a **Számológép**? A nevük és az áruk jelenjen meg!
```sql
SELECT nev, ar
FROM termek
WHERE ar > (SELECT ar FROM termek WHERE nev = 'Számológép');
```
kell: select[\s\S]*select || A Számológép árát segédlekérdezés keresse ki, ne írd be kézzel!
~ Belső kérdés: mennyibe kerül a Számológép?
%% sql mozi
Mely filmeket **nem vetítették a Páger teremben** egyszer sem? A címük jelenjen meg, ábécérendben!
```sql
SELECT cim
FROM film
WHERE id NOT IN (
  SELECT filmid
  FROM vetites INNER JOIN terem ON vetites.teremid = terem.id
  WHERE nev = 'Páger'
)
ORDER BY cim;
```
~ Belső kérdés: melyek azok, amelyeket **igen**?
~ A `nev <> 'Páger'` feltétel nem jó: attól, hogy máshol is ment, a Págerben is mehetett.
%% sql bajnoksag
Kik játszanak **ugyanabban a csapatban**, mint a bajnokság **legfiatalabb** játékosa? A nevük és a posztjuk jelenjen meg!
```sql
SELECT nev, poszt
FROM jatekos
WHERE csapatid = (
  SELECT csapatid
  FROM jatekos
  ORDER BY szuletett DESC
  LIMIT 1
);
```
kell: select[\s\S]*select || A legfiatalabb játékos csapatát segédlekérdezéssel keresd meg!
~ A belső lekérdezésben rendezés és `LIMIT 1`.
%% sql konyvtar
**Átlagosan hány könyvet** kölcsönöztek **osztályonként**? Előbb osztályonként számold meg a kölcsönzéseket, aztán vedd ezek átlagát, **egy tizedesre** kerekítve, `atlag` néven!
```sql
SELECT ROUND(AVG(db), 1) AS atlag
FROM (
  SELECT osztaly, COUNT(*) AS db
  FROM diak INNER JOIN kolcsonzes ON diak.id = kolcsonzes.diakid
  GROUP BY osztaly
) AS osztalyok;
```
nevek: atlag
~ A belső lekérdezés a `FROM` után áll, és álnevet kap.
%% sql webshop hiba
A cél: azok a vevők, akik **még soha nem rendeltek** hátizsákot (név). A lekérdezés rossz eredményt ad. Javítsd ki!
```start
SELECT DISTINCT vevo.nev
FROM vevo
  INNER JOIN rendeles ON vevo.id = rendeles.vevoid
  INNER JOIN tetel ON rendeles.id = tetel.rendelesid
  INNER JOIN termek ON tetel.termekid = termek.id
WHERE termek.nev <> 'Hátizsák';
```
```sql
SELECT vevo.nev
FROM vevo
WHERE id NOT IN (
  SELECT vevoid
  FROM rendeles
    INNER JOIN tetel ON rendeles.id = tetel.rendelesid
    INNER JOIN termek ON tetel.termekid = termek.id
  WHERE termek.nev = 'Hátizsák'
);
```
hely: A `<>` feltétel azokat adja, akik mást is rendeltek.
~ Keresd meg azokat, akik rendeltek hátizsákot, és vedd a többit!
%% sql webshop fo
**Kategóriánként** melyik a **legdrágább** termék? A kategória, a termék neve és ára jelenjen meg, kategória szerint! Ha egy kategóriában több ilyen is van, mindegyik szerepeljen.
```sql
SELECT kategoria, nev, ar
FROM termek AS t
WHERE ar = (SELECT MAX(ar) FROM termek WHERE kategoria = t.kategoria)
ORDER BY kategoria;
```
~ A `GROUP BY` önmagában csak az árat adja meg, a hozzá tartozó nevet nem.
~ A belső lekérdezés a külső sor kategóriájára hivatkozzon: `kategoria = t.kategoria`.
