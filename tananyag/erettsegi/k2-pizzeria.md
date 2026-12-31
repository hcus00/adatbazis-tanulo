# Pizzafutárok
szint: k
db: pizzeria
ido: 30
Egy pizzéria háromheti rendeléseit rögzítették. Minden rendelés egyféle pizzából tartalmaz egy vagy több darabot. A `felvetel` a rendelés felvételének, az `atadas` a kiszállításnak az ideje; ha az utóbbi üres, a rendelést nem sikerült kézbesíteni.

%% racs pizzeria 2
Listázza ki a **2500 forintnál olcsóbb** pizzák nevét és árát, ár szerint növekvően!
```racs
T pizza
nev
ar @asc | <2500
```
%% racs pizzeria 2
Mely címekre vittek pizzát az **Iskola utcába** **2026. április 13. után**? A cím és a dátum jelenjen meg!
```racs
T rendeles
cim | Like "Iskola utca*"
datum | >#2026.04.13.#
```
%% racs pizzeria 2
Mely rendeléseket **nem sikerült kézbesíteni**? A cím, a dátum és a pizza neve jelenjen meg!
```racs
T rendeles, pizza
cim
datum
nev
atadas @hid | Is Null
```
%% racs pizzeria 3
Készítsen listát, amely megadja a **2026. április 18-i** rendelések címét, a pizza nevét, a darabszámot és a `Fizetendő` összeget, a legnagyobb összeggel kezdve!
```racs
T rendeles, pizza
cim
nev
db
Fizetendő: [ar]*[db] @desc
datum @hid | #2026.04.18.#
```
nevek: Fizetendő
%% racs pizzeria 3
Hány **rendelést** szállítottak ki az egyes futárok? A futár neve, járműve és a `Darab` jelenjen meg, csökkenő sorrendben! A nem kézbesített rendelések ne számítsanak.
```racs
T futar, rendeles
nev @group
jarmu @group
Darab: rendeles.id @count,desc
atadas @where | Is Not Null
```
nevek: Darab
%% racs pizzeria 3
Mely pizzák **drágábbak az átlagosnál**? A nevük és az áruk jelenjen meg! A megoldás más árak esetén is legyen helyes!
```racs
T pizza
nev
ar | >(SELECT Avg(ar) FROM pizza)
```
kell: select || Az átlagot segédlekérdezéssel számolja ki!
