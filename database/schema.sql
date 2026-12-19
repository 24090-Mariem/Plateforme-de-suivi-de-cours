-- PIS3 : schéma de la base de données (structure uniquement, sans données)
-- Installation : mysql -u root -p school_db < database/schema.sql
-- Puis créez le premier administrateur : npm run create-admin
-- Base existante créée avant ce schéma : utilisez plutôt npm run migrate-db


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `administrateur` (
  `id_admin` int NOT NULL AUTO_INCREMENT,
  `nom` varchar(100) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `mot_de_passe` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`id_admin`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `emploi_seance` (
  `id_seance` int NOT NULL AUTO_INCREMENT,
  `id_groupe` int NOT NULL,
  `id_professeur` int NOT NULL,
  `code_matiere` varchar(20) NOT NULL,
  `id_salle` int NOT NULL,
  `id_periode` int NOT NULL,
  `jour` varchar(10) NOT NULL,
  `type_seance` enum('CM','TD','TP') NOT NULL DEFAULT 'CM',
  `id_semaine` int NOT NULL,
  PRIMARY KEY (`id_seance`),
  UNIQUE KEY `uq_creneau_salle` (`id_semaine`,`jour`,`id_periode`,`id_salle`),
  UNIQUE KEY `uq_creneau_professeur` (`id_semaine`,`jour`,`id_periode`,`id_professeur`),
  UNIQUE KEY `uq_creneau_groupe` (`id_semaine`,`jour`,`id_periode`,`id_groupe`),
  KEY `id_groupe` (`id_groupe`),
  KEY `id_professeur` (`id_professeur`),
  KEY `code_matiere` (`code_matiere`),
  KEY `id_salle` (`id_salle`),
  KEY `id_periode` (`id_periode`),
  KEY `fk_emploi_seance_semaines` (`id_semaine`),
  CONSTRAINT `fk_emploi_seance_semaines` FOREIGN KEY (`id_semaine`) REFERENCES `semaines` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_es_groupe` FOREIGN KEY (`id_groupe`) REFERENCES `groupe` (`id_groupe`) ON DELETE RESTRICT,
  CONSTRAINT `fk_es_matiere` FOREIGN KEY (`code_matiere`) REFERENCES `matiere` (`code`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_es_periode` FOREIGN KEY (`id_periode`) REFERENCES `periode` (`id_periode`) ON DELETE RESTRICT,
  CONSTRAINT `fk_es_professeur` FOREIGN KEY (`id_professeur`) REFERENCES `professeur` (`id_professeur`) ON DELETE RESTRICT,
  CONSTRAINT `fk_es_salle` FOREIGN KEY (`id_salle`) REFERENCES `salle` (`id_salle`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `etudiant` (
  `id_etudiant` int NOT NULL AUTO_INCREMENT,
  `matricule` varchar(50) DEFAULT NULL,
  `nom` varchar(100) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `departement` varchar(20) NOT NULL,
  `niveau` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `mot_de_passe` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`id_etudiant`),
  UNIQUE KEY `matricule` (`matricule`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `etudiant_groupe` (
  `id_etudiant` int NOT NULL,
  `id_groupe` int NOT NULL,
  PRIMARY KEY (`id_etudiant`,`id_groupe`),
  KEY `id_groupe` (`id_groupe`),
  CONSTRAINT `fk_eg_etudiant` FOREIGN KEY (`id_etudiant`) REFERENCES `etudiant` (`id_etudiant`) ON DELETE CASCADE,
  CONSTRAINT `fk_eg_groupe` FOREIGN KEY (`id_groupe`) REFERENCES `groupe` (`id_groupe`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `groupe` (
  `id_groupe` int NOT NULL AUTO_INCREMENT,
  `nom` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `id_chef` int DEFAULT NULL,
  PRIMARY KEY (`id_groupe`),
  KEY `id_chef` (`id_chef`),
  CONSTRAINT `fk_groupe_chef` FOREIGN KEY (`id_chef`) REFERENCES `etudiant` (`id_etudiant`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `matiere` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(6) NOT NULL,
  `nom` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_matiere_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `matiere_groupe` (
  `id` int NOT NULL AUTO_INCREMENT,
  `matiere_id` int NOT NULL,
  `groupe` int NOT NULL,
  `credit` decimal(4,2) NOT NULL,
  `nombre_horaire` int GENERATED ALWAYS AS ((`credit` * 25)) STORED,
  `total_CM` int DEFAULT '0',
  `total_TD` int DEFAULT '0',
  `total_TP` int DEFAULT '0',
  `realise_CM` int DEFAULT '0',
  `realise_TD` int DEFAULT '0',
  `realise_TP` int DEFAULT '0',
  `progression_CM` decimal(5,2) GENERATED ALWAYS AS (if((`total_CM` > 0),((`realise_CM` / `total_CM`) * 100),0)) STORED,
  `progression_TD` decimal(5,2) GENERATED ALWAYS AS (if((`total_TD` > 0),((`realise_TD` / `total_TD`) * 100),0)) STORED,
  `progression_TP` decimal(5,2) GENERATED ALWAYS AS (if((`total_TP` > 0),((`realise_TP` / `total_TP`) * 100),0)) STORED,
  PRIMARY KEY (`id`),
  KEY `matiere_id` (`matiere_id`),
  KEY `fk_mg_groupe` (`groupe`),
  CONSTRAINT `fk_mg_groupe` FOREIGN KEY (`groupe`) REFERENCES `groupe` (`id_groupe`) ON DELETE CASCADE,
  CONSTRAINT `fk_mg_matiere` FOREIGN KEY (`matiere_id`) REFERENCES `matiere` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_resets` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(50) NOT NULL,
  `role` enum('etudiant','professeur','administrateur') NOT NULL,
  `otp` varchar(6) NOT NULL,
  `expires_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `periode` (
  `id_periode` int NOT NULL AUTO_INCREMENT,
  `nom` varchar(10) NOT NULL,
  `heure_debut` time DEFAULT NULL,
  `heure_fin` time DEFAULT NULL,
  PRIMARY KEY (`id_periode`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `professeur` (
  `id_professeur` int NOT NULL AUTO_INCREMENT,
  `nom` varchar(100) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `mot_de_passe` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`id_professeur`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `professeur_matiere` (
  `id_pm` int NOT NULL AUTO_INCREMENT,
  `id_professeur` int NOT NULL,
  `id_matiere` int NOT NULL,
  PRIMARY KEY (`id_pm`),
  UNIQUE KEY `uq_professeur_matiere` (`id_professeur`,`id_matiere`),
  KEY `id_professeur` (`id_professeur`),
  KEY `id_matiere` (`id_matiere`),
  CONSTRAINT `fk_pm_matiere_groupe` FOREIGN KEY (`id_matiere`) REFERENCES `matiere_groupe` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pm_professeur` FOREIGN KEY (`id_professeur`) REFERENCES `professeur` (`id_professeur`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `salle` (
  `id_salle` int NOT NULL AUTO_INCREMENT,
  `nom_salle` varchar(50) DEFAULT NULL,
  `capacite` int DEFAULT NULL,
  PRIMARY KEY (`id_salle`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `seance_evaluation` (
  `id` int NOT NULL AUTO_INCREMENT,
  `id_seance` int NOT NULL,
  `id_groupe` int NOT NULL,
  `code_matiere` varchar(20) DEFAULT NULL,
  `type_seance` enum('CM','TD','TP') NOT NULL,
  `status` enum('effectuee','ratee') NOT NULL,
  `evaluee_par` int DEFAULT NULL,
  `date_evaluation` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `commentaire` text,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_seance_eval` (`id_seance`,`id_groupe`),
  KEY `idx_groupe_semaine` (`id_groupe`),
  KEY `fk_se_etudiant` (`evaluee_par`),
  CONSTRAINT `fk_se_etudiant` FOREIGN KEY (`evaluee_par`) REFERENCES `etudiant` (`id_etudiant`) ON DELETE SET NULL,
  CONSTRAINT `fk_se_groupe` FOREIGN KEY (`id_groupe`) REFERENCES `groupe` (`id_groupe`) ON DELETE CASCADE,
  CONSTRAINT `fk_se_seance` FOREIGN KEY (`id_seance`) REFERENCES `emploi_seance` (`id_seance`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `semaines` (
  `id` int NOT NULL AUTO_INCREMENT,
  `numSemaine` int DEFAULT NULL,
  `date_debut` date NOT NULL,
  `date_fin` date NOT NULL,
  `is_active` tinyint(1) DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_semaine_debut` (`date_debut`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

