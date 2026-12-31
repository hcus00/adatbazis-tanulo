# Diákbajnokság
szint: e
db: bajnoksag
ido: 70
Nyolc diákcsapat bajnokságának adatait ismerjük. Mindenki kétszer játszik mindenkivel, egyszer otthon, egyszer idegenben. A még le nem játszott mérkőzéseknél a gólszámok hiányoznak. A győzelem **3**, a döntetlen **1** pontot ér.

%% sql bajnoksag 4
Hozza létre a `lap` táblát a sárga és piros lapok nyilvántartására: `id` egész, automatikusan növekvő elsődleges kulcs; `merkozesid` és `jatekosid` egészek, **idegen kulcsok** a megfelelő táblákra; `szin` legfeljebb 10 karakteres, kötelező; `perc` egész!
```sql
CREATE TABLE lap (
  id INT AUTO_INCREMENT PRIMARY KEY,
  merkozesid INT,
  jatekosid INT,
  szin VARCHAR(10) NOT NULL,
  perc INT,
  FOREIGN KEY (merkozesid) REFERENCES merkozes(id),
  FOREIGN KEY (jatekosid) REFERENCES jatekos(id)
);
```
%% sql bajnoksag 2
Az **53-as** azonosítójú mérkőzést lejátszották, az eredmény **2:2**. Rögzítse!
```sql
UPDATE merkozes
SET hazaigol = 2, vendeggol = 2
WHERE id = 53;
```
%% sql bajnoksag 2
Listázza ki a **2000 után** alapított csapatok nevét, városát és alapítási évét, a legfiatalabb csapattal kezdve!
```sql
SELECT nev, varos, alapitva
FROM csapat
WHERE alapitva > 2000
ORDER BY alapitva DESC;
```
%% sql bajnoksag 3
Kik azok a **csatárok**, akik **2010-ben** születtek? A nevük, a születési dátumuk és a csapatuk neve (`csapat`) jelenjen meg, a legidősebbel kezdve!
```sql
SELECT jatekos.nev, szuletett, csapat.nev AS csapat
FROM jatekos INNER JOIN csapat ON jatekos.csapatid = csapat.id
WHERE poszt = 'csatár' AND YEAR(szuletett) = 2010
ORDER BY szuletett;
```
nevek: csapat
%% sql bajnoksag 3
Fordulónként **hány gól** esett összesen? A forduló és a `golok` jelenjen meg! A le nem játszott fordulók ne szerepeljenek.
```sql
SELECT fordulo, SUM(hazaigol + vendeggol) AS golok
FROM merkozes
WHERE hazaigol IS NOT NULL
GROUP BY fordulo
ORDER BY fordulo;
```
nevek: golok
%% sql bajnoksag 4
Írja ki azokat a mérkőzéseket, amelyeken **legalább 4 gól különbség** volt: dátum, `hazai`, `vendeg` és `eredmeny` (például `5:1`)!
```sql
SELECT datum, h.nev AS hazai, v.nev AS vendeg, CONCAT(hazaigol, ':', vendeggol) AS eredmeny
FROM merkozes
  INNER JOIN csapat AS h ON merkozes.hazaiid = h.id
  INNER JOIN csapat AS v ON merkozes.vendegid = v.id
WHERE ABS(hazaigol - vendeggol) >= 4;
```
nevek: hazai, vendeg, eredmeny
%% sql bajnoksag 5
Hány **pontot** szereztek a csapatok a **hazai** mérkőzéseiken? A csapat neve és a `pont` jelenjen meg, csökkenő sorrendben, azonos pontnál név szerint!
```sql
SELECT nev, SUM(CASE
    WHEN hazaigol > vendeggol THEN 3
    WHEN hazaigol = vendeggol THEN 1
    ELSE 0
  END) AS pont
FROM csapat INNER JOIN merkozes ON csapat.id = merkozes.hazaiid
GROUP BY csapat.id, nev
ORDER BY pont DESC, nev;
```
nevek: pont
%% sql bajnoksag 5
Mely csapatok **nem nyertek idegenben** egyetlen mérkőzést sem **2025-ben**? A nevük jelenjen meg, ábécérendben!
```sql
SELECT nev
FROM csapat
WHERE id NOT IN (
  SELECT vendegid
  FROM merkozes
  WHERE vendeggol > hazaigol AND YEAR(datum) = 2025
)
ORDER BY nev;
```
%% sql bajnoksag 3
Posztonként mennyi a játékosok **átlagéletkora** 2026. január 1-jén, a betöltött évekkel számolva, **egy tizedesre** kerekítve? A poszt és az `atlagkor` jelenjen meg!
```sql
SELECT poszt, ROUND(AVG(TIMESTAMPDIFF(YEAR, szuletett, '2026-01-01')), 1) AS atlagkor
FROM jatekos
GROUP BY poszt;
```
nevek: atlagkor
%% sql bajnoksag 4
Kik **fiatalabbak** a saját csapatuk **minden csapattársánál**? Csapatonként a legfiatalabb játékos neve, születési dátuma és a csapat neve (`csapat`) jelenjen meg, a csapat neve szerint!
```sql
SELECT j.nev, szuletett, csapat.nev AS csapat
FROM jatekos AS j INNER JOIN csapat ON j.csapatid = csapat.id
WHERE szuletett = (
  SELECT MAX(szuletett)
  FROM jatekos
  WHERE csapatid = j.csapatid
)
ORDER BY csapat.nev;
```
nevek: csapat
