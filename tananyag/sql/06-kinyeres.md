# Adatok kinyerése a táblákból
## Az első SELECT
Egy tábla minden adata:
```sql mozi
SELECT * FROM film;
```
A `*` minden mezőt jelent. Ismerkedéshez jó, a feladatokban viszont a kért mezőket sorold fel:
```sql mozi
SELECT cim, perc
FROM film;
```
Az oszlopok a felsorolás sorrendjében jelennek meg.
@kulcs `SELECT` mit, `FROM` honnan. A lekérdezés soha nem módosítja a táblát.
## Szűrés: WHERE
Amit Accessben a szűrővel vagy a Feltétel sorral állítottál be, azt itt a `WHERE` végzi:
```sql mozi
SELECT cim, perc
FROM film
WHERE mufaj = 'vígjáték';
```
A szöveg **aposztrófok** között áll. A feltételben használt mezőt nem kötelező megjeleníteni.
@hiba !mozi SELECT cim FROM film WHERE mufaj = vígjáték; || Aposztróf nélkül a kiszolgáló azt hiszi, hogy a `vígjáték` egy mező neve. || `WHERE mufaj = 'vígjáték'`
## Rendezés: ORDER BY
```sql mozi
SELECT cim, perc
FROM film
ORDER BY perc DESC;
```
A `DESC` csökkenő sorrend. Növekvőhöz semmit sem kell írni (vagy `ASC`).
## Keresés: LIKE
```sql mozi
SELECT cim
FROM film
WHERE cim LIKE '%kincs%';
```
A `%` akárhány karaktert helyettesít, mint Accessben a csillag. Erről bővebben a szövegeknél lesz szó.
## phpMyAdmin: gombokkal is lehet
A **Tartalom** fülön a fejlécekre kattintva rendezhetsz, a **Keresés** fülön szűrhetsz. A felület fölül kiírja a hozzá tartozó SQL-utasítást: ebből sokat lehet tanulni. Az érettségin azonban az **utasítást** kell beadnod, nem a képernyőn látott eredményt.
## Összefoglalás
- `SELECT` mezők `FROM` tábla `WHERE` feltétel `ORDER BY` rendezés`;`
- Ez a sorrend kötelező.
- Szöveg aposztrófok között.
- `DESC`: csökkenő.

%% teszt
Melyik a helyes sorrend?
+ `SELECT … FROM … WHERE … ORDER BY …`
- `FROM … SELECT … WHERE … ORDER BY …`
- `SELECT … WHERE … FROM … ORDER BY …`
- `SELECT … FROM … ORDER BY … WHERE …`
= A záradékok sorrendje kötött.
%% teszt
Hibaüzenet: `Unknown column 'Kalocsa' in 'where clause'`. Mi a hiba?
- Nincs kalocsai diák.
+ Lemaradt az aposztróf a szöveg körül.
- Nincs ilyen tábla.
- Hiányzik a rendezés.
= Aposztróf nélkül mezőnévnek számít.
%% beiros
Milyen szóval kérsz **csökkenő** sorrendet?
+ DESC
~ A *descending* rövidítése.
= `ORDER BY perc DESC`
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.suti
```sql mini
SELECT nev, ar
FROM suti
WHERE ar < 700
ORDER BY ar;
```
%% sorrend
Állítsd össze: a 10.A-sok neve ábécérendben.
> SELECT nev
> FROM diak
> WHERE osztaly = '10.A'
> ORDER BY nev;
%% sql konyvtar
Jelenítsd meg a könyvek **szerzőjét** és **címét**, szerző szerint rendezve!
```sql
SELECT szerzo, cim
FROM konyv
ORDER BY szerzo;
```
~ Sorold fel a két mezőt a kért sorrendben, vesszővel elválasztva.
%% sql konyvtar
Kik laknak **Hajóson**? A nevük és az osztályuk jelenjen meg!
```sql
SELECT nev, osztaly
FROM diak
WHERE telepules = 'Hajós';
```
~ A települést csak a feltételben használd.
%% sql webshop hiba
A cél: a **füzet** kategóriájú termékek neve és ára, ár szerint csökkenően. Három hiba is van benne!
```start
SELECT nev ar
FROM termek
ORDER BY ar DESC
WHERE kategoria = füzet;
```
```sql
SELECT nev, ar
FROM termek
WHERE kategoria = 'füzet'
ORDER BY ar DESC;
```
hely: A felsorolás, a záradékok sorrendje és a szöveg írásmódja.
~ Vessző nélkül az `ar` a `nev` mező új neve lesz!
%% sql menhely fo
A menhely honlapjára a **macskák** adatai kellenek: név, nem, születési dátum, tömeg, **a legnehezebbel kezdve**!
```sql
SELECT nev, nem, szuletett, tomeg
FROM allat
WHERE faj = 'macska'
ORDER BY tomeg DESC;
```
~ Szűrés, majd rendezés.
