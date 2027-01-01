# Adatbázis a számítógépen: a XAMPP
## Kiszolgáló és ügyfél
A **MariaDB** kiszolgálóprogram (szerver): a háttérben fut, és utasításokra vár. Az utasításokat egy ügyfélprogramból küldöd neki. A **XAMPP** csomag mindent tartalmaz, ami ehhez kell:
| A csomag része | Szerepe
| **MariaDB** | az adatbázis-kiszolgáló; a vezérlőpulton a neve **MySQL**
| **Apache** | webkiszolgáló, ez jeleníti meg a phpMyAdmint
| **phpMyAdmin** | böngészőben futó kezelőfelület
A XAMPP-ban tehát **MariaDB** fut. A MySQL-ből fejlődött ki, ezért a kettő nyelve szinte azonos, és a kezelőfelületeken a régi név maradt meg.
@kulcs Ne zavarjon meg: a vezérlőpult **MySQL** modulja és a phpMyAdmin „MySQL” kezdetű üzenetei is a MariaDB-t jelentik. Az itt tanult utasítások a XAMPP MariaDB-jében futnak.
## Indítás
1. Nyisd meg a **XAMPP Control Panel** programot.
2. Indítsd el az **Apache** és a **MySQL** modult a **Start** gombbal. Zöld háttér: működik.
3. A MySQL sorában kattints az **Admin** gombra, vagy a böngészőbe írd be: `localhost/phpmyadmin`.
@hiba A böngésző nem tud csatlakozni (localhost) || Nem fut az Apache. || Indítsd el a XAMPP vezérlőpultján. Ha nem indul el, egy másik program foglalhatja a 80-as portot.
@hiba #2002 – Nem lehet csatlakozni || A phpMyAdmin megnyílt, de nem fut a MySQL modul. || Indítsd el a MySQL modult, és frissítsd az oldalt.
## Adatbázis létrehozása
```sql -
CREATE DATABASE iskola
  CHARACTER SET utf8
  COLLATE utf8_hungarian_ci;
```
- A **karakterkészlet** (`CHARACTER SET`) mondja meg, milyen betűk tárolhatók. Az UTF-8 minden magyar betűt tud.
- Az **egybevetés** (`COLLATE`) az összehasonlítás és a rendezés szabálya. A `utf8_hungarian_ci` a magyar ábécét követi, a `ci` jelentése: a kis- és nagybetű egyenlő (*case insensitive*).
@kulcs Mindig add meg a magyar egybevetést! Nélküle az ékezetes szavak rossz helyre kerülnek a rendezéskor.
## Az adatbázis kiválasztása és törlése
Egy kiszolgálón sok adatbázis lehet. A `USE` mondja meg, melyikkel dolgozol. A phpMyAdminban ugyanez: rákattintasz az adatbázis nevére.
```sql -
CREATE DATABASE proba;
SHOW DATABASES;
USE proba;
DROP DATABASE proba;
```
A `DROP DATABASE` kérdés nélkül, végleg töröl. Ha nem biztos, hogy létezik: `DROP DATABASE IF EXISTS proba;`
## Az utasítások írásmódja
- Minden utasítás végére **pontosvessző** kerül.
- A kulcsszavaknál mindegy a kis- vagy nagybetű. A nagybetű csak az olvashatóságot segíti.
- A sortörés és a behúzás szabadon használható.
- Megjegyzés: `-- egysoros` (a két kötőjel után szóköz kell) vagy `/* többsoros */`.
@hiba !- CREAT DATABASE iskola; || Az `SQL syntax` hiba elgépelést vagy hiányzó jelet jelent. A `near` utáni szöveg eleje mutatja, hol akadt el a kiszolgáló. || Nézd meg a jelzett helyet **és az előtte lévő szót**: `CREATE`.
## Összefoglalás
- XAMPP: Apache + MariaDB (MySQL) + phpMyAdmin.
- `CREATE DATABASE … CHARACTER SET utf8 COLLATE utf8_hungarian_ci;`
- `USE` kiválasztja, `DROP DATABASE` törli az adatbázist.
- A hibaüzenetben a `near` utáni rész vezet a hibához.

%% teszt
Melyik két modult kell elindítani a XAMPP vezérlőpultján, hogy a phpMyAdmin használható legyen?
+ Apache és MySQL
- Apache és FileZilla
- MySQL és Mercury
- elég a MySQL
= Az Apache a felületet, a MySQL modul (MariaDB) az adatbázist szolgálja ki.
%% teszt
Mit jelent a `utf8_hungarian_ci` végén a `ci`?
- csak nagybetűket tárol
+ az összehasonlításban a kis- és nagybetű egyenlő
- a sorrend csökkenő
- az adatbázis titkosított
= *Case insensitive*: érzéketlen a betűméretre.
%% beiros
Melyik utasítással választod ki a `konyvtar` adatbázist? Írd le a teljes utasítást!
+ USE konyvtar; | USE konyvtar
~ Angolul: használd.
= `USE konyvtar;`
%% teszt
Hibaüzenet: `… syntax to use near 'FORM diak' at line 1`. Mi a hiba?
- Nincs `diak` tábla.
+ A `FROM` szó van elgépelve.
- Hiányzik a pontosvessző.
- Nem fut a kiszolgáló.
= A `near` utáni első szó a gyanús: `FORM` helyett `FROM`.
%% sorrend
Tedd sorrendbe a lépéseket!
> A XAMPP Control Panel megnyitása
> Az Apache és a MySQL modul elindítása
> A phpMyAdmin megnyitása a böngészőben
> Az adatbázis létrehozása magyar egybevetéssel
> Táblák létrehozása az új adatbázisban
%% teszt
Mit csinál a `DROP DATABASE IF EXISTS bolt;` utasítás, ha nincs `bolt` adatbázis?
- hibával leáll
+ nem töröl semmit, legfeljebb figyelmeztet
- létrehozza
- törli az összes többit
= Az `IF EXISTS` miatt nem hiba, ha nincs mit törölni.
%% sql -
Hozd létre a `bolt` nevű adatbázist **UTF-8** karakterkészlettel és **magyar** egybevetéssel!
```sql
CREATE DATABASE bolt
  CHARACTER SET utf8
  COLLATE utf8_hungarian_ci;
```
~ Három rész: név, karakterkészlet, egybevetés.
~ Az egybevetés neve: `utf8_hungarian_ci`.
%% sql - hiba
Javítsd ki a hibás utasításokat! A cél egy magyar egybevetésű `kerdoiv` adatbázis.
```start
CREATE DATABASE kerdoiv
  CHARACTER SET utf8,
  COLLATE utf8_hungary_ci
```
```sql
CREATE DATABASE kerdoiv
  CHARACTER SET utf8
  COLLATE utf8_hungarian_ci;
```
hely: Egy felesleges írásjel és egy rosszul írt név.
~ A `near` után mi áll az első helyen?
%% sql - fo
Tiszta lappal indulnánk: **ha létezik**, töröld a `rendezveny` adatbázist, majd hozd létre újra **UTF-8** karakterkészlettel és **magyar** egybevetéssel, végül **válaszd ki**!
```pre
CREATE DATABASE rendezveny;
```
```sql
DROP DATABASE IF EXISTS rendezveny;
CREATE DATABASE rendezveny
  CHARACTER SET utf8
  COLLATE utf8_hungarian_ci;
USE rendezveny;
```
kell: if\s+exists || A törlés ne okozzon hibát akkor sem, ha nincs ilyen adatbázis: `IF EXISTS`!
~ Három utasítás kell, mindegyik végén pontosvesszővel.
