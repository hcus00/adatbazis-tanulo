# Dátum és idő
## Dátumok a feltételben
```sql konyvtar
SELECT nev, szuletett
FROM diak
WHERE szuletett >= '2011-01-01'
ORDER BY szuletett;
```
Alakjuk: dátum `'2026-03-08'`, idő `'18:30:00'` (a másodperc elhagyható), együtt `'2026-03-08 18:30:00'`. A későbbi a nagyobb.
@hiba Rossz vagy üres eredmény: `WHERE datum > 2026-03-01` || Aposztróf nélkül ez kivonás: 2026 − 3 − 1 = 2022. A kiszolgáló a dátumot ezzel a számmal hasonlítja össze. || `WHERE datum > '2026-03-01'`
## Részek kiolvasása
| Függvény | Eredmény `'2026-03-08'` esetén
| `YEAR(d)`, `MONTH(d)`, `DAY(d)` | 2026, 3, 8
| `WEEKDAY(d)` | 6 (hétfő = **0**, vasárnap = 6)
| `DAYOFWEEK(d)` | 1 (vasárnap = **1**, szombat = 7)
| `HOUR(t)`, `MINUTE(t)`, `SECOND(t)` | óra, perc, másodperc
```sql konyvtar
SELECT nev, szuletett
FROM diak
WHERE MONTH(szuletett) = 3;
```
@kulcs Accessben a hétfő 1 (`Weekday(d;2)`), MariaDB-ben a `WEEKDAY` szerint 0. Hétvége: `WEEKDAY(d) >= 5`.
## Számolás dátumokkal
| Kifejezés | Jelentése
| `DATEDIFF(később, korábban)` | eltelt napok száma
| `TIMESTAMPDIFF(YEAR, korábban, később)` | betöltött évek száma
| `d + INTERVAL 30 DAY` | 30 nappal később (`MONTH`, `YEAR`, `HOUR` is lehet)
| `CURDATE()`, `NOW()` | mai dátum, mostani időpont
```sql konyvtar
SELECT id, kivitel, visszahozta, DATEDIFF(visszahozta, kivitel) AS napok
FROM kolcsonzes
WHERE DATEDIFF(visszahozta, kivitel) > 40;
```
Két argumentum, eltérő sorrend: `DATEDIFF`-nél a **későbbi** az első, `TIMESTAMPDIFF`-nél a **korábbi**.
Hány évesek voltak a diákok 2026. május 1-jén? A `TIMESTAMPDIFF` csak a **betöltött** éveket számolja, így pontosabb, mint az évszámok különbsége.
```sql konyvtar
SELECT nev, TIMESTAMPDIFF(YEAR, szuletett, '2026-05-01') AS kor
FROM diak
ORDER BY kor, nev;
```
@hiba A `visszahozta - kivitel` furcsa számot ad || A MariaDB kivonásnál a dátumot számmá alakítja: `20260301 - 20260228` = 73. || Napok különbségéhez mindig `DATEDIFF`.
## Mi volt érvényes egy adott napon?
A `BETWEEN` két oldalán mező is állhat. Melyik könyvek voltak kint 2026. január 15-én (és azóta már vissza is hozták őket)?
```sql konyvtar
SELECT konyvid, kivitel, visszahozta
FROM kolcsonzes
WHERE '2026-01-15' BETWEEN kivitel AND visszahozta;
```
## Időtartamok
`TIMEDIFF(később, korábban)` időt ad vissza, például `00:33:41`. Percekben: `TIMESTAMPDIFF(MINUTE, …)` teljes dátum-idő értékekre, vagy `TIME_TO_SEC(TIMEDIFF(cel, rajt)) / 60`.
```sql futas
SELECT futoid, TIMEDIFF(cel, rajt) AS ido
FROM eredmeny
WHERE tavid = 3
ORDER BY ido
LIMIT 5;
```
Ezek közt üres is lehet: aki nem ért célba, annak az ideje `NULL`, és növekvő rendezésnél ők kerülnek előre!
## Összefoglalás
- Dátum aposztrófok között, kötőjelekkel.
- Napok: `DATEDIFF`, betöltött évek: `TIMESTAMPDIFF(YEAR, …)`.
- `WEEKDAY`: hétfő 0, vasárnap 6.
- Eltolás: `+ INTERVAL n DAY`.

%% teszt
Melyik adja meg helyesen a két dátum közötti napok számát?
- `'2026-03-10' - '2026-03-01'`
+ `DATEDIFF('2026-03-10', '2026-03-01')`
- `DATEDIFF('2026-03-01', '2026-03-10')`
- `TIMEDIFF(2026-03-10, 2026-03-01)`
= A későbbi áll elöl. Fordítva −9 lenne.
%% beiros
2026. május 1. péntek. Mennyi `WEEKDAY('2026-05-01')`?
+ 4
~ A hétfő a 0.
= Hétfő 0, kedd 1, szerda 2, csütörtök 3, péntek 4.
%% beiros
Mennyi `TIMESTAMPDIFF(YEAR, '2009-09-20', '2026-05-01')`?
+ 16
~ 2026 májusában volt-e már idén születésnapja?
= 17 csak szeptemberben lesz, a betöltött évek száma 16.
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.suti
```sql mini
SELECT nev, YEAR(ota) AS ev, MONTH(ota) AS ho
FROM suti
WHERE ota < '2024-06-01';
```
rejt: 1,1; 1,2; 2,1; 2,2; 3,1; 3,2
%% teszt
Mit jelent `'2026-01-31' + INTERVAL 1 DAY`?
- 2026-01-32
+ 2026-02-01
- hibát
- 2026-02-31
= A kiszolgáló ismeri a hónapok hosszát.
%% teszt
Miért ad rossz eredményt: `WHERE datum = 2026-05-14`?
- Rossz a sorrend, `14-05-2026` kellene.
+ Aposztróf nélkül kivonást végez, nem dátumot hasonlít.
- Pontokat kell írni a kötőjelek helyett.
= 2026 − 5 − 14 = 2007.
%% sql mozi
Listázd a **2026. március 8-i** vetítések kezdetét, jegyárát és nézőszámát, időrendben!
```sql
SELECT kezdes, jegyar, nezo
FROM vetites
WHERE datum = '2026-03-08'
ORDER BY kezdes;
```
~ Dátum: `'2026-03-08'`
%% sql menhely
Mely állatok **2025 decemberében** érkeztek? A nevük, a fajuk és az érkezésük dátuma jelenjen meg!
```sql
SELECT nev, faj, erkezett
FROM allat
WHERE YEAR(erkezett) = 2025 AND MONTH(erkezett) = 12;
```
~ Két függvénnyel vagy `BETWEEN` feltétellel is megoldható.
%% sql konyvtar
Meddig lehetett kint egy könyv? A határidő a kiviteltől számított **30. nap**. Írd ki a **vissza nem hozott** kölcsönzések azonosítóját, a kivitel dátumát és a `hatarido` oszlopot!
```sql
SELECT id, kivitel, kivitel + INTERVAL 30 DAY AS hatarido
FROM kolcsonzes
WHERE visszahozta IS NULL;
```
nevek: hatarido
~ `kivitel + INTERVAL 30 DAY`
%% sql konyvtar
Kik voltak **2026. május 1-jén már 18 évesek**? A nevük, az osztályuk és a születési dátumuk jelenjen meg, a legidősebbel kezdve!
```sql
SELECT nev, osztaly, szuletett
FROM diak
WHERE TIMESTAMPDIFF(YEAR, szuletett, '2026-05-01') >= 18
ORDER BY szuletett;
```
~ A betöltött évek számához `TIMESTAMPDIFF(YEAR, …)` kell.
~ Egyszerűbben: aki legkésőbb 2008. május 1-jén született.
%% sql mozi fo
A hétvégi (szombat, vasárnap) vetítések közül írd ki az **öt legkésőbb kezdődő** dátumát, kezdetét és nézőszámát! Rendezd kezdés szerint csökkenően, azonos kezdésnél dátum, majd nézőszám szerint növekvően!
```sql
SELECT datum, kezdes, nezo
FROM vetites
WHERE WEEKDAY(datum) >= 5
ORDER BY kezdes DESC, datum, nezo
LIMIT 5;
```
~ Hétvége: `WEEKDAY(datum) >= 5`.
~ Három rendezési kulcs van, csak az első csökkenő.
