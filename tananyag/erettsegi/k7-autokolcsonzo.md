# Kölcsönautók
szint: k
db: autoberlo
ido: 30
Egy autókölcsönző 2026 első hónapjainak bérléseit ismerjük. Ha a `vege` és a `km` mező üres, az autó még az ügyfélnél van. Egy autót a bérlés első és utolsó napján is az ügyfél használja.

%% racs autoberlo 2zold 2
Listázza ki az **elektromos** és a **hibrid** autók rendszámát, márkáját és gyártási évét, a legújabbal kezdve!
```racs
T auto
rendszam
marka
gyartva @desc
uzemanyag @hid | In ("elektromos";"hibrid")
```
%% racs autoberlo 3karcolas 2
**2026. március 15-én** egy kölcsönzött autó megkarcolt egy parkoló kocsit. Mely autók lehettek azok? A rendszám jelenjen meg! Azok is szóba jöhetnek, amelyeknek épp aznap kezdődött vagy ért véget a bérlése. (A még vissza nem hozott autókkal most nem kell foglalkozni.)
```racs
T berles
rendszam
kezdete @hid | <=#2026.03.15.#
vege @hid | >=#2026.03.15.#
```
%% racs autoberlo 4hatarok 2
Mikor kezdődött a nyilvántartás **első**, és mikor az **utolsó** bérlése? Egyetlen lekérdezés adja meg mindkét dátumot `Első` és `Utolsó` néven!
```racs
T berles
Első: kezdete @min
Utolsó: kezdete @max
```
nevek: Első, Utolsó
%% racs autoberlo 5ut 3
Hány kilométert tettek meg összesen az egyes **márkák** autóival? A márka és az `Összes km` jelenjen meg, a legtöbbel kezdve!
```racs
T auto, berles
marka @group
Összes km: km @sum,desc
```
nevek: Összes km
%% racs autoberlo 6torzs 3
Kik béreltek **nyolcnál többször**? Az ügyfél neve, városa és a `Bérlések` száma jelenjen meg! (Lehetnek azonos nevű ügyfelek.)
```racs
T ugyfel, berles
ugyfel.id @group,hid
nev @group
varos @group
Bérlések: berles.id @count | >8
```
nevek: Bérlések
