# Tavaszi futóverseny
szint: k
db: futas
ido: 30
Egy városi futóversenyen négy táv közül lehetett választani, egy futó több távon is indulhatott. Az adatbázis a futókat, a távokat és az eredményeket tartalmazza. Ha a futó nem ért célba, a `cel` mező üres.

%% racs futas 2
Listázza ki azoknak a **nőknek** a nevét és születési évét, akik **2000 után** születtek! A lista név szerint legyen rendezve!
```racs
T futo
nev @asc
szulev | >2000
nem @hid | nő
```
%% racs futas 2
Adja meg az **5000 forintos vagy annál drágább** nevezési díjú távok nevét, hosszát és díját!
```racs
T tav
nev
km
dij | >=5000
```
%% racs futas 2
Hány futó tartozik az egyes **egyesületekhez**? Csak azok szerepeljenek, akiknek van egyesületük! Az egyesület neve és a `Létszám` jelenjen meg!
```racs
T futo
egyesulet @group | Is Not Null
Létszám: id @count
```
nevek: Létszám
%% racs futas 3
Kik indultak a **Tízes** távon? A futó neve, egyesülete és a rajt ideje jelenjen meg, név szerint!
```racs
T futo, eredmeny, tav
futo.nev @asc
egyesulet
rajt
tav.nev @hid | Tízes
```
%% racs futas 3
Ki teljesítette **leggyorsabban** az **Ötös** távot? A neve és a `Perc` (a futás ideje percben) jelenjen meg! (Két időpont közötti percek száma: `DateDiff("n";[rajt];[cel])`.)
```racs
T futo, eredmeny, tav
futo.nev
Perc: DateDiff("n";[rajt];[cel]) @asc
cel @hid | Is Not Null
tav.nev @hid | Ötös
TOP 1
```
nevek: Perc
%% racs futas 3
Mennyi **nevezési díj** folyt be **távonként**? A táv neve és a `Bevétel` jelenjen meg, a legnagyobb bevétellel kezdve!
```racs
T tav, eredmeny
nev @group
Bevétel: dij @sum,desc
```
nevek: Bevétel
