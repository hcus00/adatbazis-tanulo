# Dátum és idő
## A dátum is szám
Az Access a dátumot számként tárolja: hány nap telt el egy kezdőnap óta. Az idő a nap törtrésze: dél = 0,5. Ezért a dátumokat **összehasonlíthatjuk, rendezhetjük**, sőt ki is vonhatjuk egymásból.
- A **későbbi** dátum a **nagyobb**.
- Két dátum különbsége az eltelt **napok** száma.
@kulcs A később született ember fiatalabb: a fiatalabbaknak nagyobb a születési dátuma!
## Dátum a feltételben
A dátumot kettős keresztek közé írjuk: `#2026. 03. 08.#`. Ha a `#` jelet elhagyod, az Access kiteszi.
@kulcs Az Access a dátumot a **gép területi beállítása** szerint olvassa. Magyar nyelvű gépen ez az alapértelmezett alak: `2027. 01. 01.` Az első két pont után egy-egy **szóköz** van, és a végén is áll pont.
@hiba Hibaüzenet vagy rossz eredmény a dátumnál || Szóköz nélkül (`2027.01.01.`), kötőjellel vagy más sorrendben írtad a dátumot, mint ahogy a gép várja. || Írd így: `#2027. 01. 01.#`. Ha nem vagy biztos benne, nézd meg egy tábla Adatlap nézetében, milyen alakban jelennek meg a dátumok, és kövesd azt!
```racs konyvtar
T diak
nev
szuletett @asc | >=#2011. 01. 01.#
```
Egy időszakhoz itt is jó a `Between`. A március második hetében tartott vetítések:
```racs mozi
T vetites
datum | Between #2026. 03. 09.# And #2026. 03. 15.#
kezdes
jegyar
```
## Függvények a dátum részeire
| Függvény | Eredménye | 2026. 03. 08. esetén
| `Year(dátum)` | az év | 2026
| `Month(dátum)` | a hónap sorszáma | 3
| `Day(dátum)` | a nap | 8
| `Weekday(dátum;2)` | a hét napja, hétfő = 1 | 7 (vasárnap)
| `Date()` | a mai nap |
| `Now()` | a mai nap és a pontos idő |
| `Hour(idő)`, `Minute(idő)`, `Second(idő)` | óra, perc, másodperc | 
A függvényt a **Mező** sorba írjuk, a mezőnevet szögletes zárójelbe. A márciusban született diákok, bármelyik évben:
```racs konyvtar
T diak
nev
szuletett
Hónap: Month([szuletett]) @hid | 3
```
A `Hónap:` az új oszlop neve. Ha nem adsz nevet, az Access `Kif1`-et ír.
@hiba A dátum és az idő összekeverése || `Month([szuletett])` egy szám (3), nem dátum. A `#2026. 03. 01.#` feltétel sosem lesz igaz rá. || A függvény eredményéhez számot írj feltételnek: `3`.
## Időpontok
Az időt is `#` jelek közé tesszük: `#18:00#`. Az este 7 után kezdődő vetítések:
```racs mozi
T vetites
datum
kezdes | >=#19:00#
```
Kifejezésben az `Hour`, a `Minute` és a `Second` függvény adja meg az idő részeit. Az egész órakor kezdődő vetítéseknél a perc nulla:
```racs mozi
T vetites
datum
kezdes
Perc: Minute([kezdes]) @hid | 0
```
## Mi volt érvényes egy adott napon?
Ha egy rekordnak **kezdete és vége** is van, két feltétel kell: a kezdet nem lehet későbbi, a vég nem lehet korábbi a kérdezett napnál. Melyik kölcsönzött könyvek voltak kint 2026. január 15-én (és azóta már vissza is hozták őket)?
```racs konyvtar
T kolcsonzes
konyvid
kivitel | <=#2026. 01. 15.#
visszahozta | >=#2026. 01. 15.#
```
## Összefoglalás
- A dátum alakja a gép beállításától függ, magyar gépen `#2027. 01. 01.#`.
- A dátum és az idő `#` jelek között áll.
- Későbbi = nagyobb, korábbi = kisebb.
- `Year`, `Month`, `Day`: a dátum része, számként.
- Egy adott év: `Year(…)=2026` vagy `Between` két dátum között.

%% teszt
Anna 2009. 05. 10.-én, Bence 2010. 02. 01.-jén született. Melyik igaz?
+ Bence születési dátuma a nagyobb, és ő a fiatalabb.
- Bence születési dátuma a nagyobb, tehát ő az idősebb.
- Anna születési dátuma a nagyobb.
- Dátumokat nem lehet összehasonlítani.
= A későbbi dátum a nagyobb, a később született pedig a fiatalabb.
%% beiros
Mennyi `Month(#2026. 10. 23.#)` értéke?
+ 10
~ A függvény a hónap sorszámát adja.
= Október a 10. hónap.
%% teszt
Melyik feltétel adja meg a 2025 **előtt** érkezett állatokat?
+ `<#2025. 01. 01.#`
- `>#2025. 01. 01.#`
- `<=#2025. 12. 31.#`
- `<2025`
= A dátum mezőt dátumhoz hasonlítjuk. A `<2025` a 2025-ös napsorszámot jelentené, ami 1905-ben volt.
%% teszt
Magyar nyelvű gépen dolgozol. Melyik feltétel írásmódja **helyes**?
- `>=#2027.01.01.#`
+ `>=#2027. 01. 01.#`
- `>="2027. 01. 01."`
- `>=#2027-1-1#`
= Az első két pont után szóköz kell, a dátumot pedig `#` jelek zárják közre.
%% eredmeny
Add meg a lekérdezés eredményét! Az `ota` mező: mióta kapható a sütemény.
abra: adatlap:mini.suti
```racs mini
T suti
nev
Hónap: Month([ota])
ota @hid | >=#2025. 01. 01.#
```
%% beiros
Hány nap a különbség: `#2026. 03. 05.#-#2026. 03. 01.#`?
+ 4 | 4 nap | négy
~ Dátumok különbsége: az eltelt napok száma.
= 4 nap telt el.
%% teszt
Melyik kifejezés adja vissza, hogy egy vetítés **hétvégén** van-e?
- `Day([datum])>5`
+ `Weekday([datum];2)>5`
- `Month([datum])=6 Or Month([datum])=7`
- `[datum]="hétvége"`
= A 2-es paraméterrel a hétfő az 1, így a szombat 6, a vasárnap 7. A `Day` a hónap napját adná.
%% racs konyvtar
Melyik kölcsönzések történtek **2026 februárjában**? A kölcsönzés azonosítója és a kivitel dátuma jelenjen meg!
```racs
T kolcsonzes
id
kivitel | Between #2026. 02. 01.# And #2026. 02. 28.#
```
~ 2026 nem szökőév: a február 28 napos.
%% racs mozi
Add meg a **délelőtti** (12 óra előtt kezdődő) vetítések dátumát, kezdetét és nézőszámát!
```racs
T vetites
datum
kezdes | <#12:00#
nezo
```
~ Az időpont is kettős keresztek közé kerül.
%% racs mozi
Melyik vetítések kezdődtek **fél órakor** (például 16:30 vagy 18:30)? A dátum, a kezdés és a jegyár jelenjen meg!
```racs
T vetites
datum
kezdes
jegyar
Perc: Minute([kezdes]) @hid | 30
```
~ A `Minute` függvény az időpont percét adja.
%% racs konyvtar
Név és születési dátum: kik születtek **2008-ban vagy 2009-ben**? A legidősebb legyen elöl!
```racs
T diak
nev
szuletett @asc | Between #2008. 01. 01.# And #2009. 12. 31.#
```
~ A legidősebb született legkorábban.
%% racs menhely
Nyári születésnapos állatok: kik születtek **júniusban, júliusban vagy augusztusban**, bármelyik évben? A nevük és a születési dátumuk jelenjen meg!
```racs
T allat
nev
szuletett
Hónap: Month([szuletett]) @hid | Between 6 And 8
```
~ A hónap sorszámát a `Month` függvény adja.
~ A számított oszlopot a feltétel miatt kell felvenned, de nem kell megjeleníteni.
%% racs mozi fo
A mozi hétvégi ügyeletet szervez. Add meg a **szombati és vasárnapi, 18 óra után vagy pontosan akkor kezdődő** vetítések dátumát, kezdetét és nézőszámát, dátum, azon belül kezdés szerint!
```racs
T vetites
datum @asc
kezdes @asc | >=#18:00#
nezo
Nap: Weekday([datum];2) @hid | >=6
```
~ A `Weekday([datum];2)` hétfőre 1-et, vasárnapra 7-et ad.
~ Két feltétel van, mindkettő ugyanabba a sorba kerül.
