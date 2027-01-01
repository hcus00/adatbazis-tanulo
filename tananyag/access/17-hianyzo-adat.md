# Hiányzó adat
## Az üres mező: Null
Ha egy könyvet még nem hoztak vissza, a `visszahozta` mező **üres**. Az adatbázis ezt **Null** értéknek nevezi: *nincs adat*, *nem tudjuk*.
@kulcs A Null nem nulla és nem üres szöveg. Azt jelenti: nem ismert.
A 0 forint adomány azt jelenti: nem adott semmit. A Null adomány azt: nem tudjuk, adott-e.
## Is Null, Is Not Null
Mely kölcsönzéseket nem hozták még vissza?
```racs konyvtar
T diak, kolcsonzes, konyv
nev
cim
visszahozta | Is Null
```
Azokhoz, ahol **van** adat, az `Is Not Null` feltétel kell.
@hiba Üres eredmény: `=Null` || A Null ismeretlen. Két ismeretlenről nem mondható meg, hogy egyenlő-e, ezért az `=Null` soha nem igaz. || `Is Null`, illetve `Is Not Null`.
## A Null elrontja a számolást
Ismeretlen értékkel számolva az eredmény is ismeretlen: `5 + Null` értéke Null. Ha nincs visszahozatali dátum, a napok száma is üres lesz.
Az `Nz(mező;helyettes)` függvény a Null helyett mást ad vissza:
```racs menhely
T orokbefogadas
gazda
Adomány: Nz([adomany];0)
```
## A Null csendben kimarad
- A `Count`, `Sum`, `Avg`, `Min`, `Max` **kihagyja** az üres értékeket.
- A `<>5` feltételnek a Null **nem** felel meg: nem tudjuk, hogy különbözik-e.
Melyik állatoknak nem az 1-es gondozó a gondozója? Ha azok is kellenek, amelyeknek még nincs gondozójuk:
```racs menhely
T allat
nev
gondozoid | <>1 Or Is Null
```
@kulcs Tagadó feltételnél mindig gondold végig: mi legyen az üresekkel?
Az átlagnál ez nagy különbség: három adomány, 1000, 2000 és egy ismeretlen, átlaga 1500, nem 1000.
## Összefoglalás
- Null = hiányzó, ismeretlen adat.
- Vizsgálata: `Is Null`, `Is Not Null`.
- Számolásban a Null eredménye Null; `Nz` helyettesíti.
- Az összesítő függvények és a `<>` kihagyják.

%% teszt
Mit jelent, ha a `fizetve` mező értéke Null?
+ Nem tudunk fizetésről, nincs beírva dátum.
- 0 forintot fizettek.
- 1900. január 1-jén fizettek.
- Hibás a rekord.
= A Null a hiányzó adat jele.
%% teszt
Melyik feltétel találja meg az üres mezőket?
- `=Null`
- `=0`
+ `Is Null`
- `=" "`
= Az `=Null` soha nem igaz.
%% beiros
Négy érték: 10, 20, Null, 30. Mennyi az átlaguk (`Avg`)?
+ 20
~ Az üres érték a darabszámba sem számít bele.
= (10 + 20 + 30) : 3 = 20.
%% eredmeny
Add meg a lekérdezés eredményét! Írj `-` jelet, ahol üres a cella.
abra: adatlap:mini.suti
```racs mini
T suti
nev
Kétszeres: [tomeg]*2
ar @hid | <600
```
%% teszt
Az állatok `gondozoid` mezője 7 helyen üres. A `<>3` feltétel hogyan bánik velük?
- Megjeleníti őket, hiszen nem 3 az értékük.
+ Kihagyja őket.
- Hibaüzenetet ad.
= A Null ismeretlen: nem állítható, hogy különbözik a 3-tól.
%% beiros
Mennyi `Nz(Null;7)` értéke?
+ 7
~ Az `Nz` második paramétere a helyettesítő érték.
= A Null helyére a 7 kerül.
%% racs menhely
Mely állatoknak **nincs gondozójuk**? A nevük, a fajuk és az érkezésük dátuma jelenjen meg!
```racs
T allat
nev
faj
erkezett
gondozoid @hid | Is Null
```
~ A gondozó azonosítója üres. Elég az `allat` tábla.
%% racs webshop
Kik azok a **kifizetetlen rendelések** vevői? A vevő neve, e-mail-címe és a rendelés dátuma jelenjen meg, a legrégebbivel kezdve!
```racs
T vevo, rendeles
nev
email
datum @asc
fizetve @hid | Is Null
```
~ A `fizetve` mező üres, ha még nem fizettek.
%% racs webshop
Hány vevőnek **ismerjük** és hánynak **nem ismerjük** az e-mail-címét? Egyetlen sorban jelenjen meg az `Ismert` és az `Ismeretlen` darabszám!
```racs
T vevo
Ismert: email @count
Ismeretlen: Count([id])-Count([email]) @expr
```
nevek: Ismert, Ismeretlen
~ A `Count` csak a kitöltött értékeket számolja.
~ Az ismeretlenek száma az összes vevő és az ismertek különbsége: `Count([id])-Count([email])`, az Összesítés sorban Expression.
%% racs konyvtar hiba
A cél: a **vissza nem hozott** könyvek címe, mindegyik egyszer. A lekérdezés üres eredményt ad. Javítsd ki!
```start
T konyv, kolcsonzes
cim
visszahozta @hid | =Null
EGYEDI
```
```racs
T konyv, kolcsonzes
cim
visszahozta @hid | Is Null
EGYEDI
```
hely: Null értéket nem lehet egyenlőséggel vizsgálni.
~ Egyenlő lehet-e egy ismeretlen egy másik ismeretlennel?
%% racs konyvtar fo
A könyvtáros felszólítást küld: kiknél van **több mint 60 napja** könyv **2026. május 31-én**, amelyet még nem hoztak vissza? Jelenjen meg a diák neve, osztálya, a könyv címe és a `Napok` száma, a legrégebb óta kint lévővel kezdve!
```racs
T diak, kolcsonzes, konyv
nev
osztaly
cim
Napok: #2026. 05. 31.#-[kivitel] @desc | >60
visszahozta @hid | Is Null
```
nevek: Napok
~ Két feltétel van: a `visszahozta` üres, és a napok száma 60-nál több.
~ `Napok: #2026. 05. 31.#-[kivitel]`
