# Iskolai könyvtár
szint: e
db: konyvtar
ido: 70
Egy iskolai könyvtár diákjait, könyveit és a 2025/26-os tanév kölcsönzéseit tároljuk. Ha egy könyv még a diáknál van, a kölcsönzés `visszahozta` mezője üres. A kölcsönzési idő a két dátum különbsége.

%% sql konyvtar 2vastag
Melyik **1950 előtt** megjelent könyvek **legalább 300 oldalasak**? A szerző, a cím és az oldalszám jelenjen meg, szerző, azon belül cím szerint ábécérendben!
```sql
SELECT szerzo, cim, oldal
FROM konyv
WHERE ev < 1950 AND oldal >= 300
ORDER BY szerzo, cim;
```

%% sql konyvtar 3nala
Melyik könyvek vannak **még kikölcsönözve**? A diák neve és osztálya, a könyv címe és a kölcsönzés napja jelenjen meg!
```sql
SELECT nev, osztaly, cim, kivitel
FROM diak
  INNER JOIN kolcsonzes ON diak.id = kolcsonzes.diakid
  INNER JOIN konyv ON kolcsonzes.konyvid = konyv.id
WHERE visszahozta IS NULL;
```

%% sql konyvtar 4mufaj
Műfajonként **hány kölcsönzés** történt? Csak azok a műfajok jelenjenek meg, amelyekből **legalább 20** volt, a kölcsönzések száma szerint csökkenő sorrendben!
```sql
SELECT mufaj, COUNT(*) AS db
FROM konyv INNER JOIN kolcsonzes ON konyv.id = kolcsonzes.konyvid
GROUP BY mufaj
HAVING COUNT(*) >= 20
ORDER BY db DESC;
```

%% sql konyvtar 5kesok
Osztályonként a már **visszahozott** könyvek **mekkora hányada** volt **30 napnál tovább** a diákoknál? Az osztály és az arány jelenjen meg, az utóbbi `arany` néven, kerekítés nélkül, 0 és 1 közötti számként! (Segítségül: a `DATEDIFF(későbbi, korábbi)` függvény két dátum különbségét adja napokban.) (Segítségül: az `IF(feltétel, érték1, érték2)` függvény az első értéket adja, ha a feltétel igaz, különben a másodikat.)
```sql
SELECT osztaly, SUM(IF(DATEDIFF(visszahozta, kivitel) > 30, 1, 0)) / COUNT(*) AS arany
FROM diak INNER JOIN kolcsonzes ON diak.id = kolcsonzes.diakid
WHERE visszahozta IS NOT NULL
GROUP BY osztaly;
```
nevek: arany

%% sql konyvtar 6porosodik
Melyik könyveket **nem kölcsönözte ki** senki? A szerző és a cím jelenjen meg!
```sql
SELECT szerzo, cim
FROM konyv LEFT JOIN kolcsonzes ON konyv.id = kolcsonzes.konyvid
WHERE kolcsonzes.id IS NULL;
```

%% sql konyvtar 7olvaso
Ki kölcsönözte ki a **legtöbb oldalnyi** könyvet? A neve, az osztálya és az oldalak összege jelenjen meg! Minden kölcsönzés számít, akkor is, ha a könyv ugyanaz volt.
```sql
SELECT nev, osztaly, SUM(oldal) AS oldalak
FROM diak
  INNER JOIN kolcsonzes ON diak.id = kolcsonzes.diakid
  INNER JOIN konyv ON kolcsonzes.konyvid = konyv.id
GROUP BY diak.id, nev, osztaly
ORDER BY oldalak DESC
LIMIT 1;
```

%% sql konyvtar 8nemdrama
Melyik diákok **nem kölcsönöztek még drámát**? A nevük és az osztályuk jelenjen meg! A műfaj neve `dráma`. Egészítse ki a kérdőjelek helyén a lekérdezést, és a teljes lekérdezést adja be! Akkor is érdemes beadni, ha nem működik hibátlanul.
```sql
SELECT nev, osztaly
FROM diak
WHERE id NOT IN (
  SELECT diakid
  FROM kolcsonzes INNER JOIN konyv ON kolcsonzes.konyvid = konyv.id
  WHERE mufaj = 'dráma'
);
```
```start
SELECT nev, osztaly
FROM diak
WHERE id NOT IN (???);
```

%% sql konyvtar 9hosszabb
Melyik könyvek műfaja **ugyanaz**, mint a **Vuk** című könyvé, de **hosszabbak** nála? A szerző, a cím és az oldalszám jelenjen meg!
```sql
SELECT mas.szerzo, mas.cim, mas.oldal
FROM konyv AS a INNER JOIN konyv AS mas ON a.mufaj = mas.mufaj
WHERE a.cim = 'Vuk' AND mas.oldal > a.oldal;
```

%% sql konyvtar 10ujra
Ki kölcsönözte ki **ugyanazt a könyvet többször** is? A diák neve, a könyv címe és a kölcsönzések száma jelenjen meg!
```sql
SELECT nev, cim, COUNT(*) AS alkalom
FROM diak
  INNER JOIN kolcsonzes ON diak.id = kolcsonzes.diakid
  INNER JOIN konyv ON kolcsonzes.konyvid = konyv.id
GROUP BY diak.id, nev, konyv.id, cim
HAVING COUNT(*) > 1;
```
