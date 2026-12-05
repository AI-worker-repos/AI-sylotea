-- ═══════════════════════════════════════════════════════════════════════════
-- SyloTea — Catalog + house seed  (run SECOND, after 001_schema.sql)
-- ═══════════════════════════════════════════════════════════════════════════
--
-- Seeds:
--   • categories (from live v1 dump; excludes junk test category mouse-g)
--   • house store id 1, "SyloTea", type both (no manager until an admin assigns one)
--   • role_permissions for admin, manager, and staff
--   • house delivery rates (legacy global charges + ৳3000 free threshold)
--   • products + variants from live v1 dump (publish_state=live, owner_store_id=1)
--     including stock_qty / is_available where set in production
--
-- Safe to re-run: INSERT IGNORE on unique slug / (product_id, label) / role permission.
-- Fresh install: 001_schema.sql → this file → (optional) 003_demo_orders.sql
-- Admin users are NOT seeded — create the first admin via /admin/setup.
-- Source dump: shahidur_sylotea.json (v1 tables adapted to Run 1–5 schema).
-- ═══════════════════════════════════════════════════════════════════════════

SET NAMES utf8mb4;

-- ── Categories ───────────────────────────────────────────────────────────────

INSERT IGNORE INTO `categories`
  (`id`, `slug`, `label`, `emoji`, `description`, `image_url`, `image_path`, `sort_order`, `is_active`)
VALUES  (1,'tea','Tea','🍵','Premium Sylheti teas — handpicked, aromatic, and full of tradition.','https://img.sylotea.com/uploads/main/2026/11/ae750520e688893733f44e2e2a843c31.webp','uploads/main/2026/11/ae750520e688893733f44e2e2a843c31.webp',1,1),
  (2,'spices','Spices','🌿','Whole and ground spices sourced from the finest growing regions.','https://img.sylotea.com/uploads/main/2026/11/99db2038a267d94026e0549b91cc3e23.webp','uploads/main/2026/11/99db2038a267d94026e0549b91cc3e23.webp',2,1),
  (3,'nuts-and-others','Nuts & Seeds','🥜','Nutritious nuts and seeds for healthy snacking and cooking.','https://img.sylotea.com/uploads/main/2026/11/414923a9716dd4c2db750160744be822.webp','uploads/main/2026/11/414923a9716dd4c2db750160744be822.webp',3,1),
  (4,'oil','Oil','🫒','Cold-pressed and refined oils for a healthy kitchen.','https://img.sylotea.com/uploads/main/2026/11/2ddb526270e757e65395946e87c030ed.webp','uploads/main/2026/11/2ddb526270e757e65395946e87c030ed.webp',4,1),
  (5,'honey','Honey','🍯','Pure, raw honey from natural flower sources across Bangladesh.','https://img.sylotea.com/uploads/main/2026/11/321e040d64c75ddc0e2001afa70e28f3.webp','uploads/main/2026/11/321e040d64c75ddc0e2001afa70e28f3.webp',5,1),
  (6,'sugar-and-jaggery','Sugar & Jaggery','🧂','Natural sweeteners: unrefined jaggery and wholesome sugar.','https://img.sylotea.com/uploads/main/2026/11/ad3ea28e81c70d80d05ec9c867b3e279.webp','uploads/main/2026/11/ad3ea28e81c70d80d05ec9c867b3e279.webp',6,1),
  (7,'ghee','Ghee','🧈','Clarified butter crafted the traditional way for rich flavour.','https://img.sylotea.com/uploads/main/2026/11/124c052fa03a56edeb29347175fe12d0.webp','uploads/main/2026/11/124c052fa03a56edeb29347175fe12d0.webp',7,1),
  (8,'dates','Dates','🌴','Premium dates — Ajwa, Medjool, and more — sourced from the Middle East.','https://img.sylotea.com/uploads/main/2026/11/47865ea57f05528d91d19f5ea45a1ace.webp','uploads/main/2026/11/47865ea57f05528d91d19f5ea45a1ace.webp',8,1),
  (9,'rice','Rice','🍚','Fragrant Bangladeshi rice varieties: Basmati, Chinigura, and Katari Atop.','https://img.sylotea.com/uploads/main/2026/11/9dd4140e6acc01b242a5fed9a430351b.webp','uploads/main/2026/11/9dd4140e6acc01b242a5fed9a430351b.webp',9,1),
  (10,'lentils-pulses','Lentils & Pulses','🫛','Everyday dals for the Bangladeshi kitchen — masoor, moong, cholar, and mashkolai, cleaned and packed for the week’s cooking.','https://img.sylotea.com/uploads/sylotea/2026/11/91e5c2f650647ca5363e98a320398aa7.webp','uploads/sylotea/2026/11/91e5c2f650647ca5363e98a320398aa7.webp',10,1),
  (12,'flour-grains','Flour & Grains','🌾','Milled grains for the daily kitchen: atta for ruti, suji for halwa and semai, besan for batter, and rice flour for pithas.','https://img.sylotea.com/uploads/sylotea/2026/11/b83219e76f682c656240a4521ccc1d6b.webp','uploads/sylotea/2026/11/b83219e76f682c656240a4521ccc1d6b.webp',11,1),
  (11,'pickles','Pickles','🥒','Small-batch achars in mustard oil, with the sharp, savoury taste of a Sylheti kitchen. A spoonful beside rice, dal, or khichuri.','https://img.sylotea.com/uploads/sylotea/2026/11/4f4cf076d90537eff4f37e0931627eec.webp','uploads/sylotea/2026/11/4f4cf076d90537eff4f37e0931627eec.webp',12,1);
ALTER TABLE `categories` AUTO_INCREMENT = 13;

-- ── House store ──────────────────────────────────────────────────────────────

INSERT IGNORE INTO `stores` (`id`, `name`, `store_type`)
VALUES (1, 'SyloTea', 'both');

INSERT IGNORE INTO `role_permissions` (`role`, `permission`) VALUES
  ('admin', 'managers.create'),
  ('admin', 'staff.create'),
  ('admin', 'products.read_all'),
  ('admin', 'products.assign_owner'),
  ('admin', 'products.create_draft'),
  ('admin', 'products.approve'),
  ('admin', 'catalog.write'),
  ('admin', 'commissions.offer'),
  ('admin', 'stock.update_direct'),
  ('admin', 'delivery.manage_own'),
  ('admin', 'orders.manage'),
  ('admin', 'offline.record'),
  ('admin', 'returns.resolve_disputes'),
  ('admin', 'customers.read_all'),
  ('admin', 'audit.read'),
  ('admin', 'analytics.read_all'),
  ('admin', 'commissions.settle'),
  ('manager', 'staff.create'),
  ('manager', 'products.read_own'),
  ('manager', 'products.create_draft'),
  ('manager', 'products.submit_publish'),
  ('manager', 'products.submit_edit'),
  ('manager', 'products.withdraw_edit'),
  ('manager', 'categories.request'),
  ('manager', 'commissions.respond'),
  ('manager', 'stock.update_direct'),
  ('manager', 'stock.approve_staff'),
  ('manager', 'delivery.manage_own'),
  ('manager', 'orders.read_own_shipments'),
  ('manager', 'orders.update_own_shipments'),
  ('manager', 'offline.record'),
  ('manager', 'returns.manage_own'),
  ('manager', 'analytics.read_own'),
  ('staff', 'stock.request'),
  ('staff', 'products.submit_edit'),
  ('staff', 'offline.record');

-- House store: commission gate treats store id 1 as accepted in app code
-- (see commissions/channel-gate.ts).

-- House store delivery rates (today's global zone charges + ৳3000 free threshold).
INSERT IGNORE INTO `store_delivery_rates`
  (`store_id`, `zone`, `charge_bdt`, `free_delivery_threshold_bdt`)
VALUES
  (1, 'sylhet-city', 60, 3000),
  (1, 'sylhet-division', 100, 3000),
  (1, 'dhaka', 120, 3000),
  (1, 'chittagong', 130, 3000),
  (1, 'standard', 150, 3000);

-- ── Products & Variants (explicit ids match live dump / 003 order_lines) ─────
-- publish_state=live, owner_store_id=1 (house). Stock fields preserved from dump.

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (1,'black-tea','Black Tea','Black tea is a type of tea that is more oxidized than oolong, yellow, white, and green teas. Black tea is generally stronger in flavour than other teas.','tea','https://img.sylotea.com/uploads/main/2026/11/807513056b94bf3fee050c06ca40cd5b.webp','uploads/main/2026/11/807513056b94bf3fee050c06ca40cd5b.webp',1,1,13,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (1,1,'250g',200,0,0,29),
  (2,1,'500g',400,1,1,NULL),
  (3,1,'1kg',800,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (2,'green-tea','Green Tea','Green tea comes from unoxidized leaves of the Camellia sinensis bush. It is one of the least processed types of tea and therefore contains the most antioxidants.','tea','https://img.sylotea.com/uploads/main/2026/11/e4fbe6d17a36462cbb9f5b466ee0dd63.webp','uploads/main/2026/11/e4fbe6d17a36462cbb9f5b466ee0dd63.webp',1,1,14,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (4,2,'250g',875,0,1,NULL),
  (5,2,'500g',1750,1,0,NULL),
  (6,2,'1kg',3500,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (3,'masala-tea','Masala Tea','Masala chai is a popular beverage originating from South Asia. It is made by brewing black tea with a mixture of aromatic herbs and spices.','tea','https://img.sylotea.com/uploads/main/2026/11/d413d16fcb98a11a5e9492adb7a8e4fd.webp','uploads/main/2026/11/d413d16fcb98a11a5e9492adb7a8e4fd.webp',1,1,15,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (7,3,'250g',250,0,1,NULL),
  (8,3,'500g',500,1,1,NULL),
  (9,3,'1kg',1000,2,0,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (4,'cloves','Cloves','Cloves are the aromatic flower buds of a tree in the family Myrtaceae, Syzygium aromaticum. They are native to the Maluku Islands.','spices','https://img.sylotea.com/uploads/main/2026/11/9ce9219c22232a43fca2360c4814289d.webp','uploads/main/2026/11/9ce9219c22232a43fca2360c4814289d.webp',1,1,16,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (10,4,'100g',175,0,0,NULL),
  (11,4,'250g',438,1,1,NULL),
  (12,4,'1kg',1750,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (5,'cardamom','Cardamom','Cardamom is a spice that comes from the seeds of plants in the Zingiberaceae family. It has a warm, sweet, and spicy aroma.','spices','https://img.sylotea.com/uploads/main/2026/11/3616939b116d24f679a0fae518ed50df.webp','uploads/main/2026/11/3616939b116d24f679a0fae518ed50df.webp',1,1,17,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (13,5,'100g',380,0,0,NULL),
  (14,5,'250g',950,1,1,NULL),
  (15,5,'1kg',3800,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (6,'nutmeg','Nutmeg','Nutmeg is a spice that comes from the seed of the Myristica fragrans tree. It has a warm, slightly sweet flavour.','spices','https://img.sylotea.com/uploads/main/2026/11/8a456b1d2ae4b1acab0706cf1baac1a7.webp','uploads/main/2026/11/8a456b1d2ae4b1acab0706cf1baac1a7.webp',1,1,18,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (16,6,'100g',95,0,1,NULL),
  (17,6,'250g',238,1,1,NULL),
  (18,6,'1kg',950,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (7,'star-masala','Star Masala','Star anise is a spice made from the fruit of the Chinese evergreen tree Illicium verum. Its strong, licorice-like flavour elevates curries and teas.','spices','https://img.sylotea.com/uploads/main/2026/11/5f803f8162aea3b6ac18e4cff3fc183d.webp','uploads/main/2026/11/5f803f8162aea3b6ac18e4cff3fc183d.webp',1,0,19,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (19,7,'100g',158,0,1,NULL),
  (20,7,'250g',395,1,1,NULL),
  (21,7,'1kg',1580,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (8,'mix-masala','Mix Masala','A perfect blend of 10 choicest, aromatic and roasted spices. The secret ingredient that makes your everyday vegetables and curries extraordinary.','spices','https://img.sylotea.com/uploads/main/2026/11/229cdbf13d4ad787de2a7b9755f3aac8.webp','uploads/main/2026/11/229cdbf13d4ad787de2a7b9755f3aac8.webp',1,0,20,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (22,8,'250g',125,0,1,NULL),
  (23,8,'500g',250,1,1,NULL),
  (24,8,'1kg',500,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (9,'cinnamon','Cinnamon','Cinnamon is a spice that comes from the bark of certain trees in the Cinnamomum genus. It has a sweet, warm flavour and is used in both sweet and savoury dishes.','spices','https://img.sylotea.com/uploads/main/2026/11/1417a69df8db6b2e68dfa8512bfc451a.webp','uploads/main/2026/11/1417a69df8db6b2e68dfa8512bfc451a.webp',1,0,21,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (25,9,'100g',58,0,1,NULL),
  (26,9,'250g',145,1,1,10),
  (27,9,'1kg',579,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (10,'almond','Almond','Premium almonds rich in healthy fats, protein, fibre, vitamins, and minerals. A nutritious and satisfying snack.','nuts-and-others','https://img.sylotea.com/uploads/main/2026/11/306870e83eb55447cfae4d2939359885.webp','uploads/main/2026/11/306870e83eb55447cfae4d2939359885.webp',1,0,22,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (28,10,'250g',363,0,1,NULL),
  (29,10,'500g',725,1,1,NULL),
  (30,10,'1kg',1450,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (11,'chia-seeds','Chia Seeds','Chia seeds are tiny black seeds from the plant Salvia hispanica. They are among the most nutritious foods on the planet, loaded with fibre and omega-3 fatty acids.','nuts-and-others','https://img.sylotea.com/uploads/main/2026/11/6ffcdc208afc60536140492b979e3690.webp','uploads/main/2026/11/6ffcdc208afc60536140492b979e3690.webp',1,0,23,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (31,11,'250g',113,0,1,NULL),
  (32,11,'500g',225,1,1,NULL),
  (33,11,'1kg',450,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (12,'cashew-nut','Cashew Nut','Cashews are a rich source of protein and healthy fats. Their creamy, mild flavour makes them perfect for snacking and cooking.','nuts-and-others','https://img.sylotea.com/uploads/main/2026/11/1450e853bb37d4ea64dbcd7bc37fb66e.webp','uploads/main/2026/11/1450e853bb37d4ea64dbcd7bc37fb66e.webp',1,0,24,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (34,12,'250g',300,0,1,NULL),
  (35,12,'500g',600,1,1,NULL),
  (36,12,'1kg',1200,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (13,'roasted-cashew-nuts','Roasted Cashew Nuts','Premium cashew nuts, dry-roasted to perfection for a satisfying crunch and rich, nutty flavour.','nuts-and-others','https://img.sylotea.com/uploads/main/2026/11/762e222985f55790917fe82d38242cfe.webp','uploads/main/2026/11/762e222985f55790917fe82d38242cfe.webp',1,0,25,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (37,13,'250g',498,0,1,NULL),
  (38,13,'500g',995,1,1,NULL),
  (39,13,'1kg',1990,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (14,'roasted-chinese-almonds','Roasted Chinese Almonds','Ginkgo nuts roasted to bring out their savoury, slightly sweet flavour. A popular snack and cooking ingredient.','nuts-and-others','https://img.sylotea.com/uploads/main/2026/11/81e23b2117df493a3923f829516727df.webp','uploads/main/2026/11/81e23b2117df493a3923f829516727df.webp',1,0,26,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (40,14,'250g',150,0,1,NULL),
  (41,14,'500g',300,1,1,NULL),
  (42,14,'1kg',599,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (15,'raw-chinese-almonds','Raw Chinese Almonds','Raw ginkgo nuts, a nutritious ingredient used in traditional Asian cooking and herbal remedies.','nuts-and-others','https://img.sylotea.com/uploads/main/2026/11/280f60548f4a33941cd29fe649201712.webp','uploads/main/2026/11/280f60548f4a33941cd29fe649201712.webp',1,0,27,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (43,15,'250g',62,0,1,NULL),
  (44,15,'500g',124,1,1,NULL),
  (45,15,'1kg',248,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (16,'pistachio-nuts','Pistachio Nuts','Premium pistachio nuts, a rich source of healthy fats, protein, and antioxidants. Naturally delicious and satisfying.','nuts-and-others','https://img.sylotea.com/uploads/main/2026/11/1ff28dd68b475782dbe6184102f534f8.webp','uploads/main/2026/11/1ff28dd68b475782dbe6184102f534f8.webp',1,0,28,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (46,16,'250g',725,0,1,NULL),
  (47,16,'500g',1450,1,1,NULL),
  (48,16,'1kg',2899,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (17,'black-cumin-oil','Black Cumin Oil','Cold-pressed black cumin (kalonji) oil, revered for centuries in traditional medicine for its powerful health benefits.','oil','https://img.sylotea.com/uploads/main/2026/11/556d48e5e755a55ea1ceb6ca208ea7c0.webp','uploads/main/2026/11/556d48e5e755a55ea1ceb6ca208ea7c0.webp',1,0,29,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (49,17,'250ml',225,0,1,NULL),
  (50,17,'500ml',450,1,1,NULL),
  (51,17,'1L',900,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (18,'coconut-oil','Coconut Oil','Pure coconut oil, versatile for cooking, baking, and skin care. Naturally rich in healthy medium-chain fatty acids.','oil','https://img.sylotea.com/uploads/main/2026/11/8dda199df48bb9af8a6d31812b829a3d.webp','uploads/main/2026/11/8dda199df48bb9af8a6d31812b829a3d.webp',1,0,30,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (52,18,'250ml',200,0,1,NULL),
  (53,18,'500ml',400,1,1,NULL),
  (54,18,'1L',800,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (19,'olive-oil','Olive Oil','High-quality olive oil with a light, fruity flavour. A staple of healthy Mediterranean-style cooking.','oil','https://img.sylotea.com/uploads/main/2026/11/c98cc37b715c6d1d5f93d2a8fe998e71.webp','uploads/main/2026/11/c98cc37b715c6d1d5f93d2a8fe998e71.webp',1,0,31,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (55,19,'250ml',63,0,1,NULL),
  (56,19,'500ml',125,1,1,NULL),
  (57,19,'1L',250,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (20,'linseed-oil','Linseed Oil','Cold-pressed flaxseed (linseed) oil, one of the richest plant sources of omega-3 fatty acids.','oil','https://img.sylotea.com/uploads/main/2026/11/22c60a55cb2f8de928509aa8180d5427.webp','uploads/main/2026/11/22c60a55cb2f8de928509aa8180d5427.webp',1,0,32,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (58,20,'250ml',433,0,1,NULL),
  (59,20,'500ml',867,1,1,NULL),
  (60,20,'1L',1733,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (21,'ghani-broken-mustard-oil','Ghani Broken Mustard Oil','Traditional wooden-press (ghani) mustard oil with a pungent, distinctive flavour used across South Asian cuisine.','oil','https://img.sylotea.com/uploads/main/2026/11/eb5bbf7f2f8e39fa1452a0f22a26250d.webp','uploads/main/2026/11/eb5bbf7f2f8e39fa1452a0f22a26250d.webp',1,0,33,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (61,21,'250ml',75,0,1,NULL),
  (62,21,'500ml',150,1,1,NULL),
  (63,21,'1L',300,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (22,'sesame-oil','Sesame Oil','Rich, nutty sesame oil — a staple in Asian cooking that adds a deep, toasty flavour to dishes.','oil','https://img.sylotea.com/uploads/main/2026/11/1a878167d3ecca2bf1f61d44944bf858.webp','uploads/main/2026/11/1a878167d3ecca2bf1f61d44944bf858.webp',1,0,34,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (64,22,'250ml',25,0,1,NULL),
  (65,22,'500ml',50,1,1,NULL),
  (66,22,'1L',100,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (23,'natural-chak-honey','Natural Chak Honey','Pure, raw honey harvested from the natural forest combs of the Sundarban mangroves. Rich in flavour and natural goodness.','honey','https://img.sylotea.com/uploads/main/2026/11/6b271277bf5f49f5cd0b1965980d7079.webp','uploads/main/2026/11/6b271277bf5f49f5cd0b1965980d7079.webp',1,0,35,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (67,23,'250g',400,0,1,NULL),
  (68,23,'500g',799,1,1,NULL),
  (69,23,'1kg',1598,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (24,'mustard-flower-honey','Mustard Flower Honey','Light, golden honey collected by bees from mustard blossoms. Mildly sweet with a slightly tangy note.','honey','https://img.sylotea.com/uploads/main/2026/11/323d9fc46660837ce3c392276c048771.webp','uploads/main/2026/11/323d9fc46660837ce3c392276c048771.webp',1,0,36,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (70,24,'250g',125,0,1,NULL),
  (71,24,'500g',250,1,1,NULL),
  (72,24,'1kg',500,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (25,'lychee-flower-honey','Lychee Flower Honey','Delicate, fragrant honey produced from lychee blossoms. Its floral sweetness makes it perfect for tea and desserts.','honey','https://img.sylotea.com/uploads/main/2026/11/c53cf27d13a87ee1b82e7c6fb8a78108.webp','uploads/main/2026/11/c53cf27d13a87ee1b82e7c6fb8a78108.webp',1,0,37,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (73,25,'250g',188,0,1,NULL),
  (74,25,'500g',375,1,1,NULL),
  (75,25,'1kg',750,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (26,'black-cumin-flower-honey','Black Cumin Flower Honey','A rare and prized honey from black cumin (kalonji) flowers, combining the therapeutic benefits of both honey and black seed.','honey','https://img.sylotea.com/uploads/main/2026/11/91bd114a67448c72ae43ca5ee4724a13.webp','uploads/main/2026/11/91bd114a67448c72ae43ca5ee4724a13.webp',1,0,38,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (76,26,'250g',274,0,1,NULL),
  (77,26,'500g',547,1,1,NULL),
  (78,26,'1kg',1094,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (27,'red-sugar','Red Sugar','Minimally processed red cane sugar with a rich molasses flavour. A healthier alternative to refined white sugar.','sugar-and-jaggery','https://img.sylotea.com/uploads/main/2026/11/3eb451b252b6ac93361d88d51f212bfd.webp','uploads/main/2026/11/3eb451b252b6ac93361d88d51f212bfd.webp',1,0,39,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (79,27,'250g',55,0,1,NULL),
  (80,27,'500g',110,1,1,NULL),
  (81,27,'1kg',220,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (28,'date-molasses','Date Molasses','Thick, dark date molasses (date syrup) — a traditional sweetener with a deep, caramel-like flavour used in desserts and cooking.','sugar-and-jaggery','https://img.sylotea.com/uploads/main/2026/11/3f13ad563cfa4fc8394c83ce8d24714e.webp','uploads/main/2026/11/3f13ad563cfa4fc8394c83ce8d24714e.webp',1,0,40,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (82,28,'250g',168,0,1,NULL),
  (83,28,'500g',335,1,1,NULL),
  (84,28,'1kg',670,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (29,'gawa-ghee','Gawa Ghee','Traditional clarified butter slow-cooked from cow milk, bringing the authentic rich flavour of the countryside to your kitchen.','ghee','https://img.sylotea.com/uploads/main/2026/11/f968f0cf274661647e450e224c6eb739.webp','uploads/main/2026/11/f968f0cf274661647e450e224c6eb739.webp',1,0,41,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (85,29,'250g',363,0,1,NULL),
  (86,29,'500g',725,1,1,NULL),
  (87,29,'1kg',1450,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (30,'cream-ghee','Cream Ghee','Smooth, aromatic ghee made from pure dairy cream — perfectly clarified for a golden, nutty finish.','ghee','https://img.sylotea.com/uploads/main/2026/11/d0e4d23c45129dde13b46c46594c9839.webp','uploads/main/2026/11/d0e4d23c45129dde13b46c46594c9839.webp',1,0,42,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (88,30,'250g',325,0,1,NULL),
  (89,30,'500g',650,1,1,NULL),
  (90,30,'1kg',1300,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (31,'butter','Butter','Pure, creamy butter made from fresh milk. Ideal for spreading, baking, and adding richness to savoury dishes.','ghee','https://img.sylotea.com/uploads/main/2026/11/afd2d14f37321f5842068927baa70d15.webp','uploads/main/2026/11/afd2d14f37321f5842068927baa70d15.webp',1,0,43,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (91,31,'250g',370,0,1,NULL),
  (92,31,'500g',740,1,1,NULL),
  (93,31,'1kg',1480,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (32,'ajwa-date','Ajwa Date','Ajwa dates are a soft dry variety of date fruit from Saudi Arabia. Cherished for their deep, dark colour and exceptional sweetness.','dates','https://img.sylotea.com/uploads/main/2026/11/1fe57346971f1849812500c96aa368e9.webp','uploads/main/2026/11/1fe57346971f1849812500c96aa368e9.webp',1,0,44,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (94,32,'250g',350,0,1,NULL),
  (95,32,'500g',700,1,1,NULL),
  (96,32,'1kg',1400,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (33,'maryam-date','Maryam Date','Maryam dates are known for their medium size, golden-brown skin, and semi-dry texture with a mellow sweetness.','dates','https://img.sylotea.com/uploads/main/2026/11/8382722bc8dbc2f361a283545ec4d2be.webp','uploads/main/2026/11/8382722bc8dbc2f361a283545ec4d2be.webp',1,0,45,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (97,33,'250g',200,0,1,NULL),
  (98,33,'500g',400,1,1,NULL),
  (99,33,'1kg',800,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (34,'mabrum-date','Mabrum Date','Mabrum dates originate from Saudi Arabia and are recognized by their long, thin shape and caramel-like flavour.','dates','https://img.sylotea.com/uploads/main/2026/11/683ab19028200df0214bcbe26d5cb7bb.webp','uploads/main/2026/11/683ab19028200df0214bcbe26d5cb7bb.webp',1,0,46,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (100,34,'250g',195,0,1,NULL),
  (101,34,'500g',390,1,1,NULL),
  (102,34,'1kg',780,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (35,'kurma-date','Kurma Date','Classic Kurma dates with a soft, chewy texture and natural sweetness. A popular everyday variety enjoyed across Asia.','dates','https://img.sylotea.com/uploads/main/2026/11/b04719f2e7118d834b3972f65b440947.webp','uploads/main/2026/11/b04719f2e7118d834b3972f65b440947.webp',1,0,47,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (103,35,'250g',115,0,1,NULL),
  (104,35,'500g',230,1,1,NULL),
  (105,35,'1kg',460,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (36,'date-palm','Date Palm','Locally sourced date palm fruit, small and firm with a distinct earthy sweetness cherished in Bangladeshi culture.','dates','https://img.sylotea.com/uploads/main/2026/11/75b1b76d6400d4542ca4d652a7f6c728.webp','uploads/main/2026/11/75b1b76d6400d4542ca4d652a7f6c728.webp',1,0,48,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (106,36,'250g',75,0,1,NULL),
  (107,36,'500g',150,1,1,NULL),
  (108,36,'1kg',300,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (37,'medjool-dates','Medjool Dates','The King of Dates — large, plump, and luxuriously sweet. Medjool dates are prized worldwide for their soft, moist flesh.','dates','https://img.sylotea.com/uploads/main/2026/11/c5c9db103e537c0f08a92c73d0965db8.webp','uploads/main/2026/11/c5c9db103e537c0f08a92c73d0965db8.webp',1,0,49,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (109,37,'250g',250,0,1,NULL),
  (110,37,'500g',500,1,1,NULL),
  (111,37,'1kg',1000,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (38,'basmati-rice','Basmati Rice (Long Grain)','Extra-long grain Basmati rice with a delicate floral aroma. Each grain cooks to perfection — fluffy, separate, and fragrant.','rice','https://img.sylotea.com/uploads/main/2026/11/e92363313cadf9dc9cecadd3270876c9.webp','uploads/main/2026/11/e92363313cadf9dc9cecadd3270876c9.webp',1,0,50,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (112,38,'1kg',400,0,1,NULL),
  (113,38,'2kg',800,1,1,NULL),
  (114,38,'5kg',2000,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (39,'chinigura-rice','Chinigura Rice','Chinigura is a short-grain, aromatic rice from Bangladesh prized for its sweet fragrance and tender texture — ideal for special occasions and polao.','rice','https://img.sylotea.com/uploads/main/2026/11/c004ee349cb3c9793db1da175e8092ea.webp','uploads/main/2026/11/c004ee349cb3c9793db1da175e8092ea.webp',1,0,51,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (115,39,'1kg',340,0,1,NULL),
  (116,39,'2kg',680,1,1,NULL),
  (117,39,'5kg',1700,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (40,'katari-atop-rice','Katari Atop Rice','Katari Atop is a traditional Bangladeshi fine rice variety with a natural fragrance and smooth taste, beloved for everyday cooking.','rice','https://img.sylotea.com/uploads/main/2026/11/fa33d0836c9925b19672e917b6974a6e.webp','uploads/main/2026/11/fa33d0836c9925b19672e917b6974a6e.webp',1,0,52,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (118,40,'1kg',85,0,1,NULL),
  (119,40,'2kg',170,1,1,NULL),
  (120,40,'5kg',425,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (41,'masoor-dal','Masoor Dal','Split red lentils that soften quickly into a smooth dal. Mild and earthy, this is the pot most homes cook through the week.','lentils-pulses','https://img.sylotea.com/uploads/sylotea/2026/11/c73f636714fd845de7e1d1f28f759885.webp','uploads/sylotea/2026/11/c73f636714fd845de7e1d1f28f759885.webp',1,0,60,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (121,41,'500g',90,0,1,NULL),
  (122,41,'1kg',170,1,1,NULL),
  (123,41,'2kg',330,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (42,'moong-dal','Moong Dal','Split moong dal with a light, gently sweet taste. It cooks soft and pale, and is often the dal served plain with rice and a little ghee.','lentils-pulses','https://img.sylotea.com/uploads/sylotea/2026/11/2cd670efcad1e8314e8f5b27d0c650df.webp','uploads/sylotea/2026/11/2cd670efcad1e8314e8f5b27d0c650df.webp',1,0,61,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (127,42,'500g',100,0,1,NULL),
  (128,42,'1kg',190,1,1,NULL),
  (129,42,'2kg',369,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (43,'mango-pickle','Mango Pickle','Green mango in mustard oil, with mustard seed, chilli, and a little turmeric. Sharp and salty, eaten by the spoon beside hot rice.','pickles','https://img.sylotea.com/uploads/sylotea/2026/11/a022258375973e69b92e246e58a022c2.webp','uploads/sylotea/2026/11/a022258375973e69b92e246e58a022c2.webp',1,0,80,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (133,43,'250g',160,0,1,NULL),
  (134,43,'500g',300,1,1,NULL),
  (135,43,'1kg',560,2,1,NULL);

INSERT IGNORE INTO `products` (`id`,`slug`,`name`,`description`,`category_slug`,`image_url`,`image_path`,`is_active`,`is_featured`,`sort_order`,`publish_state`,`owner_store_id`) VALUES
  (44,'whole-wheat-atta','Whole Wheat Atta','Whole wheat flour with the bran left in. Soft enough for daily ruti, paratha, and luchi.','flour-grains','https://img.sylotea.com/uploads/sylotea/2026/11/8609d1f017adc9f7ac590be587e2c190.webp','uploads/sylotea/2026/11/8609d1f017adc9f7ac590be587e2c190.webp',1,0,70,'live',1);
INSERT IGNORE INTO `product_variants` (`id`,`product_id`,`label`,`price`,`sort_order`,`is_available`,`stock_qty`) VALUES
  (139,44,'1kg',70,0,1,NULL),
  (140,44,'2kg',135,1,1,NULL),
  (141,44,'5kg',320,2,1,NULL);

ALTER TABLE `products` AUTO_INCREMENT = 45;
ALTER TABLE `product_variants` AUTO_INCREMENT = 142;
