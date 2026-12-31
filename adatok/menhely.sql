-- Állatmenhely: Egy menhely lakói, a gondozók (mindenkinek lehet mentora egy másik gondozó) és az örökbefogadások 2024 eleje óta.
-- Importálás: phpMyAdmin > Importálás > fájl kiválasztása > Indítás. A szkript az adatbázist is létrehozza.

CREATE DATABASE IF NOT EXISTS menhely
  DEFAULT CHARACTER SET utf8 COLLATE utf8_hungarian_ci;
USE menhely;

CREATE TABLE gondozo (
  id INT NOT NULL AUTO_INCREMENT,
  nev VARCHAR(50),
  kezdes DATE,
  mentorid INT,
  PRIMARY KEY (id),
  FOREIGN KEY (mentorid) REFERENCES gondozo(id)
);

CREATE TABLE allat (
  id INT NOT NULL AUTO_INCREMENT,
  nev VARCHAR(30),
  faj VARCHAR(20),
  nem VARCHAR(10),
  szuletett DATE,
  erkezett DATE,
  tomeg DOUBLE,
  oltott BOOLEAN,
  gondozoid INT,
  PRIMARY KEY (id),
  FOREIGN KEY (gondozoid) REFERENCES gondozo(id)
);

CREATE TABLE orokbefogadas (
  id INT NOT NULL AUTO_INCREMENT,
  allatid INT,
  gazda VARCHAR(50),
  datum DATE,
  adomany INT,
  PRIMARY KEY (id),
  FOREIGN KEY (allatid) REFERENCES allat(id)
);

INSERT INTO gondozo (id, nev, kezdes, mentorid) VALUES
  (1, 'Fehér Ágnes', '2015-03-01', NULL),
  (2, 'Katona Péter', '2017-06-15', 1),
  (3, 'Sipos Réka', '2019-09-01', 1),
  (4, 'Gulyás Márk', '2021-02-10', 2),
  (5, 'Balázs Nóra', '2022-05-02', 2),
  (6, 'Orsós Dávid', '2023-10-01', 3),
  (7, 'Ács Lili', '2025-01-15', 5),
  (8, 'Rácz Tamás', '2025-11-03', NULL);

INSERT INTO allat (id, nev, faj, nem, szuletett, erkezett, tomeg, oltott, gondozoid) VALUES
  (1, 'Mirci', 'macska', 'hím', '2018-09-13', '2024-01-08', 4.3, 1, 6),
  (2, 'Bella', 'kutya', 'hím', '2015-09-04', '2024-01-16', 7.9, 0, 4),
  (3, 'Mázli', 'kutya', 'nőstény', '2021-02-02', '2024-01-23', 20.8, 0, 7),
  (4, 'Kormos', 'kutya', 'nőstény', '2020-08-11', '2024-01-28', 16.7, 1, 4),
  (5, 'Ropi', 'kutya', 'hím', '2019-01-06', '2024-01-28', 6.7, 1, 5),
  (6, 'Berci', 'kutya', 'nőstény', '2020-12-28', '2024-02-22', 8.7, 1, 2),
  (7, 'Bogáncs', 'kutya', 'nőstény', '2017-06-14', '2024-03-08', 7, 1, 2),
  (8, 'Tüsi', 'nyúl', 'nőstény', '2020-01-12', '2024-04-06', 1.3, 1, NULL),
  (9, 'Süti', 'kutya', 'nőstény', '2019-09-26', '2024-04-14', 10, 1, 7),
  (10, 'Pajti', 'kutya', 'hím', '2021-10-31', '2024-05-03', 25.1, 1, 4),
  (11, 'Fickó', 'kutya', 'hím', '2020-02-10', '2024-05-17', 20.9, 0, NULL),
  (12, 'Fifi', 'kutya', 'nőstény', '2017-03-07', '2024-05-30', 24.9, 0, 4),
  (13, 'Nyafi', 'macska', 'nőstény', '2018-07-26', '2024-05-31', 6, 1, 1),
  (14, 'Morzsi', 'kutya', 'nőstény', '2022-06-02', '2024-06-16', 20.6, 1, 5),
  (15, 'Kormi', 'macska', 'nőstény', '2021-04-14', '2024-07-03', 3.3, 1, 7),
  (16, 'Szotyi', 'macska', 'hím', '2018-02-04', '2024-07-11', 6.1, 0, 7),
  (17, 'Buksi', 'kutya', 'nőstény', '2015-11-21', '2024-07-13', 19.9, 1, NULL),
  (18, 'Csoki', 'kutya', 'nőstény', '2021-09-13', '2024-08-19', 36.8, 1, 4),
  (19, 'Szultán', 'macska', 'hím', '2020-11-08', '2024-09-26', 6.2, 1, 7),
  (20, 'Rex', 'kutya', 'hím', '2021-08-02', '2024-10-24', 17.2, 1, 2),
  (21, 'Málna', 'kutya', 'hím', '2018-10-07', '2024-10-31', 32.5, 0, NULL),
  (22, 'Gombóc', 'macska', 'nőstény', '2016-04-10', '2024-11-01', 5.4, 1, 4),
  (23, 'Lukrécia', 'macska', 'nőstény', '2019-09-13', '2024-11-21', 5.9, 1, NULL),
  (24, 'Lola', 'kutya', 'hím', '2022-08-10', '2024-12-05', 16.2, 1, 4),
  (25, 'Tigris', 'macska', 'hím', '2023-12-04', '2024-12-06', 2.2, 1, 4),
  (26, 'Füles', 'macska', 'nőstény', '2023-01-31', '2024-12-08', 2.7, 1, 2),
  (27, 'Szimat', 'kutya', 'hím', '2019-12-26', '2024-12-10', 8.9, 1, 1),
  (28, 'Vacak', 'kutya', 'hím', '2022-11-05', '2025-01-21', 16.7, 1, 6),
  (29, 'Zsömi', 'kutya', 'nőstény', '2022-01-10', '2025-01-24', 35.6, 1, 7),
  (30, 'Hópihe', 'nyúl', 'hím', '2017-05-07', '2025-04-20', 1.6, 1, 4),
  (31, 'Folti', 'macska', 'hím', '2016-04-01', '2025-05-04', 2.9, 1, 6),
  (32, 'Pötyi', 'macska', 'nőstény', '2022-05-28', '2025-05-12', 3.5, 1, 3),
  (33, 'Tódor', 'kutya', 'nőstény', '2023-01-27', '2025-05-30', 10.7, 1, 3),
  (34, 'Öcsi', 'macska', 'nőstény', '2016-03-31', '2025-06-25', 5.6, 1, 7),
  (35, 'Vilma', 'macska', 'nőstény', '2020-07-24', '2025-07-08', 2.8, 1, 4),
  (36, 'Bársony', 'macska', 'hím', '2024-10-08', '2025-07-21', 3.3, 1, 3),
  (37, 'Tapsi', 'nyúl', 'nőstény', '2024-12-23', '2025-07-24', 2.8, 1, 2),
  (38, 'Mogyi', 'kutya', 'nőstény', '2021-06-03', '2025-07-31', 21.2, 1, 4),
  (39, 'Cirmi', 'macska', 'nőstény', '2023-10-10', '2025-09-16', 5.9, 1, 4),
  (40, 'Szikra', 'kutya', 'nőstény', '2017-10-13', '2025-09-18', 24.3, 1, NULL),
  (41, 'Füge', 'kutya', 'hím', '2018-07-28', '2025-09-23', 15.4, 0, 6),
  (42, 'Rozi', 'kutya', 'hím', '2019-03-30', '2025-10-03', 32.2, 0, 5),
  (43, 'Micó', 'macska', 'nőstény', '2024-05-01', '2025-12-19', 1.8, 1, 1),
  (44, 'Pamacs', 'macska', 'hím', '2023-11-18', '2025-12-22', 3.1, 0, 2),
  (45, 'Maxi', 'kutya', 'nőstény', '2023-03-28', '2026-01-02', 17.6, 1, 1),
  (46, 'Dió', 'kutya', 'hím', '2023-12-18', '2026-01-08', 18.5, 1, 3),
  (47, 'Hógolyó', 'kutya', 'hím', '2024-12-17', '2026-01-29', 35.9, 1, NULL),
  (48, 'Bandi', 'kutya', 'hím', '2020-01-21', '2026-01-30', 37.4, 1, 6),
  (49, 'Bodri', 'kutya', 'hím', '2017-04-18', '2026-03-26', 32.4, 0, 4),
  (50, 'Panka', 'kutya', 'hím', '2019-07-19', '2026-03-31', 25.6, 1, 6),
  (51, 'Répa', 'nyúl', 'hím', '2021-04-01', '2026-04-02', 1.2, 0, 4),
  (52, 'Árnyék', 'macska', 'hím', '2025-09-29', '2026-04-25', 5.1, 1, 3);

INSERT INTO orokbefogadas (id, allatid, gazda, datum, adomany) VALUES
  (1, 2, 'Németh Máté', '2024-03-17', 9000),
  (2, 3, 'Oláh Nóra', '2024-04-17', 20000),
  (3, 8, 'László Ákos', '2024-04-28', NULL),
  (4, 5, 'Horváth Botond', '2024-04-29', 28000),
  (5, 12, 'Balázs Kata', '2024-06-13', 25000),
  (6, 11, 'László Botond', '2024-07-10', 24000),
  (7, 1, 'Kiss Ákos', '2024-08-02', NULL),
  (8, 4, 'Kocsis Zoé', '2024-09-10', 20000),
  (9, 13, 'Bíró Balázs', '2024-10-02', 16000),
  (10, 25, 'Nagy Léna', '2024-12-22', NULL),
  (11, 15, 'Oláh Máté', '2024-12-28', 30000),
  (12, 17, 'László Zoé', '2025-01-07', 15000),
  (13, 18, 'László Botond', '2025-03-30', 18000),
  (14, 26, 'Kiss Ákos', '2025-04-17', 15000),
  (15, 21, 'László Ákos', '2025-05-09', 23000),
  (16, 22, 'Kiss Ákos', '2025-06-25', 30000),
  (17, 24, 'Horváth Botond', '2025-07-17', 9000),
  (18, 34, 'Bíró Balázs', '2025-10-10', NULL),
  (19, 37, 'Nagy Léna', '2025-10-11', 23000),
  (20, 41, 'Tóth Réka', '2026-01-14', 13000),
  (21, 40, 'Horváth Botond', '2026-02-12', 15000),
  (22, 39, 'László Botond', '2026-03-18', 5000),
  (23, 43, 'Oláh Máté', '2026-04-24', 14000),
  (24, 42, 'Fehér Dorina', '2026-05-12', 28000);

