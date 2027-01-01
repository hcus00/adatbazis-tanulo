# Vegyes gyakorlófeladatok (SQL)
## Stratégia az emelt szintű feladathoz
Az emelt szintű gyakorlati vizsgán az adatbázis-feladat **35 pontot** ér a 120-ból. Tervezz rá nagyjából **70 percet**. Rácsot nem használhatsz, csak SQL-utasításokat.
1. **Olvasd végig** az egészet, és rajzold le a táblákat a kapcsolatokkal.
2. **Futtasd a kapott .sql fájlt** (1. feladat). Pont nem jár érte, de erre épül minden: ellenőrizd, hogy megvan-e az összes tábla, vannak-e bennük rekordok, és jók-e az ékezetek.
3. **Haladj sorban**, de ne ragadj le: öt perc után lépj tovább, később visszatérhetsz.
4. **Minden lekérdezést azonnal ments** a feladat végén megadott nevű .sql fájlba, például `3majus.sql`. Csak a fájl tartalmát értékelik.
5. **Részpont is pont:** ha a rendezés vagy egy illesztés megvan, írd be akkor is, ha az egész nem tökéletes.
@kulcs A pontozás tételes: a félkész, sőt a hibaüzenettel leálló lekérdezés jó részletei is pontot érnek. Azt is mentsd el!
## Ellenőrző kérdések
- Csak a **kért oszlopok** szerepelnek, a kért **névvel**?
- A feltétel a **szövegben megadott** adatból indul, nem egy kikeresett azonosítóból?
- Ismétlődik-e, aminek nem kellene (`DISTINCT`)?
- `INNER` vagy `LEFT JOIN` kell?
- `WHERE` vagy `HAVING`?
- Mi történik a `NULL` értékekkel?
@hiba Pontlevonás a jó eredmény ellenére || A feladat így szól: „a Számológép áránál drágább termékek”, te viszont ezt írtad: `WHERE ar > 5490`. Más adatokkal ez már rossz. || Az ismert adatot (a nevet) írd be, a többit számoltasd ki segédlekérdezéssel.

%% teszt
„Listázza ki azokat a diákokat, akik legalább három táborba jelentkeztek!” Mire van szükség?
+ `GROUP BY`, `HAVING COUNT(*) >= 3`
- `WHERE COUNT(*) >= 3`
- `ORDER BY`, `LIMIT 3`
- `DISTINCT` és `LIMIT 3`
= Diákonként csoportosítunk, és a csoport méretére szűrünk.
%% teszt
„Minden szoba foglalásainak száma, a nem foglaltaké is.” Melyik a jó?
- `INNER JOIN`, `COUNT(*)`
- `LEFT JOIN`, `COUNT(*)`
+ `LEFT JOIN`, `COUNT(foglalas.id)`
- `INNER JOIN`, `COUNT(foglalas.id)`
= `LEFT JOIN` nélkül kimaradnak a nem foglalt szobák, `COUNT(*)` esetén pedig 1 lenne náluk 0 helyett.
%% teszt
Melyik lekérdezés adja meg **helyesen** a legolcsóbb pizza nevét, ha több is lehet ilyen?
- `SELECT nev, MIN(ar) FROM pizza;`
- `SELECT nev FROM pizza WHERE ar = MIN(ar);`
+ `SELECT nev FROM pizza WHERE ar = (SELECT MIN(ar) FROM pizza);`
- `SELECT nev FROM pizza ORDER BY ar;`
= A segédlekérdezés megadja a legkisebb árat, a külső pedig az összes ilyen árút.
%% sorrend
Állítsd össze: futáronként az április 15. utáni rendelések száma, csökkenő sorrendben.
> SELECT nev, COUNT(*) AS db
> FROM futar INNER JOIN rendeles ON futar.id = rendeles.futarid
> WHERE datum > '2026-04-15'
> GROUP BY futar.id, nev
> ORDER BY db DESC;
%% sql pizzeria
Átlagosan **hány percet** kellett várni a kiszállításra (a felvételtől az átadásig) az egyes **futároknál**? A futár neve és az `atlagperc` jelenjen meg, **egészre** kerekítve, a leggyorsabbal kezdve! A még át nem adott rendelések ne számítsanak.
```sql
SELECT nev, ROUND(AVG(TIME_TO_SEC(TIMEDIFF(atadas, felvetel)) / 60)) AS atlagperc
FROM futar INNER JOIN rendeles ON futar.id = rendeles.futarid
WHERE atadas IS NOT NULL
GROUP BY futar.id, nev
ORDER BY atlagperc;
```
nevek: atlagperc
~ Egy rendelés ideje percben: `TIME_TO_SEC(TIMEDIFF(atadas, felvetel)) / 60`.
%% sql tabor
Mely **táborokban maradt még szabad hely**? A tábor neve és a `szabad` helyek száma jelenjen meg, a legtöbbel kezdve! Az a tábor is számít, amelyre **senki** nem jelentkezett.
```sql
SELECT nev, ferohely - COUNT(diakid) AS szabad
FROM tabor LEFT JOIN jelentkezes ON tabor.id = jelentkezes.taborid
GROUP BY tabor.id, nev, ferohely
HAVING szabad > 0
ORDER BY szabad DESC;
```
nevek: szabad
~ `LEFT JOIN`, mert a jelentkező nélküli tábor is kell.
~ Szabad helyek: férőhely mínusz a jelentkezők száma.
%% sql autoberlo
Kik béreltek már **legalább öt különböző márkájú** autót? A nevük és a `markak` száma jelenjen meg, név szerint!
```sql
SELECT nev, COUNT(DISTINCT marka) AS markak
FROM ugyfel
  INNER JOIN berles ON ugyfel.id = berles.ugyfelid
  INNER JOIN auto ON berles.rendszam = auto.rendszam
GROUP BY ugyfel.id, nev
HAVING markak >= 5
ORDER BY nev;
```
nevek: markak
~ `COUNT(DISTINCT marka)`
%% sql szalloda
Mely szobák voltak **szabadok 2026. június 20-án éjszaka**? A szám, a típus és az ár jelenjen meg, szobaszám szerint! (Foglalt, ha az érkezés legkésőbb aznap, a távozás pedig később van.)
```sql
SELECT szam, tipus, ar
FROM szoba
WHERE id NOT IN (
  SELECT szobaid
  FROM foglalas
  WHERE erkezes <= '2026-06-20' AND tavozas > '2026-06-20'
)
ORDER BY szam;
```
~ Előbb a foglalt szobákat keresd meg.
%% sql futas fo
Készítsd el a **Félmaraton** eredménylistáját! Jelenjen meg a futó neve, a születési éve, az `egyesulet` (ha nincs, akkor `egyéni`) és az `ido` (a futás ideje)! Csak a **célba érkezettek** szerepeljenek, a leggyorsabbal kezdve, az **első tíz**.
```sql
SELECT futo.nev, szulev, IFNULL(egyesulet, 'egyéni') AS egyesulet, TIMEDIFF(cel, rajt) AS ido
FROM futo
  INNER JOIN eredmeny ON futo.id = eredmeny.futoid
  INNER JOIN tav ON eredmeny.tavid = tav.id
WHERE tav.nev = 'Félmaraton' AND cel IS NOT NULL
ORDER BY ido
LIMIT 10;
```
nevek: egyesulet, ido
~ Az idő: `TIMEDIFF(cel, rajt)`.
~ A célba nem érők kiszűrése nélkül ők kerülnének az elejére.
