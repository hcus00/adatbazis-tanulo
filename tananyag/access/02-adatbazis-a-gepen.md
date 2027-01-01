# Adatbázis a számítógépen
## Adatbázis és adatbázis-kezelő
Az **adatbázis** maga az összetartozó adatok gyűjteménye. Az **adatbázis-kezelő rendszer** az a program, amely tárolja, védi és visszakeresi őket.
- **Microsoft Access:** az egész adatbázis egyetlen fájl a gépeden, ablakokban és rácsokban dolgozol vele. Ezt használjuk ebben a blokkban.
- **MariaDB, MySQL:** kiszolgálóprogram, egyszerre akár több ezer felhasználóval. Webáruházak és közösségi oldalak mögött is ilyen dolgozik. Ez lesz az SQL blokk témája.
## Az Access adatbázis
A **Fájl → Új → Üres adatbázis** pontnál az Access **először a fájl nevét kéri**, mert minden változtatást azonnal ebbe ment. A fájl kiterjesztése **.accdb**.
| Objektum | Mire való?
| **Tábla** | itt vannak az adatok
| **Lekérdezés** | kérdés az adatokhoz: mit szeretnél látni?
| Űrlap | kényelmes ablak az adatok beviteléhez
| Jelentés | nyomtatható összefoglaló
Az érettségin **táblákkal és lekérdezésekkel** dolgozol, az űrlap és a jelentés nem követelmény.
@kulcs A táblába írt adat azonnal mentődik, a táblák szerkezetét és a lekérdezéseket viszont neked kell elmenteni és elnevezni.
## Két nézet
Minden táblát kétféleképpen nyithatsz meg:
- **Adatlap nézet:** az adatokat látod és szerkeszted.
- **Tervező nézet:** a szerkezetet látod: mezőnevek, adattípusok, elsődleges kulcs.
A kettő között a szalag bal szélén álló **Nézet** gombbal váltasz, vagy a jobb gombbal a tábla fülén.
## Tábla létrehozása leírás alapján
Nem minden tábla érkezik fájlból. A **Létrehozás → Táblatervező** paranccsal üres táblát kapsz Tervező nézetben:
1. Soronként beírod a **Mezőnév** és az **Adattípus** oszlopot.
2. Szám típusnál lent, a **Mezőméret** tulajdonságnál választod ki, milyen szám kell: egészhez **Hosszú egész**, tizedes törthöz **Dupla**.
3. Kijelölöd a kulcsmezőt, és a **Táblatervezés** lapon az **Elsődleges kulcs** gombra (🔑) kattintasz. Több mezőből álló kulcsnál <kbd>Ctrl</kbd> billentyűvel jelölöd ki a sorokat.
4. Elmented a táblát a kért néven (<kbd>Ctrl</kbd>+<kbd>S</kbd>).
@hiba Az Access mindent egészre kerekít || A Szám típus mezőmérete alapból Hosszú egész, ez a 4,3-ból 4-et tárol. || Állítsd a Mezőméretet **Dupla** értékre, mielőtt az adatokat beviszed. Az elveszett tizedesjegyek nem jönnek vissza.
## Kapcsolatok létrehozása
Az **Adatbáziseszközök → Kapcsolatok** ablakban kötöd össze a táblákat:
1. A **Táblák hozzáadása** gombbal hozzáadod a táblákat.
2. Az elsődleges kulcsot egérrel ráhúzod a másik tábla idegen kulcsára.
3. Bejelölöd a **Hivatkozási integritás megőrzése** négyzetet, majd **Létrehozás**.
A hivatkozási integritás azt jelenti, hogy nem maradhat „a levegőben lógó” hivatkozás. Nem rögzíthetsz például kölcsönzést a 999-es diákhoz, ha nincs ilyen diák.
@hiba Az Access nem tudja megőrizni a hivatkozási integritást || Az idegen kulcs mezőben van olyan érték, amelyhez nincs rekord a másik táblában, vagy rossz mezőket kötöttél össze. || Ellenőrizd, hogy az elsődleges kulcsot a hozzá tartozó idegen kulccsal kötötted-e össze, és nem hiányzik-e adat.
@hiba A két mező adattípusa különböző || Számot nem lehet szöveggel összekötni, még akkor sem, ha a tartalmuk egyformának látszik. || Tervező nézetben állítsd azonos típusúra a két mezőt (a Számláló párja a Szám).
## Összefoglalás
- Az Access-adatbázis egyetlen .accdb fájl.
- Adatlap nézetben az adatok, Tervező nézetben a szerkezet látszik.
- Kapcsolatot az elsődleges és az idegen kulcs között hozunk létre.
- A hivatkozási integritás megakadályozza a hibás hivatkozásokat.

%% teszt
Melyik nézetben változtathatod meg egy mező adattípusát a legáttekinthetőbben?
- Adatlap nézet
+ Tervező nézet
- Nyomtatási kép
= A Tervező nézet a tábla szerkezetét mutatja: neveket, típusokat, kulcsot.
%% teszt
Mi a különbség az adatbázis és az adatbázis-kezelő között?
+ Az adatbázis az adatok gyűjteménye, az adatbázis-kezelő az ezt kezelő program.
- Nincs különbség, ugyanazt jelentik.
- Az adatbázis a program, az adatbázis-kezelő az a személy, aki használja.
- Az adatbázis mindig az interneten van, az adatbázis-kezelő a gépen.
= Az Access az adatbázis-kezelő, a vele készített .accdb fájl az adatbázis.
%% beiros
Mi az Access adatbázisfájljainak kiterjesztése?
+ accdb | .accdb
~ Az „Access database” rövidítése.
= Régebbi változatoknál .mdb volt.
%% teszt
Bekapcsoltad a hivatkozási integritást a `film` és a `vetites` tábla között. Mi történik, ha olyan `filmid` értéket írsz a vetítéshez, amely nem létezik?
+ Az Access nem engedi menteni a rekordot.
- Létrejön egy új, üres film.
- A vetítés mentődik, a film neve üres lesz.
- Az Access törli a többi vetítést.
= Ez a hivatkozási integritás lényege: csak létező rekordra lehet hivatkozni.
%% teszt
Melyik két Access-objektum szükséges a középszintű érettségi adatbázis-feladatához?
+ tábla és lekérdezés
- űrlap és jelentés
- lekérdezés és jelentés
- makró és modul
= Az űrlap, a jelentés, a makró és a modul nem része a középszintű követelményeknek.
%% sorrend
Tedd sorrendbe egy új adatbázis elkészítésének lépéseit!
> Üres adatbázis létrehozása és elnevezése
> Az adatok importálása a táblákba
> Az adattípusok és az elsődleges kulcsok beállítása
> A táblák közötti kapcsolatok létrehozása
> Lekérdezések készítése
%% kapcsolat konyvtar
Hozd létre a könyvtár adatbázisának kapcsolatait, **hivatkozási integritással**!
~ Húzd az elsődleges kulcsot arra a mezőre, amelynek a neve a másik táblára utal. Két kapcsolat kell.
~ A `diak.id` és a `kolcsonzes.diakid` az egyik pár.
%% kapcsolat webshop
Most egy nagyobb adatbázis: kösd össze a webshop tábláit, **hivatkozási integritással**!
~ A `tetel` tábla köti össze a rendeléseket a termékekkel, ezért két idegen kulcsa is van.
~ Összesen három kapcsolatot kell létrehoznod.
