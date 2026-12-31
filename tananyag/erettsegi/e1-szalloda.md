# Szállodai foglalások
szint: e
db: szalloda
ido: 70
Egy szálloda 2026 tavaszi és nyár eleji foglalásait tároljuk. Egy foglalás egy szobára szól az érkezés napjától a távozás napjáig, az éjszakák száma tehát a két dátum különbsége. A `fo` mező a vendégek száma, a `reggeli` igaz, ha kértek reggelit. A szoba `ar` mezője egy éjszaka ára, a vendégek számától függetlenül.

%% sql - 2
Készítsen új adatbázist `vendeglo` néven **UTF-8** karakterkészlettel és **magyar** egybevetéssel!
```sql
CREATE DATABASE vendeglo CHARACTER SET utf8 COLLATE utf8_hungarian_ci;
```
%% sql szalloda 4
A szálloda wellness-szolgáltatásokat is kínál. Hozza létre a `szolgaltatas` táblát: `id` egész, automatikusan növekvő elsődleges kulcs; `foglalasid` egész, **idegen kulcs** a `foglalas` táblára; `megnevezes` legfeljebb 40 karakteres, kötelező szöveg; `ar` egész szám!
```sql
CREATE TABLE szolgaltatas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  foglalasid INT,
  megnevezes VARCHAR(40) NOT NULL,
  ar INT,
  FOREIGN KEY (foglalasid) REFERENCES foglalas(id)
);
```
%% sql szalloda 2
A **standard** szobák ára **10 százalékkal** emelkedik. Módosítsa az adatokat!
```sql
UPDATE szoba
SET ar = ar * 1.1
WHERE tipus = 'standard';
```
%% sql szalloda 2
Listázza ki a **legalább 3 férőhelyes**, **40 000 forintnál olcsóbb** szobák számát, típusát és árát, ár, azon belül szobaszám szerint!
```sql
SELECT szam, tipus, ar
FROM szoba
WHERE ferohely >= 3 AND ar < 40000
ORDER BY ar, szam;
```
%% sql szalloda 3
Melyik **külföldi** vendégek érkeztek **2026 májusában**? A nevük, az országuk és az érkezés dátuma jelenjen meg, érkezés szerint!
```sql
SELECT nev, orszag, erkezes
FROM vendeg INNER JOIN foglalas ON vendeg.id = foglalas.vendegid
WHERE orszag <> 'Magyarország' AND erkezes BETWEEN '2026-05-01' AND '2026-05-31'
ORDER BY erkezes;
```
%% sql szalloda 4
Mennyit fizettek a foglalások? A vendég neve, a szobaszám, az `ejszakak` száma és a `fizetendo` összeg jelenjen meg! Reggeli esetén a szobaár mellé **fejenként és éjszakánként 3500 forint** jár. Az **öt legdrágább** foglalás kell.
```sql
SELECT nev, szam, DATEDIFF(tavozas, erkezes) AS ejszakak,
  DATEDIFF(tavozas, erkezes) * (ar + IF(reggeli, fo * 3500, 0)) AS fizetendo
FROM vendeg
  INNER JOIN foglalas ON vendeg.id = foglalas.vendegid
  INNER JOIN szoba ON foglalas.szobaid = szoba.id
ORDER BY fizetendo DESC
LIMIT 5;
```
nevek: ejszakak, fizetendo
%% sql szalloda 3
Hány **foglalás** érkezett **országonként**? Az ország és a `db` jelenjen meg, de csak a **legalább 10** foglalással rendelkező országok, csökkenő sorrendben!
```sql
SELECT orszag, COUNT(*) AS db
FROM vendeg INNER JOIN foglalas ON vendeg.id = foglalas.vendegid
GROUP BY orszag
HAVING db >= 10
ORDER BY db DESC;
```
nevek: db
%% sql szalloda 4
Mely szobákat **nem foglalta le senki 2026 márciusában** (olyan foglalással, amely márciusban **kezdődött**)? A szobaszám és a típus jelenjen meg!
```sql
SELECT szam, tipus
FROM szoba
WHERE id NOT IN (
  SELECT szobaid
  FROM foglalas
  WHERE erkezes BETWEEN '2026-03-01' AND '2026-03-31'
);
```
%% sql szalloda 5
Szobatípusonként hány olyan foglalás volt, amelynél a szobában **legalább két férőhely üresen maradt**? A típus és az `esetek` száma jelenjen meg! Minden szobatípus szerepeljen, az is, amelynél nem volt ilyen foglalás!
```sql
SELECT tipus, COUNT(foglalas.id) AS esetek
FROM szoba LEFT JOIN foglalas
  ON szoba.id = foglalas.szobaid AND ferohely - fo >= 2
GROUP BY tipus;
```
nevek: esetek
%% sql szalloda 6
Kik azok a **visszajáró** vendégek, akik **legalább 5 alkalommal** foglaltak, és összesen **több éjszakát** töltöttek a szállodában, mint **Őri Botond**? A nevük, a foglalásaik száma (`alkalom`) és az éjszakák száma (`ejszakak`) jelenjen meg, név szerint!
```sql
SELECT nev, COUNT(*) AS alkalom, SUM(DATEDIFF(tavozas, erkezes)) AS ejszakak
FROM vendeg INNER JOIN foglalas ON vendeg.id = foglalas.vendegid
GROUP BY vendeg.id, nev
HAVING alkalom >= 5 AND ejszakak > (
  SELECT SUM(DATEDIFF(tavozas, erkezes))
  FROM vendeg INNER JOIN foglalas ON vendeg.id = foglalas.vendegid
  WHERE nev = 'Őri Botond'
)
ORDER BY nev;
```
nevek: alkalom, ejszakak
kell: select[\s\S]*select || Őri Botond éjszakáinak számát segédlekérdezés számolja ki!
