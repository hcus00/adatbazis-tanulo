# Választó lekérdezések
## Mi az a lekérdezés?
A **választó lekérdezés** egy elmentett kérdés: megmondod, **melyik táblából**, **mely mezőket** és **mely rekordokat** szeretnéd látni. Az eredmény egy táblázat.
Ez nem az adatok másolata: minden futtatáskor a táblák **aktuális** tartalmából készül el.
## A tervezőrács
**Létrehozás → Lekérdezéstervező**, majd a **Táblák hozzáadása** ablakból hozzáadod a táblát, és a rácsba húzod a mezőket (a dupla kattintás is jó). Így néz ki a diákok neve és osztálya:
```racs konyvtar
T diak
nev
osztaly
```
| A rács sora | Mit jelent?
| **Mező** | mit szeretnél látni
| **Tábla** | melyik táblából való
| **Rendezés** | növekvő vagy csökkenő
| **Megjelenítés** | pipa: látszik az eredményben
| **Feltétel** | mely rekordok maradjanak
| **vagy** | további feltételek, erről a 7. fejezetben lesz szó
Az oszlopok sorrendje az eredményben is ugyanaz, mint a rácsban.
@kulcs Lekérdezés = milyen mezők + melyik táblából + milyen feltétellel + milyen sorrendben.
## Futtatás és nézetek
A **Lekérdezéstervezés → Futtatás** gomb (❗) megmutatja az eredményt **Adatlap nézetben**. A **Nézet** gombbal térsz vissza a **Tervező nézetbe**, ha javítani szeretnél. Ugyanitt van az **SQL-nézet** is, ahol a lekérdezés SQL-kódját látod.
## Az első feltétel
Kik járnak a 10.A osztályba? A feltételt az `osztaly` mező alá írjuk. Az osztályt a kérdésből már tudjuk, ezért nem kell megjeleníteni: a pipát kivesszük.
```racs konyvtar
T diak
nev @asc
osztaly @hid | 10.A
```
Nézd meg a rács alatt az **SQL-fordítást**: a mezőkből `SELECT`, a táblából `FROM`, a feltételből `WHERE`, a rendezésből `ORDER BY` lett. A valódi Access ugyanígy dolgozik: a rács valójában SQL-utasítást ír helyetted.
@hiba Üres eredmény || Nincs a feltételnek megfelelő rekord, legtöbbször elgépelés miatt. || Nézd meg a táblában, pontosan hogyan szerepel az érték: `10.A`, `10. A` vagy `10a`?
## Minden mező egyszerre
A mezőlista tetején álló `*` minden mezőt jelent. Nézelődéshez kényelmes, az érettségin viszont **csak a kért mezők** jelenhetnek meg.
```racs mozi
T film
*
```
## Mentés
A lekérdezést <kbd>Ctrl</kbd>+<kbd>S</kbd> billentyűvel mented, és a bal oldali **navigációs ablakban** találod meg. Az érettségi feladat megadja, **milyen néven**: ezt betű szerint kövesd, különben a javító nem találja meg.
## Összefoglalás
- A lekérdezés kérdés, nem adattárolás.
- Csak a kért mezők legyenek bepipálva.
- A feltétel mezője elrejthető.
- A rács mögött mindig SQL-utasítás van.

%% teszt
Mi történik egy elmentett lekérdezéssel, ha új diákot írsz a `diak` táblába?
+ A következő futtatáskor már az új diák is szerepel benne.
- Újra el kell készíteni a lekérdezést.
- Az Access törli a lekérdezést.
- A lekérdezésbe is be kell írni a diákot.
= A lekérdezés nem tárol adatot, minden futtatáskor a táblából dolgozik.
%% teszt
Melyik sorban kell kivenni a pipát, hogy egy mező ne látsszon az eredményben?
- Feltétel
- Rendezés
+ Megjelenítés
- Tábla
= A feltétel és a rendezés pipa nélkül is érvényes marad.
%% eredmeny
Mit ad vissza ez a lekérdezés? Töltsd ki a hiányzó cellákat a `suti` tábla alapján!
abra: adatlap:mini.suti
```racs mini
T suti
nev
ar
dios @hid | Igaz
```
%% teszt
A `diak` tábla 48 rekordból áll. Hány **rekordot** ad az a lekérdezés, amelyben csak a `nev` mező szerepel, feltétel nélkül?
- 1
+ 48
- 40
- 0
= A mezők számától a sorok száma nem változik, azt a feltétel szűkíti.
%% beiros
A rács melyik sorából lesz az SQL-ben `WHERE`?
+ Feltétel | feltétel sor | a feltétel
~ A „where” jelentése: ahol.
= A Feltétel sor mondja meg, mely rekordok maradnak.
%% racs konyvtar
Készíts lekérdezést, amely megjeleníti minden könyv **szerzőjét** és **címét**, ebben a sorrendben!
```racs
T konyv
szerzo
cim
```
~ Előbb add hozzá a `konyv` táblát. Az oszlopok sorrendje is számít.
%% racs konyvtar
Add meg a **mesék** címét és szerzőjét! Más mező ne jelenjen meg.
```racs
T konyv
cim
szerzo
mufaj @hid | mese
```
~ A műfaj is kell a rácsba, de csak a feltétel miatt.
%% racs menhely
Melyik állatok **nincsenek beoltva**? Jelenjen meg a nevük, a fajuk és az érkezésük dátuma!
```racs
T allat
nev
faj
erkezett
oltott @hid | Hamis
```
~ Az Igen/Nem típusú mező feltétele `Igaz` vagy `Hamis`.
%% racs konyvtar hiba
A cél: a **kalocsai** diákok neve és osztálya. A lekérdezés lefut, mégsem jó. Javítsd ki!
```start
T diak
nev | Kalocsa
osztaly
```
```racs
T diak
nev
osztaly
telepules @hid | Kalocsa
```
hely: A feltétel nem ahhoz a mezőhöz tartozik, amelyikben a település van.
~ Melyik mező alatt van most a feltétel? Hívnak valakit Kalocsának?
%% racs mozi fo
A mozi a **szinkronos** filmjeiről készít plakátot. Jelenjen meg a film **címe**, **műfaja**, **hossza** és **korhatára**, a filmek **cím szerint** legyenek ábécérendben!
```racs
T film
cim @asc
mufaj
perc
korhatar
szinkronos @hid | Igaz
```
~ Öt mezőre lesz szükséged, de csak négy látszik.
~ A rendezést a cím oszlopában állítsd be.
