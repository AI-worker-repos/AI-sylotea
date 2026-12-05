-- ═══════════════════════════════════════════════════════════════════════════
-- SyloTea — Optional demo orders  (run THIRD, after 002_catalog_seed.sql)
-- ═══════════════════════════════════════════════════════════════════════════
--
-- NOT required for a working store. Skip on production fresh installs unless
-- you want sample COD / offline rows for admin UI testing.
--
-- Adapted from live v1 dump (shahidur_sylotea.json):
--   • guests in `customers` keyed on normalised BD phone
--   • parent orders with customer_id
--   • one house-store shipment per order (commission snapshot 0 bps)
--   • order_lines with shipment_id
-- product_id values match explicit ids in 002_catalog_seed.sql.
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
  (8,'01850206823','abdurrahim.khan3310@gmail.com','Abdur Rahim Khan',NULL,1,'2026-11-12 13:01:26','2026-11-12 13:01:26'),
  (9,'01971097501','shaidurrahman76@gmail.com','Shaidur Rahman',NULL,1,'2026-11-12 13:36:10','2026-11-12 13:36:10'),
  (10,'01834418446','shahidur.business@gmail.com','Shahidur Rahman',NULL,1,'2026-11-14 03:33:57','2026-11-14 03:33:57'),
  (11,'01928749123','abdurrahim.khan3310@gmail.com','Abdur Rahim',NULL,1,'2026-11-14 06:05:59','2026-11-14 06:05:59'),
  (12,'01845678982','shaidurrahman76@gmail.com','Shaidur Rahman',NULL,1,'2026-11-15 00:32:14','2026-11-15 00:32:14'),
  (13,'01774527178','mahfujalam77452@gmail.com','Md. Mahfuj Alam',NULL,1,'2026-11-15 09:05:24','2026-11-15 09:05:24'),
  (14,'01711975113','admin@advancepharmaceutical.com','A WASIM',NULL,1,'2026-11-16 08:25:34','2026-11-16 08:25:34'),
  (15,'01766577988','enamchoudhury27@gmail.com','Enam Chowdhury',NULL,1,'2026-11-26 10:39:53','2026-11-26 10:39:53'),
  (16,'01864606046','akib26122@gmail.com','AKIB ADNAN',NULL,1,'2026-12-04 07:06:04','2026-12-04 07:06:04');

ALTER TABLE `customers` AUTO_INCREMENT = 17;

-- ── orders ────────────────────────────────────────────────────────────────────

INSERT IGNORE INTO `orders`
  (`id`,`order_ref`,`customer_id`,`customer_name`,`customer_phone`,`customer_email`,
   `division`,`district`,`upazila`,`customer_address`,`order_note`,
   `subtotal`,`delivery_charge`,`total`,`status`,
   `receipt_id`,`invoice_id`,`payment_status`,`paid_at`,`payment_note`,
   `admin_note`,`sale_channel`,`recorded_by`,`status_updated_by`,
   `created_at`,`updated_at`)
VALUES
  (1,'SYL-261110-392',1,'Gazi Maksudur Rahman','+8801903219313','gazimaksudur2@gmail.com','Dhaka','Dhaka','Gulshan','World Business Centrum
4th Floor, 76/A,Banani-11,
Dhaka-1213','make the delivery as fast as possible',1575,120,1695,'pending',NULL,'sylotea/2026/11/86ab679f513a18d4a1ece170f1b6c5f8.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-10 14:05:55','2026-11-12 18:36:41'),

  (2,'SYL-261111-NS2',2,'manush','01478965425','sakibshehan2@gmail.com','Barisal','Pirojpur','Kawkhali','matir uppore, akasher niche','taka nai',200,150,350,'processing',NULL,NULL,'unpaid',NULL,NULL,'manus''s order is processing','online',NULL,NULL,'2026-11-11 06:11:27','2026-11-11 18:05:14'),

  (3,'SYL-261111-IUY',3,'Gazi Maksudur Rahman','+8801731013276','gazimaksudur404@gmail.com','Dhaka','Dhaka','Gulshan','House# 13/23, Vatara Mor, Shahi Mosjid(International Ideal School Building), Notun Bazar, Dhaka-1212','delivery as soon as possible I will make the payment manually or cash on delivery',3394,0,3394,'pending',NULL,NULL,'unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-11 21:15:58','2026-11-11 21:15:58'),

  (4,'SYL-261111-DD4',4,'rahimuddin','01834521692','abdurrahim.khan3310@gmail.com','Rajshahi','Naogaon','Niamatpur','Mohammadpur Bazar, beside the sea','make the delivery as soon as possible',3975,0,3975,'pending',NULL,NULL,'unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-11 21:31:08','2026-11-11 21:31:08'),

  (5,'SYL-261111-WVH',5,'Azahar khan','01643216375','azaharkhan3310@gmail.com','Chattogram','Noakhali','Kabir Hat','bhatera Thana beside the Bay of Bengal','make the delivery first otherwise I will kill you',2915,130,3045,'pending',NULL,NULL,'unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-11 21:43:54','2026-11-11 21:43:54'),

  (6,'SYL-261111-W44',3,'Gazi Maksudur Rahman','+8801731013276','gazimaksudur2@gmail.com','Sylhet','Sylhet','Zakiganj','IICT Building, SUST, Sylhet-3114','do it just in the correct way!!!',14700,0,14700,'pending',NULL,NULL,'unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-11 22:09:08','2026-11-11 22:09:08'),

  (7,'SYL-261111-O9Q',1,'Gazi Maksudur Rahman','+8801903219313','gazimaksudur2@gmail.com','Sylhet','Sylhet','Balaganj','House# 13/23, Vatara Mor, Shahi Mosjid(International Ideal School Building), Notun Bazar, Dhaka-1212','Right now its an independent order',875,100,975,'pending',NULL,NULL,'unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-11 22:20:13','2026-11-11 22:20:13'),

  (8,'SYL-261112-V07',6,'A person EveryOne Knows','01991845902','azaharkhan3310@gmail.com','Dhaka','Narsingdi','Raipura','a detailed street, and house address goes here','make it correct only',7058,0,7058,'pending',NULL,'sylotea/2026/11/012116e263655668627dcd7a5dcc333e.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-12 02:41:21','2026-11-12 07:48:22'),

  (9,'SYL-261112-4UW',7,'manush','01301366956','sakibshehan2@gmail.com','Sylhet','Moulvibazar','Kulaura','mncfghjklkfjNZCKjHNSD','hgf',95,100,195,'delivered',NULL,'sylotea/2026/11/b033427229124570bfb334c172846797.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-12 02:56:54','2026-11-14 12:37:13'),

  (10,'SYL-261112-72T',8,'Abdur Rahim Khan','01850206823','abdurrahim.khan3310@gmail.com','Chattogram','Khagrachhari','Panchhari','Akhalia Bazar, noya sorok mor, uchatir tila','make the delivery as fast as possible',670,130,800,'pending',NULL,'sylotea/2026/11/2094e99453ad21873ea027afd40ebf5d.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-12 13:01:26','2026-11-12 18:01:26'),

  (11,'SYL-261112-K9Y',9,'Shaidur Rahman','01971097501','shaidurrahman76@gmail.com','Barisal','Bhola','Burhanuddin','Delivery to Bhola: ৳150· 4–6 business days','final check for database working',175,150,325,'pending',NULL,'sylotea/2026/11/b4d20d4a3bff2155c7d6a590ab66d31f.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-12 13:36:10','2026-11-12 18:36:10'),

  (12,'SYL-261112-7GC',8,'Abdur Rahim Khan','01850206823','abdurrahim.khan3310@gmail.com','Chattogram','Noakhali','Hatiya','76A Road No. 11','check for date molasses',670,130,800,'pending',NULL,'sylotea/2026/11/55eb673d6c5e2e14ff4e1dbbff481d51.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-12 13:38:51','2026-11-12 18:38:51'),

  (13,'SYL-261112-YAV',9,'Shaidur Rahman','01971097501','shaidurrahman76@gmail.com','Rangpur','Lalmonirhat','Kaliganj','Delivery to Lalmonirhat: ৳150· 4–6 business days','amke fresh gur dibi noile khobor ache',890,150,1040,'pending',NULL,'sylotea/2026/11/f10614cf021a6bb1a369befa54600deb.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-12 14:00:38','2026-11-12 19:00:39'),

  (14,'SYL-261113-G90',4,'Karim Baksh','01834521692','abdurrahim.khan3310@gmail.com','Khulna','Chuadanga','Damurhuda','my sweet address and my home address is closed as 4 by a Lalmati block day','this is an optional order note and seriously',70,150,220,'confirmed',NULL,'sylotea/2026/11/30abd44bbcedb12044965625bec96464.pdf','unpaid',NULL,NULL,'you choose the correct thing and you should have the order is confirmed ','online',NULL,NULL,'2026-11-13 14:17:08','2026-11-13 19:21:21'),

  (15,'SYL-261114-QEG',10,'Shahidur Rahman','01834418446','shahidur.business@gmail.com','Sylhet','Sylhet','Sylhet Sadar','House G/8, Boro Bazar, Road 3, Amberkhana','Test',1760,60,1820,'pending',NULL,'sylotea/2026/11/59ba4e48f35f84ba5880160b31d40635.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-14 03:33:57','2026-11-14 08:33:58'),

  (16,'SYL-261114-21E',9,'Shaidur Rahman','01971097501','shaidurrahman76@gmail.com','Sylhet','Moulvibazar','Rajnagar','my street, 22/A Lotifpur Bazar','A fresh can of mix masala required no other thing at all.',4050,0,4050,'pending',NULL,'sylotea/2026/11/982fcc1c1b0e4d024980c09871290f3b.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-14 05:49:11','2026-11-14 10:49:11'),

  (17,'SYL-261114-FLV',11,'Abdur Rahim','01928749123','abdurrahim.khan3310@gmail.com','Rangpur','Kurigram','Nageshwari','51/G, Lalbag Street, Mohammad pur','make the delivery as fast as possible',2070,150,2220,'shipped',NULL,'sylotea/2026/11/ed67941d2a7ff597404fdb7394222d1e.pdf','unpaid',NULL,NULL,'your product is on the way','online',NULL,NULL,'2026-11-14 06:05:59','2026-11-14 11:52:26'),

  (18,'OFF-261114-185',1,'Gazi Maksudur Rahman','01903219313','gazimaksudur2@gmail.com','In-store','In-store','In-store','World Business Centrum','a storefront sale by raihan',2175,0,2175,'delivered',NULL,NULL,'paid','2026-11-14 11:54:14','In-store cash / counter',NULL,'offline',NULL,NULL,'2026-11-14 06:54:14','2026-11-14 06:54:14'),

  (19,'SYL-261114-JE3',1,'Gazi Maksudur Rahman','+8801903219313','gazimaksudur2@gmail.com','Dhaka','Narsingdi','Palash','World Business Centrum
4th Floor, 76/A,Banani-11,
Dhaka-1213','a complete order that here I just made',238,120,358,'pending',NULL,'sylotea/2026/11/f7761a6f76f0ff295c05144819a828a2.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-14 11:13:02','2026-11-14 16:13:03'),

  (20,'OFF-261115-279',12,'Shaidur Rahman','01845678982','shaidurrahman76@gmail.com','In-store','In-store','In-store','Korer para, Shibganj','a complete order with full details.',6810,0,6810,'delivered',NULL,NULL,'paid','2026-11-15 05:32:14','In-store cash / counter',NULL,'offline',NULL,NULL,'2026-11-15 00:32:14','2026-11-15 00:32:14'),

  (21,'SYL-261115-CH5',13,'Md. Mahfuj Alam','+8801774527178','mahfujalam77452@gmail.com','Sylhet','Moulvibazar','Kamalganj','Akhalia,Sylhet sadar , Sylhet',NULL,200,100,300,'confirmed',NULL,'sylotea/2026/11/9f0e42f70fc3f67e12b9c26f545f5961.pdf','unpaid',NULL,NULL,'order confirmed','online',NULL,NULL,'2026-11-15 09:05:24','2026-11-15 15:12:37'),

  (22,'SYL-261116-FNZ',14,'A WASIM','01711975113','admin@advancepharmaceutical.com','Sylhet','Sylhet','Sylhet Sadar','39 Dhansiri Edigha',NULL,250,60,310,'confirmed',NULL,'sylotea/2026/11/39e15f5b04ed0ef342ba983f49dc23b2.pdf','unpaid',NULL,NULL,'Test 6','online',NULL,NULL,'2026-11-16 08:25:34','2026-11-19 13:09:53'),

  (23,'SYL-261119-HZ8',10,'Shahidur Rahman','01834418446','shahidur.business@gmail.com','Sylhet','Sylhet','Sylhet Sadar','House G/8,  Road 3, Boro Bazar, Amberkhana','test',125,60,185,'pending',NULL,'sylotea/2026/11/a17a90413c0bd20a3e9365b67832d238.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-19 07:44:12','2026-11-19 12:44:12'),

  (24,'SYL-261126-NU4',15,'Enam Chowdhury','01766577988','enamchoudhury27@gmail.com','Sylhet','Sylhet','Sylhet Sadar','4 Boro Bazar, Ambokana','Testing',2701,60,2761,'pending',NULL,'sylotea/2026/11/ab6bc30367e93f65edf1170503b9703f.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-11-26 10:39:53','2026-11-26 15:39:54'),

  (25,'SYL-261204-DQW',6,'A person EveryOne Knows','01991845902','gazimaksudurcse@gmail.com','Rangpur','Rangpur','Badarganj','Upazila / Thana
Delivery to Rangpur: ৳150· 4–6 business days','a check order request',2000,150,2150,'pending',NULL,'sylotea/2026/12/75596da76d28b31af0c7139ce9704253.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-12-04 06:26:50','2026-12-04 11:26:50'),

  (26,'SYL-261204-T0R',16,'AKIB ADNAN','01864606046','akib26122@gmail.com','Sylhet','Sylhet','Sylhet Sadar','Probaho 9 taltola',NULL,241,60,301,'pending',NULL,'sylotea/2026/12/5b2a8eba53a789156e56f81515478ca0.pdf','unpaid',NULL,NULL,NULL,'online',NULL,NULL,'2026-12-04 07:06:04','2026-12-04 12:06:05');

-- ── order_shipments (one house shipment per order; 0 bps snapshot) ───────────

INSERT IGNORE INTO `order_shipments`
  (`id`,`order_id`,`store_id`,`shipment_index`,`status`,
   `subtotal`,`delivery_charge`,
   `commission_rate_bps_snapshot`,`commission_base`,`platform_share`,`manager_net`,
   `sale_channel`,`attempted_by`,`status_updated_by`,
   `commission_settled_at`,`commission_settled_by`,`settlement_note`,
   `created_at`,`updated_at`)
VALUES
  (1,1,1,1,'pending',1575,120,0,1575,0,1575,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-10 14:05:55','2026-11-12 18:36:41'),
  (2,2,1,1,'processing',200,150,0,200,0,200,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-11 06:11:27','2026-11-11 18:05:14'),
  (3,3,1,1,'pending',3394,0,0,3394,0,3394,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-11 21:15:58','2026-11-11 21:15:58'),
  (4,4,1,1,'pending',3975,0,0,3975,0,3975,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-11 21:31:08','2026-11-11 21:31:08'),
  (5,5,1,1,'pending',2915,130,0,2915,0,2915,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-11 21:43:54','2026-11-11 21:43:54'),
  (6,6,1,1,'pending',14700,0,0,14700,0,14700,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-11 22:09:08','2026-11-11 22:09:08'),
  (7,7,1,1,'pending',875,100,0,875,0,875,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-11 22:20:13','2026-11-11 22:20:13'),
  (8,8,1,1,'pending',7058,0,0,7058,0,7058,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-12 02:41:21','2026-11-12 07:48:22'),
  (9,9,1,1,'delivered',95,100,0,95,0,95,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-12 02:56:54','2026-11-14 12:37:13'),
  (10,10,1,1,'pending',670,130,0,670,0,670,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-12 13:01:26','2026-11-12 18:01:26'),
  (11,11,1,1,'pending',175,150,0,175,0,175,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-12 13:36:10','2026-11-12 18:36:10'),
  (12,12,1,1,'pending',670,130,0,670,0,670,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-12 13:38:51','2026-11-12 18:38:51'),
  (13,13,1,1,'pending',890,150,0,890,0,890,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-12 14:00:38','2026-11-12 19:00:39'),
  (14,14,1,1,'confirmed',70,150,0,70,0,70,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-13 14:17:08','2026-11-13 19:21:21'),
  (15,15,1,1,'pending',1760,60,0,1760,0,1760,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-14 03:33:57','2026-11-14 08:33:58'),
  (16,16,1,1,'pending',4050,0,0,4050,0,4050,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-14 05:49:11','2026-11-14 10:49:11'),
  (17,17,1,1,'shipped',2070,150,0,2070,0,2070,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-14 06:05:59','2026-11-14 11:52:26'),
  (18,18,1,1,'delivered',2175,0,0,2175,0,2175,'offline',NULL,NULL,NULL,NULL,NULL,'2026-11-14 06:54:14','2026-11-14 06:54:14'),
  (19,19,1,1,'pending',238,120,0,238,0,238,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-14 11:13:02','2026-11-14 16:13:03'),
  (20,20,1,1,'delivered',6810,0,0,6810,0,6810,'offline',NULL,NULL,NULL,NULL,NULL,'2026-11-15 00:32:14','2026-11-15 00:32:14'),
  (21,21,1,1,'confirmed',200,100,0,200,0,200,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-15 09:05:24','2026-11-15 15:12:37'),
  (22,22,1,1,'confirmed',250,60,0,250,0,250,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-16 08:25:34','2026-11-19 13:09:53'),
  (23,23,1,1,'pending',125,60,0,125,0,125,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-19 07:44:12','2026-11-19 12:44:12'),
  (24,24,1,1,'pending',2701,60,0,2701,0,2701,'online',NULL,NULL,NULL,NULL,NULL,'2026-11-26 10:39:53','2026-11-26 15:39:54'),
  (25,25,1,1,'pending',2000,150,0,2000,0,2000,'online',NULL,NULL,NULL,NULL,NULL,'2026-12-04 06:26:50','2026-12-04 11:26:50'),
  (26,26,1,1,'pending',241,60,0,241,0,241,'online',NULL,NULL,NULL,NULL,NULL,'2026-12-04 07:06:04','2026-12-04 12:06:05');

-- ── order_lines ───────────────────────────────────────────────────────────────

INSERT IGNORE INTO `order_lines`
  (`id`,`order_id`,`shipment_id`,`product_id`,`product_name`,`variant_label`,`unit_price`,`qty`)
VALUES
  (1,1,1,33,'Maryam Date','1kg',800,1),
  (2,1,1,32,'Ajwa Date','500g',700,1),
  (3,1,1,36,'Date Palm','250g',75,1),
  (4,2,2,1,'Black Tea','250g',200,1),
  (5,3,3,1,'Black Tea','1kg',800,1),
  (6,3,3,3,'Masala Tea','1kg',1000,1),
  (7,3,3,12,'Cashew Nut','1kg',500,1),
  (8,3,3,14,'Roasted Chinese Almonds','500g',547,2),
  (9,4,4,4,'Cloves','100g',175,1),
  (10,4,4,5,'Cardamom','1kg',3800,1),
  (11,5,5,12,'Cashew Nut','250g',125,1),
  (12,5,5,15,'Raw Chinese Almonds','500g',110,1),
  (13,5,5,16,'Pistachio Nuts','1kg',670,4),
  (14,6,6,2,'Green Tea','1kg',3500,1),
  (15,6,6,3,'Masala Tea','1kg',1000,1),
  (16,6,6,27,'Red Sugar','5kg',1700,6),
  (17,7,7,2,'Green Tea','250g',875,1),
  (18,8,8,2,'Green Tea','1kg',3500,2),
  (19,8,8,9,'Cinnamon','100g',58,1),
  (20,9,9,6,'Nutmeg','100g',95,1),
  (21,10,10,16,'Pistachio Nuts','1kg',670,1),
  (22,11,11,16,'Pistachio Nuts','100g',175,1),
  (23,12,12,28,'Date Molasses','1kg',670,1),
  (24,13,13,28,'Date Molasses','1kg',670,1),
  (25,13,13,27,'Red Sugar','1kg',220,1),
  (26,14,14,44,'whole-wheat-atta','1kg',70,1),
  (27,15,15,1,'Black Tea','500g',400,1),
  (28,15,15,3,'Masala Tea','500g',500,1),
  (29,15,15,42,'moong-dal','1kg',190,1),
  (30,15,15,28,'Date Molasses','1kg',670,1),
  (31,16,16,5,'Cardamom','1kg',3800,1),
  (32,16,16,8,'Mix Masala','500g',250,1),
  (33,17,17,2,'Green Tea','250g',875,2),
  (34,17,17,44,'whole-wheat-atta','5kg',320,1),
  (35,18,18,44,'Whole Wheat Atta','2kg',135,1),
  (36,18,18,39,'Chinigura Rice','2kg',680,3),
  (37,19,19,6,'Nutmeg','250g',238,1),
  (38,20,20,44,'Whole Wheat Atta','5kg',320,12),
  (39,20,20,34,'Mabrum Date','500g',390,2),
  (40,20,20,4,'Cloves','250g',438,5),
  (41,21,21,1,'Black Tea','250g',200,1),
  (42,22,22,3,'Masala Tea','250g',250,1),
  (43,23,23,24,'Mustard Flower Honey','250g',125,1),
  (44,24,24,1,'Black Tea','500g',400,2),
  (45,24,24,4,'Cloves','250g',438,1),
  (46,24,24,5,'Cardamom','250g',950,1),
  (47,24,24,10,'Almond','250g',363,1),
  (48,24,24,21,'Ghani Broken Mustard Oil','500ml',150,1),
  (49,25,25,3,'Masala Tea','250g',250,1),
  (50,25,25,4,'Cloves','1kg',1750,1),
  (51,26,26,8,'Mix Masala','250g',125,1),
  (52,26,26,9,'Cinnamon','100g',58,2);

ALTER TABLE `orders`          AUTO_INCREMENT = 27;
ALTER TABLE `order_shipments` AUTO_INCREMENT = 27;
ALTER TABLE `order_lines`     AUTO_INCREMENT = 53;

SET FOREIGN_KEY_CHECKS = 1;

SELECT
  (SELECT COUNT(*) FROM `customers`) AS customers,
  (SELECT COUNT(*) FROM `orders`) AS orders,
  (SELECT COUNT(*) FROM `order_shipments`) AS shipments,
  (SELECT COUNT(*) FROM `order_lines`) AS order_lines;
