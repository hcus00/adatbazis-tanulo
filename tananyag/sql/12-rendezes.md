# Egy- és többkulcsos rendezés
## ORDER BY több kulccsal
A rendezési kulcsokat vesszővel soroljuk fel, a fontosabb áll elöl. A `DESC` **csak arra a kulcsra** vonatkozik, amelyik után áll.
```sql mozi
SELECT mufaj, cim, perc
FROM film
ORDER BY mufaj, perc DESC;
```
Itt a műfaj növekvő, a hossz csökkenő. Ha mindkettő csökkenő: `ORDER BY mufaj DESC, perc DESC`.
@kulcs SQL-ben a rendezés független az oszlopok sorrendjétől, nincs szükség elrejtett oszlopokra, mint Accessben.
## Mi szerint rendezhetsz?
- olyan mező szerint is, amelyet nem jelenítesz meg,
- kifejezés szerint: `ORDER BY ar * keszlet DESC`,
- az `AS` után megadott név szerint (a rendezés a `SELECT` után fut le),
- az oszlop sorszáma szerint: `ORDER BY 2` (rövid, de nehezen olvasható).
```sql webshop
SELECT nev, ar * keszlet AS ertek
FROM termek
ORDER BY ertek DESC;
```
@hiba Szövegként rendez: `ORDER BY 'ar'` || Az aposztrófok közé írt `ar` egy állandó szöveg, minden rekordnál ugyanaz, így nincs mi szerint rendezni. || Mezőnév köré ne tegyél aposztrófot: `ORDER BY ar`.
## Az üres értékek helye
A `NULL` növekvő rendezésnél **elöl**, csökkenőnél **hátul** áll:
```sql menhely
SELECT gazda, adomany
FROM orokbefogadas
ORDER BY adomany DESC;
```
## Saját sorrend
Ha nem ábécérend kell, a `FIELD` függvény megadja, hányadik a felsorolásban az érték:
```sql bajnoksag
SELECT nev, poszt
FROM jatekos
WHERE csapatid = 1
ORDER BY FIELD(poszt, 'kapus', 'védő', 'középpályás', 'csatár'), nev;
```
Ez nem érettségi követelmény, de hasznos fogás.
## Összefoglalás
- `ORDER BY első, második DESC`
- Minden csökkenő kulcs után külön kell a `DESC`.
- `NULL`: növekvőnél elöl, csökkenőnél hátul.
- Rendezés nélkül a sorrend nem garantált.

%% teszt
Mit jelent: `ORDER BY osztaly, nev DESC`?
- mindkettő csökkenő
+ az osztály növekvő, azon belül a név csökkenő
- az osztály csökkenő, a név növekvő
- hibás utasítás
= A `DESC` csak a névre vonatkozik.
%% teszt
Hol lesznek a `NULL` értékű sorok: `ORDER BY visszahozta`?
+ elöl
- hátul
- kimaradnak
- véletlenszerű helyen
= A MariaDB a `NULL`-t minden értéknél kisebbnek veszi a rendezéskor.
%% teszt
Rendezhetsz olyan mező szerint, amely nem szerepel a `SELECT` után?
+ igen
- nem
- csak ha szám típusú
= Például a neveket születési dátum szerint, a dátum megjelenítése nélkül.
%% eredmeny
Add meg a lekérdezés eredményét, a helyes **sorrendben**!
abra: adatlap:mini.eladas
```sql mini
SELECT nap, db
FROM eladas
WHERE db >= 3
ORDER BY nap DESC, db;
```
%% beiros
Egészítsd ki, hogy a legdrágább legyen elöl, azonos árnál ábécérendben: `ORDER BY ____`
+ ar DESC, nev | ar DESC, nev ASC | ar DESC,nev
~ Két kulcs, vesszővel elválasztva. Melyik csökkenő?
= `ORDER BY ar DESC, nev`
%% sql konyvtar
Készíts osztálynévsort: **osztály, név, település**, osztály, azon belül név szerint!
```sql
SELECT osztaly, nev, telepules
FROM diak
ORDER BY osztaly, nev;
```
~ Két rendezési kulcs, mindkettő növekvő.
%% sql mozi
Add meg a filmek **címét, korhatárát és hosszát**: elöl a **legmagasabb korhatárúak**, azonos korhatárnál a **rövidebb** film legyen előbb!
```sql
SELECT cim, korhatar, perc
FROM film
ORDER BY korhatar DESC, perc;
```
~ Az egyik kulcs csökkenő, a másik növekvő.
%% sql konyvtar
Listázd a 12. évfolyamosok **nevét**, a **legfiatalabbal** kezdve! Más mező ne jelenjen meg.
```sql
SELECT nev
FROM diak
WHERE osztaly LIKE '12.%'
ORDER BY szuletett DESC;
```
~ A rendezés mezőjét nem kell megjeleníteni.
%% sql webshop hiba
A cél: a termékek kategória, azon belül **csökkenő ár** szerint. A sorrend mégis rossz. Javítsd ki!
```start
SELECT kategoria, nev, ar
FROM termek
ORDER BY 'kategoria' DESC, ar;
```
```sql
SELECT kategoria, nev, ar
FROM termek
ORDER BY kategoria, ar DESC;
```
hely: Az aposztrófok és a `DESC` helye.
~ Mihez tartozik most a `DESC`?
%% sql webshop fo
A leltárhoz rendezd a termékeket a **raktáron lévő érték** (ár · készlet) szerint **csökkenően**, azonos értéknél **név** szerint! Jelenjen meg a név, a kategória és az `ertek`! Azok a termékek ne szerepeljenek, amelyekből nincs készlet.
```sql
SELECT nev, kategoria, ar * keszlet AS ertek
FROM termek
WHERE keszlet > 0
ORDER BY ertek DESC, nev;
```
nevek: ertek
~ Az `ORDER BY` ismeri az `AS` után megadott nevet.
