# Filmhetek
szint: k
db: mozi
ido: 30
Egy mozi kétheti műsora és nézőszámai állnak rendelkezésre. A `szinkronos` mező igaz, ha a filmet magyar szinkronnal vetítik.

%% racs mozi 2szinkron 2
Listázza ki a **120 percnél hosszabb**, **szinkronos** filmek címét és hosszát, a leghosszabbal kezdve!
```racs
T film
cim
perc @desc | >120
szinkronos @hid | Igaz
```
%% racs mozi 3robot 2
Mely filmek címe **kezdődik „A” névelővel**, vagy tartalmazza a **„robot”** szót? Csak a cím jelenjen meg!
```racs
T film
cim | Like "A *" Or Like "*robot*"
```
%% racs mozi 4javor 2
Milyen **műfajú** filmeket vetítettek a **Jávor** teremben? Minden műfaj egyszer szerepeljen!
```racs
T film, vetites, terem
mufaj
terem.nev @hid | Jávor
EGYEDI
```
%% racs mozi 5termek 3
**Termenként** hány vetítés volt, és átlagosan hány néző ült be? A terem neve, a `Vetítések` és az `Átlag` jelenjen meg!
```racs
T terem, vetites
nev @group
Vetítések: vetites.id @count
Átlag: nezo @avg
```
nevek: Vetítések, Átlag
%% racs mozi 6rovidebb 3
Mely filmek **rövidebbek**, mint a **Robotok nyara**? A címük és a hosszuk jelenjen meg! A megoldás akkor is legyen jó, ha a film hossza megváltozik!
```racs
T film
cim
perc | <(SELECT perc FROM film WHERE cim="Robotok nyara")
```
kell: select || A Robotok nyara hosszát segédlekérdezés keresse meg!
