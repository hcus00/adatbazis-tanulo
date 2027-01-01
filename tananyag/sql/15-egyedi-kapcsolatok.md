# Egyedi kapcsolatok
## LEFT JOIN: azok is, akiknek nincs párjuk
A `LEFT JOIN` a **bal oldali** (elsőként írt) tábla **minden** rekordját megtartja. Ha nincs párja, a másik tábla mezői `NULL` értéket kapnak.
```sql menhely
SELECT allat.nev AS allat, gondozo.nev AS gondozo
FROM allat LEFT JOIN gondozo ON allat.gondozoid = gondozo.id;
```
A `RIGHT JOIN` ugyanez fordítva: a jobb oldali tábla marad meg teljesen. A táblák felcserélésével mindig elég a `LEFT JOIN`.
## Akinek nincs párja
```sql konyvtar
SELECT nev, osztaly
FROM diak LEFT JOIN kolcsonzes ON diak.id = kolcsonzes.diakid
WHERE kolcsonzes.id IS NULL;
```
@kulcs „Aki soha…”, „amelyiknek nincs…”: `LEFT JOIN` + `WHERE másik.id IS NULL`.
## Feltétel az ON vagy a WHERE részben?
`INNER JOIN` esetén mindegy, `LEFT JOIN` esetén **nem**! Minden film, és mellette a március 8-i vetítései:
```sql mozi
SELECT cim, kezdes
FROM film LEFT JOIN vetites
  ON film.id = vetites.filmid AND datum = '2026-03-08'
ORDER BY cim, kezdes;
```
Ha a dátum a `WHERE` részbe kerülne, azok a filmek kiesnének, amelyeknek aznap nincs vetítésük: ott a `datum` értéke `NULL`.
@hiba A LEFT JOIN úgy viselkedik, mint az INNER JOIN || A `WHERE` részben a jobb oldali táblára adtál feltételt, ez a párt nem találó (`NULL`) sorokat kiszűri. || Tedd a feltételt az `ON` részbe.
## Egy tábla kétszer
A mérkőzésnek hazai és vendég csapata is van. A `csapat` táblát kétszer kapcsoljuk, két **álnévvel**:
```sql bajnoksag
SELECT fordulo, h.nev AS hazai, v.nev AS vendeg, hazaigol, vendeggol
FROM merkozes
  INNER JOIN csapat AS h ON merkozes.hazaiid = h.id
  INNER JOIN csapat AS v ON merkozes.vendegid = v.id;
```
## „Ugyanaz, mint…”: a tábla két példánya
Ki írta az Abigélt, és mit írt még? Az egyik példányban (`a`) megkeressük az ismert könyvet, a másikból (`b`) kiírjuk a vele azonos szerzőjűeket:
```sql konyvtar
SELECT b.cim, b.ev
FROM konyv AS a INNER JOIN konyv AS b ON a.szerzo = b.szerzo
WHERE a.cim = 'Abigél' AND b.cim <> 'Abigél';
```
Az érettségin gyakori az ilyen kérdés: „ugyanabban az évben, mint…”, „vele azonos csapatban”.
## Más feltétel az illesztésben
Az `ON` után bármilyen feltétel állhat. Azonos településen lakó 10.A-s párok, mindegyik pár egyszer:
```sql konyvtar
SELECT a.nev AS egyik, b.nev AS masik, a.telepules
FROM diak AS a INNER JOIN diak AS b
  ON a.telepules = b.telepules AND a.id < b.id
WHERE a.osztaly = '10.A' AND b.osztaly = '10.A';
```
Az `a.id < b.id` kizárja, hogy valaki saját magával párosodjon, vagy egy pár kétszer szerepeljen.
## Összefoglalás
- `LEFT JOIN`: a bal oldali tábla minden rekordja marad.
- Nincs párja: `IS NULL` a másik tábla kulcsára.
- Ugyanaz a tábla kétszer: két álnév.
- `LEFT JOIN` mellett a jobb oldali tábla feltétele az `ON` részbe való.

%% teszt
Hány sort ad: `film LEFT JOIN vetites`, ha 20 film és 186 vetítés van, és 2 filmet nem vetítenek?
- 20
- 186
+ 188
- 206
= A 186 pár, és a két pár nélküli film egy-egy sorral.
%% teszt
Melyik keresi meg azokat a termékeket, amelyeket soha nem rendeltek?
- `termek INNER JOIN tetel … WHERE tetel.termekid IS NULL`
+ `termek LEFT JOIN tetel … WHERE tetel.termekid IS NULL`
- `tetel LEFT JOIN termek … WHERE termek.id IS NULL`
- `termek LEFT JOIN tetel … WHERE db = 0`
= Az összes termék kell, és közülük a pár nélküliek.
%% beiros
Mi kerül a jobb oldali tábla mezőibe `LEFT JOIN` esetén, ha nincs pár?
+ NULL
~ A hiányzó adat jele.
= Ezt vizsgáljuk az `IS NULL` feltétellel.
%% eredmeny
A `suti` és az `eladas` tábla: melyik süteménynek nincs eladása? Írj `-` jelet, ahol `NULL` van!
abra: adatlap:mini.eladas
```sql mini
SELECT nev, eladas.db
FROM suti LEFT JOIN eladas ON suti.id = eladas.sutiid AND nap = 'szerda'
WHERE ar < 800
ORDER BY nev;
```
rejt: 1,2; 2,2; 3,2; 4,2
%% teszt
Miért kell két álnév, ha a `csapat` tábla kétszer szerepel?
+ Hogy meg lehessen különböztetni a két példány mezőit.
- Mert a tábla neve túl hosszú.
- Mert különben törlődik a tábla.
- Nem kell, csak szokás.
= Álnév nélkül a `csapat.nev` nem egyértelmű, és a kiszolgáló hibát jelez.
%% sql konyvtar
Melyik könyveket **nem vitte ki még senki**? A szerző és a cím jelenjen meg, szerző szerint!
```sql
SELECT szerzo, cim
FROM konyv LEFT JOIN kolcsonzes ON konyv.id = kolcsonzes.konyvid
WHERE kolcsonzes.id IS NULL
ORDER BY szerzo;
```
~ `LEFT JOIN`, utána `IS NULL`.
%% sql menhely
Írd ki **minden kutya** nevét, és mellé a **gondozója nevét** (`gondozo`), ha van! Azok a kutyák is szerepeljenek, amelyeknek nincs gondozójuk.
```sql
SELECT allat.nev, gondozo.nev AS gondozo
FROM allat LEFT JOIN gondozo ON allat.gondozoid = gondozo.id
WHERE faj = 'kutya';
```
nevek: gondozo
~ A `faj` a bal oldali tábla mezője, ezért maradhat a `WHERE` részben.
%% sql bajnoksag
Hol játszott a **Bajai Halászok** idegenben? A dátum és a **hazai csapat** neve, városa jelenjen meg, dátum szerint!
```sql
SELECT datum, h.nev, h.varos
FROM merkozes
  INNER JOIN csapat AS h ON merkozes.hazaiid = h.id
  INNER JOIN csapat AS v ON merkozes.vendegid = v.id
WHERE v.nev = 'Bajai Halászok'
ORDER BY datum;
```
~ Két példány kell a `csapat` táblából: egy a hazainak, egy a vendégnek.
%% sql mozi hiba
A cél: **minden terem** neve, és mellette a **2026. március 4-i** vetítések kezdete. A **Dajka** teremnek is szerepelnie kell, akkor is, ha aznap üres. Javítsd ki!
```start
SELECT nev, kezdes
FROM terem LEFT JOIN vetites ON terem.id = vetites.teremid
WHERE datum = '2026-03-04';
```
```sql
SELECT nev, kezdes
FROM terem LEFT JOIN vetites
  ON terem.id = vetites.teremid AND datum = '2026-03-04';
```
hely: A dátumfeltétel rossz helyen van.
~ Mi a `datum` értéke annál a teremnél, amelynek nincs párja?
%% sql bajnoksag fo
Készíts eredménylistát a **már lejátszott** mérkőzésekből: `fordulo`, `hazai`, `vendeg` és `eredmeny` (például `2:1`), forduló, azon belül a hazai csapat neve szerint!
```sql
SELECT fordulo, h.nev AS hazai, v.nev AS vendeg, CONCAT(hazaigol, ':', vendeggol) AS eredmeny
FROM merkozes
  INNER JOIN csapat AS h ON merkozes.hazaiid = h.id
  INNER JOIN csapat AS v ON merkozes.vendegid = v.id
WHERE hazaigol IS NOT NULL
ORDER BY fordulo, h.nev;
```
nevek: hazai, vendeg, eredmeny
~ A le nem játszott mérkőzéseknél a gólok `NULL` értékűek.
~ Összefűzés: `CONCAT(hazaigol, ':', vendeggol)`
