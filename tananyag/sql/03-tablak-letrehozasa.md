# Táblák létrehozása és módosítása
## CREATE TABLE
A tábla neve után zárójelben soroljuk fel a mezőket: **név, típus, megkötések**. Vessző a mezők **között** van, az utolsó után nincs.
```sql -
CREATE DATABASE iskola CHARACTER SET utf8 COLLATE utf8_hungarian_ci;
USE iskola;
CREATE TABLE diak (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nev VARCHAR(50) NOT NULL,
  szuletett DATE,
  kollegista BOOLEAN DEFAULT FALSE
);
DESCRIBE diak;
```
A `DESCRIBE` (röviden `DESC`) megmutatja a kész szerkezetet.
## A gyakori típusok
| Típus | Mire való? | Példa
| `INT` | egész szám | `42`
| `DECIMAL(6,2)` | pontos tizedes tört, 6 jegyből 2 tizedes | `1234.50`
| `DOUBLE` | lebegőpontos szám | `3.14159`
| `VARCHAR(n)` | legfeljebb n karakteres szöveg | `'Kovács Anna'`
| `CHAR(n)` | rögzített hosszú szöveg | `'HU'`
| `DATE` | dátum | `'2026-05-14'`
| `TIME` | időpont vagy időtartam | `'18:30:00'`
| `DATETIME` | dátum és idő | `'2026-05-14 18:30:00'`
| `BOOLEAN` | logikai; valójában `TINYINT(1)`: 1 vagy 0 | `TRUE`
## Megkötések
| Megkötés | Jelentése
| `PRIMARY KEY` | elsődleges kulcs: egyedi és nem üres
| `AUTO_INCREMENT` | az értéket a kiszolgáló adja, egyesével növelve
| `NOT NULL` | kötelező kitölteni
| `UNIQUE` | nem ismétlődhet
| `DEFAULT érték` | ezt kapja, ha nem adsz meg mást
Összetett kulcsot a mezők után, külön sorban adunk meg: `PRIMARY KEY (rendelesid, termekid)`.
## Idegen kulcs
```sql -
CREATE DATABASE mozi2; USE mozi2;
CREATE TABLE film (
  id INT PRIMARY KEY,
  cim VARCHAR(80) NOT NULL
);
CREATE TABLE vetites (
  id INT PRIMARY KEY,
  filmid INT,
  datum DATE,
  FOREIGN KEY (filmid) REFERENCES film(id)
);
SHOW TABLES;
```
@kulcs Előbb azt a táblát hozd létre, **amelyre** hivatkozol. Törölni fordított sorrendben lehet.
A két összekötött mezőnek azonos típusúnak kell lennie.
@hiba !konyvtar DROP TABLE diak; || Más táblák idegen kulcsa hivatkozik erre a táblára, ezért nem törölhető. || Előbb a hivatkozó táblát töröld (`kolcsonzes`), utána ezt.
## Módosítás és törlés
| Cél | Utasítás
| új mező | `ALTER TABLE diak ADD email VARCHAR(80);`
| típus módosítása | `ALTER TABLE diak MODIFY nev VARCHAR(100);`
| átnevezés | `ALTER TABLE diak CHANGE nev teljesnev VARCHAR(100);`
| mező törlése | `ALTER TABLE diak DROP COLUMN email;`
| idegen kulcs utólag | `ALTER TABLE vetites ADD FOREIGN KEY (filmid) REFERENCES film(id);`
| a tábla törlése | `DROP TABLE vetites;`
| a tartalom törlése | `TRUNCATE TABLE vetites;`
A `CHANGE` után a **régi**, majd az **új** név áll, és a típust is meg kell ismételni.
## Összefoglalás
- Mező = név + típus + megkötések.
- Az idegen kulcs: `FOREIGN KEY (mező) REFERENCES tábla(mező)`.
- Szerkezetmódosítás: `ALTER TABLE … ADD | MODIFY | CHANGE | DROP`.
- A `DROP TABLE` az egész táblát, a `DELETE` csak rekordokat töröl.

%% teszt
Milyen típust válassz egy termék árának, ha fillérre pontos összeget tárolsz?
- `VARCHAR(10)`
+ `DECIMAL(8,2)`
- `DATE`
- `BOOLEAN`
= A `DECIMAL` pontosan tárolja a tizedesjegyeket.
%% teszt
Melyik érték fér bele egy `DECIMAL(4,1)` mezőbe?
+ `123.4`
- `12.34` kerekítés nélkül
- `12345`
- `1234.5`
= Összesen 4 jegy, ebből 1 tizedes, tehát legfeljebb 999,9.
%% beiros
Melyik kulcsszó gondoskodik az automatikusan növekvő azonosítóról?
+ AUTO_INCREMENT
~ Két szó, aláhúzással összekötve.
= Accessben ennek a Számláló típus felel meg.
%% sorrend
Állítsd össze a tábla létrehozását!
> CREATE TABLE terem (
>   id INT PRIMARY KEY,
>   nev VARCHAR(20) NOT NULL,
>   ferohely INT
> );
%% teszt
A `jegy` tábla idegen kulcsa a `diak` táblára mutat. Milyen sorrendben hozod létre őket?
+ előbb a `diak`, aztán a `jegy`
- előbb a `jegy`, aztán a `diak`
- mindegy
= A hivatkozott táblának már léteznie kell.
%% teszt
Mi a különbség a `DROP TABLE t;` és a `DELETE FROM t;` között?
- Nincs különbség.
+ Az első a táblát szerkezetével együtt törli, a második csak a rekordokat.
- Az első csak a rekordokat törli.
- A második visszakérdez.
= `DELETE` után a tábla üresen, de megmarad.
%% sql -
Hozd létre a `sport` adatbázist (UTF-8, magyar egybevetés), benne az `edzo` táblát: `id` egész szám, automatikusan növekvő elsődleges kulcs; `nev` legfeljebb 50 karakteres, **kötelező** szöveg; `oradij` egész szám!
```sql
CREATE DATABASE sport CHARACTER SET utf8 COLLATE utf8_hungarian_ci;
USE sport;
CREATE TABLE edzo (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nev VARCHAR(50) NOT NULL,
  oradij INT
);
```
~ A tábla létrehozása előtt válaszd ki az adatbázist a `USE` utasítással!
%% sql konyvtar
Bővítsd a `diak` táblát egy legfeljebb **80 karakteres** `email` nevű szöveges mezővel!
```sql
ALTER TABLE diak ADD email VARCHAR(80);
```
~ Meglévő tábla szerkezetét módosítod, nem újat hozol létre.
%% sql mozi
Vegyél fel egy új `foglalas` táblát a mozi adatbázisába: `id` egész, automatikusan növekvő elsődleges kulcs; `vetitesid` egész, **idegen kulcs** a `vetites` táblára; `nev` legfeljebb 50 karakter, kötelező; `helyek` egész szám, alapértéke **1**!
```sql
CREATE TABLE foglalas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vetitesid INT,
  nev VARCHAR(50) NOT NULL,
  helyek INT DEFAULT 1,
  FOREIGN KEY (vetitesid) REFERENCES vetites(id)
);
```
~ Alapérték: `DEFAULT`.
~ `FOREIGN KEY (vetitesid) REFERENCES vetites(id)`
%% sql - hiba
Ez az utasítás hibás. Javítsd ki úgy, hogy létrejöjjön a tábla a már kiválasztott `teszt` adatbázisban!
```pre
CREATE DATABASE teszt; USE teszt;
```
```start
CREATE TABLE auto (
  rendszam VARCHAR(8) PRIMARY KEY,
  marka VARCHAR(30)
  gyartva INT,
);
```
```sql
CREATE TABLE auto (
  rendszam VARCHAR(8) PRIMARY KEY,
  marka VARCHAR(30),
  gyartva INT
);
```
hely: Két vessző van rossz helyen.
~ A vesszők a mezők között állnak.
%% sql - fo
Készítsd el egy szakkör-nyilvántartás adatbázisát `szakkorok` néven, **UTF-8** karakterkészlettel és **magyar** egybevetéssel! Táblák: `diak` (`id` egész, elsődleges kulcs; `nev` 50 karakter, kötelező), `szakkor` (`id` egész, elsődleges kulcs; `nev` 40 karakter, kötelező), `jelentkezes` (`diakid`, `szakkorid` egészek, `datum` dátum). A `jelentkezes` kulcsa a két azonosító **együtt**, és mindkettő **idegen kulcs** is.
```sql
CREATE DATABASE szakkorok CHARACTER SET utf8 COLLATE utf8_hungarian_ci;
USE szakkorok;
CREATE TABLE diak (
  id INT PRIMARY KEY,
  nev VARCHAR(50) NOT NULL
);
CREATE TABLE szakkor (
  id INT PRIMARY KEY,
  nev VARCHAR(40) NOT NULL
);
CREATE TABLE jelentkezes (
  diakid INT,
  szakkorid INT,
  datum DATE,
  PRIMARY KEY (diakid, szakkorid),
  FOREIGN KEY (diakid) REFERENCES diak(id),
  FOREIGN KEY (szakkorid) REFERENCES szakkor(id)
);
```
~ A kapcsolótáblát utoljára hozd létre.
~ Összetett kulcs: `PRIMARY KEY (diakid, szakkorid)` külön sorban.
