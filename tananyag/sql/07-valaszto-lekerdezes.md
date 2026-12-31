# Választó lekérdezések
## Egy SELECT utasítás részei
| Rész | Kérdés | Kötelező?
| `SELECT` | mely oszlopok? | igen
| `FROM` | melyik táblából? | szinte mindig
| `WHERE` | mely rekordok? | nem
| `GROUP BY` | milyen csoportok? | nem
| `HAVING` | mely csoportok? | nem
| `ORDER BY` | milyen sorrend? | nem
| `LIMIT` | hány sor? | nem
@kulcs Ebben a sorrendben írjuk őket. Ami nem kell, kimarad, de a sorrend nem cserélhető fel.
A kiszolgáló **más sorrendben dolgozik**: `FROM` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `ORDER BY` → `LIMIT`. Ezért nem használhatod a `WHERE` részben azt az új oszlopnevet, amelyet a `SELECT` csak később hoz létre.
## Az oszlop átnevezése: AS
```sql konyvtar
SELECT cim AS 'A könyv címe', oldal AS oldalszam
FROM konyv;
```
Ha a név szóközt tartalmaz, tedd aposztrófok vagy fordított aposztrófok (AltGr + 7) közé.
@hiba !webshop SELECT nev, ar*0.8 AS akcios FROM termek WHERE akcios < 500; || A `WHERE` hamarabb fut le, mint ahogy az `akcios` név létrejönne. || Írd a feltételbe a kifejezést: `WHERE ar*0.8 < 500`.
## Ismétlődések nélkül: DISTINCT
Milyen településekről járnak diákok az iskolába?
```sql konyvtar
SELECT DISTINCT telepules
FROM diak
ORDER BY telepules;
```
A `DISTINCT` az eredmény **teljes sorait** hasonlítja össze, nem csak az első mezőt.
## Lekérdezés tábla nélkül
A `SELECT` számolásra is jó, így gyorsan kipróbálhatsz egy függvényt:
```sql konyvtar
SELECT 17 * 3 AS szorzat, YEAR('2026-05-14') AS ev;
```
## Beadás
Az érettségin a feladat megadja, hova kerüljenek a megoldások: általában egy `.sql` fájlba, a feladat sorszámát jelző megjegyzéssel. Mindig az **utasítást** másold, és pontosvesszővel zárd le.
## Összefoglalás
- `AS`: az oszlop új neve az eredményben.
- `DISTINCT`: egyforma sorok csak egyszer.
- A `WHERE` nem ismeri az `AS` után megadott nevet.
- A leírás és a végrehajtás sorrendje eltér.

%% teszt
Melyik rész áll közvetlenül a `WHERE` előtt?
- `ORDER BY`
+ `FROM`
- `LIMIT`
- `HAVING`
= Előbb megmondjuk, honnan, aztán, hogy mely rekordok kellenek.
%% teszt
Mit ad vissza: `SELECT DISTINCT osztaly, telepules FROM diak;`?
- minden osztályt egyszer
- minden települést egyszer
+ minden különböző osztály–település párt egyszer
- hibaüzenetet
= A `DISTINCT` a teljes sorra vonatkozik.
%% beiros
Melyik szóval adsz új nevet egy oszlopnak?
+ AS
~ Két betű.
= A MariaDB-ben el is hagyható, de kiírva érthetőbb.
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.eladas
```sql mini
SELECT DISTINCT nap
FROM eladas
WHERE db > 2;
```
%% teszt
Miért hibás? `SELECT nev, ar*2 AS dupla FROM termek WHERE dupla > 1000;`
- Az `AS` szó felesleges.
- Szorozni nem lehet lekérdezésben.
+ A `WHERE` végrehajtásakor a `dupla` név még nem létezik.
- Hiányzik a `DISTINCT`.
= Így jó: `WHERE ar*2 > 1000`. Az `ORDER BY dupla` viszont működne.
%% sorrend
A végrehajtás sorrendjében rakd egymás alá!
> FROM
> WHERE
> SELECT
> ORDER BY
> LIMIT
%% sql mozi
Milyen **műfajú** filmek vannak a mozi műsorán? Minden műfaj egyszer szerepeljen, ábécérendben!
```sql
SELECT DISTINCT mufaj
FROM film
ORDER BY mufaj;
```
~ Az ismétlődést a `DISTINCT` szünteti meg.
%% sql bajnoksag
Írd ki a csapatok nevét `Csapat`, alapítási évét `Alapítva` oszlopnévvel, a legrégebbivel kezdve!
```sql
SELECT nev AS Csapat, alapitva AS Alapítva
FROM csapat
ORDER BY alapitva;
```
nevek: Csapat, Alapítva
~ Új oszlopnév: `mező AS név`.
%% sql webshop
Mely városokban laknak azok a vevőink, akiknek **nem ismerjük az e-mail-címét**? Minden város egyszer szerepeljen!
```sql
SELECT DISTINCT varos
FROM vevo
WHERE email IS NULL;
```
~ Üres mező: `IS NULL`.
%% sql konyvtar fo
Készíts listát a könyvtár **1900 után megjelent regényeinek szerzőiről**! Az oszlop neve `Szerző` legyen, minden szerző egyszer szerepeljen, ábécérendben!
```sql
SELECT DISTINCT szerzo AS Szerző
FROM konyv
WHERE mufaj = 'regény' AND ev > 1900
ORDER BY szerzo;
```
nevek: Szerző
~ Két feltétel, átnevezés, ismétlődés nélkül, rendezve.
