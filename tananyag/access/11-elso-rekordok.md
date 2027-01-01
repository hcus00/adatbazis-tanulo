# Sorrendileg első rekordok
## A legnagyobb, a legrégebbi, az első három
Melyik a leghosszabb film? Rendezzük a filmeket hossz szerint csökkenően, és **csak az első rekordot** tartsuk meg! Ezt a **Csúcsérték** beállítás tudja.
```racs mozi
T film
cim
perc @desc
TOP 1
```
Az Accessben két helyen állíthatod be:
- **Lekérdezéstervezés → Tulajdonságlap**, és ott a **Csúcsérték** sor. (Előtte kattints a táblák melletti üres részre, hogy a **lekérdezés** tulajdonságait lásd, ne egy mezőét.)
- Gyorsabban: a **Lekérdezéstervezés** lap **Lekérdezések beállítása** csoportjában a **Visszatérés** lista. Alapértéke **Összes**, de saját számot is beírhatsz.
Ezen az oldalon a rács fölötti **Csúcsérték** mező végzi ugyanezt.
@kulcs Legnagyobb, legkisebb, első n: rendezés + csúcsérték. Rendezés nélkül a csúcsérték értelmetlen.
## Melyik irányba rendezzek?
| Kérdés | Rendezés
| a legnagyobb, legdrágább | csökkenő
| a legkisebb, legolcsóbb | növekvő
| a legfiatalabb | születési dátum, csökkenő
| a legidősebb | születési dátum, növekvő
Az első három legolcsóbb termék:
```racs webshop
T termek
nev
ar @asc
TOP 3
```
## Holtverseny
Lehet, hogy a kért számnál **több** rekordot kapsz: az Access az utolsó hellyel **egyenlő** rekordokat is megmutatja.
```racs mozi
T film
cim
korhatar @desc
TOP 3
```
Három helyett öt film: a 18-as után négy film is 16-os korhatárú, az Access nem dönt közöttük.
A MariaDB másképp működik: a `LIMIT 3` mindig legfeljebb három sort ad, a holtversenyt figyelmen kívül hagyja.
@hiba Túl sok sor a csúcsérték ellenére || Holtverseny van a rendezési kulcs szerint. || Ha pontosan ennyi sor kell, vegyél fel még egy rendezési kulcsot (például az azonosítót), amely eldönti a sorrendet.
## Csak a név kell
Ha a feladat csak a nevet kéri, a rendezéshez használt mező pipáját vedd ki. A rendezés attól még érvényes.
```racs mozi
T film
cim
perc @desc,hid
TOP 1
```
## Összefoglalás
- Csúcsérték: az eredmény első n sora.
- A rendezés iránya dönti el, hogy a legnagyobbakat vagy a legkisebbeket kapod.
- Az Access holtversenynél többet is megjeleníthet.
- SQL-ben Access: `SELECT TOP 3`, MariaDB: `LIMIT 3`.

%% teszt
Melyik beállítás adja meg a **legolcsóbb** terméket?
+ ár szerint növekvő, csúcsérték 1
- ár szerint csökkenő, csúcsérték 1
- név szerint növekvő, csúcsérték 1
- csúcsérték 1, rendezés nélkül
= Növekvő rendezésnél a legkisebb ár kerül előre.
%% teszt
Csúcsértéknek 5-öt adtál meg, mégis 7 sort látsz. Miért?
- Elromlott a lekérdezés.
+ Az 5. hellyel holtversenyben más rekordok is állnak.
- Az Access mindig kettővel többet ad.
- Kimaradt a feltétel.
= Az egyenlő értékűek közül az Access egyet sem hagy ki.
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.suti
```racs mini
T suti
nev
ota @desc
TOP 2
```
%% beiros
Mi felel meg MariaDB-ben az Access `TOP 3` beállításának? (utasítás és szám)
+ LIMIT 3
~ Angolul: korlát.
= A `LIMIT` az utasítás legvégére kerül.
%% teszt
Ki az iskola **legfiatalabb** tanulója? Melyik beállítás a jó?
- születési dátum növekvő, csúcsérték 1
+ születési dátum csökkenő, csúcsérték 1
- név csökkenő, csúcsérték 1
= A legfiatalabb született a legkésőbb.
%% racs konyvtar
Melyik a könyvtár **leghosszabb** könyve? A címe, a szerzője és az oldalszáma jelenjen meg!
```racs
T konyv
cim
szerzo
oldal @desc
TOP 1
```
~ Oldalszám szerint rendezz, a legnagyobb legyen elöl.
%% racs konyvtar
Melyik a **három legrégebbi** könyv? Csak a címük és a szerzőjük jelenjen meg!
```racs
T konyv
cim
szerzo
ev @asc,hid
TOP 3
```
~ A legrégebbinek a legkisebb az évszáma.
~ Az évszám a rendezéshez kell, de nem látszhat.
%% racs menhely
Melyik a **legnehezebb macska**? A neve és a tömege jelenjen meg!
```racs
T allat
nev
tomeg @desc
faj @hid | macska
TOP 1
```
~ Előbb a feltétel szűkít, utána jön a rendezés és a csúcsérték.
%% racs webshop
A webshop **öt legdrágább, raktáron lévő** terméke: név, ár, készlet.
```racs
T termek
nev
ar @desc
keszlet | >0
TOP 5
```
~ Raktáron van, amiből 0-nál több a készlet.
%% racs mozi fo
A **legkorábban kezdődő esti** vetítést keressük: melyik nap és hány órakor kezdődik a mozi első olyan vetítése, amely **19 órakor vagy később** indul, és **legalább 100 néző** látta? A dátum, a kezdés és a nézők száma jelenjen meg!
```racs
T vetites
datum @asc
kezdes @asc | >=#19:00#
nezo | >=100
TOP 1
```
~ Két feltétel, két rendezési kulcs és a csúcsérték kell.
~ Az „első” időben a legkorábbi: dátum, azon belül kezdés szerint növekvő.
