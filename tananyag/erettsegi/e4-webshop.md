# Iskolaszer webáruház
szint: e
db: webshop
ido: 70
Egy iskolaszereket árusító webáruház 2026. januártól májusig leadott rendeléseit tároljuk. Egy rendelésben több tétel is lehet, mindegyik egy-egy termék adott darabszámmal. A `fizetve` mező üres, ha a rendelést még nem egyenlítették ki.

%% sql webshop 2iskola
Listázza ki azoknak a **budapesti** vevőknek a nevét és e-mail-címét, akiknek a címe **`iskola.example` végű**! A lista legyen név szerint ábécérendben!
```sql
SELECT nev, email
FROM vevo
WHERE varos = 'Budapest' AND email LIKE '%iskola.example'
ORDER BY nev;
```

%% sql webshop 3bagoly
Kik rendeltek 2026 **áprilisában este 8 után**, vagyis 20:00-kor vagy később? A vevő neve, a rendelés napja és időpontja jelenjen meg!
```sql
SELECT nev, datum, ido
FROM vevo INNER JOIN rendeles ON vevo.id = rendeles.vevoid
WHERE MONTH(datum) = 4 AND ido >= '20:00';
```

%% sql webshop 4fuzet
Ki vett már **füzetet**, vagyis `füzet` kategóriájú terméket? A vevők neve és városa jelenjen meg, mindenki csak egyszer!
```sql
SELECT DISTINCT vevo.nev, varos
FROM vevo
  INNER JOIN rendeles ON vevo.id = rendeles.vevoid
  INNER JOIN tetel ON rendeles.id = tetel.rendelesid
  INNER JOIN termek ON tetel.termekid = termek.id
WHERE kategoria = 'füzet';
```


%% sql webshop 5legtobb
Melyik volt a **három legnagyobb értékű** rendelés? A rendelés azonosítója, a napja és az értéke jelenjen meg!
```sql
SELECT rendeles.id, datum, SUM(db * ar) AS ertek
FROM rendeles
  INNER JOIN tetel ON rendeles.id = tetel.rendelesid
  INNER JOIN termek ON tetel.termekid = termek.id
GROUP BY rendeles.id, datum
ORDER BY ertek DESC
LIMIT 3;
```

%% sql webshop 6keves
Melyik termékekből rendeltek **összesen többet**, mint amennyi most **raktáron van**? A termék neve, a készlet és a rendelt mennyiség jelenjen meg!
```sql
SELECT nev, keszlet, SUM(db) AS rendelt
FROM termek INNER JOIN tetel ON termek.id = tetel.termekid
GROUP BY termek.id, nev, keszlet
HAVING SUM(db) > keszlet;
```

%% sql webshop 7tartozas
Havonta a rendelések **mekkora hányadát** nem fizették még ki? A hónap sorszáma és az arány jelenjen meg, az utóbbi `arany` néven, kerekítés nélkül, 0 és 1 közötti számként! (Segítségül: az `IF(feltétel, érték1, érték2)` függvény az első értéket adja, ha a feltétel igaz, különben a másodikat.)
```sql
SELECT MONTH(datum) AS honap, SUM(IF(fizetve IS NULL, 1, 0)) / COUNT(*) AS arany
FROM rendeles
GROUP BY MONTH(datum);
```
nevek: arany

%% sql webshop 8nemvett
Melyik vevők **nem adtak le egyetlen rendelést sem**? A nevük és a városuk jelenjen meg!
```sql
SELECT nev, varos
FROM vevo LEFT JOIN rendeles ON vevo.id = rendeles.vevoid
WHERE rendeles.id IS NULL;
```

%% sql webshop 9egyutt
Melyik termékeket rendelték **ugyanabban a rendelésben**, amelyikben **Számológép** is volt? A termékek neve jelenjen meg ábécérendben, mindegyik csak egyszer! A Számológép ne szerepeljen!
```sql
SELECT DISTINCT nev
FROM termek INNER JOIN tetel ON termek.id = tetel.termekid
WHERE nev <> 'Számológép' AND rendelesid IN (
  SELECT rendelesid
  FROM termek INNER JOIN tetel ON termek.id = tetel.termekid
  WHERE nev = 'Számológép'
)
ORDER BY nev;
```

%% sql webshop 10masodik
Melyik a webáruház **második legdrágább** terméke? A neve és az ára jelenjen meg! Kihasználhatja, hogy nincs két egyforma árú a legdrágábbak között. (Segítségül: a `LIMIT 4,2` az első 4 rekordot kihagyja, majd 2 rekordot jelenít meg.)
```sql
SELECT nev, ar
FROM termek
ORDER BY ar DESC
LIMIT 1, 1;
```
