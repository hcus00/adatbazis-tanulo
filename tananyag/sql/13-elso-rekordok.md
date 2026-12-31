# Sorrendileg első rekordok
## LIMIT
```sql webshop
SELECT nev, ar
FROM termek
ORDER BY ar DESC
LIMIT 3;
```
A `LIMIT` az utasítás **legvégén** áll, és a rendezés **után** vágja le a sorokat.
@kulcs `LIMIT` előtt mindig rendezz, különben véletlenszerű sorokat kapsz!
Az Access `TOP` és a MariaDB `LIMIT` hasonló, de nem ugyanaz:
| | Access: `TOP 3` | MariaDB: `LIMIT 3`
| helye | a `SELECT` után | az utasítás végén
| holtverseny | az egyenlőket is hozza | pontosan 3 sor
## Kihagyás: a második legjobb
`LIMIT kihagyott, darab`, vagy olvashatóbban `LIMIT darab OFFSET kihagyott`. A **második** legdrágább termék:
```sql webshop
SELECT nev, ar
FROM termek
ORDER BY ar DESC
LIMIT 1, 1;
```
A számozás 0-tól indul: az első sor kihagyott száma 0. A webáruházak lapozása is így működik: a 3. oldal, 10 termékkel: `LIMIT 20, 10`.
## Mi van a holtversennyel?
A legolcsóbb írószer 150 forint. Ha ketten is lennének ennyi, a `LIMIT 1` csak az egyiket mutatná. Ha **mindet** látni akarod, a legkisebb értékhez hasonlíts segédlekérdezéssel (részletesen később):
```sql mozi
SELECT cim, korhatar
FROM film
WHERE korhatar = (SELECT MIN(korhatar) FROM film);
```
@hiba !mozi SELECT cim FROM film LIMIT 3 ORDER BY perc; || A `LIMIT` csak az utasítás legvégén állhat. || `… ORDER BY perc LIMIT 3;`
## Összefoglalás
- `ORDER BY … LIMIT n;`
- `LIMIT k, n`: k sor kihagyása után n sor.
- Holtversenynél a `LIMIT` nem hoz több sort.
- A legnagyobb **érték** `MAX`-szal, a hozzá tartozó **rekord** rendezéssel és `LIMIT`-tel kérdezhető le.

%% teszt
Melyik adja a **legfiatalabb** diák nevét?
- `SELECT nev FROM diak ORDER BY szuletett LIMIT 1;`
+ `SELECT nev FROM diak ORDER BY szuletett DESC LIMIT 1;`
- `SELECT nev FROM diak LIMIT 1;`
- `SELECT MAX(nev) FROM diak;`
= A legfiatalabb született legkésőbb.
%% teszt
Mely sorokat adja a `LIMIT 5, 3`?
- a 3., 4., 5. sort
- az első ötöt, majd hármat
+ a 6., 7., 8. sort
- az 5., 6., 7. sort
= Öt sort kihagy, utána hármat ad.
%% beiros
Írd be a hiányzó záradékot: csak a **4. sor** kell: `ORDER BY pont DESC ______;`
+ LIMIT 3, 1 | LIMIT 3,1 | LIMIT 1 OFFSET 3
~ Hány sort kell kihagyni?
= Három sort hagyunk ki, egyet kérünk.
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.suti
```sql mini
SELECT nev, ar
FROM suti
ORDER BY ar
LIMIT 1, 2;
```
%% sorrend
Állítsd össze: a két leghosszabb vígjáték.
> SELECT cim, perc
> FROM film
> WHERE mufaj = 'vígjáték'
> ORDER BY perc DESC
> LIMIT 2;
%% teszt
Három diák holtversenyben a legmagasabb. Hány sort ad: `ORDER BY magassag DESC LIMIT 1`?
+ 1
- 3
- 0
- hibát jelez
= A MariaDB pontosan annyit ad, amennyit kérsz. Az Access `TOP 1` mindhármat mutatná.
%% sql konyvtar
Melyik a könyvtár **legrégebbi** könyve? A címe, a szerzője és az évszáma jelenjen meg!
```sql
SELECT cim, szerzo, ev
FROM konyv
ORDER BY ev
LIMIT 1;
```
~ Növekvő sorrendben a legkisebb évszám áll elöl.
%% sql menhely
Melyik az **öt legrégebben érkezett** állat? A nevük, a fajuk és az érkezésük dátuma jelenjen meg!
```sql
SELECT nev, faj, erkezett
FROM allat
ORDER BY erkezett
LIMIT 5;
```
~ A legrégebben érkezett dátuma a legkisebb.
%% sql mozi
Melyik a **második leghosszabb** film? Csak a címe és a hossza kell.
```sql
SELECT cim, perc
FROM film
ORDER BY perc DESC
LIMIT 1, 1;
```
~ Hagyd ki az elsőt.
%% sql webshop hiba
A cél: a **3 legolcsóbb** olyan termék neve és ára, amelyből **legalább 100 darab** van raktáron. Javítsd ki!
```start
SELECT TOP 3 nev, ar
FROM termek
WHERE keszlet >= 100
ORDER BY ar;
```
```sql
SELECT nev, ar
FROM termek
WHERE keszlet >= 100
ORDER BY ar
LIMIT 3;
```
hely: A `TOP` az Access nyelvjárása.
~ Mi a `TOP` megfelelője MariaDB-ben, és hová kerül?
%% sql bajnoksag fo
Ki a bajnokság **három legfiatalabb kapusa**? A nevük és a születési dátumuk jelenjen meg, azonos dátumnál név szerint!
```sql
SELECT nev, szuletett
FROM jatekos
WHERE poszt = 'kapus'
ORDER BY szuletett DESC, nev
LIMIT 3;
```
~ Szűrés, rendezés, korlát: ebben a sorrendben.
