# Az adatbázis-kezelés fogalmai
## Miért kell adatbázis?
Képzeld el az iskolai könyvtárat: 48 diák, 40 könyv, 190 kölcsönzés. Ha mindent egyetlen nagy táblázatba írnál, a diák nevét, osztályát és a könyv szerzőjét **minden kölcsönzésnél újra** be kellene gépelni.
Ez három bajjal jár:
- **Ismétlődés:** ugyanaz az adat sokszor szerepel, feleslegesen.
- **Ellentmondás:** ha valaki osztályt vált, sok helyen kell átírni. Egyet biztosan elfelejtesz.
- **Elvesző adat:** ha törlöd egy könyv egyetlen kölcsönzését, a könyv adatai is eltűnnek.
Az **adatbázis** ezért több, egymással összekapcsolt táblában tárolja az adatokat: minden tény csak **egyszer, egy helyen** szerepel.
@kulcs Egy tábla egyféle dologról szóljon: külön táblában vannak a diákok, külön a könyvek, külön a kölcsönzések.
## Tábla, rekord, mező
| Fogalom | Jelentése | Példa
| **tábla** | egyféle dolog adatai | `diak`
| **rekord** (sor) | egyetlen dolog összes adata | egy diák adatai
| **mező** (oszlop) | egyféle tulajdonság | `nev`, `osztaly`
| **mezőérték** | egy cella tartalma | `10.A`
Itt a `diak` tábla. Kattints egy mezőnévre a rendezéshez, vagy keress benne!
abra: adatlap:konyvtar.diak
## Adattípusok
Minden mezőnek van típusa: ez dönti el, mit lehet beleírni, és mit lehet vele kezdeni.
| Access-típus | Mire való? | Példa
| **Számláló** | automatikusan növekvő azonosító | 1, 2, 3…
| **Rövid szöveg** | név, cím, kód (legfeljebb 255 karakter) | Egri csillagok
| **Hosszú szöveg** | 255 karakternél hosszabb leírás | egy könyv ismertetője
| **Szám** | amivel számolni szeretnél, egész vagy tizedes tört | 560
| **Pénznem** | pénzösszeg | 4990 Ft
| **Dátum/Idő** | dátum, időpont vagy mindkettő | 2026. 05. 14.
| **Igen/Nem** | két lehetőség | beoltva vagy sem
A telefonszám és az irányítószám csupa számjegy, mégis **szöveg**: soha nem adod össze őket, és a kezdő nulla szám esetén eltűnne.
@kulcs Szám típust csak annak adj, amivel számolni is fogsz. (Kivétel az azonosító: az többnyire Számláló vagy Szám.)
## Kulcsok és kapcsolatok
Két Kovács Anna is járhat az iskolába, ezért a név nem alkalmas azonosításra. Az **elsődleges kulcs** olyan mező, amelynek értéke minden rekordban más, így egyértelműen azonosít egy rekordot. Itt az `id` mező az (🔑).
A `kolcsonzes` táblában nem a diák neve áll, hanem az azonosítója, a `diakid`. Az ilyen mező az **idegen kulcs**: egy másik tábla elsődleges kulcsára mutat.
abra: db:konyvtar
Egy diák többször is kölcsönözhet, de egy kölcsönzés mindig egy diákhoz tartozik. Ez az **egy a többhöz** (1:N) kapcsolat, az Access így jelöli: **1 – ∞**.
@kulcs Az elsődleges kulcs azonosít, az idegen kulcs hivatkozik. Az idegen kulcs értéke ismétlődhet.
## Összefoglalás
- Az adatbázis összekapcsolt táblákból áll, minden adat egyszer szerepel.
- A tábla sorai a rekordok, oszlopai a mezők.
- Az elsődleges kulcs egyedi, soha nem üres.
- Az idegen kulcs egy másik tábla elsődleges kulcsára mutat.

%% teszt
Hogyan nevezzük a tábla egy sorát, vagyis egyetlen könyv összes adatát?
+ rekord
- mező
- kulcs
- lekérdezés
= Egy sor egy rekord. A mező az oszlop, például a könyvek címe.
%% teszt
Melyik lehet jó elsődleges kulcs a tanulók táblájában?
- a tanuló neve
- a születési dátuma
+ az oktatási azonosítója
- az osztálya
= Két tanuló neve, születésnapja vagy osztálya megegyezhet, az oktatási azonosító viszont mindenkinél más.
%% teszt
Milyen típusú legyen az irányítószám mezője?
+ Rövid szöveg
- Szám
- Pénznem
- Számláló
= Nem számolunk vele, csak azonosítunk. Szövegként a kezdő nulla sem vész el, ami külföldi irányítószámoknál fontos.
%% beiros
Hogyan nevezzük azt a mezőt, amely egy másik tábla elsődleges kulcsára mutat? (két szó)
+ idegen kulcs | idegenkulcs | külső kulcs
~ Ilyen a `diakid` a `kolcsonzes` táblában.
= Az idegen kulcs köti össze a táblákat.
%% teszt
Egy mozi filmjei és vetítései között milyen kapcsolat van?
- egy az egyhez
+ egy a többhöz
- több a többhöz
= Egy filmet sokszor vetítenek, de egy vetítésen egyetlen film megy.
%% teszt
Egy webshop minden megrendeléshez beírja a vevő teljes címét. Miért baj ez?
+ Ha a vevő elköltözik, több helyen kell javítani, és ellentmondó adatok keletkezhetnek.
- Mert a cím nem tárolható adatbázisban.
- Mert egy vevő csak egyszer rendelhet.
- Mert a megrendelésnek így nem lehet elsődleges kulcsa.
= Az ismétlődő adat a legnagyobb ellenség. Megoldás: külön `vevo` tábla, a megrendelésben csak az azonosítója szerepel.
%% beiros
A könyvtár adatbázisában hány **idegen kulcs** mező van összesen?
abra: db:konyvtar
+ 2 | kettő
~ Az idegen kulcsokat a 🔗 jel mutatja.
= A `kolcsonzes` tábla `diakid` és `konyvid` mezője.
%% tabla
Tervezd meg egy sportegyesület **tag** tábláját! Válaszd ki minden mező típusát, és jelöld be az elsődleges kulcsot!
mezo: tagid | Számláló/ Szám | kulcs | Azonosítóhoz a Számláló a legkényelmesebb.
mezo: nev | Rövid szöveg | - | 
mezo: telefon | Rövid szöveg | - | A telefonszámmal nem számolunk, a kezdő nulla pedig elveszne.
mezo: szuletett | Dátum/Idő | - | 
mezo: tagdij | Pénznem/ Szám | - | A tagdíjakat össze is kell tudni adni.
mezo: orvosi_igazolas | Igen/Nem | - | Vagy van igazolása, vagy nincs.
~ Gondold végig: melyik mezővel számolnál? Melyik értéke különbözik biztosan minden tagnál?
