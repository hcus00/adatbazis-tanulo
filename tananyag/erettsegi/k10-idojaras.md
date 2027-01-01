# Időjárási napló
szint: k
db: meteo
kulcs: naplo
ido: 30
Négy település időjárását jegyezték fel 2026 első három hónapjában, naponta egyszer. A hőmérsékletek Celsius-fokban, a csapadék milliméterben szerepel. A `jelenseg` mező üres, ha aznap semmi említésre méltó nem történt. Ebben a feladatban **egyetlen tábla** van, mint néhány igazi vizsgán is.

%% racs meteo 2kekes
Mely napokon volt **havazás Kékestetőn**? A dátum és a csapadék mennyisége jelenjen meg, dátum szerint!
```racs
T naplo
datum @asc
csapadek
telepules @hid | Kékestető
jelenseg @hid | havazás
```
%% racs meteo 3szelso
Mennyi volt a **legalacsonyabb** és mennyi a **legmagasabb** mért hőmérséklet? Egyetlen lekérdezés adja meg mindkettőt `Leghidegebb` és `Legmelegebb` néven!
```racs
T naplo
Leghidegebb: minimum @min
Legmelegebb: maximum @max
```
nevek: Leghidegebb, Legmelegebb
%% racs meteo 4jelensegek
Milyen **jelenségek** szerepelnek a naplóban? Mindegyik egyszer jelenjen meg, ábécérendben, üres sor nélkül!
```racs
T naplo
jelenseg @asc | Is Not Null
EGYEDI
```
%% racs meteo 5ingas
Mikor és hol volt a **legnagyobb a különbség** a napi legmagasabb és legalacsonyabb hőmérséklet között? A dátum, a település és a `Különbség` jelenjen meg!
```racs
T naplo
datum
telepules
Különbség: [maximum]-[minimum] @desc
TOP 1
```
nevek: Különbség
%% racs meteo 6fagy
Mely településeken volt **legalább 40 fagyos nap**, vagyis olyan nap, amikor a legalacsonyabb hőmérséklet 0 fok alá csökkent? A település és a `Napok` száma jelenjen meg!
```racs
T naplo
telepules @group
Napok: id @count | >=40
minimum @where | <0
```
nevek: Napok
