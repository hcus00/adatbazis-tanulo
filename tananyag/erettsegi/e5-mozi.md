# Filmszínház
szint: e
db: mozi
ido: 70
Egy öttermes mozi 2026 márciusi műsorát ismerjük. Minden vetítésnél tároljuk a jegy árát és a nézők számát. Ugyanazt a filmet általában több teremben és több időpontban is vetítik.

%% sql mozi 2hosszu
Listázza ki azoknak a **szinkronos** filmeknek a címét, műfaját és hosszát, amelyek **legalább 2 órásak**, a leghosszabbal kezdve!
```sql
SELECT cim, mufaj, perc
FROM film
WHERE szinkronos = 1 AND perc >= 120
ORDER BY perc DESC;
```

%% sql mozi 3latabar
Mit vetítettek a **Latabár** teremben **19 órától**? A film címe, a vetítés napja és a kezdés időpontja jelenjen meg, nap szerint növekvő sorrendben!
```sql
SELECT cim, datum, kezdes
FROM film
  INNER JOIN vetites ON film.id = vetites.filmid
  INNER JOIN terem ON vetites.teremid = terem.id
WHERE nev = 'Latabár' AND kezdes >= '19:00'
ORDER BY datum;
```

%% sql mozi 4korhatar
**Korhatáronként** hány film van, és milyen hosszú a leghosszabb közülük? A korhatár, a filmek száma és a leghosszabb film hossza jelenjen meg!
```sql
SELECT korhatar, COUNT(*) AS filmek, MAX(perc) AS leghosszabb
FROM film
GROUP BY korhatar;
```

%% sql mozi 5siker
Melyik **három film** hozta a **legtöbb bevételt**? A cím és a bevétel jelenjen meg! Egy vetítés bevétele a jegyár és a nézők számának szorzata.
```sql
SELECT cim, SUM(jegyar * nezo) AS bevetel
FROM film INNER JOIN vetites ON film.id = vetites.filmid
GROUP BY film.id, cim
ORDER BY bevetel DESC
LIMIT 3;
```

%% sql mozi 6telt
Termenként átlagosan a férőhelyek **hány százaléka** telt meg? A terem neve és a `telitettseg` nevű számított mező jelenjen meg! A nézők összes számát ossza el az összes vetítés férőhelyeinek összegével, és a százalékot kerekítse **egy tizedesre**!
```sql
SELECT nev, ROUND(SUM(nezo) / SUM(ferohely) * 100, 1) AS telitettseg
FROM terem INNER JOIN vetites ON terem.id = vetites.teremid
GROUP BY terem.id, nev;
```
nevek: telitettseg

%% sql mozi 7mindenhol
Melyik filmeket vetítették **legalább négy különböző** teremben? A cím és a termek száma jelenjen meg!
```sql
SELECT cim, COUNT(DISTINCT teremid) AS termek
FROM film INNER JOIN vetites ON film.id = vetites.filmid
GROUP BY film.id, cim
HAVING COUNT(DISTINCT teremid) >= 4;
```

%% sql mozi 8javor
Melyik filmeket **nem vetítették** a **Jávor** teremben? A címük jelenjen meg ábécérendben! Azok a filmek is szerepeljenek, amelyeket egyszer sem vetítettek.
```sql
SELECT cim
FROM film
WHERE id NOT IN (
  SELECT filmid
  FROM vetites INNER JOIN terem ON vetites.teremid = terem.id
  WHERE nev = 'Jávor'
)
ORDER BY cim;
```

%% sql mozi 9nagyi
Melyik vetítésekre váltottak **több jegyet**, mint a „**Nagyi titkos élete**” című film **legnézettebb** vetítésére? A film címe, a vetítés napja és a nézők száma jelenjen meg!
```sql
SELECT cim, datum, nezo
FROM film INNER JOIN vetites ON film.id = vetites.filmid
WHERE nezo > (
  SELECT MAX(nezo)
  FROM film INNER JOIN vetites ON film.id = vetites.filmid
  WHERE cim = 'Nagyi titkos élete'
);
```
