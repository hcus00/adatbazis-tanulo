# Segédlekérdezések
## Ha egy lépés nem elég
Mely filmek hosszabbak az **átlagnál**? Két kérdés van itt: mennyi az átlag, és melyik film hosszabb nála? Előbb az elsőt kell megválaszolni.
Ne számold ki külön, és ne írd be kézzel az átlagot! Ha új film kerül a táblába, a beírt szám már hibás lenne.
@kulcs A segédlekérdezés egy részkérdésre válaszol, és ezt az eredményt használja fel a fő lekérdezés.
Kétféleképpen dolgozhatsz.
## 1. Külön elmentett segédlekérdezés
Elmented az első lekérdezést (`atlag`), majd a másodikban **táblaként** adod hozzá: a **Táblák hozzáadása** ablakban a **Lekérdezések** lapon találod.
Az érettségin ezt szabad: a segédlekérdezés neve bármi lehet, de célszerű a feladat nevére utalni, például `5segéd`.
Ezen az oldalon a **Műhelyben** és az **érettségi módban** menthetsz lekérdezést (💾), utána a **＋ Tábla** gombnál forrásként is megjelenik.
## 2. Lekérdezés a feltételben
A segédlekérdezés SQL-kódja zárójelben közvetlenül a feltételbe is beírható:
```racs mozi
T film
cim
perc | >(SELECT Avg(perc) FROM film)
```
Az SQL-kódot nem kell fejből tudnod: készítsd el rácson a részlekérdezést, válts **SQL-nézetre**, és másold át (a záró pontosvessző nélkül).
| Az eredménye | Használható így
| egyetlen érték | `=(SELECT …)`, `>(SELECT …)`
| egy oszlopnyi lista | `In (SELECT …)`, `Not In (SELECT …)`
## „Ugyanabban a…, mint…”
Kik járnak ugyanabba az osztályba, mint Juhász Fanni? Részkérdés: melyik osztályba jár Fanni?
```racs konyvtar
T diak
nev | <>"Juhász Fanni"
osztaly | =(SELECT osztaly FROM diak WHERE nev="Juhász Fanni")
```
Ha a részkérdés **több** értéket is adhat, `=` helyett `In` kell.
@hiba Ez a segédlekérdezés legfeljebb egy rekordot adhat vissza || Az `=` után álló lekérdezés több sort adott, például két azonos nevű diák miatt. || Cseréld az `=` jelet `In`-re, vagy szűkítsd a segédlekérdezést.
## Akik nem szerepelnek a listán
Mely termékekből nem rendelt senki **májusban**? Részkérdés: melyekből rendeltek? A válasz: a többi.
```racs webshop
T termek
nev
id @hid | Not In (SELECT termekid FROM tetel INNER JOIN rendeles ON tetel.rendelesid = rendeles.id WHERE datum >= #2026-05-01#)
```
@kulcs Az SQL-kódban a dátum **nem** a gép beállítását követi: itt `#2026-05-01#` vagy hónap/nap/év sorrendben `#5/1/2026#` kell. A rács celláiban marad a `#2026. 05. 01.#` alak.
@kulcs „Nem … soha/májusban/ott”: előbb azokat keresd meg, akik igen, aztán vedd a többit.
## Összefoglalás
- Bontsd a kérdést részkérdésekre.
- Részeredményt soha ne írj be kézzel!
- Egy érték: `=`, `<`, `>`. Lista: `In`, `Not In`.
- A segédlekérdezés elmentve és a feltételbe írva is jó.

%% teszt
„Mely termékek drágábbak az átlagnál?” Mi a segédlekérdezés feladata?
+ kiszámítani az átlagárat
- megszámolni a termékeket
- sorba rendezni a termékeket
- megkeresni a legdrágábbat
= Az átlaghoz hasonlítjuk az összes termék árát.
%% teszt
Miért nem jó kézzel beírni a feltételbe a kiszámolt átlagot?
+ Ha változnak az adatok, a beírt érték már hibás lesz.
- Mert az Access nem fogad el számot a feltételben.
- Mert az átlag mindig egész szám.
- Jó, ez a legjobb megoldás.
= Az érettségin ezért pontlevonás jár: a lekérdezésnek más adatokkal is működnie kell.
%% eredmeny
Mennyi a legnagyobb ár? És mely sütemények kerülnek legfeljebb 200 Ft-tal kevesebbe?
abra: adatlap:mini.suti
```racs mini
T suti
nev
ar | >=(SELECT Max(ar) FROM suti)-200
```
%% teszt
A segédlekérdezés egy **osztálynévsort** (azonosítók listáját) ad vissza. Melyik kapcsolja a fő lekérdezéshez?
- `=(SELECT …)`
+ `In (SELECT …)`
- `>(SELECT …)`
- `Like (SELECT …)`
= Listához az `In` való: a mező értéke szerepel-e a listában?
%% sorrend
„Mely könyvek régebbiek a Dűnénél?” Tedd sorba a megoldás lépéseit!
> Részkérdés: mikor jelent meg a Dűne?
> Új lekérdezés a `konyv` táblából
> A részlekérdezés SQL-kódjának bemásolása az `ev` mező feltételébe, elé `<` jel
> Futtatás és ellenőrzés
%% beiros
Írd be a hiányzó szót: a `termek` azon rekordjai, amelyek **nem** szerepelnek a listában: `____ In (SELECT …)`
+ Not
~ Tagadás.
= `Not In (SELECT …)`
%% racs webshop
Mely termékek **drágábbak az átlagos árnál**? A nevük és az áruk jelenjen meg!
```racs
T termek
nev
ar | >(SELECT Avg(ar) FROM termek)
```
kell: select || Az átlagot segédlekérdezéssel számold ki, ne írj be kész számot!
~ Mennyi az átlagár? Ezt számolja ki a segédlekérdezés.
~ `(SELECT Avg(ar) FROM termek)`
%% racs konyvtar
Mely könyvek **régebbiek a Dűnénél**? A címük és az évszámuk kell.
```racs
T konyv
cim
ev | <(SELECT ev FROM konyv WHERE cim="Dűne")
```
kell: select || A Dűne évszámát a lekérdezés keresse ki, ne írd be kézzel!
~ Részkérdés: melyik évben jelent meg a Dűne?
%% racs bajnoksag
Kik játszanak **ugyanabban a csapatban**, mint **Tóth Zoltán**? A nevük és a posztjuk jelenjen meg, Zoltán ne szerepeljen!
```racs
T jatekos
nev | <>"Tóth Zoltán"
poszt
csapatid @hid | In (SELECT csapatid FROM jatekos WHERE nev="Tóth Zoltán")
```
kell: select || Zoltán csapatát a lekérdezés keresse meg!
~ Részkérdés: mi Tóth Zoltán csapatának azonosítója?
%% racs mozi fo
Mely filmeket **nem vetítették a Páger teremben** egyszer sem? A címük és a műfajuk jelenjen meg, cím szerint! (Az is számít, amelyiket sehol nem vetítették.)
```racs
T film
cim @asc
mufaj
id @hid | Not In (SELECT filmid FROM vetites INNER JOIN terem ON vetites.teremid = terem.id WHERE nev="Páger")
```
kell: select || Előbb azokat a filmeket keresd meg segédlekérdezéssel, amelyeket a Págerben vetítettek!
~ Fordítsd meg: melyeket vetítették a Págerben? A többi a válasz.
~ A `<>"Páger"` feltétel nem jó: attól, hogy egy filmet máshol is vetítettek, a Págerben is mehetett.
