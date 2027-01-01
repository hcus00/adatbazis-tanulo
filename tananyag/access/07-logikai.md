# Logikai műveletek
## ÉS: egymás mellett
Két feltétel **ugyanabban a sorban**: mindkettőnek teljesülnie kell. Kalocsai **és** 10.A osztályos diákok:
```racs konyvtar
T diak
nev
telepules | Kalocsa
osztaly | 10.A
```
Minél több ÉS feltétel van, annál **kevesebb** rekord marad.
## VAGY: egymás alatt
Két feltétel **külön sorban**: elég, ha az egyik teljesül. Kalocsai **vagy** bátyai diákok:
```racs konyvtar
T diak
nev
telepules | Kalocsa | Bátya
```
@kulcs Egy sorban: ÉS. Külön sorban: VAGY.
## Ugyanarra a mezőre két feltétel
Itt a cellán belül írjuk ki az `And`, `Or` szavakat. 90 percnél hosszabb, de 110-nél rövidebb filmek:
```racs mozi
T film
cim
perc | >90 And <110
```
A magyar nyelv becsapós: „Listázd a drámákat **és** a horrorokat!” Egyetlen film sem lehet egyszerre dráma is, horror is. A program filmenként kérdez: *dráma **vagy** horror?*
@hiba Üres eredmény, pedig kellene lennie benne valaminek || `"dráma" And "horror"`: egy mezőnek egyszerre csak egy értéke van, ezért ez soha nem teljesül. || Írj `Or`-t, vagy tedd külön sorokba a két értéket.
## ÉS és VAGY együtt
Kalocsai diákok a 9.A **vagy** a 9.B osztályból. A település feltételét **mindkét sorban** meg kell adni:
```racs konyvtar
T diak
nev
osztaly | 9.A | 9.B
telepules | Kalocsa | Kalocsa
```
Ha a második sorból kimarad a Kalocsa, akkor **az összes** 9.B osztályos megjelenik, bárhol lakik.
@kulcs A rács minden sora önálló feltételcsomag. Olvasd így: (első sor) VAGY (második sor).
Rövidebb megoldás, ha a két osztály egy cellába kerül: `"9.A" Or "9.B"`, mellette egyszer a Kalocsa.
## Mi erősebb?
SQL-ben az `AND` erősebb az `OR`-nál, ahogy a szorzás is az összeadásnál. Nézd meg a példák SQL-fordításában, hogyan segítenek a zárójelek!
## Összefoglalás
- ÉS: minden feltétel teljesül. VAGY: legalább egy teljesül.
- NEM (`Not`): az ellenkezőjére fordítja a feltételt.
- A közös feltételt minden vagy-sorban ismételd meg.
- A hétköznapi „és” felsorolásnál gyakran VAGY kapcsolatot jelent.

%% teszt
Két feltétel ugyanabban a Feltétel sorban áll, két különböző mező alatt. Mi köti össze őket?
+ ÉS
- VAGY
- NEM
- semmi, csak az első számít
= Az egy sorban álló feltételeknek egyszerre kell teljesülniük.
%% eredmeny
Add meg a lekérdezés eredményét!
abra: adatlap:mini.suti
```racs mini
T suti
nev
ar | <500
dios | | Igaz
```
%% teszt
„Listázd a 9.A és a 9.B osztályosokat!” Melyik feltétel jó az `osztaly` mezőben?
- `"9.A" And "9.B"`
+ `"9.A" Or "9.B"`
- `Not "9.A"`
- `Between "9.B" And "9.A"`
= Egy diák egyszerre csak egy osztályba jár, ezért VAGY kell.
%% teszt
Ugyanarra a táblára futtatsz két lekérdezést. Az egyikben A **és** B feltétel van, a másikban A **vagy** B. Melyik adhat több rekordot?
- az ÉS-es
+ a VAGY-os
- mindig ugyanannyit adnak
= A VAGY megengedőbb: ami az ÉS-nek megfelel, az a VAGY-nak is.
%% beiros
Egy szám mezőhöz ezt írtuk: `>5 And <8`. Hány **egész** szám felel meg neki?
+ 2 | kettő
~ Az 5 és a 8 nem tartozik bele.
= A 6 és a 7.
%% teszt
Az első sor: `faj` = kutya, `oltott` = Hamis. A „vagy” sor: `faj` = macska. Mit kapunk?
- az oltatlan kutyákat és az oltatlan macskákat
+ az oltatlan kutyákat és az összes macskát
- az összes kutyát és macskát
- semmit
= A második sorban nincs feltétel az oltásra, ezért minden macska megfelel.
%% racs mozi
Mely filmek **vígjátékok**, és **legfeljebb 100 percesek**? A címük és a hosszuk jelenjen meg!
```racs
T film
cim
perc | <=100
mufaj @hid | vígjáték
```
~ Két feltétel, mindkettőnek teljesülnie kell: egy sorba kerülnek.
%% racs menhely
Az örökbefogadási napra a **2 kg-nál könnyebb** és a **25 kg-nál nehezebb** állatok külön helyre kerülnek. Kik ők? Jelenjen meg a nevük, a fajuk és a tömegük!
```racs
T allat
nev
faj
tomeg | <2 Or >25
```
~ Lehet egy állat egyszerre 2 kg-nál könnyebb és 25 kg-nál nehezebb?
%% racs konyvtar
Keressük azokat a könyveket, amelyek **1900 előtt** jelentek meg, és **nem regények**! Cím, szerző és évszám kell.
```racs
T konyv
cim
szerzo
ev | <1900
mufaj @hid | <>"regény"
```
~ A tagadáshoz a `<>` jelet vagy a `Not` szót használhatod.
%% racs konyvtar hiba
A cél: a **kalocsai** diákok a **10.A vagy a 10.B** osztályból (név, osztály). A lekérdezés túl sok diákot ad. Miért?
```start
T diak
nev
osztaly | 10.A | 10.B
telepules @hid | Kalocsa
```
```racs
T diak
nev
osztaly | 10.A | 10.B
telepules @hid | Kalocsa | Kalocsa
```
hely: A „vagy” sor feltételei hiányosak.
~ Olvasd soronként: (10.A ÉS Kalocsa) VAGY (10.B).
%% racs menhely fo
Egy család **oltott**, **2024. január 1. után született** kutyát, vagy **bármilyen nyulat** szeretne. Jelenjen meg az állat neve, faja, születési dátuma és tömege, **név szerint** rendezve!
```racs
T allat
nev @asc
faj | kutya | nyúl
szuletett | >#2024. 01. 01.#
tomeg
oltott @hid | Igaz
```
~ Két feltételcsomag van: egy a kutyáknak, egy a nyulaknak.
~ Az első sorba három feltétel kerül, a másodikba egyetlen.
