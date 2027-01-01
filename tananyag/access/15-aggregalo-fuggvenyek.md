# Aggregáló függvények
## Sok sorból egy érték
Az **aggregáló** (összesítő) függvények sok rekordból egyetlen értéket számítanak.
| Függvény | Mit számol?
| `Count` | hány darab (nem üres) érték van
| `Sum` | összeg
| `Avg` | átlag
| `Min`, `Max` | legkisebb, legnagyobb
Kapcsold be a **Lekérdezéstervezés** lapon a **Σ Összesítés** gombot: a rácsban megjelenik az **Összesítés** sor. Hány könyv van, és hány oldalasak átlagosan?
```racs konyvtar
T konyv
Darab: id @count
Átlag: oldal @avg
```
Az eredmény egyetlen sor.
@kulcs Darabszámhoz az elsődleges kulcsot számold: az soha nem üres. A `Count` az üres mezőket kihagyja.
## Csoportosítás
Hány könyv van **műfajonként**? A `mufaj` mezőnél a **Group By** beállítás csoportokat képez: minden műfajhoz egy sor tartozik.
```racs konyvtar
T konyv
mufaj @group
Darab: id @count,desc
```
Az „…nként”, „…nként hány”, „minden egyes…” kifejezések csoportosítást jelentenek.
@kulcs Ami szerint bontasz: Group By. Amit számolsz: Count, Sum, Avg, Min vagy Max.
@hiba Minden sorban 1 a darabszám || Olyan mező is van a rácsban Group By beállítással, amely minden rekordban más, például a cím. Így minden könyv külön csoport lett. || Vedd ki a rácsból a felesleges mezőt. Összesítésnél csak a csoportosító mező és a számolt érték maradjon!
## Szűrés a számolás előtt: Where
Műfajonként hány **1950 után megjelent** könyv van? Az évszám nem kell az eredménybe, csak szűrni szeretnénk vele: az Összesítés sorban **Where** áll.
```racs konyvtar
T konyv
mufaj @group
Darab: id @count
ev @where | >1950
```
## Szűrés a számolás után
Csak azok a műfajok kellenek, amelyekből legalább 4 van? A feltétel ekkor a **számított darabszám** alá kerül.
```racs konyvtar
T konyv
mufaj @group
Darab: id @count | >=4
```
Nézd meg az SQL-fordítást! A számolás **előtti** feltétel a `WHERE`, a számolás **utáni** a `HAVING`.
@kulcs Rekordokra vonatkozó feltétel: Where. Csoportra (darabra, összegre) vonatkozó feltétel: az összesített oszlop alá.
## Számítás összesítéssel
Számított értéket is összesíthetsz. A mozi bevétele filmenként:
```racs mozi
T film, vetites
cim @group
Bevétel: [jegyar]*[nezo] @sum,desc
```
Ha a függvényt te írod a kifejezésbe, például `Bevétel: Sum([jegyar]*[nezo])`, az Összesítés sorban az **Expression** áll.
Két különböző könyvnek is lehet ugyanaz a címe, két embernek ugyanaz a neve. Ilyenkor az azonosító szerint is csoportosíts (elrejtve), különben egybeolvadnak!
## Összefoglalás
- Összesítés gomb nélkül nincs számolás.
- „…nként”: Group By.
- Where a számolás előtt, a függvény alatti feltétel utána szűr.
- A `Count` az üres értékeket nem számolja.

%% teszt
„Osztályonként hány diák van?” Mi kerül az `osztaly` mező Összesítés sorába?
+ Group By
- Count
- Sum
- Where
= Osztályonként képzünk csoportokat, és a diákok azonosítóját számoljuk.
%% teszt
Melyik függvénnyel számolod ki a **legfiatalabb** diák születési dátumát?
- Min
+ Max
- Avg
- Count
= A legfiatalabb született legkésőbb, tehát a legnagyobb dátum kell.
%% eredmeny
Számolj fejben! Mennyi lesz a darab és az összeg?
abra: adatlap:mini.eladas
```racs mini
T eladas
nap @group
Alkalom: id @count
Összesen: db @sum
```
%% beiros
A `suti` tábla 6 rekordjából egynél üres a `tomeg`. Mennyi a `Count` értéke a `tomeg` mezőre?
abra: adatlap:mini.suti
+ 5 | öt
~ A `Count` csak a kitöltött értékeket számolja.
= 6 − 1 = 5. Az `id` mezőre 6 lenne.
%% teszt
„Mely városokból van **legalább 5 vevőnk**?” Hova kerül a `>=5` feltétel?
- a város mező alá
+ a megszámolt azonosító (Count) alá
- a Where beállítású város alá
- a csúcsértékhez
= A feltétel a csoport darabszámára vonatkozik, tehát számolás után szűrünk.
%% teszt
„Hány **2 kg-nál nehezebb** állat van fajonként?” Mi kerül a `tomeg` mező Összesítés sorába?
- Sum
- Group By
+ Where
- Count
= Előbb kiválogatjuk a 2 kg-nál nehezebbeket, utána számolunk.
%% racs konyvtar
**Településenként** hány diák jár az iskolába? A `Létszám` oszlop szerint csökkenő sorrendben!
```racs
T diak
telepules @group
Létszám: id @count,desc
```
nevek: Létszám
~ A település a csoportosító mező, az azonosítót számoljuk.
%% racs webshop
Add meg **kategóriánként** a **legolcsóbb** és a **legdrágább** termék árát!
```racs
T termek
kategoria @group
Legolcsóbb: ar @min
Legdrágább: ar @max
```
~ Az `ar` mezőt kétszer is felveheted, különböző függvénnyel.
%% racs menhely
Fajonként mennyi az **oltott** állatok **átlagos tömege**? A faj és az `Átlagtömeg` jelenjen meg!
```racs
T allat
faj @group
Átlagtömeg: tomeg @avg
oltott @where | Igaz
```
nevek: Átlagtömeg
~ Az oltottság csak szűr, ezért az Összesítés sorában Where legyen.
%% racs konyvtar hiba
A cél: **osztályonként a kölcsönzések száma**. Az eredményben mégis egy osztály sokszor szerepel. Javítsd ki!
```start
T diak, kolcsonzes
osztaly @group
nev @group
Darab: kolcsonzes.id @count
```
```racs
T diak, kolcsonzes
osztaly @group
Darab: kolcsonzes.id @count
```
hely: Egy felesleges mező is csoportosít.
~ Minden Group By mező tovább bontja a csoportokat.
%% racs konyvtar
Kik kölcsönöztek **legalább 7 alkalommal**? A nevük és a `Darab` jelenjen meg, a legtöbbel kezdve!
```racs
T diak, kolcsonzes
diak.id @group,hid
nev @group
Darab: kolcsonzes.id @count,desc | >=7
```
nevek: Darab
~ A feltétel a megszámolt értékre vonatkozik.
%% racs webshop fo
Mely **városokból** érkezett 2026-ban **100 000 forintnál nagyobb** bevétel? A város és a `Bevétel` jelenjen meg, a legnagyobbal kezdve! Csak a **már kifizetett** rendelések számítanak (a `fizetve` mező ki van töltve).
```racs
T vevo, rendeles, tetel, termek
varos @group
Bevétel: [ar]*[tetel].[db] @sum,desc | >100000
fizetve @where | Is Not Null
```
nevek: Bevétel
~ Bevétel: a termék árának és a tétel darabszámának szorzata, összegezve.
~ Kitöltött mező feltétele: `Is Not Null`. Ez a számolás előtt szűr.
