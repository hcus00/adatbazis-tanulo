# Adatok importálása
## Milyen fájlból?
- **.txt vagy .csv fájl:** tagolt szöveg. A táblát neked kell létrehozni, majd beolvasni az adatokat.
- **.sql fájl:** kész utasítások (`CREATE TABLE`, `INSERT INTO`), csak futtatni kell.
@kulcs Az emelt szintű érettségin eddig (2022–2026) mindig **kész .sql fájlt** kellett futtatni. A követelmények szerint viszont **tabulátorokkal tagolt, UTF-8 kódolású szövegfájlt** is kaphatsz, középszinten pedig mindig ilyet adnak. Tudd mindkettőt!
@kulcs Nyisd meg a fájlt szövegszerkesztőben, mielőtt importálod: milyen a kódolása, a határolójele, van-e fejléce?
## .sql fájl importálása
1. Hozd létre az adatbázist magyar egybevetéssel, és kattints rá a bal oldalon. (Van olyan .sql fájl, amelyik ezt is elvégzi: nézz bele!)
2. **Importálás** fül → **Tallózás** → a fájl kiválasztása.
3. A fájl karakterkészlete: **utf-8**.
4. **Indítás** (Go).
Kisebb fájl tartalmát az **SQL** fülre is bemásolhatod.
@hiba #1046 – No database selected || Nem választottad ki, melyik adatbázisba kerüljenek a táblák. || Kattints az adatbázis nevére, vagy írd a fájl elejére: `USE adatbazisnev;`
## Tagolt szöveg beolvasása
A tábla létrehozása után kattints a **táblára**, majd **Importálás**, formátum: **CSV**. Állítsd be:
| Beállítás | Jellemző érték
| mezőelválasztó | érettségin tabulátor (`\t`), máshol lehet `;` is
| az oszlopokat közrefogó jel | üres vagy `"`
| kihagyandó sorok száma | 1, ha van fejléc
Ugyanez utasítással:
```sql
LOAD DATA LOCAL INFILE 'C:/adatok/diak.txt'
INTO TABLE diak
CHARACTER SET utf8
FIELDS TERMINATED BY '\t'
LINES TERMINATED BY '\r\n'
IGNORE 1 LINES;
```
A böngésző nem fér hozzá a gépedhez, ezért ezt itt nem tudod futtatni, a XAMPP-ban viszont igen.
@hiba A dátumok helyén 0000-00-00 áll, vagy #1292 – Incorrect date value || A fájlban magyar alakú, **szóközös** dátum van: `2026. 05. 14.`. A MariaDB a `2026-05-14` alakot várja. || Szövegszerkesztőben a „pont és szóköz” párokat cseréld kötőjelre, a végéről pedig töröld a pontot.
@hiba A szövegek mellett minden utolsó mező hibás || A Windows a sorok végére két karaktert tesz: `\r\n`. Ha csak `\n` van megadva, a `\r` az utolsó mezőbe kerül. || `LINES TERMINATED BY '\r\n'`
## Adat a fájl nélkül: INSERT
Néhány rekordot utasítással is felvehetsz. Az .sql fájlok is ilyenekből állnak:
```sql -
CREATE DATABASE allatkert CHARACTER SET utf8 COLLATE utf8_hungarian_ci;
USE allatkert;
CREATE TABLE allat (id INT PRIMARY KEY, nev VARCHAR(30), faj VARCHAR(30));
INSERT INTO allat (id, nev, faj) VALUES
  (1, 'Szása', 'tigris'),
  (2, 'Töfi', 'fóka');
SELECT * FROM allat;
```
## Ellenőrzés import után
```sql konyvtar
SELECT COUNT(*) FROM kolcsonzes;
```
Egyezik a rekordok száma a fájl sorainak számával? (A fejlécet vond le!) Jók az ékezetek? Jók a dátumok?
## Összefoglalás
- .sql: adatbázis kiválasztása, Importálás.
- .txt/.csv: előbb a tábla, aztán az adatok.
- A dátum alakja: `ÉÉÉÉ-HH-NN`.
- A hivatkozott tábla adatait töltsd be előbb, különben az idegen kulcs hibát jelez.

%% teszt
A `diak.txt` első sora: `id;nev;osztaly`. Mit állítasz be importáláskor?
+ elválasztó: pontosvessző, kihagyandó sorok: 1
- elválasztó: vessző, kihagyandó sorok: 0
- elválasztó: tabulátor, kihagyandó sorok: 1
- elválasztó: pontosvessző, kihagyandó sorok: 0
= Az első sor fejléc, ezért ki kell hagyni.
%% teszt
Hibaüzenet importáláskor: `#1046 - No database selected`. Mi a teendő?
- Újratelepíteni a XAMPP-ot.
+ Létrehozni vagy kiválasztani az adatbázist, és újra importálni.
- Átnevezni a fájlt.
- Törölni az összes adatbázist.
= A táblák létrehozásához tudni kell, melyik adatbázisba kerüljenek.
%% beiros
Írd át a MariaDB által várt alakra: `2026.03.05.`
+ 2026-03-05 | '2026-03-05'
~ Kötőjelek, a hónap és a nap két számjeggyel.
= `'2026-03-05'`
%% teszt
Három táblád van: `diak`, `konyv` és a rájuk hivatkozó `kolcsonzes`. Idegen kulcsok is vannak. Melyiket töltöd fel utoljára?
- `diak`
- `konyv`
+ `kolcsonzes`
- mindegy
= Kölcsönzést csak létező diákhoz és könyvhöz lehet felvenni.
%% beiros
A fájl 191 soros, az első a fejléc. Hány rekordnak kell lennie a táblában?
+ 190
~ A fejléc nem adat.
= Import után `SELECT COUNT(*)` utasítással ellenőrizd.
%% sorrend
Tagolt szövegfájl adatait töltöd táblába. Mi a jó sorrend?
> Az adatbázis létrehozása
> A tábla létrehozása a megfelelő típusokkal
> A tábla kiválasztása és a CSV-importálás beállítása
> A rekordok számának és az ékezeteknek az ellenőrzése
%% sql -
Egy `.sql` fájl hiányos: a rekordok már megvannak, a tábla nincs. Írd meg a fájl elejét: hozd létre a `boltok` adatbázist (UTF-8, magyar egybevetés) és benne a `bolt` táblát (`id` egész, elsődleges kulcs; `nev` 40 karakter; `nyitott` dátum), majd add hozzá a két rekordot: **1, Sarki bolt, 2019. április 1.** és **2, Őstermelői pont, 2024. szeptember 15.**
```sql
CREATE DATABASE boltok CHARACTER SET utf8 COLLATE utf8_hungarian_ci;
USE boltok;
CREATE TABLE bolt (
  id INT PRIMARY KEY,
  nev VARCHAR(40),
  nyitott DATE
);
INSERT INTO bolt (id, nev, nyitott) VALUES
  (1, 'Sarki bolt', '2019-04-01'),
  (2, 'Őstermelői pont', '2024-09-15');
```
~ Négy utasítás: adatbázis, kiválasztás, tábla, rekordok.
~ A dátum kötőjeles, és aposztrófok között áll.
%% sql - hiba
Ez a fájl importáláskor hibát jelez. A cél: mindkét tábla létrejön, és bekerülnek a rekordok. Javítsd ki!
```start
CREATE DATABASE kviz CHARACTER SET utf8 COLLATE utf8_hungarian_ci;
CREATE TABLE csapat (id INT PRIMARY KEY, nev VARCHAR(30));
CREATE TABLE pont (csapatid INT, kor INT, pont INT,
  PRIMARY KEY (csapatid, kor),
  FOREIGN KEY (csapatid) REFERENCES csapat(id));
INSERT INTO pont VALUES (1, 1, 8), (2, 1, 6);
INSERT INTO csapat VALUES (1, 'Agytröszt'), (2, 'Kvízmacskák');
```
```sql
CREATE DATABASE kviz CHARACTER SET utf8 COLLATE utf8_hungarian_ci;
USE kviz;
CREATE TABLE csapat (id INT PRIMARY KEY, nev VARCHAR(30));
CREATE TABLE pont (csapatid INT, kor INT, pont INT,
  PRIMARY KEY (csapatid, kor),
  FOREIGN KEY (csapatid) REFERENCES csapat(id));
INSERT INTO csapat VALUES (1, 'Agytröszt'), (2, 'Kvízmacskák');
INSERT INTO pont VALUES (1, 1, 8), (2, 1, 6);
```
hely: Hiányzik egy utasítás, és két utasítás sorrendje rossz.
~ Melyik adatbázisba kerüljenek a táblák?
~ Kaphat-e pontot olyan csapat, amely még nem létezik?
%% sql konyvtar fo
A könyvtár új könyveket kapott. Vedd fel mindkettőt **egyetlen utasítással**, az azonosítót **ne** add meg, azt a kiszolgáló osztja ki! *Időfutár* – Gimesi Dóra, regény, 2012, 320 oldal; *Momo* – Michael Ende, mese, 1973, 290 oldal.
```sql
INSERT INTO konyv (cim, szerzo, mufaj, ev, oldal) VALUES
  ('Időfutár', 'Gimesi Dóra', 'regény', 2012, 320),
  ('Momo', 'Michael Ende', 'mese', 1973, 290);
```
~ A mezőnevek felsorolásából hagyd ki az `id` mezőt.
~ Több rekordot vesszővel elválasztott zárójelekben adhatsz meg.
