# Autókölcsönző
szint: e
db: autoberlo
ido: 70
Egy autókölcsönző 2026 első hónapjainak bérléseit tároljuk. Ha az autót még nem hozták vissza, a bérlés `vege` és `km` mezője üres. A bérleti díj: a napok száma szorozva a napidíjjal. A kezdő- és a zárónap is számít, tehát a napok száma a két dátum különbségénél eggyel több.

%% sql autoberlo 4
A cég több telephelyet nyit. Hozza létre a `telephely` táblát: `id` egész, elsődleges kulcs; `varos` legfeljebb 30 karakteres, kötelező szöveg; `cim` legfeljebb 60 karakteres szöveg; `nyitas` dátum! Vegye fel az első telephelyet: **1, Kalocsa, Híd utca 5., 2026. március 1.**
```sql
CREATE TABLE telephely (
  id INT PRIMARY KEY,
  varos VARCHAR(30) NOT NULL,
  cim VARCHAR(60),
  nyitas DATE
);
INSERT INTO telephely (id, varos, cim, nyitas)
VALUES (1, 'Kalocsa', 'Híd utca 5.', '2026-03-01');
```
%% sql autoberlo 2
Az adatbázisban feleslegesen maradt egy `regiugyfel` nevű tábla. Törölje magát a **táblát** is, ne csak a tartalmát!
```pre
CREATE TABLE regiugyfel (id INT PRIMARY KEY, nev VARCHAR(50));
INSERT INTO regiugyfel VALUES (1, 'Teszt Elek'), (2, 'Próba Anna');
```
```sql
DROP TABLE regiugyfel;
```
%% sql autoberlo 3
Az adatvédelmi szabályzat miatt törölje azokat a **lezárt** bérléseket, amelyeknél az autót **2026. február 1. előtt** hozták vissza!
```sql
DELETE FROM berles
WHERE vege < '2026-02-01';
```
%% sql autoberlo 2
Listázza ki a **hibrid és elektromos** autók rendszámát, márkáját, típusát és napidíját, a legolcsóbbal kezdve!
```sql
SELECT rendszam, marka, tipus, napidij
FROM auto
WHERE uzemanyag IN ('hibrid', 'elektromos')
ORDER BY napidij;
```
%% sql autoberlo 3
Kiknél van **még kint** autó? Az ügyfél neve, városa, az autó rendszáma és a bérlés kezdete jelenjen meg, kezdet szerint!
```sql
SELECT nev, varos, rendszam, kezdete
FROM ugyfel INNER JOIN berles ON ugyfel.id = berles.ugyfelid
WHERE vege IS NULL
ORDER BY kezdete;
```
%% sql autoberlo 3
Kik szereztek jogosítványt **legfeljebb két éve** 2026. január 1-jén, vagyis **2024. január 1-jén vagy később**? A nevük és a `vezeteknev` (a név első szóközéig tartó része) jelenjen meg, név szerint!
```sql
SELECT nev, LEFT(nev, LOCATE(' ', nev) - 1) AS vezeteknev
FROM ugyfel
WHERE jogositvany >= '2024-01-01'
ORDER BY nev;
```
nevek: vezeteknev
%% sql autoberlo 4
Mennyi **bevétel** származott **márkánként** a **lezárt** bérlésekből? A márka és a `bevetel` jelenjen meg, csökkenő sorrendben!
```sql
SELECT marka, SUM((DATEDIFF(vege, kezdete) + 1) * napidij) AS bevetel
FROM auto INNER JOIN berles ON auto.rendszam = berles.rendszam
WHERE vege IS NOT NULL
GROUP BY marka
ORDER BY bevetel DESC;
```
nevek: bevetel
%% sql autoberlo 4
Jelenítse meg **minden autó** rendszámát, típusát és a bérléseinek számát (`berlesek`)! Azok az autók is szerepeljenek, amelyeket még **nem béreltek ki**. A legkevesebbszer bérelt legyen elöl, azonos számnál rendszám szerint!
```sql
SELECT auto.rendszam, tipus, COUNT(berles.id) AS berlesek
FROM auto LEFT JOIN berles ON auto.rendszam = berles.rendszam
GROUP BY auto.rendszam, tipus
ORDER BY berlesek, auto.rendszam;
```
nevek: berlesek
%% sql autoberlo 5
Kik azok az ügyfelek, akik **soha nem béreltek dízel autót**? A nevük és a városuk jelenjen meg, név szerint!
```sql
SELECT nev, varos
FROM ugyfel
WHERE id NOT IN (
  SELECT ugyfelid
  FROM berles INNER JOIN auto ON berles.rendszam = auto.rendszam
  WHERE uzemanyag = 'dízel'
)
ORDER BY nev;
```
%% sql autoberlo 5
Városonként ki vezette a **legtöbb kilométert egyetlen bérlés** alatt? A város, az ügyfél neve és a `km` jelenjen meg, város szerint!
```sql
SELECT varos, nev, km
FROM ugyfel AS u INNER JOIN berles ON u.id = berles.ugyfelid
WHERE km = (
  SELECT MAX(km)
  FROM ugyfel INNER JOIN berles ON ugyfel.id = berles.ugyfelid
  WHERE varos = u.varos
)
ORDER BY varos;
```
