# 🗄️ Fókadatbázis

Magyar nyelvű, interaktív **adatbázis-kezelés-tanuló oldal** középiskolásoknak, a PyTanuló mintájára. Két blokkja van:

- **Access – középszint** (18 téma): a feladatokat az Access lekérdezéstervezőjét utánzó rácson lehet megoldani, és az oldal minden lépésnél megmutatja a lekérdezés SQL-megfelelőjét.
- **SQL – emelt szint** (20 téma): SQL-szerkesztő a XAMPP-ban lévő **MariaDB** nyelvjárásával és hibaüzeneteivel.

Statikus oldal: sima HTML, CSS és JavaScript, **nincs szerver és nincs telepítendő csomag**. A lekérdezéseket saját, böngészőben futó SQL-motor hajtja végre, a haladást a böngésző `localStorage`-ában tárolja.

## Mit tud?

| | |
| --- | --- |
| **Tananyag** | 38 téma, 394 feladat, 12 mintaadatbázis |
| **Feladattípusok** | teszt, beírós, eredménytábla kitöltése, sorbarendezős, hibakereső, tervezőrácsos, SQL-írós, kapcsolatok létrehozása, tábla tervezése, szövegimportálás |
| **Ellenőrzés** | a megoldás eredményét hasonlítja össze, ezért minden helyes út elfogadott; más adatokkal is kipróbálja, így a „beégetett” válasz kiderül |
| **Érettségi mód** | 10 középszintű (15 pont: importálás, kapcsolatok és lekérdezések) és 6 emelt szintű (35 pont: SQL-lekérdezések kész adatbázison) saját feladatsor, időmérővel, a hivatalos útmutatók szerinti tételes pontozással |
| **Szabad gyakorlás** | Műhely két füllel (Access műhely, SQL-szerkesztő), saját adatbázis betöltése `.txt`, `.csv` vagy `.sql` fájlból, megosztás linkkel, 8 mini-projekt, Adatnyomozó játék |
| **Tanároknak** | feladatlap-generátor (nyomtatható vagy linkkel kiosztható), kvíz kivetítőre, letölthető adatbázisok (`adatok/`) Accesshez és phpMyAdminhoz |
| **Motiváció** | XP, szintek, napi cél, napi rejtvény, jelvények, kabala |

## Kipróbálás

```
python3 -m http.server 8000
```

Majd: <http://localhost:8000>.

**GitHub Pages:** *Settings → Pages → Deploy from a branch*, mappa: `/ (root)`. A generált `js/data/*.js` fájlok a tárolóban vannak, külön építés nem kell.

## Mappák

```
index.html, css/, js/       az oldal (a js/data/ GENERÁLT, ne szerkeszd)
js/engine/                  sql.js: MariaDB-t utánzó SQL-motor, access.js: tervezőrács → SQL
tananyag/                   a tananyag szöveges forrásai (ezt szerkeszd), leírás: docs/tananyag.md
adatok/                     a mintaadatbázisok letölthető változatai (generált)
tools/build.mjs             a tananyag/ mappából legenerálja és ellenőrzi a js/data/*.js fájlokat
tools/db.mjs                a mintaadatbázisok előállítása
tests/mariadb.js            minden lekérdezés összevetése egy valódi MariaDB-vel
tests/pont.js               az érettségi lekérdezések tételes pontozásának próbái
tests/oldal.js              böngészős végigpróba (Playwright)
```

## Amit érdemes tudni

- Az SQL-motor **utánzat**: a középiskolai anyagot fedi le, nem a teljes MariaDB-t. A tananyag, a feladatsorok és a projektek lekérdezéseit a teszt egy valódi MariaDB-vel is összeveti.
- Az Access-oldal viselkedését valódi Accessen nem lehetett automatikusan ellenőrizni.
- Az érettségi feladatsorok saját készítésűek, nem hivatalos feladatok.
