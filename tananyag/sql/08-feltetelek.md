# Feltételek megfogalmazása
## Relációs jelek
A jelek ugyanazok, mint Accessben: `=`, `<>` (vagy `!=`), `<`, `>`, `<=`, `>=`. A mező nevét itt mindig ki kell írni.
```sql webshop
SELECT nev, ar
FROM termek
WHERE ar >= 3000;
```
| Szövegben | Jel
| legalább, minimum | `>=`
| legfeljebb, maximum | `<=`
| több, mint; után | `>`
| kevesebb, mint; előtt | `<`
## Értékek írásmódja
| Típus | SQL-ben | Accessben
| szám | `4.5` (tizedes**pont**) | `4,5`
| szöveg | `'regény'` | `"regény"`
| dátum | `'2026-03-08'` | `#2026.03.08.#`
| logikai | `TRUE` vagy `1` | `Igaz`
@hiba !menhely SELECT nev FROM allat WHERE tomeg > 4,5; || A tizedesvessző helyett tizedespont kell, a vessző itt felsorolást jelent. || `WHERE tomeg > 4.5`
## BETWEEN és IN
```sql konyvtar
SELECT cim, ev
FROM konyv
WHERE ev BETWEEN 1900 AND 1950;
```
```sql konyvtar
SELECT cim, mufaj
FROM konyv
WHERE mufaj IN ('mese', 'fantasy', 'sci-fi');
```
A `BETWEEN` mindkét határt tartalmazza, és a **kisebb** érték áll elöl. A felsorolásban vesszőt használunk. Tagadás: `NOT BETWEEN`, `NOT IN`.
## Logikai mező
A `BOOLEAN` valójában 1 vagy 0. Ez a három feltétel ugyanazt jelenti: `oltott = TRUE`, `oltott = 1`, `oltott`.
```sql menhely
SELECT nev, faj
FROM allat
WHERE NOT oltott;
```
## Mezők összehasonlítása egymással
A jel két oldalán mező is állhat. Döntetlen mérkőzések:
```sql bajnoksag
SELECT datum, hazaigol, vendeggol
FROM merkozes
WHERE hazaigol = vendeggol;
```
@kulcs A feltételt a kiszolgáló minden rekordra külön kiértékeli. Csak az marad, ahol az eredmény IGAZ.
## Összefoglalás
- Tizedespont, aposztróf, `'ÉÉÉÉ-HH-NN'`.
- `BETWEEN kisebb AND nagyobb`, a határokkal együtt.
- `IN (…, …)`: bármelyik a felsoroltak közül.
- Két mezőt is összehasonlíthatsz.

%% teszt
Melyik a helyes?
- `WHERE tomeg > '4,5'`
+ `WHERE tomeg > 4.5`
- `WHERE tomeg > 4,5`
- `WHERE tomeg >> 4.5`
= SQL-ben tizedespontot írunk, a szám köré nem kell aposztróf.
%% teszt
Hány sort ad a `WHERE ev BETWEEN 1950 AND 1900` feltétel?
+ Egyet sem.
- Az 1900 és 1950 közöttieket.
- Mindet.
- Hibát jelez.
= Azt jelenti: `ev >= 1950 AND ev <= 1900`. Ilyen szám nincs. A kisebb áll elöl!
%% beiros
Írd le a feltételt az `ar` mezőre: **legfeljebb 2000**!
+ ar <= 2000 | ar<=2000 | WHERE ar <= 2000 | ar <=2000 | ar < 2001
~ A 2000 is jó.
= `ar <= 2000`
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.suti
```sql mini
SELECT nev, ar
FROM suti
WHERE ar BETWEEN 450 AND 790;
```
%% teszt
A `film.szinkronos` BOOLEAN típusú. Melyik feltétel **nem** a szinkronos filmeket adja?
- `WHERE szinkronos`
- `WHERE szinkronos = 1`
- `WHERE szinkronos = TRUE`
+ `WHERE szinkronos = 'igen'`
= A mező számot (1 vagy 0) tárol, nem szöveget.
%% teszt
Melyik egyenértékű: `NOT IN (6, 12)`?
- `<> 6 OR <> 12`
+ `mezo <> 6 AND mezo <> 12`
- `NOT BETWEEN 6 AND 12`
- `mezo > 12`
= Egyik sem lehet: a 6 sem **és** a 12 sem.
%% sql mozi
Mely filmek **korhatára legalább 16** év? A cím és a korhatár jelenjen meg!
```sql
SELECT cim, korhatar
FROM film
WHERE korhatar >= 16;
```
~ „Legalább”: a 16 is beletartozik.
%% sql konyvtar
Add meg a **150 és 250 oldal közötti** (a határokkal együtt) könyvek címét és oldalszámát!
```sql
SELECT cim, oldal
FROM konyv
WHERE oldal BETWEEN 150 AND 250;
```
~ `BETWEEN … AND …`
%% sql bajnoksag
Kik a csapatok **kapusai és védői**? A nevük és a posztjuk jelenjen meg! Használj felsorolást!
```sql
SELECT nev, poszt
FROM jatekos
WHERE poszt IN ('kapus', 'védő');
```
~ `IN ('…', '…')`
%% sql bajnoksag
Listázd azokat a mérkőzéseket, amelyeket a **hazai csapat nyert meg**: forduló, dátum, a két gólszám!
```sql
SELECT fordulo, datum, hazaigol, vendeggol
FROM merkozes
WHERE hazaigol > vendeggol;
```
~ Két mezőt hasonlíts össze egymással.
%% sql menhely fo
Az állatorvos az **oltatlan**, **3,5 kg és 12 kg közötti** állatokat vizsgálja. Jelenjen meg a nevük, a fajuk és a tömegük, tömeg szerint növekvően!
```sql
SELECT nev, faj, tomeg
FROM allat
WHERE NOT oltott AND tomeg BETWEEN 3.5 AND 12
ORDER BY tomeg;
```
~ Tizedespont!
~ Az oltatlanok: `NOT oltott` vagy `oltott = 0`.
