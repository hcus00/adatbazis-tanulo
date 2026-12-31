# Iskolaszer webáruház
szint: e
db: webshop
ido: 70
Egy iskolaszereket árusító webáruház 2026. januártól májusig leadott rendeléseit tároljuk. Egy rendelésben több tétel lehet. A `fizetve` mező üres, ha a rendelést még nem egyenlítették ki.

%% sql - 4
Hozza létre az `ertekelesek` adatbázist **UTF-8** karakterkészlettel, **magyar** egybevetéssel, benne a `velemeny` táblát: `vevoid` és `termekid` egészek, **együtt** alkotják az elsődleges kulcsot; `csillag` egész, kötelező; `szoveg` legfeljebb 200 karakteres!
```sql
CREATE DATABASE ertekelesek CHARACTER SET utf8 COLLATE utf8_hungarian_ci;
USE ertekelesek;
CREATE TABLE velemeny (
  vevoid INT,
  termekid INT,
  csillag INT NOT NULL,
  szoveg VARCHAR(200),
  PRIMARY KEY (vevoid, termekid)
);
```
%% sql webshop 2
Új termék érkezett: **Ragasztószalag**, kategória: **irodaszer**, ára **450** forint, készlet: **100**. Vegye fel! Az azonosítót a kiszolgáló adja.
```sql
INSERT INTO termek (nev, kategoria, ar, keszlet)
VALUES ('Ragasztószalag', 'irodaszer', 450, 100);
```
%% sql webshop 2
Listázza ki a **budapesti** vevők nevét és e-mail-címét, név szerint, ha az e-mail-címük **iskola.example** végű!
```sql
SELECT nev, email
FROM vevo
WHERE varos = 'Budapest' AND email LIKE '%iskola.example'
ORDER BY nev;
```
%% sql webshop 3
Mely rendelések érkeztek **este 8 és éjfél között** 2026 **áprilisában**? A vevő neve, a dátum és az idő jelenjen meg, dátum, azon belül idő szerint!
```sql
SELECT nev, datum, ido
FROM vevo INNER JOIN rendeles ON vevo.id = rendeles.vevoid
WHERE ido >= '20:00' AND datum BETWEEN '2026-04-01' AND '2026-04-30'
ORDER BY datum, ido;
```
%% sql webshop 3
Hány **nap** telt el átlagosan a rendelés és a fizetés között? Egyetlen érték kell `atlagnap` néven, **egy tizedesre** kerekítve!
```sql
SELECT ROUND(AVG(DATEDIFF(fizetve, datum)), 1) AS atlagnap
FROM rendeles;
```
nevek: atlagnap
%% sql webshop 4
Melyik a **három legnagyobb értékű** rendelés? A rendelés azonosítója (`azonosito`), a vevő neve és az `osszeg` jelenjen meg!
```sql
SELECT rendeles.id AS azonosito, vevo.nev, SUM(ar * tetel.db) AS osszeg
FROM vevo
  INNER JOIN rendeles ON vevo.id = rendeles.vevoid
  INNER JOIN tetel ON rendeles.id = tetel.rendelesid
  INNER JOIN termek ON tetel.termekid = termek.id
GROUP BY rendeles.id, vevo.nev
ORDER BY osszeg DESC
LIMIT 3;
```
nevek: azonosito, osszeg
%% sql webshop 4
Mely **kategóriákból** adtak el összesen **legalább 100 darabot**? A kategória és a `darab` jelenjen meg, csökkenő sorrendben!
```sql
SELECT kategoria, SUM(db) AS darab
FROM termek INNER JOIN tetel ON termek.id = tetel.termekid
GROUP BY kategoria
HAVING darab >= 100
ORDER BY darab DESC;
```
nevek: darab
%% sql webshop 4
Minden vevőhöz írja ki a nevét, a városát és a rendelései számát (`rendelesek`), azokhoz is, akik **soha nem rendeltek**! A legkevesebbel kezdve, azonos számnál név szerint!
```sql
SELECT nev, varos, COUNT(rendeles.id) AS rendelesek
FROM vevo LEFT JOIN rendeles ON vevo.id = rendeles.vevoid
GROUP BY vevo.id, nev, varos
ORDER BY rendelesek, nev;
```
nevek: rendelesek
%% sql webshop 5
Mely termékeket rendelték meg **együtt** a **Számológéppel**, vagyis **ugyanabban a rendelésben**? A termékek neve jelenjen meg, mindegyik egyszer, ábécérendben! A Számológép ne szerepeljen.
```sql
SELECT DISTINCT nev
FROM termek INNER JOIN tetel ON termek.id = tetel.termekid
WHERE nev <> 'Számológép' AND rendelesid IN (
  SELECT rendelesid
  FROM termek INNER JOIN tetel ON termek.id = tetel.termekid
  WHERE nev = 'Számológép'
)
ORDER BY nev;
```
%% sql webshop 4
Melyek azok a termékek, amelyekből **több darabot rendeltek**, mint amennyi most **készleten van**? A név, a készlet és a `rendelt` darabszám jelenjen meg, név szerint!
```sql
SELECT nev, keszlet, SUM(db) AS rendelt
FROM termek INNER JOIN tetel ON termek.id = tetel.termekid
GROUP BY termek.id, nev, keszlet
HAVING rendelt > keszlet
ORDER BY nev;
```
nevek: rendelt
