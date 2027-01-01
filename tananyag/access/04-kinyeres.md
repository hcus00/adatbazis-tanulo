# Rendezés, keresés, szűrés a táblában
## Gyors válasz lekérdezés nélkül
Egy egyszerű kérdéshez nem mindig kell lekérdezés. Az Adatlap nézetben a mezőnév melletti nyíllal **rendezhetsz** és **szűrhetsz**, a <kbd>Ctrl</kbd>+<kbd>F</kbd> pedig **keres**.
Próbáld ki itt is! A **mezőnévre** kattintva rendezel, a mellette lévő **nyíl** menüjében szűrhetsz is: feltétellel vagy az értékek kipipálásával.
abra: adatlap:mozi.film
## Rendezés
| Típus | Növekvő sorrend
| szám | kicsitől a nagyig: 79, 84, 92…
| szöveg | magyar ábécé szerint: Ács, Balázs, Fehér…
| dátum | a régebbitől az újabbig
A rendezés a **rekordokat egyben** mozgatja: a film címével együtt a hossza és a műfaja is vele megy.
@kulcs A szövegként tárolt számok rosszul rendeződnek: a 100 a 20 elé kerül, mert a program karakterenként hasonlít.
## Szűrés és keresés
- A **keresés** odaugrik a találatra, de minden rekord látható marad.
- A **szűrés** elrejti azokat a rekordokat, amelyek nem felelnek meg a feltételnek. Az adat nem törlődik, csak nem látszik.
Szűrés után az Adatlap alján, a rekordok száma mellett a **Szűrt** felirat látszik. Kattints rá, ha újra mindent látni szeretnél! (A fenti táblánál is működik.)
@hiba „Eltűntek az adataim!” || Valószínűleg bekapcsolva maradt egy szűrő, ezért csak a rekordok egy része látszik. || Kattints az Adatlap alján a Szűrt feliratra, vagy a **Kezdőlap** lapon a **Szűrő váltása** gombra.
## Rekord felvétele, javítása, törlése
Az Adatlap nézet nem csak nézelődésre való:
- **Új rekord:** az utolsó, csillaggal (`*`) jelölt üres sorba írod. A Számláló mezőt az Access tölti ki.
- **Javítás:** a cellába kattintasz, és átírod az értéket. A módosítás akkor mentődik, amikor másik rekordra lépsz. Addig az <kbd>Esc</kbd> visszavonja.
- **Törlés:** a sor bal szélén, a **rekordkijelölőn** kattintasz, majd <kbd>Delete</kbd>, vagy **Kezdőlap → Rekordok → Törlés**.
@kulcs A rekord törlése **nem vonható vissza**, ezért az Access megerősítést kér. Sok rekord javítása előtt másold le az adatbázisfájlt!
@hiba Nem törölhető a rekord || Egy másik tábla rekordjai hivatkoznak rá, és a hivatkozási integritás ezt nem engedi. || Előbb a hivatkozó rekordokat kell törölni, például a diák előtt a kölcsönzéseit.
## Miért kell mégis lekérdezés?
A szűrő jó gyors nézelődésre, de:
- csak **egy tábla** adatait látod vele,
- mindig az **összes mező** ott marad,
- nem tudsz vele számolni,
- a kérdést nem tudod több néven elmenteni és újra feltenni.
A **lekérdezés** mindezt tudja, ezért a következő témától ezzel dolgozunk.
## Összefoglalás
- A rendezés a rekordok sorrendjét változtatja meg.
- A szűrés elrejt, a keresés odaugrik.
- Egyik sem törli vagy módosítja az adatokat.
- Adatlap nézetben rekordot is felvehetsz, javíthatsz és törölhetsz.
- Összetett kérdéshez lekérdezés kell.

%% teszt
Szűrőt kapcsoltál a `film` táblára: csak a vígjátékok látszanak. Mi lett a többi filmmel?
+ Megvannak, csak nem látszanak.
- Törlődtek a táblából.
- Átkerültek egy másik táblába.
- A tábla végére kerültek.
= A szűrő soha nem töröl. Kikapcsolva minden rekord újra látszik.
%% beiros
A fenti filmes táblában melyik a **leghosszabb** film? Rendezd a táblát, és írd be a címét!
abra: adatlap:mozi.film
+ Elfelejtett bolygó
~ Kattints kétszer a `perc` oszlop fejlécére.
= 155 perces.
%% beiros
Hány **horror** film van a mozi műsorán? Használd a keresőt!
abra: adatlap:mozi.film
+ 1 | egy
~ Írd a kereső mezőbe a műfajt.
= Egyetlen horror van: a Zárt ajtók.
%% teszt
Szövegként tárolva milyen sorrendbe kerülnek növekvő rendezésnél: 9, 25, 100?
- 9, 25, 100
+ 100, 25, 9
- 25, 9, 100
- 100, 9, 25
= Szövegnél az első karakter dönt: 1, 2, 9. Ezért fontos a jó adattípus.
%% teszt
Melyik kérdéshez kell mindenképpen lekérdezés?
- Melyik a legrövidebb film?
- Van-e „Vuk” című könyv?
+ Mikor vetítik a sci-fi filmeket, és melyik nevű teremben?
- Kik járnak a 10.A osztályba?
= Ehhez három tábla adata kell: film, vetítés, terem. A szűrő egyszerre csak egy táblát kezel.
%% beiros
Hány diák lakik **Fajszon**? Keress a táblában!
abra: adatlap:konyvtar.diak
+ 6 | hat
~ A kereső a település mezőben is keres.
= Hat fajszi diák van.
%% beiros
Hány olyan film van, amelynek **12-es a korhatára**, és **legalább 120 perces**? Szűrj a két mezőnév melletti nyíllal!
abra: adatlap:mozi.film
+ 5 | öt
~ A `korhatar` menüjében csak a 12-es értéket hagyd kipipálva, a `perc` mezőnél pedig a „legalább” feltételt válaszd.
= A második szűrő az első eredményét szűkíti tovább, ezért mindkét feltétel teljesül.
