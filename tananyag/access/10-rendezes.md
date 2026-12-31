# Egy- és többkulcsos rendezés
## Rendezés egy mező szerint
A Rendezés sorban **Növekvő** vagy **Csökkenő** sorrendet kérhetsz. Ha nem kérsz semmit, a sorrend esetleges: ne bízz benne!
```racs mozi
T film
cim
perc @desc
```
## Ha egyenlőség van
Több film is tartozik ugyanahhoz a műfajhoz. Mi legyen köztük a sorrend? Erre való a **második rendezési kulcs**: csak akkor számít, ha az első szerint **egyenlők**.
```racs mozi
T film
mufaj @asc
perc @desc
cim
```
Előbb műfaj szerint ábécébe kerülnek, a műfajon belül pedig a hosszabb film áll elöl.
@kulcs A rendezési kulcsok sorrendjét az oszlopok sorrendje dönti el: a bal oldali az erősebb.
Így szól a feladat: „műfaj, **azon belül** hossz szerint”. Az első helyen említett mező kerül balra.
## Más sorrendben látni, mint rendezni
Mit tegyünk, ha a cím legyen elöl, de műfaj szerint akarunk rendezni? A mezőt kétszer vesszük fel: egyszer **elrejtve** a rendezéshez, egyszer a megjelenítéshez.
```racs mozi
T film
mufaj @asc,hid
cim @asc
mufaj
```
@hiba Rossz sorrend, pedig minden rendezés be van állítva || A gyengébb kulcs áll a bal oldalon, ezért az lett az első rendezési szempont. || Húzd balra a fontosabb kulcsot, vagy vedd fel elöl még egyszer, elrejtve.
## Mi szerint?
| Kérés | Beállítás
| ábécérendben | név, növekvő
| a legdrágábbal kezdve | ár, csökkenő
| a legidősebbel kezdve | születési dátum, **növekvő**
| a legfiatalabbal kezdve | születési dátum, **csökkenő**
| a legfrissebbel kezdve | dátum, csökkenő
## Összefoglalás
- Rendezés nélkül a sorrendre nem számíthatsz.
- A második kulcs csak az első szerinti egyenlőségnél dönt.
- A bal oldali rendezési kulcs az erősebb.
- Elrejtett oszlop szerint is lehet rendezni.

%% teszt
„Osztály, azon belül név szerint.” Melyik mező kerül balra a rácsban?
+ az osztály
- a név
- mindegy
= Az osztály az elsődleges szempont, ezért ő áll elöl.
%% teszt
Hogyan rendezzük a születési dátumot, ha a **legfiatalabb** legyen elöl?
- növekvően
+ csökkenően
- név szerint
= A legfiatalabb született legkésőbb, az ő dátuma a legnagyobb.
%% eredmeny
Add meg a lekérdezés eredményét, a helyes **sorrendben**!
abra: adatlap:mini.suti
```racs mini
T suti
dios @asc,hid
ar @desc
nev
```
rejt: 1,2; 2,2; 3,2; 4,2; 5,2; 6,2
%% sorrend
Mi lesz a sorrend? Rendezés: `pont` csökkenő, `nev` növekvő.
> Dóra, 10 pont
> Áron, 8 pont
> Csaba, 8 pont
> Bea, 5 pont
%% teszt
Mikor számít a második rendezési kulcs?
- mindig, az elsővel egyenlő súllyal
+ ha az első kulcs szerint egyenlők a rekordok
- ha az első kulcs üres
- soha, csak dísz
= Ha már az első kulcs eldöntötte a sorrendet, a másodikat nem kell nézni.
%% beiros
A rács `ORDER BY mufaj, perc DESC` utasításra fordult. Melyik mező szerint **növekvő** a rendezés?
+ mufaj | műfaj | a mufaj
~ A `DESC` csak arra a mezőre vonatkozik, amelyik után áll.
= A műfaj mellett nincs `DESC`, ezért az növekvő.
%% racs konyvtar
Készíts **osztálynévsort**: osztály és név, osztály, azon belül név szerint!
```racs
T diak
osztaly @asc
nev @asc
```
~ Melyik a fontosabb szempont? Az kerül balra.
%% racs webshop
Jelenjen meg a termékek **kategóriája, neve és ára**: kategória szerint ábécében, azon belül **a legdrágábbal kezdve**, azonos árnál név szerint!
```racs
T termek
kategoria @asc
ar @desc,hid
nev @asc
ar
```
~ Három rendezési kulcs van: kategória, ár, név.
~ Az ár a név előtt számít, de utána kell megjelennie. Kétszer is felveheted.
%% racs menhely
Kik az **oltott macskák**? A nevük és a születési dátumuk jelenjen meg, **a legfiatalabbal** kezdve!
```racs
T allat
nev
szuletett @desc
faj @hid | macska
oltott @hid | Igaz
```
~ A legfiatalabb született legkésőbb.
%% racs mozi hiba
A cél: a filmek **korhatár, azon belül cím** szerint. Az oszlopok sorrendje jó, a soroké nem. Javítsd ki!
```start
T film
cim @asc
korhatar @asc
```
```racs
T film
korhatar @asc,hid
cim @asc
korhatar
```
hely: Most a cím az erősebb rendezési kulcs.
~ A bal oldali kulcs az erősebb. Hogyan lehet mégis a cím az első látható oszlop?
%% racs bajnoksag fo
Készíts listát a **csatárokról és a középpályásokról**: név, poszt, születési dátum. A rendezés: **poszt**, azon belül **a legidősebbel kezdve**!
```racs
T jatekos
poszt @asc,hid | "csatár" Or "középpályás"
nev
poszt
szuletett @asc
```
~ A posztnak a rendezésben elöl, a megjelenítésben a név után kell állnia.
~ A legidősebbel kezdve: a születési dátum növekvő.
