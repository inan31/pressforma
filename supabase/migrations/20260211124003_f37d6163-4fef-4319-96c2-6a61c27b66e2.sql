
-- Seed Product Categories
INSERT INTO public.product_categories (name, name_bn, slug, icon, header_color, sort_order, is_active, description, description_bn) VALUES
('Business Card', 'ভিজিটিং কার্ড', 'visiting-card', 'CreditCard', '#1e40af', 1, true, 'Premium business cards with various finishes', 'প্রিমিয়াম ভিজিটিং কার্ড বিভিন্ন ফিনিশে'),
('Marketing Materials', 'মার্কেটিং ম্যাটেরিয়াল', 'marketing-materials', 'Megaphone', '#7c3aed', 2, true, 'Brochures, flyers, leaflets and more', 'ব্রোশিউর, ফ্লায়ার, লিফলেট এবং আরও অনেক কিছু'),
('Office Stationery', 'অফিস স্টেশনারি', 'office-stationery', 'FileText', '#059669', 3, true, 'Letterheads, envelopes, invoice pads', 'লেটারহেড, খাম, ইনভয়েস প্যাড'),
('Packaging', 'প্যাকেজিং', 'packaging', 'Package', '#dc2626', 4, true, 'Custom packaging solutions', 'কাস্টম প্যাকেজিং সমাধান'),
('Restaurant Packaging', 'রেস্তোরাঁ সাপ্লাই', 'restaurant-packaging', 'UtensilsCrossed', '#ea580c', 5, true, 'Food boxes, cups, menu cards', 'ফুড বক্স, কাপ, মেনু কার্ড'),
('Pharmaceutical Printing', 'মেডিকেল/ফার্মা', 'pharmaceutical-printing', 'Pill', '#0891b2', 6, true, 'Medicine labels, patient files, prescription pads', 'মেডিসিন লেবেল, পেশেন্ট ফাইল, প্রেসক্রিপশন প্যাড'),
('Corporate Gifts', 'গিফট আইটেম', 'corporate-gifts', 'Gift', '#be185d', 7, true, 'Mugs, pens, notebooks, diaries', 'মগ, কলম, নোটবুক, ডায়েরি'),
('Signboard & Banner', 'সাইনবোর্ড ও ব্যানার', 'signboard-banner', 'RectangleHorizontal', '#4338ca', 8, true, 'PVC banners, X-banners, billboards', 'PVC ব্যানার, X-ব্যানার, বিলবোর্ড'),
('Garments Accessories', 'গার্মেন্টস এক্সেসরিজ', 'garments-accessories', 'Shirt', '#9333ea', 9, true, 'Tags, hangtags, woven labels', 'ট্যাগ, হ্যাংট্যাগ, ওভেন লেবেল'),
('Stickers & Labels', 'স্টিকার ও লেবেল', 'stickers-labels', 'Sticker', '#e11d48', 10, true, 'Custom stickers and labels', 'কাস্টম স্টিকার ও লেবেল'),
('T-Shirt Printing', 'টি-শার্ট প্রিন্ট', 't-shirt-printing', 'Palette', '#ca8a04', 11, true, 'Screen print, DTG, sublimation', 'স্ক্রিন প্রিন্ট, DTG, সাবলিমেশন'),
('Digital Printing', 'ডিজিটাল প্রিন্টিং', 'digital-printing', 'Printer', '#2563eb', 12, true, 'High quality digital prints', 'উচ্চমানের ডিজিটাল প্রিন্ট');

-- Seed Products (30+ items across categories)
-- We need category IDs, so we'll use subqueries

-- Business Cards
INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_popular, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Embossed Visiting Card', 'এমবস ভিজিটিং কার্ড', 'embossed-visiting-card', 'Premium embossed finish business cards', 'প্রিমিয়াম এমবস ফিনিশ ভিজিটিং কার্ড', 5, 15, 'piece', true, true, true, 1, 'হ্যালো, আমি এমবস ভিজিটিং কার্ড অর্ডার করতে চাই। দাম ও ডিটেইলস জানাবেন।'
FROM product_categories WHERE slug = 'visiting-card';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_popular, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Glossy Visiting Card', 'গ্লসি ভিজিটিং কার্ড', 'glossy-visiting-card', 'Shiny glossy laminated cards', 'চকচকে গ্লসি ল্যামিনেটেড কার্ড', 3, 10, 'piece', true, false, true, 2, 'হ্যালো, আমি গ্লসি ভিজিটিং কার্ড অর্ডার করতে চাই।'
FROM product_categories WHERE slug = 'visiting-card';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Matte Visiting Card', 'ম্যাট ভিজিটিং কার্ড', 'matte-visiting-card', 'Elegant matte finish cards', 'এলিগ্যান্ট ম্যাট ফিনিশ কার্ড', 3, 12, 'piece', false, true, 3, 'হ্যালো, আমি ম্যাট ভিজিটিং কার্ড অর্ডার করতে চাই।'
FROM product_categories WHERE slug = 'visiting-card';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Spot UV Visiting Card', 'স্পট UV ভিজিটিং কার্ড', 'spot-uv-visiting-card', 'Premium spot UV coated cards', 'প্রিমিয়াম স্পট UV কোটেড কার্ড', 8, 20, 'piece', true, true, 4, 'হ্যালো, আমি স্পট UV ভিজিটিং কার্ড অর্ডার করতে চাই।'
FROM product_categories WHERE slug = 'visiting-card';

-- Marketing Materials
INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Brochure', 'ব্রোশিউর', 'brochure', 'Tri-fold and bi-fold brochures', 'ট্রাই-ফোল্ড ও বাই-ফোল্ড ব্রোশিউর', 10, 50, 'piece', true, true, 1, 'হ্যালো, আমি ব্রোশিউর প্রিন্ট করাতে চাই।'
FROM product_categories WHERE slug = 'marketing-materials';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Flyer', 'ফ্লায়ার', 'flyer', 'Single page promotional flyers', 'সিঙ্গেল পেজ প্রমোশনাল ফ্লায়ার', 3, 15, 'piece', false, true, 2, 'হ্যালো, আমি ফ্লায়ার প্রিন্ট করাতে চাই।'
FROM product_categories WHERE slug = 'marketing-materials';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Poster', 'পোস্টার', 'poster', 'High quality posters all sizes', 'উচ্চমানের পোস্টার সব সাইজে', 20, 200, 'piece', true, true, 3, 'হ্যালো, আমি পোস্টার প্রিন্ট করাতে চাই।'
FROM product_categories WHERE slug = 'marketing-materials';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Leaflet', 'লিফলেট', 'leaflet', 'Informational leaflets', 'তথ্যবহুল লিফলেট', 2, 10, 'piece', false, true, 4, 'হ্যালো, আমি লিফলেট প্রিন্ট করাতে চাই।'
FROM product_categories WHERE slug = 'marketing-materials';

-- Office Stationery
INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Letterhead', 'লেটারহেড', 'letterhead', 'Professional company letterheads', 'প্রফেশনাল কোম্পানি লেটারহেড', 5, 20, 'piece', true, true, 1, 'হ্যালো, আমি লেটারহেড প্রিন্ট করাতে চাই।'
FROM product_categories WHERE slug = 'office-stationery';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Envelope', 'খাম', 'envelope', 'Custom printed envelopes', 'কাস্টম প্রিন্টেড খাম', 5, 25, 'piece', false, true, 2, 'হ্যালো, আমি খাম প্রিন্ট করাতে চাই।'
FROM product_categories WHERE slug = 'office-stationery';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Invoice Pad', 'ইনভয়েস প্যাড', 'invoice-pad', 'Carbonless invoice pads', 'কার্বনলেস ইনভয়েস প্যাড', 150, 500, 'pad', true, true, 3, 'হ্যালো, আমি ইনভয়েস প্যাড বানাতে চাই।'
FROM product_categories WHERE slug = 'office-stationery';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'ID Card', 'আইডি কার্ড', 'id-card', 'PVC ID cards with printing', 'PVC আইডি কার্ড প্রিন্টিং সহ', 30, 100, 'piece', true, true, 4, 'হ্যালো, আমি আইডি কার্ড বানাতে চাই।'
FROM product_categories WHERE slug = 'office-stationery';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'File Folder', 'ফাইল ফোল্ডার', 'file-folder', 'Custom branded file folders', 'কাস্টম ব্র্যান্ডেড ফাইল ফোল্ডার', 20, 80, 'piece', false, true, 5, 'হ্যালো, আমি ফাইল ফোল্ডার বানাতে চাই।'
FROM product_categories WHERE slug = 'office-stationery';

-- Packaging
INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Custom Product Box', 'কাস্টম প্রোডাক্ট বক্স', 'custom-product-box', 'Custom printed product boxes', 'কাস্টম প্রিন্টেড প্রোডাক্ট বক্স', 15, 100, 'piece', true, true, 1, 'হ্যালো, আমি কাস্টম প্রোডাক্ট বক্স বানাতে চাই।'
FROM product_categories WHERE slug = 'packaging';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Shopping Bag', 'শপিং ব্যাগ', 'shopping-bag', 'Paper and non-woven bags', 'কাগজ ও নন-ওভেন ব্যাগ', 10, 60, 'piece', true, true, 2, 'হ্যালো, আমি শপিং ব্যাগ বানাতে চাই।'
FROM product_categories WHERE slug = 'packaging';

-- Restaurant
INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Food Box', 'ফুড বক্স', 'food-box', 'Branded food packaging boxes', 'ব্র্যান্ডেড ফুড প্যাকেজিং বক্স', 5, 30, 'piece', true, true, 1, 'হ্যালো, আমি ফুড বক্স বানাতে চাই।'
FROM product_categories WHERE slug = 'restaurant-packaging';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Paper Cup', 'পেপার কাপ', 'paper-cup', 'Custom printed paper cups', 'কাস্টম প্রিন্টেড পেপার কাপ', 3, 15, 'piece', false, true, 2, 'হ্যালো, আমি পেপার কাপ বানাতে চাই।'
FROM product_categories WHERE slug = 'restaurant-packaging';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Menu Card', 'মেনু কার্ড', 'menu-card', 'Restaurant menu cards', 'রেস্তোরাঁ মেনু কার্ড', 50, 300, 'piece', true, true, 3, 'হ্যালো, আমি মেনু কার্ড বানাতে চাই।'
FROM product_categories WHERE slug = 'restaurant-packaging';

-- Corporate Gifts
INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Ceramic Mug', 'সিরামিক মগ', 'ceramic-mug', 'Custom printed ceramic mugs', 'কাস্টম প্রিন্টেড সিরামিক মগ', 150, 400, 'piece', true, true, 1, 'হ্যালো, আমি কাস্টম মগ বানাতে চাই।'
FROM product_categories WHERE slug = 'corporate-gifts';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Branded Pen', 'ব্র্যান্ডেড কলম', 'branded-pen', 'Logo printed pens', 'লোগো প্রিন্টেড কলম', 15, 100, 'piece', false, true, 2, 'হ্যালো, আমি ব্র্যান্ডেড কলম অর্ডার করতে চাই।'
FROM product_categories WHERE slug = 'corporate-gifts';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Notebook/Diary', 'নোটবুক/ডায়েরি', 'notebook-diary', 'Custom branded notebooks', 'কাস্টম ব্র্যান্ডেড নোটবুক', 80, 500, 'piece', true, true, 3, 'হ্যালো, আমি কাস্টম নোটবুক/ডায়েরি বানাতে চাই।'
FROM product_categories WHERE slug = 'corporate-gifts';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Key Ring', 'কী রিং', 'key-ring', 'Custom printed key rings', 'কাস্টম প্রিন্টেড কী রিং', 20, 80, 'piece', false, true, 4, 'হ্যালো, আমি কাস্টম কী রিং অর্ডার করতে চাই।'
FROM product_categories WHERE slug = 'corporate-gifts';

-- Signboard & Banner
INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'PVC Banner', 'PVC ব্যানার', 'pvc-banner', 'Durable outdoor PVC banners', 'টেকসই আউটডোর PVC ব্যানার', 50, 200, 'sqft', true, true, 1, 'হ্যালো, আমি PVC ব্যানার বানাতে চাই।'
FROM product_categories WHERE slug = 'signboard-banner';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'X-Banner Stand', 'X-ব্যানার স্ট্যান্ড', 'x-banner-stand', 'Portable X-banner with stand', 'পোর্টেবল X-ব্যানার স্ট্যান্ডসহ', 500, 1500, 'set', true, true, 2, 'হ্যালো, আমি X-ব্যানার স্ট্যান্ড অর্ডার করতে চাই।'
FROM product_categories WHERE slug = 'signboard-banner';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Signboard', 'সাইনবোর্ড', 'signboard', 'LED and non-LED signboards', 'LED ও নন-LED সাইনবোর্ড', 2000, 15000, 'piece', true, true, 3, 'হ্যালো, আমি সাইনবোর্ড বানাতে চাই।'
FROM product_categories WHERE slug = 'signboard-banner';

-- Garments Accessories
INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Hang Tag', 'হ্যাং ট্যাগ', 'hang-tag', 'Custom printed hang tags', 'কাস্টম প্রিন্টেড হ্যাং ট্যাগ', 2, 10, 'piece', true, true, 1, 'হ্যালো, আমি হ্যাং ট্যাগ বানাতে চাই।'
FROM product_categories WHERE slug = 'garments-accessories';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Woven Label', 'ওভেন লেবেল', 'woven-label', 'High quality woven labels', 'উচ্চমানের ওভেন লেবেল', 3, 15, 'piece', false, true, 2, 'হ্যালো, আমি ওভেন লেবেল বানাতে চাই।'
FROM product_categories WHERE slug = 'garments-accessories';

-- Stickers & Labels
INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Product Label Sticker', 'প্রোডাক্ট লেবেল স্টিকার', 'product-label-sticker', 'Custom product labels', 'কাস্টম প্রোডাক্ট লেবেল', 1, 8, 'piece', true, true, 1, 'হ্যালো, আমি প্রোডাক্ট লেবেল স্টিকার বানাতে চাই।'
FROM product_categories WHERE slug = 'stickers-labels';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Die Cut Sticker', 'ডাই কাট স্টিকার', 'die-cut-sticker', 'Custom shape die cut stickers', 'কাস্টম শেইপ ডাই কাট স্টিকার', 2, 12, 'piece', true, true, 2, 'হ্যালো, আমি ডাই কাট স্টিকার বানাতে চাই।'
FROM product_categories WHERE slug = 'stickers-labels';

-- T-Shirt Printing
INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Screen Print T-Shirt', 'স্ক্রিন প্রিন্ট টি-শার্ট', 'screen-print-tshirt', 'Bulk screen printed t-shirts', 'বাল্ক স্ক্রিন প্রিন্টেড টি-শার্ট', 200, 600, 'piece', true, true, 1, 'হ্যালো, আমি স্ক্রিন প্রিন্ট টি-শার্ট অর্ডার করতে চাই।'
FROM product_categories WHERE slug = 't-shirt-printing';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'DTG Print T-Shirt', 'DTG প্রিন্ট টি-শার্ট', 'dtg-print-tshirt', 'Direct to garment printed shirts', 'ডিরেক্ট টু গার্মেন্ট প্রিন্টেড শার্ট', 400, 1000, 'piece', true, true, 2, 'হ্যালো, আমি DTG প্রিন্ট টি-শার্ট অর্ডার করতে চাই।'
FROM product_categories WHERE slug = 't-shirt-printing';

-- Digital Printing
INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Photo Print', 'ফটো প্রিন্ট', 'photo-print', 'High resolution photo printing', 'হাই রেজুলেশন ফটো প্রিন্টিং', 10, 100, 'piece', true, true, 1, 'হ্যালো, আমি ফটো প্রিন্ট করাতে চাই।'
FROM product_categories WHERE slug = 'digital-printing';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Canvas Print', 'ক্যানভাস প্রিন্ট', 'canvas-print', 'Premium canvas photo prints', 'প্রিমিয়াম ক্যানভাস ফটো প্রিন্ট', 500, 3000, 'piece', true, true, 2, 'হ্যালো, আমি ক্যানভাস প্রিন্ট করাতে চাই।'
FROM product_categories WHERE slug = 'digital-printing';

-- Pharmaceutical
INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Medicine Label', 'মেডিসিন লেবেল', 'medicine-label', 'Pharmaceutical medicine labels', 'ফার্মাসিউটিক্যাল মেডিসিন লেবেল', 1, 5, 'piece', true, true, 1, 'হ্যালো, আমি মেডিসিন লেবেল বানাতে চাই।'
FROM product_categories WHERE slug = 'pharmaceutical-printing';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Prescription Pad', 'প্রেসক্রিপশন প্যাড', 'prescription-pad', 'Doctor prescription pads', 'ডক্টর প্রেসক্রিপশন প্যাড', 100, 400, 'pad', true, true, 2, 'হ্যালো, আমি প্রেসক্রিপশন প্যাড বানাতে চাই।'
FROM product_categories WHERE slug = 'pharmaceutical-printing';

INSERT INTO public.products (category_id, name, name_bn, slug, short_description, short_description_bn, price_range_min, price_range_max, unit, is_featured, is_active, sort_order, whatsapp_message_template)
SELECT id, 'Patient File', 'পেশেন্ট ফাইল', 'patient-file', 'Hospital patient record files', 'হাসপাতাল পেশেন্ট রেকর্ড ফাইল', 15, 60, 'piece', false, true, 3, 'হ্যালো, আমি পেশেন্ট ফাইল বানাতে চাই।'
FROM product_categories WHERE slug = 'pharmaceutical-printing';

-- Insert some seed news ticker items for offers
INSERT INTO public.news_ticker (headline, link, is_active, sort_order) VALUES
('🔥 ভিজিটিং কার্ড ১০০ পিস মাত্র ৳৩০০ থেকে!', '/category/visiting-card', true, 1),
('📦 কাস্টম প্যাকেজিং বক্সে ২০% ছাড়!', '/category/packaging', true, 2),
('🎨 টি-শার্ট প্রিন্ট — ১০ পিসে স্পেশাল রেট!', '/category/t-shirt-printing', true, 3),
('📞 WhatsApp এ অর্ডার করুন: 01349-241386', null, true, 4)
ON CONFLICT DO NOTHING;

-- Insert site settings
INSERT INTO public.site_settings (key, value) VALUES
('whatsapp_number', '8801349241386'),
('phone_number', '01349-241386'),
('business_name', 'Printing Marketplace'),
('business_name_bn', 'প্রিন্টিং মার্কেটপ্লেস'),
('bkash_number', '01349-241386')
ON CONFLICT DO NOTHING;
