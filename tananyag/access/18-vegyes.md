# Vegyes gyakorlófeladatok (Access)
## Hogyan fogj hozzá?
Itt már nem mondjuk meg, melyik témából való a feladat. Minden lekérdezésnél menj végig ezen a listán:
1. **Mit kell megjeleníteni?** Csak ezek a mezők legyenek bepipálva.
2. **Melyik táblák kellenek?** Az összekötő táblákat se felejtsd el!
3. **Milyen feltételek vannak?** ÉS vagy VAGY kapcsolatban?
4. **Kell számolni?** Rekordonként (kifejezés) vagy csoportonként (Összesítés)?
5. **Milyen sorrend kell, és hány sor?**
6. **Ellenőrizd az eredményt józan ésszel:** ennyi sort vártál? Hihető értékek?
@kulcs Húzd alá a feladat szövegében a mezőket, a feltételeket és a rendezést. Ha kész vagy, pipáld ki őket egyenként.
## Szófordulatok
| A feladatban | A megoldásban
| legalább, legfeljebb | `>=`, `<=`
| …nként | Összesítés, Group By
| a legnagyobb, az első három | rendezés és Csúcsérték
| minden érték egyszer | Egyedi értékek
| nincs kitöltve, ismeretlen | `Is Null`
| amelyik egyszer sem | külső illesztés és `Is Null`, vagy `Not In`
| az átlagnál nagyobb | segédlekérdezés

%% teszt
„Műfajonként a leghosszabb film hossza.” Mire van szükség?
+ Group By a műfajra, Max a hosszra
- csökkenő rendezés és Csúcsérték 1
- Group By a hosszra, Max a műfajra
- Egyedi értékek és rendezés
= A Csúcsérték 1 csak egyetlen filmet adna, nem műfajonként egyet.
%% teszt
„Mely termékekből nincs készleten?” Melyik táblát és feltételt használod a webshop adatbázisában?
- `tetel`, `Is Null`
+ `termek`, `keszlet = 0`
- `termek`, `keszlet Is Null`
- `rendeles`, `db = 0`
= A 0 készlet ismert adat, nem hiányzó.
%% teszt
Az eredményben minden sor háromszor szerepel, pedig csak egy tábla mezőit jelenítetted meg. Mi a legvalószínűbb ok?
+ Egy felesleges, a feladathoz nem kellő tábla is hozzá van adva.
- Rossz a rendezés.
- Hiányzik a Csúcsérték.
- Elírtad az egyik mezőnevet.
= A felesleges tábla minden párja új sort ad. Vedd ki, vagy ha kell, használd az Egyedi értékeket.
%% beiros
Melyik beállítás felel meg a „minden város csak egyszer szerepeljen” kérésnek? (két szó)
+ Egyedi értékek | egyedi érték
~ SQL-ben `DISTINCT`.
= Ugyanez csoportosítással is elérhető.
%% racs pizzeria
Mennyibe kerül egy **vegetáriánus** pizza, ha **két darabot** rendelünk? A név és a `Ketto` nevű oszlop kell, a legolcsóbbal kezdve!
```racs
T pizza
nev
Ketto: [ar]*2 @asc
vega @hid | Igaz
```
nevek: Ketto
~ Számított oszlop és egy Igen/Nem feltétel.
%% racs pizzeria
Kik azok a **futárok**, akik **nem autóval** járnak, és **2026. április 10-én** vittek ki rendelést? Mindenki egyszer szerepeljen!
```racs
T futar, rendeles
nev
jarmu @hid | <>"autó"
datum @hid | #2026. 04. 10.#
EGYEDI
```
~ Aznap valaki több rendelést is kivihetett.
%% racs tabor
Hány **jelentkező** van táboronként? A tábor neve, helyszíne és a `Jelentkezők` száma jelenjen meg, a legnépszerűbbel kezdve!
```racs
T tabor, jelentkezes
nev @group
helyszin @group
Jelentkezők: diakid @count,desc
```
nevek: Jelentkezők
~ A jelentkezéseket kell megszámolni táboronként.
%% racs futas
Kik indultak a **Félmaraton** távon, de **nem értek célba**? A nevük és az egyesületük jelenjen meg, név szerint!
```racs
T futo, eredmeny, tav
futo.nev @asc
egyesulet
tav.nev @hid | Félmaraton
cel @hid | Is Null
```
~ Aki nem ért célba, annak nincs célba érkezési ideje.
%% racs autoberlo
Mely autókat **nem bérelte ki senki** az adatbázis szerint? A rendszám, a márka és a típus jelenjen meg!
```racs
T auto, berles
J auto.rendszam => berles.rendszam
auto.rendszam
marka
tipus
berles.id @hid | Is Null
```
~ Minden autó kell, azok is, amelyekhez nem tartozik bérlés.
%% racs szalloda fo
Melyik **három ország** vendégei töltötték a legtöbb **vendégéjszakát** a szállodában? Egy foglalás vendégéjszakáinak száma: az éjszakák száma szorozva a fők számával. Csak a **2026 júniusában kezdődő** foglalások számítanak. Az ország és a `Vendégéj` oszlop kell.
```racs
T vendeg, foglalas
orszag @group
Vendégéj: ([tavozas]-[erkezes])*[fo] @sum,desc
erkezes @where | Between #2026. 06. 01.# And #2026. 06. 30.#
TOP 3
```
nevek: Vendégéj
~ Az éjszakák száma a két dátum különbsége.
~ Országonként összegezz, az érkezés csak szűr (Where).
