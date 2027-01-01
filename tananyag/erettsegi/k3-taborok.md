# Nyári táborok
szint: k
db: tabor
ido: 30
Egy alapítvány nyári táborokat szervez. Egy diák több táborba is jelentkezhet. A `befizetve` mező a már befizetett összeget tartalmazza, üres, ha még semmi nem érkezett.

%% racs tabor 2sport 2
Adja meg a **sport** témájú táborok nevét, helyszínét és kezdő dátumát, a kezdet szerint növekvően!
```racs
T tabor
nev
helyszin
kezdet @asc
tema @hid | sport
```
%% racs tabor 3napok 2
Hány **napos** az egyes tábor? A kezdő- és a zárónap is számít. A név és a `Napok` jelenjen meg, a leghosszabbal kezdve!
```racs
T tabor
nev
Napok: [veg]-[kezdet]+1 @desc
```
nevek: Napok
%% racs tabor 4robot 2
Kik jelentkeztek a **Robotépítő** táborba? A diák neve, települése és a jelentkezés dátuma jelenjen meg, név szerint!
```racs
T diak, jelentkezes, tabor
diak.nev @asc
telepules
datum
tabor.nev @hid | Robotépítő
```
%% racs tabor 5befizetes 3
Mennyi pénz érkezett be eddig **táboronként**? A tábor neve és a `Befizetés` jelenjen meg, de csak ott, ahol az összeg **legalább 500 000 forint**!
```racs
T tabor, jelentkezes
nev @group
Befizetés: befizetve @sum | >=500000
```
nevek: Befizetés
%% racs tabor 6legtobb 3
Melyik táborba jelentkeztek a **legtöbben**? A tábor neve, a helyszíne és a `Jelentkezők` száma jelenjen meg! (Holtverseny esetén mindegyik szerepeljen.)
```racs
T tabor, jelentkezes
nev @group
helyszin @group
Jelentkezők: diakid @count,desc
TOP 1
```
nevek: Jelentkezők
