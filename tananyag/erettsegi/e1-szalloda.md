# Szállodai foglalások
szint: e
db: szalloda
ido: 70
Egy szálloda 2026 tavaszi és nyár eleji foglalásait tároljuk. Egy foglalás egy szobára szól az érkezés napjától a távozás napjáig, az éjszakák száma tehát a két dátum különbsége. Az országok neve magyarul szerepel. Két azonos nevű vendég nincs az adatbázisban.

%% sql szalloda 2csaladi
Melyik szobák **legalább 3 férőhelyesek**, és kerülnek **40 000 forintnál kevesebbe** egy éjszakára? A szobaszámot, a típust és az árat jelenítse meg, ár szerint növekvő, azon belül szobaszám szerint növekvő sorrendben!
```sql
SELECT szam, tipus, ar
FROM szoba
WHERE ferohely >= 3 AND ar < 40000
ORDER BY ar, szam;
```

%% sql szalloda 3majus
Készítsen lekérdezést, amely a **nem magyarországi** vendégek **2026 májusában** kezdődő foglalásait adja meg! A vendég neve, az országa és az érkezés napja jelenjen meg!
```sql
SELECT nev, orszag, erkezes
FROM vendeg INNER JOIN foglalas ON vendeg.id = foglalas.vendegid
WHERE orszag <> 'Magyarország' AND erkezes BETWEEN '2026-05-01' AND '2026-05-31';
```

%% sql szalloda 4orszagok
Országonként **hány különböző vendég** foglalt szobát? Az ország és a vendégek száma jelenjen meg! Aki többször is foglalt, azt csak egyszer számolja!
```sql
SELECT orszag, COUNT(DISTINCT vendegid) AS vendegek
FROM vendeg INNER JOIN foglalas ON vendeg.id = foglalas.vendegid
GROUP BY orszag;
```

%% sql szalloda 5szamla
Melyik volt az **öt legdrágább** foglalás? A vendég neve, a szobaszám és a fizetendő összeg jelenjen meg! A szoba ára éjszakánként értendő. Ha reggelit is kértek, ahhoz **fejenként és éjszakánként 3500 forint** jön. A számított mező neve `fizetendo` legyen! (Segítségül: a `DATEDIFF(későbbi, korábbi)` függvény két dátum különbségét adja napokban.) (Segítségül: az `IF(feltétel, érték1, érték2)` függvény az első értéket adja, ha a feltétel igaz, különben a másodikat.)
```sql
SELECT nev, szam,
  DATEDIFF(tavozas, erkezes) * (ar + IF(reggeli, fo * 3500, 0)) AS fizetendo
FROM vendeg
  INNER JOIN foglalas ON vendeg.id = foglalas.vendegid
  INNER JOIN szoba ON foglalas.szobaid = szoba.id
ORDER BY fizetendo DESC
LIMIT 5;
```
nevek: fizetendo

%% sql szalloda 6reggeli
Szobatípusonként a foglalások **mekkora hányadában** kértek reggelit? A típus és az arány jelenjen meg, az arány kerekítés nélkül, 0 és 1 közötti számként! (Segítségül: az `IF(feltétel, érték1, érték2)` függvény az első értéket adja, ha a feltétel igaz, különben a másodikat.)
```sql
SELECT tipus, SUM(IF(reggeli, 1, 0)) / COUNT(*) AS arany
FROM szoba INNER JOIN foglalas ON szoba.id = foglalas.szobaid
GROUP BY tipus;
```

%% sql szalloda 7ures
Melyik szobákba **nem érkezett senki** 2026 **márciusában**? Egészítse ki a kérdőjelek helyén a lekérdezést, és a teljes lekérdezést adja be! Akkor is érdemes beadni, ha nem működik hibátlanul.
```sql
SELECT szam, tipus
FROM szoba
WHERE id NOT IN (
  SELECT szobaid
  FROM foglalas
  WHERE erkezes BETWEEN '2026-03-01' AND '2026-03-31'
);
```
```start
SELECT szam, tipus
FROM szoba
WHERE id NOT IN (???);
```

%% sql szalloda 8torzs
Kik foglaltak **legalább 5 alkalommal** úgy, hogy összesen **több éjszakát** töltöttek a szállodában, mint **Őri Botond**? A nevük és az éjszakáik száma jelenjen meg, név szerint ábécérendben!
```sql
SELECT nev, SUM(DATEDIFF(tavozas, erkezes)) AS ejszakak
FROM vendeg INNER JOIN foglalas ON vendeg.id = foglalas.vendegid
GROUP BY vendeg.id, nev
HAVING COUNT(*) >= 5 AND SUM(DATEDIFF(tavozas, erkezes)) > (
  SELECT SUM(DATEDIFF(tavozas, erkezes))
  FROM vendeg INNER JOIN foglalas ON vendeg.id = foglalas.vendegid
  WHERE nev = 'Őri Botond'
)
ORDER BY nev;
```
kell: select[\s\S]*select || Őri Botond éjszakáinak számát segédlekérdezés számolja ki!

%% sql szalloda 9parja
Melyik szobák **típusa és férőhelyeinek száma** is megegyezik a **101-es** szobáéval? A szobaszám, az emelet és az ár jelenjen meg, a 101-es szoba ne!
```sql
SELECT mas.szam, mas.emelet, mas.ar
FROM szoba AS a INNER JOIN szoba AS mas ON a.tipus = mas.tipus AND a.ferohely = mas.ferohely
WHERE a.szam = 101 AND mas.szam <> 101;
```
