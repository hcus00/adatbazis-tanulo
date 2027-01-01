# Az iskola könyvtára
szint: k
db: konyvtar
ido: 30
Egy iskolai könyvtár egy tanévének kölcsönzéseit ismerjük. Ha a `visszahozta` mező üres, a könyv még a diáknál van.

%% racs konyvtar 2szerzok 2
Listázza ki **Jókai Mór** és **Móricz Zsigmond** könyveinek szerzőjét, címét és megjelenési évét, év szerint növekvően!
```racs
T konyv
szerzo | "Jókai Mór" Or "Móricz Zsigmond"
cim
ev @asc
```
%% racs konyvtar 3bejarok 2
Kik azok a **9. évfolyamos** diákok, akik **nem kalocsaiak**? A nevük, az osztályuk és a településük jelenjen meg!
```racs
T diak
nev
osztaly | Like "9.*"
telepules | <>"Kalocsa"
```
%% racs konyvtar 4december 2
Mely könyveket vitték ki **2025. december 1. és 24. között**? A cím és a szerző jelenjen meg, minden könyv **egyszer**!
```racs
T konyv, kolcsonzes
cim
szerzo
kivitel @hid | Between #2025.12.01.# And #2025.12.24.#
EGYEDI
```
%% racs konyvtar 5ottelepules 3
Melyik az **öt legtöbbet kölcsönző** település? A település és a `Kölcsönzések` száma jelenjen meg, csökkenő sorrendben!
```racs
T diak, kolcsonzes
telepules @group
Kölcsönzések: kolcsonzes.id @count,desc
TOP 5
```
nevek: Kölcsönzések
%% racs konyvtar 6osztalytars 3
Kik járnak **egy osztályba Juhász Fannival**? Az osztálytársak neve és települése jelenjen meg név szerint, de Juhász Fanni **ne szerepeljen** a listában! A megoldás akkor is legyen jó, ha Fanni osztályt vált!
```racs
T diak
nev @asc | <>"Juhász Fanni"
telepules
osztaly @hid | (SELECT osztaly FROM diak WHERE nev="Juhász Fanni")
```
kell: select || Juhász Fanni osztályát segédlekérdezés keresse meg!
