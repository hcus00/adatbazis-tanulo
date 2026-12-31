# Gazdit keresünk
szint: k
db: menhely
ido: 30
Egy menhely nyilvántartja a lakóit, a gondozókat és az örökbefogadásokat. Az `adomany` mező üres, ha az új gazda nem nyilatkozott az adományról.

%% racs menhely 2
Adja meg az **oltott**, **nőstény** macskák nevét és születési dátumát, a legfiatalabbal kezdve!
```racs
T allat
nev
szuletett @desc
faj @hid | macska
nem @hid | nőstény
oltott @hid | Igaz
```
%% racs menhely 2
Mely állatok érkeztek **2025 első félévében**? A nevük, a fajuk és az érkezés dátuma jelenjen meg!
```racs
T allat
nev
faj
erkezett | Between #2025.01.01.# And #2025.06.30.#
```
%% racs menhely 2
Jelenítse meg az állatok nevét és azt, hogy hány **évesek** voltak érkezésükkor (`Kor`), az évszámok különbségével számolva! Csak a **legalább 5 évesek** szerepeljenek!
```racs
T allat
nev
Kor: Year([erkezett])-Year([szuletett]) | >=5
```
nevek: Kor
%% racs menhely 3
Listázza ki az örökbefogadásokat: az állat neve, faja, az új gazda és a dátum, **a legutóbbival** kezdve! Csak azok jelenjenek meg, ahol **ismert az adomány**!
```racs
T allat, orokbefogadas
nev
faj
gazda
datum @desc
adomany @hid | Is Not Null
```
%% racs menhely 3
Hány állatot gondoznak az egyes **gondozók**? A gondozó neve és a `Darab` jelenjen meg, de csak azoké, akik **legalább 6** állatot gondoznak!
```racs
T gondozo, allat
gondozo.nev @group
Darab: allat.id @count | >=6
```
nevek: Darab
%% racs menhely 3
Mely **nyulak és macskák** várnak még gazdára, vagyis **nem fogadták örökbe** őket? A nevük és a fajuk jelenjen meg, faj, azon belül név szerint!
```racs
T allat, orokbefogadas
J allat.id => orokbefogadas.allatid
faj @asc,hid | In ("nyúl";"macska")
nev @asc
faj
orokbefogadas.id @hid | Is Null
```
