# Adatok importálása
## Honnan jönnek az adatok?
Az érettségin a táblák adatait szövegfájlban kapod, például `diak.txt` néven. Ez egyszerű szöveg: minden sor egy rekord, a mezőket egy **határolójel** választja el.
```txt
id	nev	osztaly	szuletett
1	Kovács Anna	10.A	2010. 03. 14.
2	Szűcs Bence	10.B	2009. 11. 02.
```
A mezők között itt láthatatlan **tabulátor** van. Más fájlokban pontosvesszővel vagy vesszővel találkozhatsz.
@kulcs A középszintű érettségin a forrásfájl mindig **tabulátorokkal tagolt, UTF-8 kódolású szövegfájl**. Ezt a két beállítást jegyezd meg!
@kulcs Importálás előtt nyisd meg a fájlt Jegyzettömbben, és nézd meg: mi a határoló, mi van az első sorban, jók-e az ékezetek?
## A varázsló lépései
**Külső adatok → Új adatforrás → Fájlból → Szövegfájl**, majd tallózd ki a fájlt, és válaszd a **Forrásadatok importálása új táblába** lehetőséget. A **Szövegimportáló varázsló** ezeket kérdezi:
1. **Határolt** (tagolt) vagy **rögzített szélességű** a fájl? Az érettségin határolt. Itt, a **Speciális…** gombnál állítod be a **Kódlapot** is: ha az előnézetben hibásak az ékezetek, **Unicode (UTF-8)** kell.
2. Mi a **mezőhatároló**? Az érettségin **Tabulátor**. Itt kell bejelölni azt is, hogy **Az első sor tartalmazza a mezőneveket**.
3. Az egyes mezők **adattípusa**. Egyesével rákattintasz az oszlopokra, és fölöttük választasz.
4. Az **elsődleges kulcs**: saját kulcsot választasz, az Access ad hozzá egyet, vagy egyelőre nem lesz kulcs.
5. A tábla **neve**. Az érettségin ez a fájl neve, kiterjesztés nélkül.
@kulcs A Speciális… gomb a varázsló minden lépésénél ott van, ezért a kódlapot később is beállíthatod.
## Melyik típust válaszd?
Az érettségi feladat minden mező után zárójelben megadja, milyen adat van benne. Így fordítsd le az Access nyelvére:
| A feladatlapon | A varázslóban | Tervező nézetben
| szöveg | Rövid szöveg | Rövid szöveg
| szám | Hosszú egész | Szám, Mezőméret: Hosszú egész
| valós szám | Dupla | Szám, Mezőméret: Dupla
| dátum, idő | Dátum/Idő | Dátum/Idő
| logikai | Igen/Nem | Igen/Nem
| „ez a kulcs” | saját elsődleges kulcs | Elsődleges kulcs gomb
Előfordul, hogy a feladat **új azonosítót** kér egy táblához: ilyenkor az Accesstől kérj kulcsot, majd Tervező nézetben nevezd át az új mezőt a kért névre.
## A kódolás
A számítógép a betűket is számként tárolja. Hogy melyik szám melyik betű, azt a kódolás mondja meg. Ha rossz kódlappal olvasod a fájlt, a **Szűcs** névből **SzĹ±cs** lesz.
@hiba SzĹ±cs, KovĂˇcs || Az UTF-8 kódolású fájlt a varázsló régi, közép-európai kódlappal olvassa. || Speciális… → Kódlap: Unicode (UTF-8). Nem kell kézzel javítani egyetlen nevet sem!
@hiba Importálási hibák tábla keletkezett || Néhány érték nem fért bele a beállított típusba, például szöveg került egy Hosszú egész mezőbe. || Nézd meg, melyik mező hibás. Töröld a táblát, és importáld újra a helyes típussal.
## Dátumok a fájlban
Az Access a dátumot a **gép területi beállítása** szerint olvassa és mutatja. Magyar gépen az alapértelmezett alak: `2027. 01. 01.`, az első két pont után egy-egy **szóközzel**.
@hiba Üres a dátum mező az importálás után || A fájlban más alakú a dátum, mint amit a gép vár, például `2027-01-01` vagy `01/01/2027`. || A varázsló **Speciális…** ablakában megadható a dátum részeinek sorrendje és az elválasztójel. Utána importáld újra a fájlt!
## A kapcsolatok létrehozása
Az importálás csak a **táblákat** hozza létre, a **kapcsolatokat nem**. Ha minden tábla a helyén van, ezeket neked kell beállítanod:
1. Zárd be a megnyitott táblákat.
2. **Adatbáziseszközök → Kapcsolatok**, majd a **Táblák hozzáadása** ablakból vedd fel az összes táblát.
3. Húzd az elsődleges kulcsot a másik tábla idegen kulcsára, például a `diak.id` mezőt a `kolcsonzes.diakid` mezőre.
4. Jelöld be a **Hivatkozási integritás megőrzése** négyzetet, majd **Létrehozás**.
5. Mentsd el az elrendezést: <kbd>Ctrl</kbd>+<kbd>S</kbd>.
abra: db:konyvtar
@kulcs Kapcsolatot elég **egyszer** létrehozni: ezután az Access minden új lekérdezésben magától összeköti a táblákat.
@hiba A lekérdezésben az id az id-vel van összekötve || Nincs beállított kapcsolat, ezért az Access az **azonos nevű** mezőket köti össze. Így viszont össze nem tartozó rekordok kerülnek egymás mellé. || Hozd létre a jó kapcsolatokat, a rossz illesztést pedig töröld a lekérdezésből.
@hiba A kapcsolatnak azonos adattípusú mezőket kell tartalmaznia || Az egyik mezőt Rövid szövegként, a másikat számként importáltad. || Javítsd ki a típust Tervező nézetben, és próbáld újra.
## Mit ellenőrizz utána?
- Minden rekord megérkezett? Az Adatlap nézet alján látod a számukat.
- Nem lett-e az első rekordból mezőnév, vagy a mezőnevekből rekord?
- Tervező nézetben jók-e a típusok, a helyén van-e a kulcs?
- A Kapcsolatok ablakban minden tábla kapcsolódik legalább egy másikhoz?
@kulcs A rossz importot nem javítgatni kell, hanem törölni és megismételni. Így gyorsabb.
## Összefoglalás
- Mezőhatároló, fejléc, kódlap, típusok, kulcs: ezt az öt dolgot állítod be.
- Hibás ékezet esetén a kódlapot kell módosítani.
- Az importálás után a táblák közötti kapcsolatokat is létre kell hozni.
- Import után mindig ellenőrizd a rekordok számát és a típusokat.

%% teszt
Importálás után a nevek így néznek ki: `TĂłth ĂgnesĂ©`. Mi a teendő?
+ Újra importálom, a kódlapot Unicode (UTF-8) értékre állítva.
- Kézzel kijavítom a hibás betűket.
- A mező típusát Számra állítom.
- Más határolójelet választok.
= A fájl jó, csak rossz kódlappal olvastuk. A kézi javítás lassú, és biztosan marad benne hiba.
%% teszt
A tábla első rekordja ez lett: `id`, `nev`, `osztaly`. Mit felejtettünk el?
- az elsődleges kulcsot beállítani
+ jelezni, hogy az első sor a mezőneveket tartalmazza
- a határolójelet kiválasztani
- a táblát elmenteni
= Emiatt ráadásul minden mező szöveg típusú lett, hiszen az első rekordban szöveg áll.
%% beiros
Milyen láthatatlan karakter választja el a mezőket a „tabulátorral tagolt” fájlban?
+ tabulátor | tab | a tabulátor
~ A billentyűzet bal oldalán is van ilyen gomb.
= A tabulátor egyetlen karakter, akkor is, ha szélesebb helyet foglal, mint egy szóköz.
%% teszt
Egy mezőben ilyen értékek vannak: `06301234567`, `06209876543`. Milyen típussal importálod?
+ Rövid szöveg
- Szám
- Dátum/Idő
- Igen/Nem
= Szám esetén a kezdő nulla elveszne, és a telefonszámmal amúgy sem számolunk.
%% teszt
A `meres.txt` fájl sorai: `2026. 03. 01.;Kalocsa;12,5`. Mi a határolójel?
- vessző
+ pontosvessző
- pont
- szóköz
= A vessző itt tizedesjel: 12,5 fok. Ezért is használnak nálunk inkább pontosvesszőt vagy tabulátort.
%% import
Importáld a `tanulo.txt` fájlt! Állíts be mindent, amíg az előnézet jó nem lesz.
```fajl tanulo.txt
id\tnev\tosztaly\tszuletett\tkollegista
1\tKovács Anna\t10.A\t2010. 03. 14.\tIgaz
2\tSzűcs Bence\t10.B\t2009. 11. 02.\tHamis
3\tTóth Ágnes\t10.A\t2010. 06. 21.\tHamis
4\tFülöp Zoé\t11.C\t2008. 12. 30.\tIgaz
5\tŐri Márk\t11.C\t2009. 01. 17.\tHamis
```
imp: sep=tab; hdr=1; enc=utf8; types=sza,szo,szo,dat,ign; key=0
~ Az előnézetben kövesd, mi változik: először a határolót találd meg.
~ Ha az ékezetek hibásak, a kódlapot kell átállítani.
%% import
Ebben a fájlban nincs fejléc, és egyik mező sem egyedi. Importáld így is hibátlanul!
```fajl meres.txt
2026. 03. 01.;Kalocsa;12
2026. 03. 01.;Fülöpjakab;11
2026. 03. 02.;Kalocsa;14
2026. 03. 02.;Őrbottyán;9
2026. 03. 03.;Kalocsa;12
```
imp: sep=pv; hdr=0; enc=cp1250; types=dat,szo,sza; key=auto
~ Nézd meg az első sort: mezőneveket látsz, vagy már adatokat?
~ Van olyan mező, amelynek minden értéke különbözik? Ha nincs, kérj az Accesstől új azonosítót.
%% teszt
Importáltad a `film.txt`, a `terem.txt` és a `vetites.txt` fájlt, a típusok és a kulcsok is jók. Mi van még hátra, mielőtt lekérdezést készítenél?
- Semmi, az Access a kapcsolatokat is beolvasta.
+ A Kapcsolatok ablakban össze kell kötni a táblákat.
- A három táblát egyetlen táblába kell másolni.
- Minden táblát újra el kell nevezni.
= A szövegfájlban csak adatok vannak, a kapcsolatokat neked kell megadnod.
%% kapcsolat mozi
A mozi három szövegfájlját már importáltad. Hozd létre a táblák közötti kapcsolatokat, **hivatkozási integritással**!
~ A `vetites` tábla két mezője is egy másik tábla azonosítóját tárolja.
~ A két pár: `film.id` – `vetites.filmid` és `terem.id` – `vetites.teremid`.
%% teszt
A feladatlap szerint a `magassag` mező „valós szám, a tizedesjegyek száma 1”. Mit választasz a varázslóban?
- Hosszú egész
+ Dupla
- Rövid szöveg
- Dátum/Idő
= A Hosszú egész elhagyná a tizedesjegyeket, szöveggel pedig nem lehetne számolni.
%% import
Így néz ki egy érettségi fájl. Importáld a leírás alapján! `leltar`: a kép leltári jele (szöveg), ez a kulcs; `cim` (szöveg); `keszult`: az év (szám); `szeles`: a szélesség centiméterben (valós szám); `restauralt`: (logikai).
```fajl kep.txt
leltar\tcim\tkeszult\tszeles\trestauralt
K-07\tŐszi kert\t1908\t62,5\tIgaz
K-11\tVásár a Duna-parton\t1912\t110,0\tHamis
K-12\tFűzfák\t1912\t48,3\tHamis
M-02\tÖreg híd\t1921\t75,0\tIgaz
```
imp: sep=tab; hdr=1; enc=utf8; types=szo,szo,sza,val,ign; key=0
~ A tizedesvesszős értékekhez Dupla kell, az egészekhez Hosszú egész.
~ A kulcs itt szöveg: nem csak szám lehet azonosító.
