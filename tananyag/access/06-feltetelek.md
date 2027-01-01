# Feltételek megfogalmazása
## Relációs jelek
Eddig pontos egyezést kerestünk. Számoknál és dátumoknál gyakran azt kérdezzük: több, kevesebb, legalább?
| Jel | Jelentése | Így mondjuk
| `=` | egyenlő | pontosan (a jel elhagyható)
| `<>` | nem egyenlő | nem, kivéve
| `<` | kisebb | kevesebb, mint; 100 alatt
| `>` | nagyobb | több, mint; 100 fölött
| `<=` | kisebb vagy egyenlő | legfeljebb
| `>=` | nagyobb vagy egyenlő | legalább
A 100 percnél hosszabb filmek:
```racs mozi
T film
cim
perc | >100
```
@kulcs „Legalább 100”: `>=100`, beletartozik a 100 is. „Több, mint 100”: `>100`, nem tartozik bele.
## Tartomány: Between
Két határ közötti értékekhez a `Between … And …` való. **Mindkét határ beletartozik.**
```racs konyvtar
T konyv
cim
ev | Between 1900 And 1950
```
Ugyanezt adja a `>=1900 And <=1950` feltétel is.
## Felsorolás: In
Ha több érték is jó, sorold fel őket pontosvesszővel elválasztva:
```racs konyvtar
T konyv
cim
mufaj | In ("mese";"fantasy";"sci-fi")
```
## Tagadás: Not és <>
Minden, ami **nem** regény:
```racs konyvtar
T konyv
cim
mufaj | <>"regény"
```
## Hogyan írjuk az értékeket?
| Típus | A feltételben | Példa
| szám | magában, tizedesvesszővel | `>4,5`
| szöveg | idézőjelben | `"regény"`
| dátum | kettős keresztek között | `#2026. 03. 08.#`
| Igen/Nem | idézőjel nélkül | `Igaz`, `Hamis`
A szöveg köré az Access magától kiteszi az idézőjelet, a dátum köré a `#` jelet. Az érvényes feltételt azért te is tudd ellenőrizni!
@hiba Típuskeveredés a feltételkifejezésben || Szám típusú mezőhöz szöveget írtál feltételnek, vagy fordítva. || Nézd meg a mező típusát. Mértékegységet ne írj: `>100 perc` helyett `>100`.
## Összefoglalás
- Hat relációs jel van: `=`, `<>`, `<`, `>`, `<=`, `>=`.
- „Legalább” és „legfeljebb” esetén a határ is beletartozik.
- A `Between` mindkét határt tartalmazza.
- Az `In` felsorolt értékek bármelyikét elfogadja.

%% teszt
„A legfeljebb 5000 forintos termékek.” Melyik a helyes feltétel?
- `<5000`
+ `<=5000`
- `>=5000`
- `<>5000`
= A „legfeljebb” megengedi a pontosan 5000 forintost is.
%% teszt
Melyik érték **nem** felel meg a `Between 10 And 20` feltételnek?
- 10
- 15
- 20
+ 21
= A két határ, a 10 és a 20 is beletartozik.
%% beiros
Írd be a feltételt: **legalább 16** éves korhatár!
+ >=16 | >= 16 | >15 | > 15
~ A 16 is beletartozik.
= `>=16`
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.suti
```racs mini
T suti
nev
ar | >=600
```
%% teszt
Mit jelent a `<>"mese"` feltétel a műfaj mezőben?
+ minden, ami nem mese
- csak a mesék
- az ábécében a mese előtt álló műfajok
- hibás feltétel
= A `<>` jelentése: nem egyenlő.
%% teszt
Melyik feltétel egyenértékű ezzel: `In (6;12)`?
+ `6 Or 12`
- `6 And 12`
- `Between 6 And 12`
- `>=6`
= Az `In` a felsorolt értékek bármelyikét elfogadja, a köztük lévőket viszont nem.
%% racs mozi
Melyik filmek tartanak **legfeljebb 100 percig**? A címük és a hosszuk jelenjen meg!
```racs
T film
cim
perc | <=100
```
~ A „legfeljebb” megengedi az egyenlőséget.
%% racs konyvtar
Add meg azoknak a könyveknek a címét, szerzőjét és oldalszámát, amelyek **200 és 300 oldal közöttiek** (a határokat is beleértve)!
```racs
T konyv
cim
szerzo
oldal | Between 200 And 300
```
~ Két határ közé eső értékekhez van külön szó.
%% racs webshop
A raktáros a **kifogyott** termékeket keresi: a készletük 0. Jelenjen meg a nevük és a kategóriájuk!
```racs
T termek
nev
kategoria
keszlet @hid | 0
```
~ Egyenlőségnél elég magát az értéket beírni.
%% racs webshop
Add meg a **füzet**, **írószer** és **geometria** kategóriájú termékek nevét és árát, ár szerint növekvően!
```racs
T termek
nev
ar @asc
kategoria @hid | In ("füzet";"írószer";"geometria")
```
~ Egyetlen feltételcellában is felsorolhatod őket: `In (…;…;…)`.
%% racs menhely fo
Az állatorvos a **15 kg-nál nehezebb** állatokhoz készül. Jelenjen meg az állat neve, faja és tömege, a **legnehezebb legyen elöl**, azonos tömegnél név szerint!
```racs
T allat
tomeg @desc,hid | >15
nev @asc
faj
tomeg
```
~ Az Access a rendezést balról jobbra veszi figyelembe.
~ Ha a tömegnek a név után kell megjelennie, de előbb szerinte rendezel, a `tomeg` mezőt kétszer is felveheted: egyszer elrejtve.
