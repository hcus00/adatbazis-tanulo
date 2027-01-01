# Hiányzó adat
## A NULL
A `NULL` azt jelenti: **ismeretlen**. Nem 0, nem üres szöveg (`''`), nem hamis.
```sql konyvtar
SELECT id, kivitel
FROM kolcsonzes
WHERE visszahozta IS NULL;
```
@kulcs `IS NULL` és `IS NOT NULL`. Az `= NULL` hibaüzenet nélkül lefut, de soha nem ad eredményt.
## Háromértékű logika
Egy összehasonlítás eredménye SQL-ben háromféle lehet: igaz, hamis vagy **ismeretlen**. A `WHERE` csak az **igaz** sorokat tartja meg.
| Kifejezés | Eredmény
| `NULL = NULL` | `NULL`
| `NULL <> 5` | `NULL`
| `5 + NULL` | `NULL`
| `CONCAT('a', NULL)` | `NULL`
| `NULL AND FALSE` | 0 (hamis)
| `NULL OR TRUE` | 1 (igaz)
Az utolsó kettő logikus: akármi is az ismeretlen, az eredmény már eldőlt.
```sql mozi
SELECT NULL = NULL AS a, 5 + NULL AS b, NULL OR TRUE AS c;
```
## Helyettesítés
- `IFNULL(mezo, helyettes)`: ha a mező `NULL`, a helyettest adja.
- `COALESCE(a, b, c, …)`: az első nem `NULL` értéket adja.
```sql webshop
SELECT nev, IFNULL(email, 'nincs megadva') AS email
FROM vevo;
```
## A NULL az összesítésben
```sql menhely
SELECT COUNT(*) AS osszes, COUNT(adomany) AS ismert,
       AVG(adomany) AS atlag, AVG(IFNULL(adomany, 0)) AS nullaval
FROM orokbefogadas;
```
A kétféle átlag mást jelent! Az első az **ismert** adományoké, a második úgy veszi, hogy a többiek semmit nem adtak. Mindig a kérdés dönti el, melyik kell.
@hiba A tagadás elveszít sorokat || `WHERE gondozoid <> 4`: a gondozó nélküli állatok is kimaradnak, mert a `NULL <> 4` nem igaz. || `WHERE gondozoid <> 4 OR gondozoid IS NULL`
## Összefoglalás
- `NULL` = ismeretlen, vizsgálata `IS NULL`.
- Műveletben továbbterjed.
- `IFNULL`, `COALESCE` helyettesíti.
- Aggregáláskor kimarad, kivéve `COUNT(*)`.

%% teszt
Hány sort ad: `SELECT * FROM kolcsonzes WHERE visszahozta = NULL;`?
+ egyet sem
- a vissza nem hozottakat
- mindet
- hibát jelez
= Az `= NULL` eredménye mindig ismeretlen.
%% beiros
Mit ad vissza: `COALESCE(NULL, NULL, 8, 3)`?
+ 8
~ Balról az első ismert érték.
= 8
%% teszt
A `cel` mező értékei: 10, NULL, 20. Melyik igaz?
- `COUNT(*)` = 2
- `AVG(cel)` = 10
+ `COUNT(cel)` = 2 és `AVG(cel)` = 15
- `SUM(cel)` = NULL
= A `NULL` kimarad az összesítésből.
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.suti
```sql mini
SELECT nev, IFNULL(tomeg, 0) AS gramm
FROM suti
WHERE tomeg IS NULL OR tomeg < 90;
```
%% teszt
Hogyan keresed meg azokat az állatokat, amelyeknek **nem** a 2-es a gondozója, és azokat is, amelyeknek nincs gondozójuk?
- `WHERE gondozoid <> 2`
+ `WHERE gondozoid <> 2 OR gondozoid IS NULL`
- `WHERE NOT gondozoid = 2 AND gondozoid IS NULL`
- `WHERE gondozoid <> 2 AND NULL`
= A `NULL <> 2` eredménye ismeretlen, ezért külön fel kell venni.
%% beiros
Mi lesz `CONCAT('Kedves ', NULL)` eredménye?
+ NULL
~ Ismeretlennel összefűzve…
= Használj `IFNULL`-t: `CONCAT('Kedves ', IFNULL(nev, 'Vásárlónk'))`.
%% sql futas
Kik azok, akik **rajthoz álltak, de nem értek célba**? A futó neve és a táv neve (`tav`) jelenjen meg!
```sql
SELECT futo.nev, tav.nev AS tav
FROM futo
  INNER JOIN eredmeny ON futo.id = eredmeny.futoid
  INNER JOIN tav ON eredmeny.tavid = tav.id
WHERE cel IS NULL;
```
nevek: tav
~ A célba érkezés ideje hiányzik.
%% sql futas
Írd ki a **nők** nevét és egyesületét, név szerint! Akinek nincs egyesülete, ott `egyéni` álljon, az oszlop neve `egyesulet` legyen!
```sql
SELECT nev, IFNULL(egyesulet, 'egyéni') AS egyesulet
FROM futo
WHERE nem = 'nő'
ORDER BY nev;
```
nevek: egyesulet
~ `IFNULL(mezo, helyettes)`
%% sql menhely
Mely állatokat **nem Katona Péter** (2-es azonosító) gondozza? A **gondozó nélküliek** is szerepeljenek! Név és faj kell.
```sql
SELECT nev, faj
FROM allat
WHERE gondozoid <> 2 OR gondozoid IS NULL;
```
~ Mi történik a `NULL` értékekkel a `<>` feltételnél?
%% sql bajnoksag hiba
A cél: a **még le nem játszott** mérkőzések dátuma, kezdete. A lekérdezés üres. Javítsd ki!
```start
SELECT datum, kezdes
FROM merkozes
WHERE hazaigol = NULL OR hazaigol = 0 AND vendeggol = NULL;
```
```sql
SELECT datum, kezdes
FROM merkozes
WHERE hazaigol IS NULL;
```
hely: A `NULL` nem hasonlítható össze egyenlőséggel.
~ A le nem játszott mérkőzés gólja ismeretlen, nem nulla.
%% sql webshop fo
Készíts **fizetési kimutatást havonta** (2026. január–május): a hónap száma (`ho`), az összes rendelés száma (`osszes`), a kifizetetlenek száma (`tartozas`)! Hónap szerint rendezd!
```sql
SELECT MONTH(datum) AS ho, COUNT(*) AS osszes, COUNT(*) - COUNT(fizetve) AS tartozas
FROM rendeles
GROUP BY ho
ORDER BY ho;
```
nevek: ho, osszes, tartozas
~ A `COUNT(fizetve)` csak a kifizetetteket számolja.
~ Kifizetetlen = összes − kifizetett.
