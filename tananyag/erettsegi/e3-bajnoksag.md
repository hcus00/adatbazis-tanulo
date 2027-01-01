# Diákbajnokság
szint: e
db: bajnoksag
ido: 70
Nyolc diákcsapat bajnokságának adatait ismerjük. Mindenki kétszer játszik mindenkivel, egyszer otthon, egyszer idegenben. A még le nem játszott mérkőzéseknél a gólszámok hiányoznak. A győzelem 3, a döntetlen 1 pontot ér.

%% sql bajnoksag 2fiatal
Listázza ki a **2000 után** alapított csapatok nevét és alapítási évét, a legfiatalabb csapattal kezdve!
```sql
SELECT nev, alapitva
FROM csapat
WHERE alapitva > 2000
ORDER BY alapitva DESC;
```

%% sql bajnoksag 3csatar
Kik azok a **csatárok**, akik **2010-ben** születtek? A nevük, a születési dátumuk és a csapatuk neve jelenjen meg!
```sql
SELECT jatekos.nev, szuletett, csapat.nev AS csapat
FROM jatekos INNER JOIN csapat ON jatekos.csapatid = csapat.id
WHERE poszt = 'csatár' AND YEAR(szuletett) = 2010;
```

%% sql bajnoksag 4golok
Melyik fordulókban esett összesen **legalább 15 gól**? A forduló száma és a gólok száma jelenjen meg, a leggólgazdagabb fordulóval kezdve!
```sql
SELECT fordulo, SUM(hazaigol + vendeggol) AS golok
FROM merkozes
GROUP BY fordulo
HAVING SUM(hazaigol + vendeggol) >= 15
ORDER BY golok DESC;
```

%% sql bajnoksag 5sima
Melyik mérkőzéseken volt **legalább 4 gól** a különbség? A dátum, a hazai és a vendégcsapat neve, valamint az eredmény jelenjen meg, az utóbbi `5:1` alakban, `eredmeny` néven! (Segítségül: a `CONCAT(a, b, …)` függvény szövegeket fűz össze, az `ABS(szám)` egy szám abszolút értékét adja. Ugyanazt a táblát kétszer is felveheti, ha rövid nevet ad neki.)
```sql
SELECT datum, h.nev AS hazai, v.nev AS vendeg, CONCAT(hazaigol, ':', vendeggol) AS eredmeny
FROM merkozes
  INNER JOIN csapat AS h ON merkozes.hazaiid = h.id
  INNER JOIN csapat AS v ON merkozes.vendegid = v.id
WHERE ABS(hazaigol - vendeggol) >= 4;
```
nevek: eredmeny

%% sql bajnoksag 6hazai
Hány **pontot** szereztek a csapatok a **hazai** mérkőzéseiken? A csapat neve és a pontszám jelenjen meg, a pontszám szerint csökkenő sorrendben! (Segítségül: az `IF(feltétel, érték1, érték2)` függvény az első értéket adja, ha a feltétel igaz, különben a másodikat.)
```sql
SELECT nev, SUM(IF(hazaigol > vendeggol, 3, IF(hazaigol = vendeggol, 1, 0))) AS pont
FROM csapat INNER JOIN merkozes ON csapat.id = merkozes.hazaiid
GROUP BY csapat.id, nev
ORDER BY pont DESC;
```

%% sql bajnoksag 7idegen
Mely csapatok **nem nyertek idegenben** egyetlen mérkőzést sem **2025-ben**? A nevük jelenjen meg! Egészítse ki a kérdőjelek helyén a lekérdezést, és a teljes lekérdezést adja be! Akkor is érdemes beadni, ha nem működik hibátlanul.
```sql
SELECT nev
FROM csapat
WHERE id NOT IN (
  SELECT vendegid
  FROM merkozes
  WHERE vendeggol > hazaigol AND YEAR(datum) = 2025
);
```
```start
SELECT nev
FROM csapat
WHERE id NOT IN (???);
```

%% sql bajnoksag 8masodik
Ki a bajnokság **második legidősebb** játékosa? A neve és a születési dátuma jelenjen meg! Kihasználhatja, hogy a három legidősebb játékos különböző napon született. (Segítségül: a `LIMIT 4,2` az első 4 rekordot kihagyja, majd 2 rekordot jelenít meg.)
```sql
SELECT nev, szuletett
FROM jatekos
ORDER BY szuletett
LIMIT 1, 1;
```

%% sql bajnoksag 9kortars
Kik születtek **ugyanabban az évben**, és játszanak **ugyanazon a poszton**, mint **Horváth Boglárka**? A nevük és a születési dátumuk jelenjen meg, Horváth Boglárkáé ne!
```sql
SELECT tars.nev, tars.szuletett
FROM jatekos AS h INNER JOIN jatekos AS tars ON YEAR(h.szuletett) = YEAR(tars.szuletett) AND h.poszt = tars.poszt
WHERE h.nev = 'Horváth Boglárka' AND tars.nev <> 'Horváth Boglárka';
```

%% sql bajnoksag 10ifjak
Melyik csapatokban játszik **legalább 4** olyan játékos, aki **2010-ben vagy később** született? A csapat neve és az ilyen játékosok száma jelenjen meg!
```sql
SELECT csapat.nev, COUNT(*) AS ifjak
FROM csapat INNER JOIN jatekos ON csapat.id = jatekos.csapatid
WHERE YEAR(szuletett) >= 2010
GROUP BY csapat.id, csapat.nev
HAVING COUNT(*) >= 4;
```
