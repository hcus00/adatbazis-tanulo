# Rekordok felvétele, módosítása, törlése
## INSERT: új rekord
```sql menhely
INSERT INTO gondozo (nev, kezdes, mentorid)
VALUES ('Vörös Panna', '2026-02-01', 3);
SELECT * FROM gondozo;
```
- A mezők és az értékek **sorrendje** egyezzen meg.
- Szöveg és dátum **aposztrófok** között, szám nélkülük.
- A kihagyott mező az alapértékét kapja, vagy üres (`NULL`) marad.
- Az `AUTO_INCREMENT` mezőt hagyd ki.
@hiba !menhely INSERT INTO gondozo (nev, kezdes) VALUES ('Vörös Panna'); || Két mezőt soroltál fel, de csak egy értéket adtál meg. || Annyi érték kell, ahány mező: `VALUES ('Vörös Panna', '2026-02-01')`.
## UPDATE: módosítás
```sql webshop
UPDATE termek
SET ar = 790, keszlet = keszlet + 50
WHERE nev = 'Spirálfüzet A4';
SELECT nev, ar, keszlet FROM termek WHERE id = 1;
```
Az új értéket a régiből is ki lehet számítani: `keszlet = keszlet + 50`.
@kulcs `WHERE` nélkül **minden** rekord módosul! Írd meg előbb ugyanazzal a feltétellel a `SELECT` utasítást, és nézd meg, mit fogsz megváltoztatni.
## DELETE: törlés
```sql webshop
DELETE FROM termek
WHERE nev = 'Matricacsomag';
```
A `DELETE` egész rekordokat töröl. Ha csak egy mező tartalmát akarod kiüríteni, az módosítás: `UPDATE … SET mezo = NULL`.
@hiba !konyvtar DELETE FROM diak WHERE id = 7; || Az idegen kulcs védi az adatokat: a diáknak vannak kölcsönzései, amelyek a levegőben lógnának. || Előbb a hozzá tartozó kölcsönzéseket kell törölni.
@hiba !konyvtar INSERT INTO kolcsonzes (diakid, konyvid, kivitel) VALUES (999, 1, '2026-05-01'); || Olyan diákra hivatkozol, aki nem létezik. || Ellenőrizd az azonosítót, vagy vedd fel előbb a diákot.
## Összefoglalás
- `INSERT INTO tábla (mezők) VALUES (értékek);`
- `UPDATE tábla SET mező = érték WHERE feltétel;`
- `DELETE FROM tábla WHERE feltétel;`
- Módosítás és törlés előtt próbáld ki a feltételt `SELECT` utasítással.

%% teszt
Mit csinál az `UPDATE diak SET osztaly = '9.A';` utasítás?
- Semmit, mert hiányzik a feltétel.
+ Minden diákot a 9.A osztályba tesz.
- Csak az első diákot módosítja.
- Kitörli a 9.A osztályt.
= Feltétel nélkül minden rekord módosul.
%% teszt
Hogyan üríted ki egy vevő e-mail-címét?
- `DELETE email FROM vevo WHERE id = 5;`
+ `UPDATE vevo SET email = NULL WHERE id = 5;`
- `DROP email WHERE id = 5;`
- `UPDATE vevo SET email = 0 WHERE id = 5;`
= A `DELETE` mindig egész rekordot töröl.
%% beiros
Írd be a hiányzó szót: `INSERT INTO film (cim, perc) ______ ('Holdkelte', 95);`
+ VALUES
~ Angolul: értékek.
= `INSERT INTO tábla (mezők) VALUES (értékek);`
%% sorrend
Rakd össze az utasítást! A 16-os termék 20%-kal olcsóbb lesz.
> UPDATE termek
> SET ar = ar * 0.8
> WHERE id = 16;
%% teszt
Melyik utasítás **helyes**?
- `INSERT INTO terem VALUES (6, Ruttkai, 80);`
+ `INSERT INTO terem VALUES (6, 'Ruttkai', 80);`
- `INSERT terem (6, 'Ruttkai', 80);`
- `INSERT INTO terem (6, 'Ruttkai', 80);`
= A szöveg aposztrófok közé kerül, és a `VALUES` szó nem maradhat ki.
%% teszt
Egy kölcsönzésekkel rendelkező diákot törölnél, de `#1451` hibát kapsz. Miért?
- Elgépelted a tábla nevét.
+ Idegen kulcs hivatkozik rá, és a kiszolgáló megőrzi a hivatkozások épségét.
- A diák nem létezik.
- Nincs jogod törölni.
= Ez a hivatkozási integritás, csak itt SQL-ben találkozol vele.
%% sql konyvtar
Új diák érkezett: **Gál Virág**, **9.A**, **Uszód**, született **2011. május 9-én**. Vedd fel! Az azonosítót a kiszolgáló adja.
```sql
INSERT INTO diak (nev, osztaly, telepules, szuletett)
VALUES ('Gál Virág', '9.A', 'Uszód', '2011-05-09');
```
~ Négy mező, négy érték, ugyanabban a sorrendben.
%% sql webshop
Áremelés: minden **írószer** ára emelkedjen **50 forinttal**!
```sql
UPDATE termek
SET ar = ar + 50
WHERE kategoria = 'írószer';
```
~ Az új ár a régiből számítható.
~ Ne maradjon le a feltétel!
%% sql konyvtar
Ma, **2026. június 1-jén** a **2-es azonosítójú diák** minden nála lévő könyvét visszahozta. Rögzítsd!
```sql
UPDATE kolcsonzes
SET visszahozta = '2026-06-01'
WHERE diakid = 2 AND visszahozta IS NULL;
```
~ A korábban visszahozott könyvek dátuma nem változhat meg.
~ Ami még kint van, annál a `visszahozta` mező üres: `IS NULL`.
%% sql mozi hiba
Elmarad a **2026. március 15-i** összes vetítés. Az utasítás hibásan minden vetítést törölne. Javítsd ki!
```start
DELETE FROM vetites
WHERE datum = '2026-03-15' OR nezo >= 0;
```
```sql
DELETE FROM vetites
WHERE datum = '2026-03-15';
```
hely: A feltétel második része minden rekordra igaz.
~ Futtasd előbb `SELECT * FROM vetites WHERE …` alakban!
%% sql menhely fo
**Rácz Tamás** elhagyta a menhelyet. A gondozottjait vegye át **Orsós Dávid** (6-os azonosító), majd töröld Tamást a gondozók közül! Tamás azonosítója 8.
```sql
UPDATE allat
SET gondozoid = 6
WHERE gondozoid = 8;
DELETE FROM gondozo
WHERE id = 8;
```
~ Két utasítás kell. Amíg állat tartozik Tamáshoz, nem törölheted.
~ Előbb `UPDATE allat`, utána `DELETE FROM gondozo`.
