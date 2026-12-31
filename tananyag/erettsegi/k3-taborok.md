# Nyári táborok
szint: k
db: tabor
ido: 30
Egy alapítvány nyári táborokat szervez. Egy diák több táborba is jelentkezhet. A `befizetve` mező a már befizetett összeget tartalmazza, üres, ha még semmi nem érkezett.

%% racs tabor 2
Adja meg a **sport** témájú táborok nevét, helyszínét és kezdő dátumát, a kezdet szerint növekvően!
```racs
T tabor
nev
helyszin
kezdet @asc
tema @hid | sport
```
%% racs tabor 2
Mely táborok kezdődnek **augusztusban**, és kerülnek **legfeljebb 60 000 forintba**? A nevük és az áruk jelenjen meg!
```racs
T tabor
nev
ar | <=60000
kezdet @hid | Between #2026.08.01.# And #2026.08.31.#
```
%% racs tabor 2
Hány **napos** az egyes tábor? A kezdő- és a zárónap is számít. A név és a `Napok` jelenjen meg, a leghosszabbal kezdve!
```racs
T tabor
nev
Napok: [veg]-[kezdet]+1 @desc
```
nevek: Napok
%% racs tabor 3
Kik jelentkeztek a **Robotépítő** táborba? A diák neve, települése és a jelentkezés dátuma jelenjen meg, név szerint!
```racs
T diak, jelentkezes, tabor
diak.nev @asc
telepules
datum
tabor.nev @hid | Robotépítő
```
%% racs tabor 3
Mennyi pénz érkezett be eddig **táboronként**? A tábor neve és a `Befizetés` jelenjen meg, de csak ott, ahol az összeg **legalább 500 000 forint**!
```racs
T tabor, jelentkezes
nev @group
Befizetés: befizetve @sum | >=500000
```
nevek: Befizetés
%% racs tabor 3
Melyik táborba **nem jelentkezett senki**? A neve, a témája és a helyszíne jelenjen meg!
```racs
T tabor, jelentkezes
J tabor.id => jelentkezes.taborid
nev
tema
helyszin
jelentkezes.diakid @hid | Is Null
```
