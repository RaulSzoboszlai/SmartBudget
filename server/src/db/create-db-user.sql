-- SmartBudget: creează userul MySQL comun al echipei (rulează O SINGURĂ DATĂ, ca root).
--
-- Credențiale folosite de toată echipa în server/.env:
--   DB_USER=smartbudget
--   DB_PASSWORD=smartbudget
--
-- Cum îl rulezi (alege una):
--   * MySQL Workbench / phpMyAdmin (XAMPP): deschide fișierul și execută-l ca root.
--   * Linie de comandă, din rădăcina proiectului (merge în PowerShell și în cmd):
--       MySQL 8 (Windows), cere parola de root:
--         & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e "source server/src/db/create-db-user.sql"
--       XAMPP (MariaDB, root fără parolă):
--         & "C:\xampp\mysql\bin\mysql.exe" -u root -e "source server/src/db/create-db-user.sql"
--     (În cmd, fără "&" la început. În PowerShell nu folosi "<": nu e suportat.)
--
-- După asta: npm run db:init (creează baza smartbudget, tabelele și datele demo).
-- Merge pe MySQL 8 și MariaDB 10.4+. Poate fi rulat de mai multe ori fără erori.

CREATE USER IF NOT EXISTS 'smartbudget'@'localhost' IDENTIFIED BY 'smartbudget';
CREATE USER IF NOT EXISTS 'smartbudget'@'127.0.0.1' IDENTIFIED BY 'smartbudget';

-- Drepturi doar pe baza aplicației (inclusiv CREATE/DROP pentru npm run db:init).
GRANT ALL PRIVILEGES ON smartbudget.* TO 'smartbudget'@'localhost';
GRANT ALL PRIVILEGES ON smartbudget.* TO 'smartbudget'@'127.0.0.1';

FLUSH PRIVILEGES;
