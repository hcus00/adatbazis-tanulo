# Logikai műveletek
## AND, OR, NOT
| A | B | A AND B | A OR B | NOT A
| igaz | igaz | igaz | igaz | hamis
| igaz | hamis | hamis | igaz | hamis
| hamis | igaz | hamis | igaz | igaz
| hamis | hamis | hamis | hamis | igaz
```sql konyvtar
SELECT nev, osztaly, telepules
FROM diak
WHERE telepules = 'Kalocsa' AND osztaly = '9.A';
```
@hiba !konyvtar SELECT nev FROM diak WHERE osztaly = '9.A' OR '9.B' AND; || Az `OR` mindkét oldalán **teljes** feltételnek kell állnia, a végén pedig nem maradhat lógó `AND`. || `WHERE osztaly = '9.A' OR osztaly = '9.B'`
Alattomosabb, hogy az `osztaly = '9.A' OR '9.B'` hibaüzenet nélkül lefut, csak rossz eredményt ad. Minden feltételnél írd ki újra a mező nevét!
## Műveleti sorrend
A `NOT` a legerősebb, utána az `AND`, végül az `OR`. Mint a matematikában: az `AND` a „szorzás”, az `OR` az „összeadás”.
A cél: kalocsai diákok a 9.A **vagy** a 9.B osztályból. Ez **rossz**:
```sql konyvtar
SELECT nev, osztaly, telepules
FROM diak
WHERE telepules = 'Kalocsa' AND osztaly = '9.A' OR osztaly = '9.B';
```
Minden 9.B-s benne van, akárhol lakik. A helyes megoldáshoz **zárójel** kell:
```sql konyvtar
SELECT nev, osztaly, telepules
FROM diak
WHERE telepules = 'Kalocsa'
  AND (osztaly = '9.A' OR osztaly = '9.B');
```
@kulcs Ha AND és OR is van a feltételben, zárójelezz!
## Tagadás: De Morgan-azonosságok
- `NOT (A AND B)` ugyanaz, mint `NOT A OR NOT B`
- `NOT (A OR B)` ugyanaz, mint `NOT A AND NOT B`
„Nem igaz, hogy regény vagy mese” = nem regény **és** nem mese.
```sql konyvtar
SELECT cim, mufaj
FROM konyv
WHERE NOT (mufaj = 'regény' OR mufaj = 'mese');
```
## Összefoglalás
- Az `AND` erősebb az `OR`-nál, a zárójel felülírja.
- Minden részfeltétel legyen teljes.
- Tagadáskor az `AND` és az `OR` helyet cserél.

%% teszt
Hogyan értelmezi a MariaDB: `A OR B AND C`?
- `(A OR B) AND C`
+ `A OR (B AND C)`
- hibát jelez
= Az `AND` erősebb, mint a szorzás az összeadásnál.
%% teszt
Melyik egyenértékű: `NOT (ar > 1000 AND keszlet = 0)`?
- `ar <= 1000 AND keszlet <> 0`
+ `ar <= 1000 OR keszlet <> 0`
- `ar > 1000 OR keszlet = 0`
- `ar < 1000 OR keszlet = 0`
= De Morgan: a tagadásnál az `AND`-ből `OR` lesz, és mindkét feltétel megfordul.
%% teszt
Mi a baj ezzel: `WHERE mufaj = 'akció' OR 'horror'`?
+ A második oldal nem teljes feltétel, hiányzik a `mufaj =`.
- `AND` kellene.
- Nem lehet két műfajra szűrni.
- Semmi, ez helyes.
= Ráadásul hibaüzenetet sem kapsz, csak rossz eredményt.
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.suti
```sql mini
SELECT nev, ar
FROM suti
WHERE dios = 1 OR ar > 800 AND tomeg < 125;
```
%% beiros
`x = 5` esetén mi az értéke: `x > 3 AND NOT x > 7`? (igaz vagy hamis)
+ igaz | true | 1
~ 5 > 3 igaz. 5 > 7 hamis, a tagadása tehát igaz.
= igaz ÉS igaz = igaz.
%% sorrend
Állítsd össze: a 90 percnél rövidebb animációk **és** vígjátékok.
> SELECT cim FROM film
> WHERE perc < 90
>   AND (mufaj = 'animáció'
>   OR mufaj = 'vígjáték');
%% sql webshop
Keressük a **2000 Ft-nál olcsóbb**, **raktáron lévő** `írószer` vagy `geometria` kategóriájú termékeket: név, kategória, ár!
```sql
SELECT nev, kategoria, ar
FROM termek
WHERE ar < 2000 AND keszlet > 0
  AND (kategoria = 'írószer' OR kategoria = 'geometria');
```
~ Három feltételcsoport van, köztük AND.
~ A két kategória zárójelbe kerüljön, vagy használj `IN`-t.
%% sql mozi hiba
A cél: a **szinkronos drámák és thrillerek** (cím, műfaj). Az eredményben feliratos film is van. Javítsd ki!
```start
SELECT cim, mufaj
FROM film
WHERE mufaj = 'dráma' OR mufaj = 'thriller' AND szinkronos;
```
```sql
SELECT cim, mufaj
FROM film
WHERE (mufaj = 'dráma' OR mufaj = 'thriller') AND szinkronos;
```
hely: A műveleti sorrend miatt a feltétel mást jelent.
~ Mihez tartozik most a `szinkronos` feltétel?
%% sql menhely
Add meg azokat az állatokat, amelyek **nem kutyák**, és **nem is oltottak**: név, faj, tömeg!
```sql
SELECT nev, faj, tomeg
FROM allat
WHERE faj <> 'kutya' AND NOT oltott;
```
~ Mindkét tagadás egyszerre teljesüljön.
%% sql webshop fo
A raktár újrarendelési listája: minden **50 darabnál kisebb** készletű termék kell, **kivéve** a `táska` kategóriát, és azokat, amelyek **5000 Ft-nál drágábbak**. Jelenjen meg a név, a kategória, az ár és a készlet, készlet, azon belül név szerint!
```sql
SELECT nev, kategoria, ar, keszlet
FROM termek
WHERE keszlet < 50
  AND NOT (kategoria = 'táska' OR ar > 5000)
ORDER BY keszlet, nev;
```
~ A kivétel két dologra vonatkozik: ha bármelyik igaz, a termék kimarad.
~ `NOT (… OR …)`
