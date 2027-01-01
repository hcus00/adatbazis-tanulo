# Vendégek a szállodában
szint: k
db: szalloda
kulcs: foglalas
ido: 30
Egy szálloda foglalásait dolgozzuk fel. A `reggeli` mező igaz, ha a vendég reggelit is kért. A távozás napján a szoba már felszabadul, ezért az éjszakák száma a két dátum különbsége.

%% racs szalloda 2kulfold
Mely **külföldi** országokból érkeztek vendégek? Minden ország **egyszer** szerepeljen, ábécérendben!
```racs
T vendeg
orszag @asc | <>"Magyarország"
EGYEDI
```
%% racs szalloda 3majus
Listázza ki a **2026 májusában** érkező, **reggelit is kérő** vendégek nevét és az érkezésük dátumát, az érkezés sorrendjében!
```racs
T vendeg, foglalas
nev
erkezes @asc | Between #2026. 05. 01.# And #2026. 05. 31.#
reggeli @hid | Igaz
```
%% racs szalloda 4tipusok
Hány **szoba** van az egyes típusokból, és mennyi a **legolcsóbb** ára? A típus, a `Darab` és a `Legolcsóbb` jelenjen meg!
```racs
T szoba
tipus @group
Darab: id @count
Legolcsóbb: ar @min
```
nevek: Darab, Legolcsóbb
%% racs szalloda 5hosszu
Melyik volt az **öt leghosszabb** foglalás? A vendég neve, a szoba száma és az `Éjszakák` száma jelenjen meg, a leghosszabbal kezdve! (Holtverseny esetén ötnél több sor is lehet.)
```racs
T vendeg, foglalas, szoba
nev
szam
Éjszakák: [tavozas]-[erkezes] @desc
TOP 5
```
nevek: Éjszakák
%% racs szalloda 6bevetel
Mennyi **bevétel** származik a szobákból **típusonként**? (Az ár egy éjszakára vonatkozik.) A típus és a `Bevétel` jelenjen meg, a legnagyobbal kezdve!
```racs
T foglalas, szoba
tipus @group
Bevétel: Sum(([tavozas]-[erkezes])*[ar]) @expr,desc
```
nevek: Bevétel
