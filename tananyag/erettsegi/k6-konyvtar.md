# Az iskola könyvtára
szint: k
db: konyvtar
ido: 30
Egy iskolai könyvtár egy tanévének kölcsönzéseit ismerjük. Ha a `visszahozta` mező üres, a könyv még a diáknál van.

%% racs konyvtar 2
Listázza ki **Jókai Mór** és **Móricz Zsigmond** könyveinek szerzőjét, címét és megjelenési évét, év szerint növekvően!
```racs
T konyv
szerzo | "Jókai Mór" Or "Móricz Zsigmond"
cim
ev @asc
```
%% racs konyvtar 2
Kik azok a **9. évfolyamos** diákok, akik **nem kalocsaiak**? A nevük, az osztályuk és a településük jelenjen meg!
```racs
T diak
nev
osztaly | Like "9.*"
telepules | <>"Kalocsa"
```
%% racs konyvtar 2
Mely könyveket vitték ki **2025. december 1. és 24. között**? A cím és a szerző jelenjen meg, minden könyv **egyszer**!
```racs
T konyv, kolcsonzes
cim
szerzo
kivitel @hid | Between #2025.12.01.# And #2025.12.24.#
EGYEDI
```
%% racs konyvtar 3
Kiknél van **legrégebben** olyan könyv, amelyet még **nem hozott vissza**? A diák neve, osztálya, a könyv címe és a kivitel dátuma jelenjen meg! (Holtverseny esetén mindenki szerepeljen.)
```racs
T diak, kolcsonzes, konyv
nev
osztaly
cim
kivitel @asc
visszahozta @hid | Is Null
TOP 1
```
%% racs konyvtar 3
Melyik az **öt legtöbbet kölcsönző** település? A település és a `Kölcsönzések` száma jelenjen meg, csökkenő sorrendben!
```racs
T diak, kolcsonzes
telepules @group
Kölcsönzések: kolcsonzes.id @count,desc
TOP 5
```
nevek: Kölcsönzések
%% racs konyvtar 3
Kik vitték ki a **Dűnét** azok közül, akik **nem** abba az osztályba járnak, mint **Juhász Fanni**? A nevük és az osztályuk jelenjen meg, mindenki egyszer!
```racs
T diak, kolcsonzes, konyv
nev
osztaly | <>(SELECT osztaly FROM diak WHERE nev="Juhász Fanni")
cim @hid | Dűne
EGYEDI
```
kell: select || Juhász Fanni osztályát segédlekérdezés keresse meg!
