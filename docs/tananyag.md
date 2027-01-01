# A tananyag szerkesztése

A leckék a `tananyag/access/` és a `tananyag/sql/` mappában vannak, témánként egy fájl. A sorrendet a fájlnév eleji szám adja. Módosítás után:

```
node tools/build.mjs
```

Ez minden mintamegoldást lefuttat, és jelzi a hibákat. A fájlnév szám utáni része a téma azonosítója: ha átírod, a diákok haladása ennél a témánál elvész.

## Lecke

| Jelölés | Jelentés |
| --- | --- |
| `# Cím` | a téma címe |
| `## Szakasz` | alcím |
| `- elem`, `1. elem` | felsorolás |
| `` `kód` ``, `**félkövér**` | kiemelés |
| `\| a \| b \|` | táblázat, az első sor a fejléc |
| ```` ```sql mozi ```` | futtatható SQL-példa a `mozi` adatbázison |
| ```` ```racs mozi ```` | tervezőrács-példa |
| ```` ```txt ```` | sima szövegdoboz |
| `abra: db:mozi` | az adatbázis szerkezete |
| `abra: adatlap:mozi.film` | a tábla adatlapja |
| `@kulcs szöveg` | Kulcsgondolat doboz |
| `@hiba üzenet \|\| emberi nyelven \|\| javítás` | Gyakori hiba doboz |

Ha a hibaüzenet helyére `!mozi SELECT …` kerül, a motor valódi hibaüzenete jelenik meg.

## Tervezőrács leírása

```
T diak, kolcsonzes
diak.nev @asc
Darab: kolcsonzes.id @count,desc | >=3
osztaly @hid | 9.A | 9.B
TOP 5
EGYEDI
```

- `T`: a források. A kapcsolatok maguktól bekerülnek, `T!` esetén nem.
- `J a.mezo = b.mezo`: saját illesztés. `=>`: minden sor az első táblából, `<=`: minden sor a másodikból.
- Mező: `mező @jelzők | feltétel | vagy`. Jelzők: `asc`, `desc`, `hid` (nem jelenik meg), `group`, `sum`, `avg`, `min`, `max`, `count`, `expr`, `where`.

## Feladatok

A feladat `%% típus` sorral kezdődik, utána a szövege jön.

| Fejléc | Feladat |
| --- | --- |
| `%% teszt` | feleletválasztós |
| `%% beiros` | rövid válasz |
| `%% sorrend` | sorok sorba rendezése |
| `%% eredmeny` | eredménytábla kitöltése |
| `%% racs adatbázis` | tervezőrácsos |
| `%% sql adatbázis` | SQL-írós (`-`: üres kiszolgáló) |
| `%% kapcsolat`, `%% tabla`, `%% import` | kapcsolatok, táblatervezés, importálás |

A `racs` és az `sql` után `fo` (témazáró főfeladat) vagy `hiba` (hibakereső, a hibás kezdőállapot a ```` ```start ```` blokkban) is állhat. További sorok: `~ tipp`, `= magyarázat`, `nevek: a, b` (kötelező oszlopnevek), `kell: minta || üzenet` (kötelező eszköz). Mintának a meglévő témák a legjobbak.

## Érettségi feladatsor

`tananyag/erettsegi/`: a cím után `szint: k` vagy `szint: e`, `db: adatbázis`, `ido: perc`, majd a leírás és a feladatok. A `kulcs: tábla` sor azt jelenti, hogy annak a táblának az azonosítója nincs a szövegfájlban, a tanulónak kell létrehoznia.

- **Középszint:** `%% racs futas 2nok`, ahol a `2nok` a lekérdezés neve. A név a feladat sorszámával kezdődik, 2-től, mert az 1. feladat (adatbázis létrehozása, importálás, kapcsolatok) az adatbázis tábláiból magától elkészül. Pontszámot nem kell írni: a tételeket (megjelenítés és kapcsolat, szűrés, csoportosítás, rendezés…) a `js/pont.js` vezeti le a mintamegoldásból, tételenként 1 feladatponttal. Ehhez 3 jön még: importálás, típusok és kulcsok, pontosan a kért mezők. Az összeg 15 és 25 között legyen, ezt váltja át az oldal 15 vizsgapontra.
- **Emelt szint:** `%% sql szalloda 2csaladi`, szintén 2-től számozott névvel, mert az 1. feladat a kész `.sql` fájl futtatása (0 pont, a szövegét az oldal írja). Csak lekérdezés (`SELECT`) lehet, ahogy az eddigi vizsgákon. A tételeket itt is a `js/pont.js` vezeti le, a beépített segédlekérdezés 2 pontos. Ehhez 2 jön még: elkészült megoldások, pontosan a kért mezők. Az összeg 35 és 42 között legyen, ezt váltja át az oldal 35 vizsgapontra. Ha egy oszlop nevét a feladat előírja, a `nevek:` sor külön tételt ad. Kiegészítendő lekérdezéshez a vázat ```` ```start ```` blokkba írd, a hiányzó részek helyén `???` álljon.

## Szószedet

`tananyag/szotar.txt`, soronként: `szó || magyarázat || access/fogalmak`.

## Dátumok a rácsokban

A rácsban a dátum csak a magyar gépek alapértelmezett alakjában jó: `#2026. 05. 01.#` (az első két pont után szóköz, kétjegyű hónap és nap, a végén pont). Cellába írt `SELECT` segédlekérdezésben viszont `#2026-05-01#` vagy `#5/1/2026#` kell.
