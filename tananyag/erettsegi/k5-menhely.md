# Gazdit keresünk
szint: k
db: menhely
ido: 30
Egy menhely nyilvántartja a lakóit, a gondozókat és az örökbefogadásokat. Az `adomany` mező üres, ha az új gazda nem nyilatkozott az adományról.

%% racs menhely 2macskak 2
Adja meg az **oltott**, **nőstény** macskák nevét és születési dátumát, a legfiatalabbal kezdve!
```racs
T allat
nev
szuletett @desc
faj @hid | macska
nem @hid | nőstény
oltott @hid | Igaz
```
%% racs menhely 3felev 2
Mely állatok érkeztek **2025 első félévében**? A nevük, a fajuk és az érkezés dátuma jelenjen meg!
```racs
T allat
nev
faj
erkezett | Between #2025.01.01.# And #2025.06.30.#
```
%% racs menhely 4kor 2
Jelenítse meg az állatok nevét és azt, hogy hány **évesek** voltak érkezésükkor (`Kor`), az évszámok különbségével számolva! Csak a **legalább 5 évesek** szerepeljenek!
```racs
T allat
nev
Kor: Year([erkezett])-Year([szuletett]) | >=5
```
nevek: Kor
%% racs menhely 5gondozok 3
Hány állatot gondoznak az egyes **gondozók**? A gondozó neve és a `Darab` jelenjen meg, de csak azoké, akik **legalább 6** állatot gondoznak!
```racs
T gondozo, allat
gondozo.nev @group
Darab: allat.id @count | >=6
```
nevek: Darab
%% racs menhely 6adomany 3
Melyik volt a **három legnagyobb adomány**, amelyet **kutya** örökbefogadásakor adtak? Az új gazda neve, a kutya neve és az adomány összege jelenjen meg, a legnagyobbal kezdve!
```racs
T allat, orokbefogadas
gazda
nev
adomany @desc
faj @hid | kutya
TOP 3
```
