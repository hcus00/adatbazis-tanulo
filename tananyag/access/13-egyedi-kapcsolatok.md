# Egyedi kapcsolatok
## Amikor a megszokott illesztés nem jó
A táblák hozzáadásakor az Access felkínálja a Kapcsolatok ablakban megadott illesztéseket. Néha viszont **más illesztés** kell. Négy ilyen helyzetet nézünk meg.
## Azok is, akiknek nincs párjuk
A szokásos illesztés csak az összetartozó párokat mutatja. Aki még nem kölcsönzött, kimarad. Kattints **duplán** az illesztés vonalára: megnyílik az **Illesztési tulajdonságok** ablak. A három lehetőség közül azt válaszd, amely szerint a `diak` tábla **összes rekordja** kell, a `kolcsonzes` táblából pedig csak az egyezők!
```racs konyvtar
T diak, kolcsonzes
J diak.id => kolcsonzes.diakid
nev
kivitel
```
A vonalból **nyíl** lett: abból a táblából jön minden rekord, amelyiktől a nyíl elindul. Ahol nincs pár, ott üres a cella. SQL-ben ez a `LEFT JOIN`.
Kik nem kölcsönöztek soha? Akiknek a párja **üres**:
```racs konyvtar
T diak, kolcsonzes
J diak.id => kolcsonzes.diakid
nev
osztaly
kolcsonzes.id @hid | Is Null
```
@kulcs „Akinek nincs…”: minden rekord az egyik táblából + `Is Null` a másik tábla kulcsára.
## Egy tábla kétszer
A `merkozes` táblában két csapat van: hazai és vendég. Mindkettő a `csapat` táblára mutat, ezért azt **kétszer** kell hozzáadni. A második példány neve `csapat_1` lesz.
```racs bajnoksag
T! merkozes, csapat, csapat
J csapat.id = merkozes.hazaiid
J csapat_1.id = merkozes.vendegid
fordulo
Hazai: csapat.nev
Vendég: csapat_1.nev
```
@hiba Mindig üres eredmény két idegen kulcsnál || Ha egyetlen `csapat` tábla kapcsolódik mindkét kulcshoz, az Access olyan mérkőzést keres, ahol a hazai és a vendég ugyanaz a csapat. || Add hozzá a táblát még egyszer, és kösd az egyik kulcsot az egyik, a másikat a másik példányhoz.
## Önmagára mutató tábla
A `gondozo` tábla `mentorid` mezője egy **másik gondozóra** mutat, ugyanabban a táblában. Ilyenkor is két példány kell: egy a gondozónak, egy a mentorának.
```racs menhely
T! gondozo, gondozo
J gondozo_1.id = gondozo.mentorid
Gondozó: gondozo.nev
Mentor: gondozo_1.nev
```
## Saját illesztés
Bármely két azonos típusú mezőt összeköthetsz, akkor is, ha nincs köztük megadott kapcsolat. Ha például a `diak` tábla két példányát a `telepules` mezőnél kötöd össze, megkapod az azonos településen lakó diákok párjait. A fölöslegesen felkínált illesztést pedig kijelölöd, és a <kbd>Delete</kbd> billentyűvel **törlöd**: a lekérdezésben ez nem érinti az adatbázis kapcsolatait.
## Összefoglalás
- Az illesztés típusát a vonalra duplán kattintva, az Illesztési tulajdonságok ablakban módosítod.
- „Akinek nincs”: külső illesztés és `Is Null`.
- Két hivatkozás ugyanarra a táblára: a táblát kétszer add hozzá.
- A tábla második példányának neve `tabla_1`.

%% teszt
Melyik kérdéshez kell külső illesztés (nyíl)?
+ Melyik könyvet nem vitte ki még senki?
- Melyik könyvet vitték ki márciusban?
- Ki vitte ki a Dűnét?
- Hány oldalas a Dűne?
= Aminek nincs párja, az a szokásos illesztésnél nem is jelenik meg.
%% teszt
Az illesztés nyila a `film` táblától a `vetites` tábla felé mutat. Mit látunk?
+ minden filmet, azt is, amelyiket nem vetítették
- minden vetítést, film nélkül is
- csak a vetített filmeket
- csak a nem vetített filmeket
= A nyíl kezdeténél lévő tábla minden rekordja megjelenik.
%% beiros
Másodszor is hozzáadod a `csapat` táblát. Milyen nevet kap a második példány az Accessben?
+ csapat_1
~ A tábla neve és egy szám, aláhúzással.
= Ezzel az álnévvel különbözteti meg a két példányt.
%% teszt
Egy mérkőzéshez a hazai és a vendég csapat nevét is ki akarjuk írni. Hány táblát (példányt) kell hozzáadni összesen?
abra: db:bajnoksag
- 1
- 2
+ 3
- 4
= Egy `merkozes` és két `csapat` példány.
%% teszt
Törlöd a lekérdezésben a két tábla közötti vonalat. Mi történik az adatbázis kapcsolatával?
+ Semmi, csak ebben a lekérdezésben nincs illesztés.
- Az is törlődik.
- Hibássá válnak az adatok.
= A lekérdezés illesztései függetlenek a Kapcsolatok ablaktól.
%% racs mozi
Mely filmeket **nem vetítették** egyszer sem? A címük és a műfajuk jelenjen meg!
```racs
T film, vetites
J film.id => vetites.filmid
cim
mufaj
vetites.id @hid | Is Null
```
~ Minden filmre szükség van, arra is, amelyiknek nincs vetítése.
~ Akinek nincs párja, annál a vetítés azonosítója üres.
%% racs konyvtar
Melyik könyveket **nem vitte ki soha senki**? A címük és a szerzőjük kell, cím szerint rendezve!
```racs
T konyv, kolcsonzes
J konyv.id => kolcsonzes.konyvid
cim @asc
szerzo
kolcsonzes.id @hid | Is Null
```
~ Kattints az illesztés vonalára, és válaszd a könyvek összes rekordját.
%% racs menhely
Ki kinek a **mentora**? Írd ki a gondozó és a mentora nevét! Azok a gondozók is szerepeljenek, akiknek **nincs mentoruk**.
```racs
T! gondozo, gondozo
J gondozo.mentorid => gondozo_1.id
Gondozó: gondozo.nev
Mentor: gondozo_1.nev
```
~ Kétszer kell a `gondozo` tábla.
~ Az első példány mentorazonosítóját a második példány azonosítójához kösd. Minden gondozó kell az első példányból.
%% racs bajnoksag
Írd ki az **5. forduló** mérkőzéseit: dátum, hazai csapat neve, vendég csapat neve!
```racs
T! merkozes, csapat, csapat
J csapat.id = merkozes.hazaiid
J csapat_1.id = merkozes.vendegid
datum
Hazai: csapat.nev
Vendég: csapat_1.nev
fordulo @hid | 5
```
~ A `csapat` táblát kétszer add hozzá.
~ Ha az Access mindkét kulcsot egy példányhoz kötötte, a fölösleges vonalat töröld!
%% racs bajnoksag fo
Kik nyertek **idegenben**? Listázd azokat a mérkőzéseket, amelyeken a **vendégcsapat több gólt** szerzett: dátum, hazai csapat, vendégcsapat, hazai gólok, vendéggólok. Dátum szerint rendezd!
```racs
T! merkozes, csapat, csapat
J csapat.id = merkozes.hazaiid
J csapat_1.id = merkozes.vendegid
datum @asc
Hazai: csapat.nev
Vendég: csapat_1.nev
hazaigol
vendeggol | >[hazaigol]
```
~ Két mezőt is összehasonlíthatsz: a feltételbe a másik mező nevét szögletes zárójelben írd.
~ A `vendeggol` feltétele: `>[hazaigol]`.
