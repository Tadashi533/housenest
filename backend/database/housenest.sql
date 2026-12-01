CREATE DATABASE IF NOT EXISTS `housenest` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `housenest`;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `admin_users` (
    `user_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `user_email` VARCHAR(160) NOT NULL UNIQUE,
    `user_name` VARCHAR(120) NOT NULL DEFAULT '',
    `user_phone` VARCHAR(45) NOT NULL DEFAULT '',
    `user_password_hash` VARCHAR(255) NOT NULL,
    `user_session_version` INT UNSIGNED NOT NULL DEFAULT 1,
    `user_active` TINYINT(1) NOT NULL DEFAULT 1,
    `user_created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Safe upgrades when this file is imported into an existing HouseNest database.
SET @housenest_upgrade = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'admin_users' AND column_name = 'user_name'), 'SELECT 1', CONCAT('ALTER TABLE admin_users ADD COLUMN user_name VARCHAR(120) NOT NULL DEFAULT ', QUOTE('')));
PREPARE housenest_upgrade FROM @housenest_upgrade;
EXECUTE housenest_upgrade;
DEALLOCATE PREPARE housenest_upgrade;
SET @housenest_upgrade = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'admin_users' AND column_name = 'user_phone'), 'SELECT 1', CONCAT('ALTER TABLE admin_users ADD COLUMN user_phone VARCHAR(45) NOT NULL DEFAULT ', QUOTE('')));
PREPARE housenest_upgrade FROM @housenest_upgrade;
EXECUTE housenest_upgrade;
DEALLOCATE PREPARE housenest_upgrade;

SET @housenest_upgrade = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'admin_users' AND column_name = 'user_session_version'), 'SELECT 1', 'ALTER TABLE admin_users ADD COLUMN user_session_version INT UNSIGNED NOT NULL DEFAULT 1');
PREPARE housenest_upgrade FROM @housenest_upgrade;
EXECUTE housenest_upgrade;
DEALLOCATE PREPARE housenest_upgrade;

CREATE TABLE IF NOT EXISTS `agents` (
    `agent_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `agent_name` VARCHAR(120) NOT NULL,
    `agent_email` VARCHAR(160) NOT NULL,
    `agent_phone` VARCHAR(45) NOT NULL DEFAULT ''
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `properties` (
    `property_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `property_slug` VARCHAR(90) NOT NULL UNIQUE,
    `property_title` VARCHAR(180) NOT NULL,
    `property_type` ENUM('sale','rent') NOT NULL,
    `property_kind` VARCHAR(70) NOT NULL,
    `property_price` DECIMAL(16,2) NOT NULL,
    `property_city` VARCHAR(100) NOT NULL,
    `property_address` VARCHAR(255) NOT NULL,
    `property_beds` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    `property_baths` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    `property_area` DECIMAL(12,2) NOT NULL DEFAULT 0,
    `property_year` SMALLINT UNSIGNED NOT NULL,
    `property_description` TEXT NOT NULL,
    `property_featured` TINYINT(1) NOT NULL DEFAULT 0,
    `property_status` ENUM('draft','published') NOT NULL DEFAULT 'draft',
    `property_agent_id` INT UNSIGNED NOT NULL,
    `property_created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `property_updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_properties_agent` FOREIGN KEY (`property_agent_id`) REFERENCES `agents` (`agent_id`),
    INDEX `idx_properties_status` (`property_status`, `property_featured`),
    INDEX `idx_properties_city` (`property_city`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `property_images` (
    `image_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `image_property_id` INT UNSIGNED NOT NULL,
    `image_url` VARCHAR(500) NOT NULL,
    `image_sort_order` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    CONSTRAINT `fk_images_property` FOREIGN KEY (`image_property_id`) REFERENCES `properties` (`property_id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `property_features` (
    `feature_id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `feature_property_id` INT UNSIGNED NOT NULL,
    `feature_name` VARCHAR(100) NOT NULL,
    CONSTRAINT `fk_features_property` FOREIGN KEY (`feature_property_id`) REFERENCES `properties` (`property_id`) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `enquiries` (
    `enquiry_id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `enquiry_reference` VARCHAR(40) NOT NULL UNIQUE,
    `enquiry_kind` ENUM('contact','viewing','valuation','purchase','rental') NOT NULL,
    `enquiry_name` VARCHAR(120) NOT NULL,
    `enquiry_email` VARCHAR(160) NOT NULL,
    `enquiry_phone` VARCHAR(45) NOT NULL DEFAULT '',
    `enquiry_subject` VARCHAR(180) NOT NULL,
    `enquiry_message` TEXT NOT NULL,
    `enquiry_property_id` INT UNSIGNED NULL,
    `enquiry_preferred_date` DATE NULL,
    `enquiry_offer_amount` DECIMAL(16,2) NULL,
    `enquiry_funding` ENUM('cash','mortgage') NULL,
    `enquiry_rent_amount` DECIMAL(16,2) NULL,
    `enquiry_tenancy_months` SMALLINT UNSIGNED NULL,
    `enquiry_occupants` SMALLINT UNSIGNED NULL,
    `enquiry_request_key` VARCHAR(36) NULL,
    `enquiry_request_hash` CHAR(64) NULL,
    `enquiry_status` ENUM('new','in_progress','closed') NOT NULL DEFAULT 'new',
    `enquiry_created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_enquiry_status` (`enquiry_status`, `enquiry_created_at`),
    UNIQUE INDEX `idx_enquiry_request` (`enquiry_request_key`),
    CONSTRAINT `fk_enquiry_property` FOREIGN KEY (`enquiry_property_id`) REFERENCES `properties` (`property_id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `settings` (
    `setting_key` VARCHAR(90) NOT NULL PRIMARY KEY,
    `setting_value` VARCHAR(500) NOT NULL DEFAULT ''
) ENGINE=InnoDB;

-- Keep existing installations aligned with AddRentalEnquiries without removing saved data.
ALTER TABLE enquiries MODIFY enquiry_kind ENUM('contact','viewing','valuation','purchase','rental') NOT NULL;
SET @housenest_upgrade = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'enquiries' AND column_name = 'enquiry_rent_amount'), 'SELECT 1', 'ALTER TABLE enquiries ADD COLUMN enquiry_rent_amount DECIMAL(16,2) NULL');
PREPARE housenest_upgrade FROM @housenest_upgrade;
EXECUTE housenest_upgrade;
DEALLOCATE PREPARE housenest_upgrade;
SET @housenest_upgrade = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'enquiries' AND column_name = 'enquiry_tenancy_months'), 'SELECT 1', 'ALTER TABLE enquiries ADD COLUMN enquiry_tenancy_months SMALLINT UNSIGNED NULL');
PREPARE housenest_upgrade FROM @housenest_upgrade;
EXECUTE housenest_upgrade;
DEALLOCATE PREPARE housenest_upgrade;
SET @housenest_upgrade = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'enquiries' AND column_name = 'enquiry_occupants'), 'SELECT 1', 'ALTER TABLE enquiries ADD COLUMN enquiry_occupants SMALLINT UNSIGNED NULL');
PREPARE housenest_upgrade FROM @housenest_upgrade;
EXECUTE housenest_upgrade;
DEALLOCATE PREPARE housenest_upgrade;
SET @housenest_upgrade = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'enquiries' AND column_name = 'enquiry_request_key'), 'SELECT 1', 'ALTER TABLE enquiries ADD COLUMN enquiry_request_key VARCHAR(36) NULL');
PREPARE housenest_upgrade FROM @housenest_upgrade;
EXECUTE housenest_upgrade;
DEALLOCATE PREPARE housenest_upgrade;
SET @housenest_upgrade = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'enquiries' AND column_name = 'enquiry_request_hash'), 'SELECT 1', 'ALTER TABLE enquiries ADD COLUMN enquiry_request_hash CHAR(64) NULL');
PREPARE housenest_upgrade FROM @housenest_upgrade;
EXECUTE housenest_upgrade;
DEALLOCATE PREPARE housenest_upgrade;
SET @housenest_upgrade = IF(EXISTS(SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'enquiries' AND index_name = 'idx_enquiry_request'), 'SELECT 1', 'CREATE UNIQUE INDEX idx_enquiry_request ON enquiries (enquiry_request_key)');
PREPARE housenest_upgrade FROM @housenest_upgrade;
EXECUTE housenest_upgrade;
DEALLOCATE PREPARE housenest_upgrade;

CREATE TABLE IF NOT EXISTS `site_visits` (
    `visit_id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `visitor_hash` CHAR(64) NOT NULL,
    `visit_path` VARCHAR(255) NOT NULL,
    `visit_day` DATE NOT NULL,
    `page_views` INT UNSIGNED NOT NULL DEFAULT 1,
    `last_seen_at` DATETIME NOT NULL,
    UNIQUE KEY `unique_daily_page_visit` (`visit_day`, `visitor_hash`, `visit_path`),
    INDEX `idx_visits_day` (`visit_day`)
) ENGINE=InnoDB;

INSERT INTO admin_users (user_id,user_email,user_password_hash,user_active) VALUES (1,'housenest@gmail.com','$2y$12$OtsDqF/l9X/ZalMrWVEIiuZ5W08Yqq06s2Jfltc6T1Atz9o/W9l4q',1) ON DUPLICATE KEY UPDATE user_id=user_id;

INSERT INTO agents (agent_id,agent_name,agent_email,agent_phone) VALUES (1,'HouseNest Team','housenest@gmail.com','') ON DUPLICATE KEY UPDATE agent_id=agent_id;

INSERT INTO properties (`property_id`,`property_slug`,`property_title`,`property_type`,`property_kind`,`property_price`,`property_city`,`property_address`,`property_beds`,`property_baths`,`property_area`,`property_year`,`property_description`,`property_featured`,`property_status`,`property_agent_id`) VALUES (1,'sunset-villa','Sunset Glass Villa','sale','Villa',2450000,'Surrey','12 Ridge Lane, Surrey',5,4,420,2021,'An architectural statement with floor-to-ceiling glass, an infinity pool and uninterrupted sunset views across the valley.',1,'published',1) ON DUPLICATE KEY UPDATE property_id=property_id;

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 1,'/images/hero.jpg',0 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=1 AND image_url='/images/hero.jpg');

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 1,'/images/p1.jpg',1 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=1 AND image_url='/images/p1.jpg');

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 1,'/images/p3.jpg',2 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=1 AND image_url='/images/p3.jpg');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 1,'Infinity pool' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=1 AND feature_name='Infinity pool');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 1,'Smart home' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=1 AND feature_name='Smart home');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 1,'Double garage' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=1 AND feature_name='Double garage');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 1,'Home cinema' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=1 AND feature_name='Home cinema');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 1,'Underfloor heating' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=1 AND feature_name='Underfloor heating');

INSERT INTO properties (`property_id`,`property_slug`,`property_title`,`property_type`,`property_kind`,`property_price`,`property_city`,`property_address`,`property_beds`,`property_baths`,`property_area`,`property_year`,`property_description`,`property_featured`,`property_status`,`property_agent_id`) VALUES (2,'harbour-loft','Harbour View Apartment','rent','Apartment',3200,'London','88 Wharf Road, London',2,2,110,2019,'Bright two-bedroom apartment with a private balcony, concierge service and quick access to the city.',1,'published',1) ON DUPLICATE KEY UPDATE property_id=property_id;

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 2,'/images/p2.jpg',0 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=2 AND image_url='/images/p2.jpg');

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 2,'/images/p1.jpg',1 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=2 AND image_url='/images/p1.jpg');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 2,'Balcony' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=2 AND feature_name='Balcony');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 2,'Concierge' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=2 AND feature_name='Concierge');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 2,'Gym' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=2 AND feature_name='Gym');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 2,'Bike storage' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=2 AND feature_name='Bike storage');

INSERT INTO properties (`property_id`,`property_slug`,`property_title`,`property_type`,`property_kind`,`property_price`,`property_city`,`property_address`,`property_beds`,`property_baths`,`property_area`,`property_year`,`property_description`,`property_featured`,`property_status`,`property_agent_id`) VALUES (3,'oak-family-home','Oak & Stone Family Home','sale','House',685000,'Oxford','4 Willow Close, Oxford',4,3,230,2016,'A warm, light-filled family home with a landscaped garden, quiet street and excellent nearby schools.',1,'published',1) ON DUPLICATE KEY UPDATE property_id=property_id;

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 3,'/images/p3.jpg',0 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=3 AND image_url='/images/p3.jpg');

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 3,'/images/p1.jpg',1 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=3 AND image_url='/images/p1.jpg');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 3,'Garden' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=3 AND feature_name='Garden');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 3,'Garage' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=3 AND feature_name='Garage');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 3,'Fireplace' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=3 AND feature_name='Fireplace');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 3,'Home office' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=3 AND feature_name='Home office');

INSERT INTO properties (`property_id`,`property_slug`,`property_title`,`property_type`,`property_kind`,`property_price`,`property_city`,`property_address`,`property_beds`,`property_baths`,`property_area`,`property_year`,`property_description`,`property_featured`,`property_status`,`property_agent_id`) VALUES (4,'riverside-flat','Riverside Studio Flat','rent','Apartment',1650,'Manchester','21 Quay Street, Manchester',1,1,55,2020,'Compact, beautifully finished studio overlooking the river. Ideal for young professionals.',1,'published',1) ON DUPLICATE KEY UPDATE property_id=property_id;

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 4,'/images/p1.jpg',0 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=4 AND image_url='/images/p1.jpg');

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 4,'/images/p2.jpg',1 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=4 AND image_url='/images/p2.jpg');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 4,'River view' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=4 AND feature_name='River view');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 4,'Furnished' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=4 AND feature_name='Furnished');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 4,'Lift' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=4 AND feature_name='Lift');

INSERT INTO properties (`property_id`,`property_slug`,`property_title`,`property_type`,`property_kind`,`property_price`,`property_city`,`property_address`,`property_beds`,`property_baths`,`property_area`,`property_year`,`property_description`,`property_featured`,`property_status`,`property_agent_id`) VALUES (5,'garden-townhouse','Garden Townhouse','sale','Townhouse',540000,'Bristol','9 Clifton Row, Bristol',3,2,160,2012,'Elegant three-storey townhouse with a private walled garden in a sought-after neighbourhood.',0,'published',1) ON DUPLICATE KEY UPDATE property_id=property_id;

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 5,'/images/p3.jpg',0 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=5 AND image_url='/images/p3.jpg');

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 5,'/images/p2.jpg',1 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=5 AND image_url='/images/p2.jpg');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 5,'Walled garden' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=5 AND feature_name='Walled garden');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 5,'Roof terrace' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=5 AND feature_name='Roof terrace');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 5,'Period details' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=5 AND feature_name='Period details');

INSERT INTO properties (`property_id`,`property_slug`,`property_title`,`property_type`,`property_kind`,`property_price`,`property_city`,`property_address`,`property_beds`,`property_baths`,`property_area`,`property_year`,`property_description`,`property_featured`,`property_status`,`property_agent_id`) VALUES (6,'hilltop-retreat','Hilltop Modern Retreat','rent','Villa',7800,'Bath','1 Summit Drive, Bath',4,4,310,2022,'Rent a contemporary retreat with panoramic views, heated pool and fully serviced living.',0,'published',1) ON DUPLICATE KEY UPDATE property_id=property_id;

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 6,'/images/hero.jpg',0 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=6 AND image_url='/images/hero.jpg');

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 6,'/images/p1.jpg',1 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=6 AND image_url='/images/p1.jpg');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 6,'Heated pool' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=6 AND feature_name='Heated pool');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 6,'Furnished' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=6 AND feature_name='Furnished');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 6,'Cleaning service' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=6 AND feature_name='Cleaning service');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 6,'EV charger' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=6 AND feature_name='EV charger');

INSERT INTO properties (`property_id`,`property_slug`,`property_title`,`property_type`,`property_kind`,`property_price`,`property_city`,`property_address`,`property_beds`,`property_baths`,`property_area`,`property_year`,`property_description`,`property_featured`,`property_status`,`property_agent_id`) VALUES (7,'city-penthouse','City Penthouse','sale','Apartment',1290000,'London','200 Canary Tower, London',3,3,180,2023,'Top-floor penthouse with wraparound terrace and skyline views.',0,'published',1) ON DUPLICATE KEY UPDATE property_id=property_id;

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 7,'/images/p2.jpg',0 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=7 AND image_url='/images/p2.jpg');

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 7,'/images/p1.jpg',1 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=7 AND image_url='/images/p1.jpg');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 7,'Terrace' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=7 AND feature_name='Terrace');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 7,'Concierge' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=7 AND feature_name='Concierge');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 7,'Parking' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=7 AND feature_name='Parking');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 7,'Pool' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=7 AND feature_name='Pool');

INSERT INTO properties (`property_id`,`property_slug`,`property_title`,`property_type`,`property_kind`,`property_price`,`property_city`,`property_address`,`property_beds`,`property_baths`,`property_area`,`property_year`,`property_description`,`property_featured`,`property_status`,`property_agent_id`) VALUES (8,'meadow-cottage','Meadow Family House','rent','House',2400,'Oxford','33 Meadow Way, Oxford',3,2,150,2010,'Spacious family house to rent with a large garden and driveway parking.',0,'published',1) ON DUPLICATE KEY UPDATE property_id=property_id;

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 8,'/images/p3.jpg',0 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=8 AND image_url='/images/p3.jpg');

INSERT INTO property_images (image_property_id,image_url,image_sort_order) SELECT 8,'/images/p1.jpg',1 WHERE NOT EXISTS(SELECT 1 FROM property_images WHERE image_property_id=8 AND image_url='/images/p1.jpg');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 8,'Garden' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=8 AND feature_name='Garden');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 8,'Driveway' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=8 AND feature_name='Driveway');

INSERT INTO property_features (feature_property_id,feature_name) SELECT 8,'Pets allowed' WHERE NOT EXISTS(SELECT 1 FROM property_features WHERE feature_property_id=8 AND feature_name='Pets allowed');

INSERT INTO settings(setting_key,setting_value) VALUES ('site_email','housenest@gmail.com'),('site_phone',''),('site_phone_secondary',''),('site_address',''),('site_tagline','Find or list a home with HouseNest') ON DUPLICATE KEY UPDATE setting_key=VALUES(setting_key);
