-- MySQL dump 10.13  Distrib 8.0.43, for Win64 (x86_64)
--
-- Host: localhost    Database: web_ecd
-- ------------------------------------------------------
-- Server version	8.0.43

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

--
-- Table structure for table `cartitems`
--

DROP TABLE IF EXISTS `cartitems`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cartitems` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `clientId` int unsigned NOT NULL COMMENT 'ID do cliente (usuário)',
  `productId` int unsigned NOT NULL COMMENT 'ID do produto',
  `quantidade` int unsigned NOT NULL DEFAULT '1' COMMENT 'Quantidade do produto no carrinho',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_client_product` (`clientId`,`productId`),
  KEY `idx_clientId` (`clientId`),
  KEY `idx_productId` (`productId`)
) ENGINE=InnoDB AUTO_INCREMENT=35 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cartitems`
--

LOCK TABLES `cartitems` WRITE;
/*!40000 ALTER TABLE `cartitems` DISABLE KEYS */;
/*!40000 ALTER TABLE `cartitems` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `exchangecoupons`
--

DROP TABLE IF EXISTS `exchangecoupons`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `exchangecoupons` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(50) NOT NULL,
  `exchangeId` int unsigned NOT NULL,
  `clientId` int unsigned NOT NULL,
  `value` decimal(10,2) NOT NULL,
  `used` tinyint(1) NOT NULL DEFAULT '0',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `exchangecoupons`
--

LOCK TABLES `exchangecoupons` WRITE;
/*!40000 ALTER TABLE `exchangecoupons` DISABLE KEYS */;
/*!40000 ALTER TABLE `exchangecoupons` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `exchangeitems`
--

DROP TABLE IF EXISTS `exchangeitems`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `exchangeitems` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `exchangeId` int unsigned NOT NULL,
  `orderItemId` int unsigned NOT NULL,
  `productId` int unsigned NOT NULL,
  `quantidade` int unsigned NOT NULL,
  `motivo` text,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `exchangeId` (`exchangeId`),
  KEY `orderItemId` (`orderItemId`),
  CONSTRAINT `exchangeitems_ibfk_1` FOREIGN KEY (`exchangeId`) REFERENCES `exchanges` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `exchangeitems_ibfk_2` FOREIGN KEY (`orderItemId`) REFERENCES `orderitems` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=33 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `exchangeitems`
--

LOCK TABLES `exchangeitems` WRITE;
/*!40000 ALTER TABLE `exchangeitems` DISABLE KEYS */;
INSERT INTO `exchangeitems` VALUES (28,27,57,3,1,NULL,'2025-11-10 21:48:36','2025-11-10 21:48:36'),(29,28,58,2,1,NULL,'2025-11-10 21:49:48','2025-11-10 21:49:48'),(30,28,59,3,1,NULL,'2025-11-10 21:49:48','2025-11-10 21:49:48'),(31,29,60,2,1,NULL,'2025-11-10 22:06:10','2025-11-10 22:06:10'),(32,29,61,3,1,NULL,'2025-11-10 22:06:10','2025-11-10 22:06:10');
/*!40000 ALTER TABLE `exchangeitems` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `exchanges`
--

DROP TABLE IF EXISTS `exchanges`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `exchanges` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `orderId` int unsigned NOT NULL,
  `clientId` int unsigned NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'PENDENTE',
  `motivo` text NOT NULL,
  `observacoes` text,
  `couponGenerated` varchar(50) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `orderId` (`orderId`),
  CONSTRAINT `exchanges_ibfk_1` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=30 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `exchanges`
--

LOCK TABLES `exchanges` WRITE;
/*!40000 ALTER TABLE `exchanges` DISABLE KEYS */;
/*!40000 ALTER TABLE `exchanges` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orderitems`
--

DROP TABLE IF EXISTS `orderitems`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `orderitems` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `orderId` int unsigned NOT NULL,
  `productId` int unsigned NOT NULL,
  `titulo` varchar(150) NOT NULL,
  `quantidade` int unsigned NOT NULL,
  `valorUnitario` decimal(10,2) NOT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_orderitems_order` (`orderId`),
  KEY `fk_orderitems_product` (`productId`),
  CONSTRAINT `fk_orderitems_order` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_orderitems_product` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=62 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orderitems`
--

LOCK TABLES `orderitems` WRITE;
/*!40000 ALTER TABLE `orderitems` DISABLE KEYS */;
/*!40000 ALTER TABLE `orderitems` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `orders` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `clientId` int unsigned NOT NULL,
  `total` decimal(10,2) NOT NULL,
  `desconto` decimal(10,2) DEFAULT '0.00',
  `cupom` varchar(50) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'EM ABERTO',
  `paymentStatus` varchar(20) NOT NULL DEFAULT 'PENDENTE',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_orders_user` (`clientId`),
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`clientId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=46 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `titulo` varchar(150) NOT NULL,
  `artista` varchar(150) NOT NULL,
  `ano` int unsigned NOT NULL,
  `categoria` varchar(50) NOT NULL,
  `estoque` int unsigned NOT NULL DEFAULT '0',
  `valorCusto` decimal(10,2) NOT NULL,
  `valorVenda` decimal(10,2) NOT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT '1',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,'CD 01','MATUE',2000,'ROCK',8,10.00,40.00,1,'2025-11-01 21:08:50','2025-11-10 21:48:52'),(2,'CD 02','DUALIPA',1965,'PO',10,3.00,100.00,1,'2025-11-01 21:09:29','2025-11-10 22:06:28'),(3,'VC','LEHZIN',1990,'TRAP',10,5.00,60.00,1,'2025-11-01 21:41:58','2025-11-10 22:06:28');
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `returnitems`
--

DROP TABLE IF EXISTS `returnitems`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `returnitems` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `returnId` int unsigned NOT NULL,
  `orderItemId` int unsigned NOT NULL,
  `productId` int unsigned NOT NULL,
  `quantidade` int unsigned NOT NULL,
  `motivo` text,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `returnId` (`returnId`),
  KEY `orderItemId` (`orderItemId`),
  CONSTRAINT `returnitems_ibfk_1` FOREIGN KEY (`returnId`) REFERENCES `returns` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `returnitems_ibfk_2` FOREIGN KEY (`orderItemId`) REFERENCES `orderitems` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `returnitems`
--

LOCK TABLES `returnitems` WRITE;
/*!40000 ALTER TABLE `returnitems` DISABLE KEYS */;
INSERT INTO `returnitems` VALUES (1,1,19,3,1,NULL,'2025-11-03 20:52:33','2025-11-03 20:52:33'),(2,2,27,1,1,NULL,'2025-11-05 22:31:19','2025-11-05 22:31:19'),(3,3,33,2,1,NULL,'2025-11-08 19:21:18','2025-11-08 19:21:18'),(4,4,35,1,1,'DESINTERESSE','2025-11-08 19:40:27','2025-11-08 19:40:27'),(5,5,36,1,1,'DEV','2025-11-08 19:43:57','2025-11-08 19:43:57');
/*!40000 ALTER TABLE `returnitems` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `returns`
--

DROP TABLE IF EXISTS `returns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `returns` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `orderId` int unsigned NOT NULL,
  `clientId` int unsigned NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'PENDENTE',
  `motivo` text NOT NULL,
  `observacoes` text,
  `receivedAt` datetime DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `orderId` (`orderId`),
  CONSTRAINT `returns_ibfk_1` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `returns`
--

LOCK TABLES `returns` WRITE;
/*!40000 ALTER TABLE `returns` DISABLE KEYS */;
INSERT INTO `returns` VALUES (1,11,9,'NEGADA','De novo',NULL,NULL,'2025-11-03 20:52:33','2025-11-03 20:52:54'),(2,18,6,'APROVADA','teste','teste',NULL,'2025-11-05 22:31:19','2025-11-05 22:31:35'),(3,23,6,'APROVADA','TESTE','TESTE',NULL,'2025-11-08 19:21:18','2025-11-08 19:21:29'),(4,25,6,'APROVADA','DEVOLVER',NULL,NULL,'2025-11-08 19:40:27','2025-11-08 19:40:47'),(5,26,6,'APROVADA','DEV','DEV',NULL,'2025-11-08 19:43:57','2025-11-08 19:44:10');
/*!40000 ALTER TABLE `returns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `nome` varchar(150) NOT NULL,
  `email` varchar(150) NOT NULL,
  `senha` varchar(255) NOT NULL,
  `role` enum('ADMIN','CLIENT') NOT NULL DEFAULT 'CLIENT',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `genero` varchar(10) DEFAULT NULL,
  `dataNascimento` date DEFAULT NULL,
  `cpf` varchar(20) DEFAULT NULL,
  `ativo` tinyint(1) DEFAULT '1',
  `telefone` json DEFAULT NULL COMMENT 'Armazena tipo, ddd e número',
  `enderecoResidencial` json DEFAULT NULL COMMENT 'Endereço principal do usuário',
  `enderecosEntrega` json DEFAULT NULL COMMENT 'Lista de endereços alternativos de entrega',
  `cartoes` json DEFAULT NULL COMMENT 'Lista de cartões cadastrados',
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `cpf` (`cpf`)
) ENGINE=InnoDB AUTO_INCREMENT=123 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (3,'Administrador','admin@ecd.com','$2b$10$3TD84JvfXqS/6wZacZjRX.j..o0KDZPUIyZzmiMhHQDFxhTzTlN22','ADMIN','2025-10-29 20:16:27','2025-10-29 20:16:27',NULL,NULL,NULL,1,NULL,NULL,NULL,NULL),(6,'Teste','teste@t.com','$2b$10$CLHD816kW6OH0UzXlyAHtex5Z7fXlWOvSXQv6CNN/u7JwO2RR/MQi','CLIENT','2025-11-01 20:56:21','2025-11-04 21:58:07','M','1999-01-01','02623612056',1,'{\"ddd\": \"11\", \"tipo\": \"celular\", \"numero\": \"909090909\"}','{\"cep\": \"09090000\", \"pais\": \"BR\", \"bairro\": \"BA\", \"cidade\": \"MO\", \"estado\": \"SP\", \"numero\": \"1\", \"isCobranca\": true, \"logradouro\": \"RUA\", \"observacoes\": \"\"}','[]','[{\"numero\": \"1234 1234 1234 1234\", \"bandeira\": \"MasterCard\", \"nomeImpresso\": \"Teste\", \"preferencial\": true, \"codigoSeguranca\": \"111\"}, {\"numero\": \"4321 4321 4321 4321\", \"bandeira\": \"Elo\", \"nomeImpresso\": \"TESTE\", \"preferencial\": false, \"codigoSeguranca\": \"123\"}]'),(7,'Lehzinha','leh@g.com','$2b$10$mQnIBaiNYSUXtL5SCFKG1eOMbiTcgEHbbEXbAubCbBsl8E6DF5BFK','CLIENT','2025-11-01 21:52:32','2025-11-01 21:52:32','F','2001-03-27','00123456789',1,'{\"ddd\": \"11\", \"tipo\": \"celular\", \"numero\": \"999889988\"}','{\"cep\": \"09090000\", \"pais\": \"BR\", \"bairro\": \"RO\", \"cidade\": \"Sampa\", \"estado\": \"SP\", \"numero\": \"2\", \"isCobranca\": false, \"logradouro\": \"RUA\", \"observacoes\": \"\"}','[]','[{\"numero\": \"4321 5432 6543 7643\", \"bandeira\": \"Visa\", \"nomeImpresso\": \"Leticinha\", \"preferencial\": false, \"codigoSeguranca\": \"098\"}, {\"numero\": \"0987 7890 0879 8970\", \"bandeira\": \"MasterCard\", \"nomeImpresso\": \"Leh\", \"preferencial\": false, \"codigoSeguranca\": \"887\"}]');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-11-10 19:42:51
