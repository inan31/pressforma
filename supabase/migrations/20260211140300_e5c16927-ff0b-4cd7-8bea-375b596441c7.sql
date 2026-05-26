
-- Sub-categories for Visiting Card (ভিজিটিং কার্ড)
INSERT INTO product_categories (name, name_bn, slug, icon, parent_category_id, sort_order, is_active)
VALUES
  ('Embossed Card', 'এমবসড কার্ড', 'embossed-card', 'Layers', '87cdf550-d9ca-4ab9-acfb-71fb8c2370f4', 1, true),
  ('Glossy Card', 'গ্লসি কার্ড', 'glossy-card', 'Sparkles', '87cdf550-d9ca-4ab9-acfb-71fb8c2370f4', 2, true),
  ('Matte Card', 'ম্যাট কার্ড', 'matte-card', 'Square', '87cdf550-d9ca-4ab9-acfb-71fb8c2370f4', 3, true),
  ('Spot UV Card', 'স্পট ইউভি কার্ড', 'spot-uv-card', 'Sun', '87cdf550-d9ca-4ab9-acfb-71fb8c2370f4', 4, true);

-- Sub-categories for Packaging (প্যাকেজিং)
INSERT INTO product_categories (name, name_bn, slug, icon, parent_category_id, sort_order, is_active)
VALUES
  ('Food Box', 'ফুড বক্স', 'food-box', 'UtensilsCrossed', 'ced77242-e1e1-45df-a102-a47232cafee4', 1, true),
  ('Product Box', 'প্রোডাক্ট বক্স', 'product-box', 'Box', 'ced77242-e1e1-45df-a102-a47232cafee4', 2, true),
  ('Shopping Bag', 'শপিং ব্যাগ', 'shopping-bag', 'ShoppingBag', 'ced77242-e1e1-45df-a102-a47232cafee4', 3, true);

-- Sub-categories for Signboard & Banner (সাইনবোর্ড ও ব্যানার)
INSERT INTO product_categories (name, name_bn, slug, icon, parent_category_id, sort_order, is_active)
VALUES
  ('PVC Board', 'পিভিসি বোর্ড', 'pvc-board', 'LayoutGrid', '13441b01-cd83-4cf8-80af-b188cf279299', 1, true),
  ('Neon Sign', 'নিয়ন সাইন', 'neon-sign', 'Zap', '13441b01-cd83-4cf8-80af-b188cf279299', 2, true),
  ('Flex Banner', 'ফ্লেক্স ব্যানার', 'flex-banner', 'Flag', '13441b01-cd83-4cf8-80af-b188cf279299', 3, true);

-- Sub-categories for Stickers & Labels (স্টিকার ও লেবেল)
INSERT INTO product_categories (name, name_bn, slug, icon, parent_category_id, sort_order, is_active)
VALUES
  ('Product Label', 'প্রোডাক্ট লেবেল', 'product-label', 'Tag', 'c4abf444-ce3c-4892-b4a8-5207ce1e2a2c', 1, true),
  ('Vinyl Sticker', 'ভিনাইল স্টিকার', 'vinyl-sticker', 'Sticker', 'c4abf444-ce3c-4892-b4a8-5207ce1e2a2c', 2, true),
  ('Hologram Sticker', 'হলোগ্রাম স্টিকার', 'hologram-sticker', 'Shield', 'c4abf444-ce3c-4892-b4a8-5207ce1e2a2c', 3, true);
