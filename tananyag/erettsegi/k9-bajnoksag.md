# Kispályás bajnokság
szint: k
db: bajnoksag
ido: 30
Nyolc csapat játszik oda-visszavágós bajnokságot. A mérkőzésnél a hazai és a vendégcsapat azonosítóját is tárolják. A gólok mezői üresek, ha a mérkőzést még nem játszották le.

%% racs bajnoksag 2csatarok 2
Listázza ki a **2009. január 1. után** született **csatárok** nevét és születési dátumát, név szerint!
```racs
T jatekos
nev @asc
szuletett | >#2009.01.01.#
poszt @hid | csatár
```
%% racs bajnoksag 3nullnulla 2
Mely lejátszott mérkőzéseken fordult elő, hogy **valamelyik csapat nem rúgott gólt**? A dátum, a hazai és a vendégcsapat góljainak száma jelenjen meg!
```racs
T! merkozes
datum
hazaigol | 0 |
vendeggol | | 0
```
%% racs bajnoksag 4kapusok 2
Adja meg, hogy a **kapusok** melyik csapatban játszanak! A csapat neve és a játékos neve jelenjen meg, a csapat neve szerint!
```racs
T csapat, jatekos
csapat.nev @asc
jatekos.nev
poszt @hid | kapus
```
%% racs bajnoksag 5hazai 3
Hány gólt szereztek az egyes csapatok **hazai pályán**? A csapat neve és a `Gólok` száma jelenjen meg, a legeredményesebbel kezdve!
```racs
T! csapat, merkozes
J csapat.id = merkozes.hazaiid
nev @group
Gólok: hazaigol @sum,desc
```
nevek: Gólok
%% racs bajnoksag 6golzapor 3
Melyik mérkőzésen esett a **legtöbb gól**? A hazai csapat neve, a dátum és az `Összes gól` jelenjen meg! (Holtverseny esetén mindegyik szerepeljen.)
```racs
T! csapat, merkozes
J csapat.id = merkozes.hazaiid
nev
datum
Összes gól: [hazaigol]+[vendeggol] @desc
TOP 1
```
nevek: Összes gól
