# Az adatbázis-kezelés fogalmai
## A relációs modell
Az Access blokkban megismert fogalmak itt is érvényesek: **tábla**, **rekord**, **mező**, **elsődleges** és **idegen kulcs**. Az összekapcsolt táblákra épülő szemléletet **relációs modellnek** hívják. (A *reláció* itt a tábla szakkifejezése.)
Az emelt szinten nemcsak használod az adatbázist, hanem **meg is tervezed és létrehozod**, mindent **SQL-utasításokkal**.
| Fogalom | Példa a webshopból
| elsődleges kulcs | `termek.id`
| idegen kulcs | `rendeles.vevoid`
| összetett kulcs | `tetel`: `rendelesid` és `termekid` együtt
abra: db:webshop
## Kapcsolattípusok
- **1:N** (egy a többhöz): egy vevőnek több rendelése lehet. Az idegen kulcs a „több” oldalra kerül.
- **N:M** (több a többhöz): egy rendelésben több termék van, egy terméket több rendelésben is megvesznek. Ehhez **kapcsolótábla** kell: a `tetel`.
- **1:1**: ritka, például egy diák és az ő egyetlen szekrénye.
@kulcs Több a többhöz kapcsolatot két táblával nem lehet jól megoldani. A kapcsolótábla két 1:N kapcsolatra bontja.
A kapcsolótáblában saját adat is lehet, ami a **párosra** jellemző: a `db` nem a termék, nem is a rendelés tulajdonsága, hanem annak, hogy *ebben* a rendelésben *ebből* a termékből mennyi van.
## Összetett kulcs
A `tetel` táblában a `rendelesid` ismétlődik, a `termekid` is. A **kettő együtt** viszont egyedi: ugyanabban a rendelésben egy termék csak egyszer szerepel. Az ilyen, több mezőből álló kulcs az **összetett kulcs**.
abra: adatlap:webshop.tetel
## Mit rontanánk el egyetlen táblával?
A felesleges ismétlődés a **redundancia**. Három hibalehetőséget hoz:
- **módosítási:** a vevő új címét minden sorban át kell írni;
- **törlési:** az utolsó rendelés törlésével a vevő adatai is elvesznek;
- **beszúrási:** új terméket nem lehet felvenni, amíg valaki nem rendelt belőle.
Tervezéskor három kérdést tegyél fel minden mezőnél:
1. Egyetlen értéket tárol? (Nem vesszővel felsorolt listát!)
2. A tábla **teljes** kulcsától függ?
3. **Csak** a kulcstól függ, nem egy másik mezőtől? (Az irányítószámból például következik a város.)
## Az SQL nyelv
Az **SQL** szabványos lekérdezőnyelv. Azt írod le, **mit** szeretnél megkapni, nem azt, hogy a gép **hogyan** keresse meg.
| Mire való? | Utasítások
| szerkezet | `CREATE`, `ALTER`, `DROP`
| adatmódosítás | `INSERT`, `UPDATE`, `DELETE`
| lekérdezés | `SELECT`
## Összefoglalás
- 1:N: idegen kulcs a „több” oldalon. N:M: kapcsolótábla.
- Az összetett kulcs mezői együtt egyediek.
- A redundancia ellentmondó adatokhoz vezet.
- Az SQL utasításokkal szerkezetet hozunk létre, adatot módosítunk és lekérdezünk.

%% teszt
Egy diák több szakkörre jár, egy szakkörre több diák. Hogyan tárolod?
- A diák táblában egy szöveges mezőben felsorolom a szakköröket.
- A szakkör táblába beírom a diák azonosítóját.
+ Külön táblában tárolom a diák és a szakkör azonosítójának párjait.
- Minden szakkörhöz új oszlopot veszek fel a diák táblába.
= N:M kapcsolat, tehát kapcsolótábla kell.
%% teszt
Hol a helye az idegen kulcsnak az 1:N kapcsolatban?
- az „egy” oldali táblában
+ a „több” oldali táblában
- egy harmadik táblában
- mindkét táblában
= A rendelés tudja, melyik vevőé. A vevő rekordjába nem férne be tetszőleges számú rendelés.
%% beiros
Hogyan nevezzük a felesleges adatismétlődést idegen szóval?
+ redundancia
~ R betűvel kezdődik.
= A redundancia a tervezés fő ellensége.
%% teszt
A `tetel` tábla elsődleges kulcsa a `rendelesid` és a `termekid` együtt. Melyik állítás igaz?
+ Ugyanaz a termék két különböző rendelésben is szerepelhet.
- Egy rendelésben csak egyetlen termék lehet.
- Egy termék csak egyszer szerepelhet a táblában.
- A `db` mezőnek is egyedinek kell lennie.
= Csak a páros nem ismétlődhet, külön-külön bármelyik igen.
%% teszt
Egy `konyv(id, cim, kiadoid, kiado_varosa)` táblában mi a hiba?
- Nincs elsődleges kulcs.
+ A `kiado_varosa` a kiadótól függ, nem a könyvtől, ezért a kiadó táblájába való.
- A `cim` nem lehet szöveg.
- Az idegen kulcs nem lehet szám.
= Egy kiadó minden könyvénél megismétlődne a város.
%% teszt
Melyik utasítás tartozik a szerkezetet leíró utasítások közé?
- `INSERT`
- `SELECT`
+ `ALTER`
- `UPDATE`
= Az `ALTER TABLE` a tábla szerkezetét módosítja, a többi az adatokkal dolgozik.
%% kapcsolat tabor
Ismerd fel a **több a többhöz** kapcsolatot! Kösd össze a táborok adatbázisának tábláit, **hivatkozási integritással**!
~ A kapcsolótábla neve utal arra, mit rögzít: ki hova jelentkezett.
~ Két 1:N kapcsolat lesz belőle.
%% tabla
Tervezd meg egy **szakkor** tábla mezőit! Válaszd ki a típusokat és az elsődleges kulcsot!
mezo: id | Számláló/ Szám | kulcs | 
mezo: nev | Rövid szöveg | - | 
mezo: terem | Rövid szöveg | - | A terem jele betűt is tartalmazhat, például „12/b”.
mezo: letszamkorlat | Szám | - | 
mezo: indul | Dátum/idő | - | 
mezo: ingyenes | Igen/Nem | - | MariaDB-ben ez BOOLEAN lesz.
~ Melyik mezővel számolnál? Mi az, ami csak kétféle lehet?
