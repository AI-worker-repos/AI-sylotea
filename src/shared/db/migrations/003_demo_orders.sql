-- ═══════════════════════════════════════════════════════════════════════════
-- SyloTea — Optional demo orders  (run THIRD, after 002_catalog_seed.sql)
-- ═══════════════════════════════════════════════════════════════════════════
--
-- NOT required for a working store. Skip on production fresh installs unless
-- you want sample online COD rows for admin UI testing.
--
-- Run 3: each order has one house-store shipment with commission snapshot 0 bps.
-- product_id values match auto-increment IDs from 002_catalog_seed.sql.
--
-- Fresh-install order: 001_schema.sql → 002_catalog_seed.sql → this file
-- ═══════════════════════════════════════════════════════════════════════════

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ── customers (guests keyed on normalised phone) ──────────────────────────────

INSERT IGNORE INTO `customers`
  (`id`,`phone`,`email`,`name`,`password_hash`,`is_guest`,`created_at`,`updated_at`)
VALUES
  (1,'01903219313','gazimaksudur2@gmail.com','Gazi Maksudur Rahman',NULL,1,'2026-11-10 14:05:55','2026-11-10 14:05:55'),
  (2,'01478965425','sakibshehan2@gmail.com','manush',NULL,1,'2026-11-11 06:11:27','2026-11-11 06:11:27'),
  (3,'01731013276','gazimaksudur404@gmail.com','Gazi Maksudur Rahman',NULL,1,'2026-11-11 21:15:58','2026-11-11 21:15:58'),
  (4,'01834521692','abdurrahim.khan3310@gmail.com','rahimuddin',NULL,1,'2026-11-11 21:31:08','2026-11-11 21:31:08'),
  (5,'01643216375','azaharkhan3310@gmail.com','Azahar khan',NULL,1,'2026-11-11 21:43:54','2026-11-11 21:43:54'),
  (6,'01991845902','azaharkhan3310@gmail.com','A person EveryOne Knows',NULL,1,'2026-11-12 02:41:21','2026-11-12 02:41:21'),
  (7,'01301366956','sakibshehan2@gmail.com','manush',NULL,1,'2026-11-12 02:56:54','2026-11-12 02:56:54'),
  (8,'01850206823','abdurrahim.khan3310@gmail.com','Abdur Rahim Khan',NULL,1,'2026-11-12 13:01:26','2026-11-12 13:01:26');

ALTER TABLE `customers` AUTO_INCREMENT = 9;

-- ── orders ────────────────────────────────────────────────────────────────────

INSERT IGNORE INTO `orders`
  (`id`,`order_ref`,`customer_id`,`customer_name`,`customer_phone`,`customer_email`,
   `division`,`district`,`upazila`,`customer_address`,`order_note`,
   `subtotal`,`delivery_charge`,`total`,`status`,
   `receipt_id`,`invoice_id`,`payment_status`,`paid_at`,`payment_note`,
   `admin_note`,`sale_channel`,`recorded_by`,`status_updated_by`,
   `created_at`,`updated_at`)
VALUES
  (1,'SYL-261110-392',1,'Gazi Maksudur Rahman','+8801903219313','gazimaksudur2@gmail.com',
   'Dhaka','Dhaka','Gulshan','World Business Centrum\n4th Floor, 76/A,Banani-11,\nDhaka-1213','make the delivery as fast as possible',
   1575,120,1695,'pending',
   NULL,NULL,'unpaid',NULL,NULL,
   NULL,'online',NULL,NULL,'2026-11-10 14:05:55','2026-11-10 14:05:55'),

  (2,'SYL-261111-NS2',2,'manush','01478965425','sakibshehan2@gmail.com',
   'Barisal','Pirojpur','Kawkhali','matir uppore, akasher niche','taka nai',
   200,150,350,'processing',
   NULL,NULL,'unpaid',NULL,NULL,
   'manus\'s order is processing','online',NULL,NULL,'2026-11-11 06:11:27','2026-11-11 18:05:14'),

  (3,'SYL-261111-IUY',3,'Gazi Maksudur Rahman','+8801731013276','gazimaksudur404@gmail.com',
   'Dhaka','Dhaka','Gulshan','House# 13/23, Vatara Mor, Shahi Mosjid(International Ideal School Building), Notun Bazar, Dhaka-1212','delivery as soon as possible I will make the payment manually or cash on delivery',
   3394,0,3394,'pending',
   NULL,NULL,'unpaid',NULL,NULL,
   NULL,'online',NULL,NULL,'2026-11-11 21:15:58','2026-11-11 21:15:58'),

  (4,'SYL-261111-DD4',4,'rahimuddin','01834521692','abdurrahim.khan3310@gmail.com',
   'Rajshahi','Naogaon','Niamatpur','Mohammadpur Bazar, beside the sea','make the delivery as soon as possible',
   3975,0,3975,'pending',
   NULL,NULL,'unpaid',NULL,NULL,
   NULL,'online',NULL,NULL,'2026-11-11 21:31:08','2026-11-11 21:31:08'),

  (5,'SYL-261111-WVH',5,'Azahar khan','01643216375','azaharkhan3310@gmail.com',
   'Chattogram','Noakhali','Kabir Hat','bhatera Thana beside the Bay of Bengal','make the delivery first otherwise I will kill you',
   2915,130,3045,'pending',
   NULL,NULL,'unpaid',NULL,NULL,
   NULL,'online',NULL,NULL,'2026-11-11 21:43:54','2026-11-11 21:43:54'),

  (6,'SYL-261111-W44',3,'Gazi Maksudur Rahman','+8801731013276','gazimaksudur2@gmail.com',
   'Sylhet','Sylhet','Zakiganj','IICT Building, SUST, Sylhet-3114','do it just in the correct way!!!',
   14700,0,14700,'pending',
   NULL,NULL,'unpaid',NULL,NULL,
   NULL,'online',NULL,NULL,'2026-11-11 22:09:08','2026-11-11 22:09:08'),

  (7,'SYL-261111-O9Q',1,'Gazi Maksudur Rahman','+8801903219313','gazimaksudur2@gmail.com',
   'Sylhet','Sylhet','Balaganj','House# 13/23, Vatara Mor, Shahi Mosjid(International Ideal School Building), Notun Bazar, Dhaka-1212','Right now its an independent order',
   875,100,975,'pending',
   NULL,NULL,'unpaid',NULL,NULL,
   NULL,'online',NULL,NULL,'2026-11-11 22:20:13','2026-11-11 22:20:13'),

  (8,'SYL-261112-V07',6,'A person EveryOne Knows','01991845902','azaharkhan3310@gmail.com',
   'Dhaka','Narsingdi','Raipura','a detailed street, and house address goes here','make it correct only',
   7058,0,7058,'pending',
   NULL,'sylotea/2026/11/012116e263655668627dcd7a5dcc333e.pdf','unpaid',NULL,NULL,
   NULL,'online',NULL,NULL,'2026-11-12 02:41:21','2026-11-12 07:48:22'),

  (9,'SYL-261112-4UW',7,'manush','01301366956','sakibshehan2@gmail.com',
   'Sylhet','Moulvibazar','Kulaura','mncfghjklkfjNZCKjHNSD','hgf',
   95,100,195,'pending',
   NULL,'sylotea/2026/11/b033427229124570bfb334c172846797.pdf','unpaid',NULL,NULL,
   NULL,'online',NULL,NULL,'2026-11-12 02:56:54','2026-11-12 07:56:55'),

  (10,'SYL-261112-72T',8,'Abdur Rahim Khan','01850206823','abdurrahim.khan3310@gmail.com',
   'Chattogram','Khagrachhari','Panchhari','Akhalia Bazar, noya sorok mor, uchatir tila','make the delivery as fast as possible',
   670,130,800,'pending',
   NULL,'sylotea/2026/11/2094e99453ad21873ea027afd40ebf5d.pdf','unpaid',NULL,NULL,
   NULL,'online',NULL,NULL,'2026-11-12 13:01:26','2026-11-12 18:01:26');


-- ── order_shipments (one house-store shipment per demo order) ─────────────────

INSERT IGNORE INTO `order_shipments`
  (`id`,`order_id`,`store_id`,`shipment_index`,`status`,
   `subtotal`,`delivery_charge`,
   `commission_rate_bps_snapshot`,`commission_base`,`platform_share`,`manager_net`,
   `sale_channel`,`attempted_by`,`status_updated_by`,`created_at`,`updated_at`)
VALUES
  (1, 1, 1, 1, 'pending', 1575, 120, 0, 1575, 0, 1575, 'online', NULL, NULL, '2026-11-10 14:05:55','2026-11-10 14:05:55'),
  (2, 2, 1, 1, 'processing', 200, 150, 0, 200, 0, 200, 'online', NULL, NULL, '2026-11-11 06:11:27','2026-11-11 18:05:14'),
  (3, 3, 1, 1, 'pending', 3394, 0, 0, 3394, 0, 3394, 'online', NULL, NULL, '2026-11-11 21:15:58','2026-11-11 21:15:58'),
  (4, 4, 1, 1, 'pending', 3975, 0, 0, 3975, 0, 3975, 'online', NULL, NULL, '2026-11-11 21:31:08','2026-11-11 21:31:08'),
  (5, 5, 1, 1, 'pending', 2915, 130, 0, 2915, 0, 2915, 'online', NULL, NULL, '2026-11-11 21:43:54','2026-11-11 21:43:54'),
  (6, 6, 1, 1, 'pending', 14700, 0, 0, 14700, 0, 14700, 'online', NULL, NULL, '2026-11-11 22:09:08','2026-11-11 22:09:08'),
  (7, 7, 1, 1, 'pending', 875, 100, 0, 875, 0, 875, 'online', NULL, NULL, '2026-11-11 22:20:13','2026-11-11 22:20:13'),
  (8, 8, 1, 1, 'pending', 7058, 0, 0, 7058, 0, 7058, 'online', NULL, NULL, '2026-11-12 02:41:21','2026-11-12 07:48:22'),
  (9, 9, 1, 1, 'pending', 95, 100, 0, 95, 0, 95, 'online', NULL, NULL, '2026-11-12 02:56:54','2026-11-12 07:56:55'),
  (10,10,1, 1, 'pending', 670, 130, 0, 670, 0, 670, 'online', NULL, NULL, '2026-11-12 13:01:26','2026-11-12 18:01:26');


-- ── order_lines ───────────────────────────────────────────────────────────────

INSERT IGNORE INTO `order_lines`
  (`id`,`order_id`,`shipment_id`,`product_id`,`product_name`,`variant_label`,`unit_price`,`qty`)
VALUES
  (1,  1, 1, 33, 'Maryam Date',            '1kg',  800, 1),
  (2,  1, 1, 32, 'Ajwa Date',              '500g', 700, 1),
  (3,  1, 1, 36, 'Date Palm',              '250g',  75, 1),
  (4,  2, 2,  1, 'Black Tea',              '250g', 200, 1),
  (5,  3, 3,  1, 'Black Tea',              '1kg',  800, 1),
  (6,  3, 3,  3, 'Masala Tea',             '1kg', 1000, 1),
  (7,  3, 3, 12, 'Cashew Nut',             '1kg',  500, 1),
  (8,  3, 3, 14, 'Roasted Chinese Almonds','500g', 547, 2),
  (9,  4, 4,  4, 'Cloves',                 '100g', 175, 1),
  (10, 4, 4,  5, 'Cardamom',               '1kg', 3800, 1),
  (11, 5, 5, 12, 'Cashew Nut',             '250g', 125, 1),
  (12, 5, 5, 15, 'Raw Chinese Almonds',    '500g', 110, 1),
  (13, 5, 5, 16, 'Pistachio Nuts',         '1kg',  670, 4),
  (14, 6, 6,  2, 'Green Tea',              '1kg', 3500, 1),
  (15, 6, 6,  3, 'Masala Tea',             '1kg', 1000, 1),
  (16, 6, 6, 27, 'Red Sugar',              '5kg', 1700, 6),
  (17, 7, 7,  2, 'Green Tea',              '250g', 875, 1),
  (18, 8, 8,  2, 'Green Tea',              '1kg', 3500, 2),
  (19, 8, 8,  9, 'Cinnamon',               '100g',  58, 1),
  (20, 9, 9,  6, 'Nutmeg',                 '100g',  95, 1),
  (21, 10,10, 16, 'Pistachio Nuts',        '1kg',  670, 1);


ALTER TABLE `orders`          AUTO_INCREMENT = 11;
ALTER TABLE `order_shipments` AUTO_INCREMENT = 11;
ALTER TABLE `order_lines`     AUTO_INCREMENT = 22;

SET FOREIGN_KEY_CHECKS = 1;

SELECT
  (SELECT COUNT(*) FROM `orders`) AS orders,
  (SELECT COUNT(*) FROM `order_shipments`) AS shipments,
  (SELECT COUNT(*) FROM `order_lines`) AS order_lines;
