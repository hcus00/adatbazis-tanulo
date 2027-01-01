# Autókölcsönző
szint: e
db: autoberlo
ido: 70
Egy autókölcsönző 2026 első hónapjainak bérléseit tároljuk. Amíg egy autó az ügyfélnél van, a bérlés `vege` és `km` mezője üres. A bérlés első és utolsó napja is számít, tehát a napok száma a két dátum különbségénél eggyel több. A díj a napok számának és a napidíjnak a szorzata.

%% sql autoberlo 2zold
Listázza ki a **hibrid** és az **elektromos** autók rendszámát, márkáját, típusát és napidíját, a legolcsóbbal kezdve!
```sql
SELECT rendszam, marka, tipus, napidij
FROM auto
WHERE uzemanyag IN ('hibrid', 'elektromos')
ORDER BY napidij;
```

%% sql autoberlo 3kint
Kiknél van **még kint** autó? Az ügyfél neve és városa, az autó márkája és típusa, valamint a bérlés első napja jelenjen meg, ez utóbbi szerint növekvő sorrendben!
```sql
SELECT nev, varos, marka, tipus, kezdete
FROM ugyfel
  INNER JOIN berles ON ugyfel.id = berles.ugyfelid
  INNER JOIN auto ON berles.rendszam = auto.rendszam
WHERE vege IS NULL
ORDER BY kezdete;
```

%% sql autoberlo 4bevetel
Mennyi bevétel származott az egyes **márkák** már **lezárt** bérléseiből? A márka és a bevétel jelenjen meg, az utóbbi szerint csökkenő sorrendben! (Segítségül: a `DATEDIFF(későbbi, korábbi)` függvény két dátum különbségét adja napokban.)
```sql
SELECT marka, SUM((DATEDIFF(vege, kezdete) + 1) * napidij) AS bevetel
FROM auto INNER JOIN berles ON auto.rendszam = berles.rendszam
WHERE vege IS NOT NULL
GROUP BY marka
ORDER BY bevetel DESC;
```

%% sql autoberlo 5hosszu
Kik vezettek a bérléseik során **összesen több mint 8000 kilométert**? A nevük és a megtett kilométerek száma jelenjen meg! Két ügyfelet is hívhatnak ugyanúgy.
```sql
SELECT nev, SUM(km) AS osszes
FROM ugyfel INNER JOIN berles ON ugyfel.id = berles.ugyfelid
GROUP BY ugyfel.id, nev
HAVING SUM(km) > 8000;
```

%% sql autoberlo 6raktar
Melyik autókat **nem bérelte ki** még soha senki? A rendszámuk, a márkájuk és a típusuk jelenjen meg!
```sql
SELECT auto.rendszam, marka, tipus
FROM auto LEFT JOIN berles ON auto.rendszam = berles.rendszam
WHERE berles.id IS NULL;
```

%% sql autoberlo 7het
Üzemanyagfajtánként a lezárt bérlések **hány százaléka** tartott **egy hétnél tovább**, vagyis több mint 7 napig? Az üzemanyag és a százalék jelenjen meg, az utóbbi **egy tizedesre** kerekítve, `szazalek` néven! (Segítségül: az `IF(feltétel, érték1, érték2)` függvény az első értéket adja, ha a feltétel igaz, különben a másodikat.)
```sql
SELECT uzemanyag, ROUND(SUM(IF(DATEDIFF(vege, kezdete) + 1 > 7, 1, 0)) / COUNT(*) * 100, 1) AS szazalek
FROM auto INNER JOIN berles ON auto.rendszam = berles.rendszam
WHERE vege IS NOT NULL
GROUP BY uzemanyag;
```
nevek: szazalek

%% sql autoberlo 8dizel
Kik azok az ügyfelek, akik **soha nem béreltek dízel** autót? A nevük és a városuk jelenjen meg, név szerint ábécérendben! Azok is szerepeljenek, akik egyáltalán nem béreltek.
```sql
SELECT nev, varos
FROM ugyfel
WHERE id NOT IN (
  SELECT ugyfelid
  FROM berles INNER JOIN auto ON berles.rendszam = auto.rendszam
  WHERE uzemanyag = 'dízel'
)
ORDER BY nev;
```

%% sql autoberlo 9atlag
Melyik autók napidíja **magasabb az átlagosnál**, és gyártották őket **2022 után**? A rendszám, a típus és a napidíj jelenjen meg!
```sql
SELECT rendszam, tipus, napidij
FROM auto
WHERE gyartva > 2022 AND napidij > (SELECT AVG(napidij) FROM auto);
```

%% sql autoberlo 10kezdo
Kik béreltek autót úgy, hogy a bérlés első napján **még 1500 napja sem** volt jogosítványuk? A nevük és a jogosítvány megszerzésének napja jelenjen meg, mindenki csak egyszer!
```sql
SELECT DISTINCT nev, jogositvany
FROM ugyfel INNER JOIN berles ON ugyfel.id = berles.ugyfelid
WHERE DATEDIFF(kezdete, jogositvany) < 1500;
```
