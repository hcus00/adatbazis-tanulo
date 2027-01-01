# Adatok több táblából
## Miért kell összekapcsolni?
A `kolcsonzes` táblában csak azonosítók vannak: a 7-es diák vitte ki a 38-as könyvet. A nevek és a címek más táblákban állnak. Ha a lekérdezéshez **mindegyik szükséges táblát** hozzáadod, az Access a kapcsolat mentén összeilleszti a rekordokat.
```racs konyvtar
T diak, kolcsonzes
nev
kivitel
```
Az eredményben egy sor **egy összetartozó pár**: egy diák és az ő egyik kölcsönzése. Aki ötször kölcsönzött, ötször szerepel.
@kulcs Az illesztés feltétele: idegen kulcs = elsődleges kulcs. Itt: `kolcsonzes.diakid = diak.id`.
## Mely táblákra van szükség?
Kérdezd meg minden mezőről: melyik táblában van? Aztán nézd meg a kapcsolatokat: **össze vannak-e kötve** ezek a táblák? Ha nem, kell az is, ami közöttük van.
Ki melyik könyvet vitte ki? A diák neve és a könyv címe kell, de a két táblát csak a `kolcsonzes` köti össze:
```racs konyvtar
T diak, kolcsonzes, konyv
nev
cim
```
@hiba Rengeteg sor, minden mindennel párosítva || A táblák között nincs illesztés, ezért az Access minden rekordot minden rekorddal összepárosít: 48 diák × 40 könyv = 1920 sor. Ezt Descartes-szorzatnak hívják. || Add hozzá az összekötő táblát is, vagy hozd létre az illesztést.
## Azonos mezőnevek
Az `id` és a `nev` több táblában is előfordulhat. A **Tábla** sor mondja meg, melyikre gondolsz. SQL-ben ezt a tábla neve elé írjuk: `terem.nev`.
```racs mozi
T vetites, terem
datum
kezdes
terem.nev | Karády
```
@hiba A mező több táblában is szerepelhet || Kifejezésben olyan mezőnevet írtál, amely több hozzáadott táblában is megvan, és az Access nem tudja, melyik kell. || Írd elé a tábla nevét: `[terem].[nev]`.
## Egyedi értékek
Mely településekről kölcsönöztek már? Minden kölcsönzés külön sor lenne, tele ismétléssel. Az **Egyedi értékek** beállítás az egyforma sorokból csak egyet hagy meg.
Az Accessben: **Lekérdezéstervezés → Tulajdonságlap → Egyedi értékek: Igen**. Előtte kattints a táblák melletti üres részre, mert a beállítás az egész lekérdezésé. (Ezen az oldalon külön gombot kapott.)
```racs konyvtar
T diak, kolcsonzes
telepules
EGYEDI
```
@kulcs „Kik…?”, „mely…?” típusú kérdésnél több tábla esetén gondolj az Egyedi értékekre!
## Összefoglalás
- Add hozzá az összes szükséges táblát, az összekötőket is.
- Felesleges táblát ne adj hozzá: megváltoztathatja az eredményt.
- Illesztés nélkül minden rekord mindegyikkel párosul.
- Az Egyedi értékek kiszűri az ismétlődő sorokat (SQL-ben `DISTINCT`).

%% teszt
Melyik diák vitte ki a Dűnét? Mely táblák kellenek a lekérdezéshez?
abra: db:konyvtar
- `diak` és `konyv`
+ `diak`, `kolcsonzes` és `konyv`
- `kolcsonzes` és `konyv`
- elég a `kolcsonzes`
= A név a `diak`, a cím a `konyv` táblában van, a kettőt pedig a `kolcsonzes` köti össze.
%% beiros
Egy táblában 6, a másikban 5 rekord van. Hány sort kapsz, ha **illesztés nélkül** adod őket egy lekérdezéshez?
+ 30 | harminc
~ Mindegyik mindegyikkel párosul.
= 6 · 5 = 30. Ez a Descartes-szorzat.
%% eredmeny
A `suti` tábla azonosítói: 1 – Krémes, 3 – Diós kocka, 5 – Diós kifli, 6 – Dobostorta. Töltsd ki az eredményt!
abra: adatlap:mini.eladas
```racs mini
T eladas, suti
nap | "kedd" Or "szerda"
nev
eladas.db
```
rejt: 1,2; 2,2; 3,2; 4,2; 5,2
%% teszt
Mit csinál az Egyedi értékek beállítás?
+ Az eredmény teljesen egyforma soraiból egyet hagy meg.
- Törli a táblából az ismétlődő rekordokat.
- Csak azokat mutatja, amelyek egyszer fordulnak elő.
- Rendezi az eredményt.
= A tábla nem változik. Az ismétlődő érték is megmarad, de csak egyszer látszik.
%% teszt
A `film` és a `vetites` tábla összekapcsolva 186 sort ad, pedig csak 20 film van. Miért?
- Hibás az illesztés.
+ Egy filmhez több vetítés is tartozik, és minden vetítés külön sor.
- A vetítések kétszer szerepelnek.
- Az Egyedi értékek be van kapcsolva.
= Az 1:N kapcsolatnál az „egy” oldal rekordja annyiszor jelenik meg, ahány párja van.
%% teszt
Melyik SQL-részlet írja le helyesen a vetítés és a terem illesztését?
- `vetites.id = terem.id`
+ `vetites.teremid = terem.id`
- `vetites.teremid = terem.nev`
- `vetites.datum = terem.id`
= Az idegen kulcs egyenlő a másik tábla elsődleges kulcsával.
%% racs mozi
Mikor vetítik a **Villámfutam** című filmet? A dátum és a kezdés jelenjen meg, időrendben!
```racs
T vetites, film
datum @asc
kezdes @asc
cim @hid | Villámfutam
```
~ A cím a `film`, a dátum a `vetites` táblában van.
%% racs konyvtar
Milyen könyveket vittek ki a **9.B** osztályosok? A diák neve, a könyv címe és a kivitel dátuma jelenjen meg!
```racs
T diak, kolcsonzes, konyv
nev
cim
kivitel
osztaly @hid | 9.B
```
~ Három táblára van szükség.
%% racs konyvtar
Mely **települések** diákjai vittek már ki **sci-fit**? Minden település egyszer szerepeljen, ábécérendben!
```racs
T diak, kolcsonzes, konyv
telepules @asc
mufaj @hid | sci-fi
EGYEDI
```
~ Az ismétlődéseket az Egyedi értékek szünteti meg.
%% racs menhely
Mely **kutyákat** gondozza **Katona Péter**? A kutya neve és tömege jelenjen meg!
```racs
T allat, gondozo
allat.nev
tomeg
faj @hid | kutya
gondozo.nev @hid | Katona Péter
```
~ Mindkét táblában van `nev` mező: figyeld a Tábla sort!
%% racs mozi hiba
A cél: a **Páger** teremben vetített filmek címe, mindegyik egyszer. A lekérdezés minden filmet felsorol, hibásan. Mi hiányzik?
```start
T film, terem
cim
nev @hid | Páger
EGYEDI
```
```racs
T film, vetites, terem
cim
nev @hid | Páger
EGYEDI
```
hely: A két tábla között nincs kapcsolat.
~ Melyik tábla tudja, hogy melyik filmet melyik teremben vetítették?
%% racs webshop fo
Mely vevők rendeltek **elektronikai** terméket **2026 márciusában**? Jelenjen meg a vevő **neve**, **városa** és a **termék neve**, a vevő neve, azon belül a termék neve szerint. Az egyforma sorok csak egyszer szerepeljenek!
```racs
T vevo, rendeles, tetel, termek
vevo.nev @asc
varos
Termék: termek.nev @asc
kategoria @hid | elektronika
datum @hid | Between #2026. 03. 01.# And #2026. 03. 31.#
EGYEDI
```
~ Négy tábla kell: a vevőtől a termékig végig kell menni a kapcsolatokon.
~ Két különböző `nev` mező van, figyelj a Tábla sorra!
