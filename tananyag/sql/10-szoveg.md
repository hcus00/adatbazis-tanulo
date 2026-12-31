# Szöveg mezőtípus és mintaillesztés
## Egyezés
Magyar egybevetés (`utf8_hungarian_ci`) mellett a kis- és nagybetű egyenlőnek számít, sőt a rövid és hosszú magánhangzó is (`a = á`, `ö = ő`, de `o <> ö`):
```sql konyvtar
SELECT cim FROM konyv
WHERE szerzo = 'szabó magda';
```
## Relációs jelek szövegnél
A `<`, `>`, `<=`, `>=` és a `BETWEEN` szövegnél az **ábécérendet** (az egybevetés sorrendjét) követi, a `<>` pedig minden eltérő értéket megad:
```sql konyvtar
SELECT nev, telepules
FROM diak
WHERE nev >= 'K' AND nev < 'N' AND telepules <> 'Kalocsa'
ORDER BY nev;
```
Ez a K, L és M kezdetű neveket adja. A `BETWEEN 'K' AND 'M'` kihagyná például a Molnárt, mert az az „M” után áll.
@hiba `WHERE osztaly > '9'` nem találja a 10.A-t || Szövegnél karakterenként hasonlítunk: az „1” kisebb, mint a „9”, ezért `'10.A' < '9.A'`. || Mintával szűrj (`osztaly NOT LIKE '9.%'`), a számot pedig szám típusú mezőben tárold.
## LIKE
| Jel | Jelentése | Accessben
| `%` | akárhány karakter (nulla is) | `*`
| `_` | pontosan egy karakter | `?`
```sql konyvtar
SELECT nev, osztaly
FROM diak
WHERE nev LIKE 'Sz%' AND osztaly LIKE '9._';
```
| Minta | Jelentése
| `'Sz%'` | Sz-szel kezdődik
| `'%né'` | né-re végződik
| `'%kert%'` | valahol tartalmazza
| `'_____'` | pontosan öt karakteres
| `'_a%'` | a második karaktere a
@kulcs A `%` és a `_` csak `LIKE` után különleges. Az `=` után közönséges karakterek.
Ha magát a százalékjelet keresed, tegyél elé fordított perjelet: `LIKE '%50\%%'`.
## Szövegfüggvények
| Függvény | Mit ad? | Példa
| `CONCAT(a, b, …)` | összefűzés | `CONCAT('a', '-', 'b')` → `a-b`
| `CHAR_LENGTH(s)` | hossz karakterben | `CHAR_LENGTH('őz')` → 2
| `LEFT(s, n)`, `RIGHT(s, n)` | eleje, vége | `LEFT('10.A', 2)` → `10`
| `SUBSTRING(s, honnan, hány)` | részlet, 1-től számozva | `SUBSTRING('alma', 2, 2)` → `lm`
| `LOCATE(mit, miben)` | első előfordulás helye, 0, ha nincs | `LOCATE(' ', 'Kis Pál')` → 4
| `UPPER(s)`, `LOWER(s)` | nagybetűs, kisbetűs |
| `REPLACE(s, mit, mire)` | csere |
```sql konyvtar
SELECT CONCAT(szerzo, ': ', cim) AS konyv, CHAR_LENGTH(cim) AS hossz
FROM konyv
WHERE CHAR_LENGTH(cim) > 20;
```
A `LENGTH` **bájtokat** számol, az ékezetes betűknél ezért többet ad: `LENGTH('őz')` = 3. Szöveghosszhoz mindig a `CHAR_LENGTH` kell.
@hiba A `'Kis' + 'Pál'` eredménye 0 || A MariaDB-ben a `+` csak számokat ad össze, a szöveget számmá próbálja alakítani. || Összefűzéshez: `CONCAT('Kis', ' ', 'Pál')`.
## Vezetéknév, keresztnév
A vezetéknév az első szóközig tart:
```sql konyvtar
SELECT nev, LEFT(nev, LOCATE(' ', nev) - 1) AS vezeteknev
FROM diak
ORDER BY nev;
```
## Összefoglalás
- `<`, `>` szövegnél: ábécérend.
- `LIKE` + `%` (akárhány) és `_` (egy).
- Összefűzés: `CONCAT`, nem `+`.
- Hossz: `CHAR_LENGTH`, nem `LENGTH`.
- A karakterek számozása 1-től indul.

%% teszt
Melyik minta illeszkedik pontosan a **négybetűs, k-val kezdődő** szavakra?
- `'k%'`
+ `'k___'`
- `'k____'`
- `'%k___'`
= Egy k, utána három `_`.
%% beiros
Mennyi `CHAR_LENGTH('szőlő')`?
+ 5 | öt
~ Betűket számol, nem bájtokat.
= 5 karakter. A `LENGTH` 7-et adna, mert az ő két bájt.
%% beiros
Mit ad vissza: `SUBSTRING('adatbazis', 5, 3)`?
+ baz | 'baz'
~ Az ötödik karaktertől három darabot.
= a-d-a-t-**b-a-z**-i-s
%% teszt
Hogyan írod ki `Név (osztály)` alakban a diákokat?
- `nev + ' (' + osztaly + ')'`
+ `CONCAT(nev, ' (', osztaly, ')')`
- `nev & ' (' & osztaly & ')'`
- `CONCAT(nev (osztaly))`
= Az `&` az Access jele, a `+` MariaDB-ben számokat ad össze.
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.suti
```sql mini
SELECT nev, LEFT(nev, 2) AS eleje
FROM suti
WHERE nev LIKE '%s%o%';
```
%% teszt
Mit talál meg: `WHERE nev = 'K%'`?
- a K betűs neveket
+ csak azt, akit szó szerint `K%`-nak hívnak
- mindenkit
- hibát jelez
= Mintához `LIKE` kell.
%% sql konyvtar
Mely könyvek címe kezdődik **„A ”** vagy **„Az ”** névelővel? Csak a cím kell, ábécérendben!
```sql
SELECT cim
FROM konyv
WHERE cim LIKE 'A %' OR cim LIKE 'Az %'
ORDER BY cim;
```
~ A névelő után szóköz van, ez különbözteti meg az Abigéltől.
%% sql bajnoksag
Kik azok a játékosok, akiknek a **keresztneve B vagy Z betűvel** kezdődik? A nevük jelenjen meg!
```sql
SELECT nev
FROM jatekos
WHERE nev LIKE '% B%' OR nev LIKE '% Z%';
```
~ A keresztnév előtt szóköz áll.
%% sql webshop
Készíts **üdvözlőszöveget** az ismert e-mail-című vevőknek: `Kedves Kis Anna!` Az oszlop neve `megszolitas` legyen, mellette az `email` álljon!
```sql
SELECT CONCAT('Kedves ', nev, '!') AS megszolitas, email
FROM vevo
WHERE email IS NOT NULL;
```
nevek: megszolitas, email
~ `CONCAT('Kedves ', …, '!')`
%% sql mozi
Mely filmek címe **legfeljebb 12 karakter** hosszú? A cím és a `hossz` jelenjen meg!
```sql
SELECT cim, CHAR_LENGTH(cim) AS hossz
FROM film
WHERE CHAR_LENGTH(cim) <= 12;
```
nevek: hossz
~ A feltételben a függvényt kell megismételni, az új nevet a `WHERE` nem ismeri.
%% sql konyvtar fo
A könyvtár jelzetet készít: a szerző **vezetéknevének első három betűje nagybetűvel**, kötőjel, a **megjelenés éve**. Gárdonyi Géza 1901-es könyvénél: `GÁR-1901`. Csak az **1950 előtti regények** kellenek. A `jelzet` és a `cim` jelenjen meg, jelzet szerint rendezve!
```sql
SELECT CONCAT(UPPER(LEFT(szerzo, 3)), '-', ev) AS jelzet, cim
FROM konyv
WHERE mufaj = 'regény' AND ev < 1950
ORDER BY jelzet, cim;
```
nevek: jelzet
~ Három függvényt ágyazz egymásba: `LEFT`, `UPPER`, `CONCAT`.
~ `CONCAT(UPPER(LEFT(szerzo, 3)), '-', ev)`

%% teszt
Mi az eredménye: `SELECT '10.A' < '9.A';`?
+ 1 (igaz)
- 0 (hamis)
- NULL
- hibaüzenet
= Szövegeket hasonlítunk, karakterenként: az `1` előbb áll, mint a `9`.
%% sql konyvtar
Listázd ki azokat a **nem kalocsai** diákokat, akiknek a neve **F és K közötti betűvel** kezdődik (mindkét betű beletartozik)! A név és a település jelenjen meg, név szerint!
```sql
SELECT nev, telepules
FROM diak
WHERE nev >= 'F' AND nev < 'L' AND telepules <> 'Kalocsa'
ORDER BY nev;
```
~ A felső határ az a betű legyen, amely már nem kell.
