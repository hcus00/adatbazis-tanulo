# Adatok több táblából
## INNER JOIN
Az `INNER JOIN` két táblát kapcsol össze, az `ON` után áll az illesztés feltétele:
```sql konyvtar
SELECT nev, kivitel
FROM diak
INNER JOIN kolcsonzes ON diak.id = kolcsonzes.diakid;
```
Csak azok a párok jelennek meg, amelyekre a feltétel igaz. Az `INNER` szó elhagyható: `JOIN`.
@kulcs Az illesztés szinte mindig: egyik tábla elsődleges kulcsa = másik tábla idegen kulcsa.
## Három és több tábla
Minden új táblához új `JOIN … ON …` tartozik:
```sql konyvtar
SELECT nev, cim, kivitel
FROM diak
  INNER JOIN kolcsonzes ON diak.id = kolcsonzes.diakid
  INNER JOIN konyv ON kolcsonzes.konyvid = konyv.id
WHERE osztaly = '9.B'
ORDER BY nev, kivitel;
```
n tábla összekapcsolásához legalább **n − 1** illesztés kell.
## Azonos mezőnevek, álnevek
Ha egy mezőnév több táblában is szerepel, írd elé a tábla nevét. Hosszú neveknél jól jön az **álnév**:
```sql menhely
SELECT a.nev AS allat, g.nev AS gondozo
FROM allat AS a
  INNER JOIN gondozo AS g ON a.gondozoid = g.id;
```
Ha álnevet adtál, a lekérdezésben már csak azt használhatod.
@hiba !menhely SELECT nev FROM allat INNER JOIN gondozo ON allat.gondozoid = gondozo.id; || Mindkét táblában van `nev` mező, a kiszolgáló nem tudja, melyikre gondolsz. || `SELECT allat.nev`
## A régebbi írásmód
Sok mintamegoldásban az illesztés a `WHERE` részbe kerül. Az eredmény ugyanaz:
```sql konyvtar
SELECT nev, cim
FROM diak, kolcsonzes, konyv
WHERE diak.id = kolcsonzes.diakid
  AND kolcsonzes.konyvid = konyv.id
  AND osztaly = '9.B';
```
@hiba Több ezer sor || Lemaradt egy illesztési feltétel, így a kiszolgáló minden rekordot minden rekorddal párosít (Descartes-szorzat). || Számold meg: n táblához legalább n − 1 illesztés kell. A `JOIN … ON` írásmódnál nehezebb elfelejteni.
## Ismétlődések
A „kik?”, „mely?” kérdéseknél az egyforma sorokat a `DISTINCT` szünteti meg:
```sql konyvtar
SELECT DISTINCT telepules
FROM diak INNER JOIN kolcsonzes ON diak.id = kolcsonzes.diakid;
```
## Összefoglalás
- `FROM a INNER JOIN b ON a.id = b.aid`
- Többértelmű mezőnél: `tabla.mezo`.
- Álnév: `diak AS d`.
- Az összekötő táblát akkor is fel kell venni, ha nem jelenítesz meg belőle mezőt.

%% teszt
Melyik az illesztés helyes feltétele a `film` és a `vetites` tábla között?
abra: db:mozi
- `film.id = vetites.id`
+ `film.id = vetites.filmid`
- `film.cim = vetites.filmid`
- `film.filmid = vetites.id`
= Elsődleges kulcs = idegen kulcs.
%% beiros
Négy táblát kapcsolsz össze. Legalább hány illesztési feltétel kell?
+ 3 | három
~ n tábla: n − 1.
= Mint négy láncszem között a három kapcsolódás.
%% teszt
Hibaüzenet: `Column 'nev' in field list is ambiguous`. Mit jelent?
- Nincs `nev` mező.
+ Több táblában is van `nev` mező, meg kell adni, melyik kell.
- Üres a `nev` mező.
- Hibás az illesztés.
= *Ambiguous*: többértelmű. Megoldás: `diak.nev`.
%% eredmeny
Add meg a lekérdezés eredményét! A sütik: 1 – Krémes, 3 – Diós kocka, 5 – Diós kifli, 6 – Dobostorta.
abra: adatlap:mini.eladas
```sql mini
SELECT nev, eladas.db
FROM suti INNER JOIN eladas ON suti.id = eladas.sutiid
WHERE nap = 'szerda'
ORDER BY eladas.db;
```
%% teszt
Az `allat` 52 rekordjából 45-nek van gondozója. Hány sort ad az `INNER JOIN` a gondozókkal?
- 52
+ 45
- 8
- 416
= Akinek nincs párja, az az `INNER JOIN` eredményéből kimarad.
%% sorrend
Állítsd össze: a Karády teremben vetített filmek címe, ismétlődés nélkül.
> SELECT DISTINCT cim
> FROM film
> INNER JOIN vetites ON film.id = vetites.filmid
> INNER JOIN terem ON vetites.teremid = terem.id
> WHERE nev = 'Karády';
%% sql mozi
Mikor és milyen áron vetítik a **Robotok nyara** című filmet? A dátum, a kezdés és a jegyár jelenjen meg, időrendben!
```sql
SELECT datum, kezdes, jegyar
FROM film INNER JOIN vetites ON film.id = vetites.filmid
WHERE cim = 'Robotok nyara'
ORDER BY datum, kezdes;
```
~ Két tábla, egy illesztés.
%% sql konyvtar
Kik olvasták (vitték ki) **Szabó Magda** könyveit? A nevük és az osztályuk jelenjen meg, mindenki egyszer, név szerint!
```sql
SELECT DISTINCT nev, osztaly
FROM diak
  INNER JOIN kolcsonzes ON diak.id = kolcsonzes.diakid
  INNER JOIN konyv ON kolcsonzes.konyvid = konyv.id
WHERE szerzo = 'Szabó Magda'
ORDER BY nev;
```
~ Három táblára van szükség.
%% sql bajnoksag
Kik a **szegedi** csapatok csatárai? A játékos neve és a csapat neve jelenjen meg `jatekos`, illetve `csapat` oszlopnévvel!
```sql
SELECT jatekos.nev AS jatekos, csapat.nev AS csapat
FROM jatekos INNER JOIN csapat ON jatekos.csapatid = csapat.id
WHERE varos = 'Szeged' AND poszt = 'csatár';
```
nevek: jatekos, csapat
~ A `nev` mindkét táblában szerepel.
%% sql webshop hiba
A cél: a **hátizsákot** rendelő vevők neve és városa, mindenki egyszer. Túl sok a találat! Javítsd ki!
```start
SELECT DISTINCT vevo.nev, varos
FROM vevo, rendeles, tetel, termek
WHERE vevo.id = rendeles.vevoid
  AND tetel.termekid = termek.id
  AND termek.nev = 'Hátizsák';
```
```sql
SELECT DISTINCT vevo.nev, varos
FROM vevo, rendeles, tetel, termek
WHERE vevo.id = rendeles.vevoid
  AND rendeles.id = tetel.rendelesid
  AND tetel.termekid = termek.id
  AND termek.nev = 'Hátizsák';
```
hely: Négy tábla van, de csak két illesztés.
~ Melyik két tábla nincs összekötve?
%% sql webshop fo
Írd ki a **2026. április 1. után leadott**, **még ki nem fizetett** rendelések tételeit: a vevő neve (`vevo`), a rendelés dátuma, a termék neve (`termek`) és a darabszám! Rendezd dátum, azon belül a termék neve szerint!
```sql
SELECT vevo.nev AS vevo, datum, termek.nev AS termek, tetel.db
FROM vevo
  INNER JOIN rendeles ON vevo.id = rendeles.vevoid
  INNER JOIN tetel ON rendeles.id = tetel.rendelesid
  INNER JOIN termek ON tetel.termekid = termek.id
WHERE datum > '2026-04-01' AND fizetve IS NULL
ORDER BY datum, termek.nev;
```
nevek: vevo, termek
~ Négy tábla, három illesztés.
~ Ki nem fizetett: `fizetve IS NULL`.
