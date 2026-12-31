# Számított értékek
## Számolás új oszlopban
Amit ki lehet számolni, azt nem tároljuk. A **Mező** sorba kifejezést is írhatsz:
`Új név: kifejezés`
A mezőneveket szögletes zárójel jelöli. Mennyit ér a raktárkészlet?
```racs webshop
T termek
nev
Érték: [ar]*[keszlet] @desc
```
@kulcs Kettőspont előtt az oszlop neve, utána a kifejezés. Név nélkül `Kif1` lesz az oszlop címe.
| Művelet | Jele | Példa | Eredmény
| összeadás, kivonás | `+` `-` | `7-2` | 5
| szorzás, osztás | `*` `/` | `7/2` | 3,5
| egész osztás | `\` | `7\2` | 3
| maradék | `Mod` | `7 Mod 2` | 1
| szövegek összefűzése | `&` | `"a" & "b"` | ab
## Függvények
| Függvény | Mit ad?
| `Round(szám;n)` | kerekítés n tizedesre
| `Len(szöveg)` | a szöveg hossza
| `Left(szöveg;n)`, `Right(szöveg;n)` | az első, illetve utolsó n karakter
| `Year(dátum)`, `Month(dátum)` | év, hónap
| `IIf(feltétel;igaz;hamis)` | feltételtől függő érték
A magyar Accessben a paramétereket **pontosvessző** választja el. A 27%-os áfa nélküli ár, egészre kerekítve:
```racs webshop
T termek
nev
ar
Nettó: Round([ar]/1,27;0)
```
Érdekesség: a pontosan ,5-re végződő számot az Access a **páros** szomszédra kerekíti (2,5-ből 2 lesz), a MariaDB viszont mindig fölfelé.
@hiba A megadott kifejezés szintaxisa érvénytelen || Vesszővel választottad el a paramétereket, vagy hiányzik egy zárójel. || `Round([ar]/1,27;0)`: a tizedesjel vessző, a paraméterek között pontosvessző áll.
@hiba Adja meg a paraméter értékét || Az Access nem ismeri a leírt mezőnevet, ezért azt hiszi, tőled várja az értékét. || Elgépelted a mezőnevet, vagy nincs hozzáadva a táblája.
## Számítás a feltételben
Feltételt a számított oszlop alá is írhatsz. Mely könyvek jelentek meg több mint 150 éve 2026-ban?
```racs konyvtar
T konyv
cim
Kor: 2026-[ev] | >150
```
## Számítás dátummal
Két dátum különbsége napokban értendő. Meddig volt kint egy könyv?
```racs konyvtar
T kolcsonzes, konyv
cim
Napok: [visszahozta]-[kivitel] @desc
TOP 5
```
Az életkor pontos kiszámítása bonyolultabb, mert számít, volt-e már idén születésnap. Az érettségi feladatokban általában elég az **évek különbsége**: `Year(Date())-Year([szuletett])`.
## Összefoglalás
- `Név: kifejezés` a Mező sorban.
- Mezőnév: `[szögletes zárójelben]`.
- Paraméterek között pontosvessző, tizedesjelnek vessző.
- Szöveget az `&` fűz össze.

%% teszt
Melyik ad az új oszlopnak `Akciós` nevet?
+ `Akciós: [ar]*0,8`
- `[ar]*0,8 = Akciós`
- `[ar]*0,8: Akciós`
- `Akciós([ar]*0,8)`
= A név áll elöl, utána kettőspont.
%% beiros
Mennyi `17 Mod 5` értéke?
+ 2
~ Mennyi marad, ha 17-et elosztod 5-tel?
= 17 = 3 · 5 + 2.
%% beiros
Mennyi `130\60` értéke?
+ 2
~ A fordított perjel az egész osztás.
= 130 percben 2 egész óra van.
%% teszt
Az oszlop fejlécében `Kif1` olvasható. Mit jelent?
+ Nem adtunk nevet a számított oszlopnak.
- Hibás a számítás.
- Van egy `Kif1` nevű mező.
- Az eredmény 1.
= Írj a kifejezés elé nevet és kettőspontot!
%% eredmeny
Add meg a lekérdezés eredményét! Hány forintba kerül 10 dkg sütemény, egészre kerekítve?
abra: adatlap:mini.suti
```racs mini
T suti
nev | Krémes Or "Diós kifli"
Tízdeka: Round([ar]/[tomeg]*100;0)
```
%% teszt
Futtatáskor az Access ezt kérdezi: „Adja meg a paraméter értékét: arr”. Mi történt?
- A programnak jelszó kell.
+ Elgépelted az `ar` mező nevét.
- Üres a tábla.
- Hiányzik a rendezés.
= Az ismeretlen nevet az Access paraméternek tekinti.
%% racs webshop
Mennyibe kerülne minden termék **15% kedvezménnyel**, egész forintra kerekítve? A név, az eredeti ár és az `Akciós` nevű új oszlop jelenjen meg!
```racs
T termek
nev
ar
Akciós: Round([ar]*0,85;0)
```
nevek: Akciós
~ 15% kedvezmény után az ár 85%-a marad.
%% racs mozi
Írd ki a filmek hosszát **óra és perc** alakban, két külön oszlopban! A `cim`, az `Óra` és a `Perc` oszlop kell.
```racs
T film
cim
Óra: [perc]\60
Perc: [perc] Mod 60
```
nevek: Óra, Perc
~ Hányszor fér bele a 60 a hosszba? Mennyi marad?
%% racs konyvtar
Mely kölcsönzések tartottak **40 napnál tovább**? A könyv címe és a `Napok` oszlop jelenjen meg, a leghosszabbal kezdve!
```racs
T kolcsonzes, konyv
cim
Napok: [visszahozta]-[kivitel] @desc | >40
```
nevek: Napok
~ A visszahozatal és a kivitel dátumának különbsége adja a napokat.
%% racs menhely
Az adatlapokra ilyen felirat kell: **`Kormos (kutya)`**. Készítsd el `Felirat` néven az oltott állatokhoz!
```racs
T allat
Felirat: [nev] & " (" & [faj] & ")"
oltott @hid | Igaz
```
nevek: Felirat
~ Az összefűzés jele az `&`, a zárójel és a szóköz idézőjelek közé kerül.
%% racs mozi fo
Melyik **három vetítés** hozta a legtöbb bevételt? A **film címe**, a **dátum** és a `Bevétel` oszlop jelenjen meg! Csak azokat a vetítéseket vedd figyelembe, amelyeken a terem **legfeljebb 90 százalékig** telt meg.
```racs
T film, vetites, terem
cim
datum
Bevétel: [jegyar]*[nezo] @desc
Arány: [nezo]/[ferohely] @hid | <=0,9
TOP 3
```
nevek: Bevétel
~ Bevétel: a jegyár és a nézőszám szorzata.
~ A teltséghez a terem férőhelye is kell, az a harmadik táblában van.
