# Szöveg mezőtípus és mintaillesztés
## Pontos egyezés
Szöveges mezőnél a feltétel az **egész** mezőértékkel egyezzen. Az Access a kis- és nagybetűt nem különbözteti meg, az ékezetet viszont igen: `Szabo Magda` nem azonos Szabó Magdával.
```racs konyvtar
T konyv
cim
szerzo | "Szabó Magda"
```
Az idézőjelet az Access magától is kiteszi.
## Relációs jelek szövegnél
A relációs jelek szövegre is működnek. Ilyenkor nem a nagyságot, hanem az **ábécérendet** hasonlítjuk össze:
| Feltétel | Jelentése
| `<>"Kalocsa"` | minden, ami nem Kalocsa
| `<"C"` | az ábécében a C előtt áll: A vagy B kezdetű
| `>="T"` | T-vel vagy későbbi betűvel kezdődik
| `>="K" And <"N"` | K, L vagy M kezdetű
A könyvek, amelyek szerzője a névsorban T-nél vagy utána áll:
```racs konyvtar
T konyv
szerzo @asc | >="T"
cim
```
@kulcs Szövegnél a `<` jelentése „előbb áll az ábécében”, a `>` jelentése „később áll”.
A `Between "A" And "C"` csapda: a Balázs benne van, de a Csaba már nincs, mert a „C” után áll. Kezdőbetűknél ezért jobb a `>="A" And <"D"`.
@hiba `>"9"` a 9. évfolyam fölötti osztályokra || Szövegnél karakterenként hasonlítunk: az „1” előbb van, mint a „9”, ezért a „10.A” kisebb, mint a „9.A”. || Számjegyekkel kezdődő szövegnél mintát használj, például `Not Like "9.*"`.
## Mintaillesztés: Like
Gyakran csak a szöveg egy részét ismerjük. Ekkor **mintát** adunk meg, amelyben a **helyettesítő karakterek** bármit jelenthetnek:
| Jel | Mit helyettesít? | Példa | Illeszkedik rá
| `*` | akárhány karaktert (nullát is) | `Kov*` | Kov, Kovács, Kovách
| `?` | pontosan egy karaktert | `9.?` | 9.A, 9.B
| `#` | pontosan egy számjegyet | `19##` | 1945, 1999
| `[…]` | a felsoroltak egyikét | `[ab]*` | alma, banán
A leggyakoribb minták:
| Feltétel | Jelentése
| `Like "Kov*"` | Kov kezdetű
| `Like "*né"` | né végű
| `Like "*kert*"` | valahol szerepel benne a kert
@kulcs A `*` helye dönt: elöl hagyja szabadon a szöveg elejét, hátul a végét.
Könyvek, amelyek címében szerepel az „arany”:
```racs konyvtar
T konyv
cim | Like "*arany*"
szerzo
```
Ha csak annyit írsz a cellába, hogy `*arany*`, az Access kiegészíti a `Like` szóval.
@hiba Üres eredmény: `="Kov*"` || Az egyenlőségjel után a csillag nem helyettesítő karakter, hanem egy valódi csillag. || Mintához mindig `Like` kell: `Like "Kov*"`.
## Több minta együtt
A `Like` ugyanúgy összeköthető `And`, `Or`, `Not` művelettel, mint bármelyik feltétel. A nem névelővel kezdődő című könyvek:
```racs konyvtar
T konyv
cim | Not Like "A *" And Not Like "Az *"
```
Figyelj a szóközre: `A*` minden a-val kezdődő cím (Abigél is), `A *` viszont csak az, ahol az A külön szó.
## Kicsit más SQL-ben
Nézd meg a fordítást: a MariaDB-ben a `*` helyett **`%`**, a `?` helyett **`_`** áll. A Like szó közös.
## Összefoglalás
- `=`: a teljes szöveg egyezik. `Like`: a minta illeszkedik.
- `<`, `>`: ábécérend szerinti összehasonlítás. `<>`: minden más.
- `*` akárhány, `?` pontosan egy karakter.
- `szó*` kezdete, `*szó` vége, `*szó*` bárhol.
- Tagadás: `Not Like`.

%% teszt
Melyik minta találja meg az összes **Kiss** vezetéknevűt, de a Kissnét nem?
+ `Like "Kiss *"`
- `Like "Kiss*"`
- `Like "*Kiss"`
- `="Kiss"`
= A szóköz lezárja a vezetéknevet. A `Kiss*` a Kissné nevet is megtalálná.
%% beiros
Írj mintát: **„vár” végű** szavak!
+ *vár | Like "*vár" | "*vár"
~ Mi a szabad: az eleje vagy a vége?
= `Like "*vár"`: az eleje bármi lehet.
%% teszt
Melyik szó illeszkedik erre: `Like "k?r"`?
- kár**os**
+ kar
- kr
- akár
= A `?` pontosan egy karakter, tehát három betűs, k kezdetű, r végű szót keresünk.
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.suti
```racs mini
T suti
nev | Like "*kocka*" Or Like "K*"
ar
```
%% teszt
Milyen MariaDB-feltétel felel meg ennek: `Like "Sz*"`?
- `LIKE 'Sz*'`
+ `LIKE 'Sz%'`
- `LIKE 'Sz_'`
- `= 'Sz%'`
= A MariaDB-ben a `%` jelent akárhány karaktert.
%% teszt
Mit ad az `="S*"` feltétel?
- az S betűs neveket
+ csak azt, ahol a mező értéke szó szerint S és egy csillag
- minden rekordot
- hibaüzenetet
= Egyenlőségnél nincs mintaillesztés.
%% racs konyvtar
Kik a **Szabó** vezetéknevű diákok? A nevük, osztályuk és településük kell.
```racs
T diak
nev | Like "Szabó *"
osztaly
telepules
```
~ A vezetéknév a név elején áll.
~ A minta vége legyen szabad.
%% racs konyvtar
Mely könyvek címében szerepel **bárhol az „ember” vagy a „robot”** szó? A címük elég.
```racs
T konyv
cim | Like "*ember*" Or Like "*robot*"
```
~ Mindkét oldalon szabad a minta.
%% racs konyvtar
Add meg a **10. évfolyamos** diákok nevét és osztályát, osztály, azon belül név szerint rendezve!
```racs
T diak
osztaly @asc | Like "10.*"
nev @asc
```
~ Milyen osztályok vannak? Mi közös a 10.A és a 10.B nevében?
~ Osztály, majd név szerint rendezünk, ezért az osztály kerül előre.
%% racs webshop hiba
A cél: minden **toll** a termékek közül (a név és az ár). A lekérdezés semmit sem talál. Javítsd ki!
```start
T termek
nev | ="*toll*"
ar
```
```racs
T termek
nev | Like "*toll*"
ar
```
hely: A feltétel relációs jele a rossz.
~ Mikor helyettesít a csillag bármit?
%% racs menhely fo
A menhely névtáblákat készít. Azokat az állatokat keresik, akiknek a neve **B-vel vagy M-mel kezdődik**, de **nem i-re végződik**. Jelenjen meg a név és a faj, név szerint rendezve!
```racs
T allat
nev @asc | (Like "B*" Or Like "M*") And Not Like "*i"
faj
```
~ A két kezdőbetű között VAGY, a végződésre ÉS NEM kapcsolat van.
~ Zárójellel, vagy két külön sorban oldható meg. Két sornál a tagadást mindkettőbe írd be!

%% teszt
Melyik név felel meg a `<"C"` feltételnek?
+ Balázs Emma
- Czakó Péter
- Dobos Anna
- Zsoldos Bence
= Az ábécében C előtt csak az A és a B kezdetűek állnak.
%% racs webshop
Listázd ki azokat a termékeket, amelyek neve **K és R közötti betűvel** kezdődik (mindkét betű beletartozik)! A név és az ár jelenjen meg, név szerint!
```racs
T termek
nev @asc | >="K" And <"S"
ar
```
~ Két relációs jelet kell `And` művelettel összekapcsolni.
~ Az R kezdetűek még kellenek: melyik betű elé kell esnie a névnek?
