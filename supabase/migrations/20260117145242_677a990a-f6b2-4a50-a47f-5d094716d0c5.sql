
-- Clear existing data
DELETE FROM public.sector_courses;
DELETE FROM public.sectors;

-- Insert 12 Sectors (using auto-generated UUIDs)
INSERT INTO public.sectors (name, name_bn, slug, sort_order) VALUES
('Power, Electrical & Industrial Sector', 'পাওয়ার, ইলেকট্রিক্যাল ও ইন্ডাস্ট্রিয়াল সেক্টর', 'power-electrical-industrial-sector', 1),
('WiFi & Networking Sector', 'ওয়াইফাই ও নেটওয়ার্কিং সেক্টর', 'wifi-networking-sector', 2),
('Construction & Civil Works Sector', 'নির্মাণ ও সিভিল ওয়ার্কস সেক্টর', 'construction-civil-works-sector', 3),
('Mechanical & Utility Maintenance Sector', 'মেকানিক্যাল ও ইউটিলিটি মেইনটেন্যান্স সেক্টর', 'mechanical-utility-maintenance-sector', 4),
('Welding & Fabrication Sector', 'ওয়েল্ডিং ও ফ্যাব্রিকেশন সেক্টর', 'welding-fabrication-sector', 5),
('Wood & Interior Works', 'উড ও ইন্টেরিয়র ওয়ার্কস', 'wood-interior-works', 6),
('Cooling, AC & Refrigeration Sector', 'কুলিং, এসি ও রেফ্রিজারেশন সেক্টর', 'cooling-ac-refrigeration-sector', 7),
('Chemical & Product Manufacturing', 'কেমিক্যাল ও প্রোডাক্ট ম্যানুফ্যাকচারিং', 'chemical-product-manufacturing', 8),
('Paint & Surface Coating Sector', 'পেইন্ট ও সারফেস কোটিং সেক্টর', 'paint-surface-coating-sector', 9),
('Leather & Footwear Sector', 'লেদার ও ফুটওয়্যার সেক্টর', 'leather-footwear-sector', 10),
('Agriculture & Livestock Sector', 'কৃষি ও লাইভস্টক সেক্টর', 'agriculture-livestock-sector', 11),
('Plastic & Packaging Industry', 'প্লাস্টিক ও প্যাকেজিং ইন্ডাস্ট্রি', 'plastic-packaging-industry', 12);

-- Sector 1: Power, Electrical & Industrial (7 courses)
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Basic Electrical Repair & House Wiring', 'বেসিক ইলেকট্রিক্যাল রিপেয়ার ও হাউস ওয়্যারিং', 'basic-electrical-repair-house-wiring', id, 1 FROM public.sectors WHERE slug = 'power-electrical-industrial-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Industrial Electrical & PLC Automation', 'ইন্ডাস্ট্রিয়াল ইলেকট্রিক্যাল ও পিএলসি অটোমেশন', 'industrial-electrical-plc-automation', id, 2 FROM public.sectors WHERE slug = 'power-electrical-industrial-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Electronics & Home Appliance Repair', 'ইলেকট্রনিক্স ও হোম অ্যাপ্লায়েন্স রিপেয়ার', 'electronics-home-appliance-repair', id, 3 FROM public.sectors WHERE slug = 'power-electrical-industrial-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Mobile Phone Repair Technician', 'মোবাইল ফোন রিপেয়ার টেকনিশিয়ান', 'mobile-phone-repair-technician', id, 4 FROM public.sectors WHERE slug = 'power-electrical-industrial-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Lift & Escalator Installation & Maintenance', 'লিফট ও এস্কেলেটর ইনস্টলেশন ও রক্ষণাবেক্ষণ', 'lift-escalator-installation-maintenance', id, 5 FROM public.sectors WHERE slug = 'power-electrical-industrial-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Solar & Renewable Energy Technician', 'সোলার ও নবায়নযোগ্য জ্বালানি টেকনিশিয়ান', 'solar-renewable-energy-technician', id, 6 FROM public.sectors WHERE slug = 'power-electrical-industrial-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Substation & Transformer Maintenance', 'সাবস্টেশন ও ট্রান্সফরমার রক্ষণাবেক্ষণ', 'substation-transformer-maintenance', id, 7 FROM public.sectors WHERE slug = 'power-electrical-industrial-sector';

-- Sector 2: WiFi & Networking (4 courses)
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'CCTV & Security System Technician', 'সিসিটিভি ও সিকিউরিটি সিস্টেম টেকনিশিয়ান', 'cctv-security-system-technician', id, 1 FROM public.sectors WHERE slug = 'wifi-networking-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'WiFi & Network Cabling Technician', 'ওয়াইফাই ও নেটওয়ার্ক ক্যাবলিং টেকনিশিয়ান', 'wifi-network-cabling-technician', id, 2 FROM public.sectors WHERE slug = 'wifi-networking-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Fiber Optic Network Technician', 'ফাইবার অপটিক নেটওয়ার্ক টেকনিশিয়ান', 'fiber-optic-network-technician', id, 3 FROM public.sectors WHERE slug = 'wifi-networking-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'ISP, MikroTik & CCNA Network Administration', 'আইএসপি, মাইক্রোটিক ও CCNA নেটওয়ার্ক অ্যাডমিনিস্ট্রেশন', 'isp-mikrotik-ccna-network-administration', id, 4 FROM public.sectors WHERE slug = 'wifi-networking-sector';

-- Sector 3: Construction & Civil Works (9 courses)
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Building Painting (Normal & Spray)', 'বিল্ডিং পেইন্টিং (নরমাল ও স্প্রে)', 'building-painting-normal-spray', id, 1 FROM public.sectors WHERE slug = 'construction-civil-works-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Site Safety & Scaffolding Worker', 'সাইট সেফটি ও স্ক্যাফোল্ডিং কর্মী', 'site-safety-scaffolding-worker', id, 2 FROM public.sectors WHERE slug = 'construction-civil-works-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Steel Fixer / Rod Binding Worker', 'স্টিল ফিক্সার / রড বাইন্ডিং কর্মী', 'steel-fixer-rod-binding-worker', id, 3 FROM public.sectors WHERE slug = 'construction-civil-works-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Masonry & Tiles / Stone / Granite Fitting & Polishing', 'রাজমিস্ত্রি ও টাইলস / স্টোন / গ্রানাইট ফিটিং ও পলিশিং', 'masonry-tiles-stone-granite-fitting-polishing', id, 4 FROM public.sectors WHERE slug = 'construction-civil-works-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Formwork / Shuttering Carpenter', 'ফর্মওয়ার্ক / শাটারিং কার্পেন্টার', 'formwork-shuttering-carpenter', id, 5 FROM public.sectors WHERE slug = 'construction-civil-works-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Plumbing & Pipe Fitting Technician', 'প্লাম্বিং ও পাইপ ফিটিং টেকনিশিয়ান', 'plumbing-pipe-fitting-technician', id, 6 FROM public.sectors WHERE slug = 'construction-civil-works-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'POP, False Ceiling & Gypsum Worker', 'পিওপি, ফলস সিলিং ও জিপসাম কর্মী', 'pop-false-ceiling-gypsum-worker', id, 7 FROM public.sectors WHERE slug = 'construction-civil-works-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Aluminium & Glass Fabrication Technician', 'অ্যালুমিনিয়াম ও গ্লাস ফ্যাব্রিকেশন টেকনিশিয়ান', 'aluminium-glass-fabrication-technician', id, 8 FROM public.sectors WHERE slug = 'construction-civil-works-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Construction Heavy Equipment Operator', 'কনস্ট্রাকশন হেভি ইকুইপমেন্ট অপারেটর', 'construction-heavy-equipment-operator', id, 9 FROM public.sectors WHERE slug = 'construction-civil-works-sector';

-- Sector 4: Mechanical & Utility Maintenance (7 courses)
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Mechanical Maintenance & Fitting Technician', 'মেকানিক্যাল মেইনটেন্যান্স ও ফিটিং টেকনিশিয়ান', 'mechanical-maintenance-fitting-technician', id, 1 FROM public.sectors WHERE slug = 'mechanical-utility-maintenance-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'General Mechanic & Machine Maintenance', 'সাধারণ মেকানিক ও মেশিন রক্ষণাবেক্ষণ', 'general-mechanic-machine-maintenance', id, 2 FROM public.sectors WHERE slug = 'mechanical-utility-maintenance-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Machinist (Manual Lathe, Milling & Drilling)', 'ম্যানুয়াল লেদ, মিলিং ও ড্রিলিং মেশিন অপারেটর (মেশিনিস্ট)', 'machinist-manual-lathe-milling-drilling', id, 3 FROM public.sectors WHERE slug = 'mechanical-utility-maintenance-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'CNC Lathe Operator', 'CNC লেদ মেশিন অপারেটর', 'cnc-lathe-operator', id, 4 FROM public.sectors WHERE slug = 'mechanical-utility-maintenance-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Machine Shop Practice Technician', 'মেশিন শপ প্র্যাকটিস টেকনিশিয়ান', 'machine-shop-practice-technician', id, 5 FROM public.sectors WHERE slug = 'mechanical-utility-maintenance-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Boiler Operation & Industrial Utility Maintenance', 'বয়লার অপারেশন ও ইন্ডাস্ট্রিয়াল ইউটিলিটি রক্ষণাবেক্ষণ', 'boiler-operation-industrial-utility-maintenance', id, 6 FROM public.sectors WHERE slug = 'mechanical-utility-maintenance-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Industrial Automation & Robotics Technician', 'ইন্ডাস্ট্রিয়াল অটোমেশন ও রোবোটিক্স', 'industrial-automation-robotics', id, 7 FROM public.sectors WHERE slug = 'mechanical-utility-maintenance-sector';

-- Sector 5: Welding & Fabrication (5 courses)
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Normal Welding (Arc & Gas Welding)', 'নরমাল ওয়েল্ডিং (আর্ক ও গ্যাস)', 'normal-welding-arc-gas', id, 1 FROM public.sectors WHERE slug = 'welding-fabrication-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Structural Welding (1G–4G)', 'স্ট্রাকচারাল ওয়েল্ডিং (1G–4G)', 'structural-welding-1g-4g', id, 2 FROM public.sectors WHERE slug = 'welding-fabrication-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Advanced Welding (6G, TIG / MIG / MAG)', 'অ্যাডভান্সড ওয়েল্ডিং (6G, TIG / MIG / MAG)', 'advanced-welding-6g-tig-mig-mag', id, 3 FROM public.sectors WHERE slug = 'welding-fabrication-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Pipe Welding & Industrial Fabrication', 'পাইপ ওয়েল্ডিং ও ইন্ডাস্ট্রিয়াল ফ্যাব্রিকেশন', 'pipe-welding-industrial-fabrication', id, 4 FROM public.sectors WHERE slug = 'welding-fabrication-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Steel Fabrication & Fitting', 'স্টিল (SS / অ্যালুমিনিয়াম) ফ্যাব্রিকেশন ও ফিটিং', 'steel-fabrication-fitting', id, 5 FROM public.sectors WHERE slug = 'welding-fabrication-sector';

-- Sector 6: Wood & Interior Works (4 courses)
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Furniture & Cabinet Maker', 'ফার্নিচার ও ক্যাবিনেট মেকার', 'furniture-cabinet-maker', id, 1 FROM public.sectors WHERE slug = 'wood-interior-works';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Wood Coating & Finishing Technician', 'কাঠের কোটিং ও ফিনিশিং টেকনিশিয়ান', 'wood-coating-finishing-technician', id, 2 FROM public.sectors WHERE slug = 'wood-interior-works';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Furniture Design with CAD', 'CAD ব্যবহার করে ফার্নিচার ডিজাইন', 'furniture-design-cad', id, 3 FROM public.sectors WHERE slug = 'wood-interior-works';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'CNC Wood Machinist', 'CNC উড মেশিন অপারেটর', 'cnc-wood-machinist', id, 4 FROM public.sectors WHERE slug = 'wood-interior-works';

-- Sector 7: Cooling, AC & Refrigeration (2 courses)
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Refrigeration & AC Technician', 'রেফ্রিজারেশন ও এসি টেকনিশিয়ান', 'refrigeration-ac-technician', id, 1 FROM public.sectors WHERE slug = 'cooling-ac-refrigeration-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'HVAC & Duct Fitting Technician', 'HVAC ও ডাক্ট ফিটিং টেকনিশিয়ান', 'hvac-duct-fitting-technician', id, 2 FROM public.sectors WHERE slug = 'cooling-ac-refrigeration-sector';

-- Sector 8: Chemical & Product Manufacturing (2 courses)
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Household Cleaning Product Preparation', 'গৃহস্থালি ক্লিনিং প্রোডাক্ট প্রস্তুতকরণ', 'household-cleaning-product-preparation', id, 1 FROM public.sectors WHERE slug = 'chemical-product-manufacturing';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Adhesive & Industrial-Use Chemical Manufacturing', 'আঠা ও ইন্ডাস্ট্রিয়াল-ব্যবহারযোগ্য কেমিক্যাল উৎপাদন', 'adhesive-industrial-use-chemical-manufacturing', id, 2 FROM public.sectors WHERE slug = 'chemical-product-manufacturing';

-- Sector 9: Paint & Surface Coating (3 courses)
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Building Painting (Normal & Spray)', 'বিল্ডিং পেইন্টিং (নরমাল ও স্প্রে)', 'building-painting-normal-spray-paint', id, 1 FROM public.sectors WHERE slug = 'paint-surface-coating-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Automotive Denting & Painting Technician', 'অটোমোটিভ ডেন্টিং ও পেইন্টিং টেকনিশিয়ান', 'automotive-denting-painting-technician', id, 2 FROM public.sectors WHERE slug = 'paint-surface-coating-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Construction Chemical & Coating Applicator', 'কনস্ট্রাকশন কেমিক্যাল ও কোটিং অ্যাপ্লিকেটর', 'construction-chemical-coating-applicator', id, 3 FROM public.sectors WHERE slug = 'paint-surface-coating-sector';

-- Sector 10: Leather & Footwear (5 courses)
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Leather Processing & Finishing Technician', 'লেদার প্রসেসিং ও ফিনিশিং টেকনিশিয়ান', 'leather-processing-finishing-technician', id, 1 FROM public.sectors WHERE slug = 'leather-footwear-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Multitasking Operation for Footwear Manufacturing', 'ফুটওয়্যার ম্যানুফ্যাকচারিংয়ের মাল্টিটাস্কিং অপারেশন', 'multitasking-footwear-manufacturing', id, 2 FROM public.sectors WHERE slug = 'leather-footwear-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Multitasking Operation for Leather Goods Manufacturing', 'লেদার গুডস ম্যানুফ্যাকচারিংয়ের মাল্টিটাস্কিং অপারেশন', 'multitasking-leather-goods-manufacturing', id, 3 FROM public.sectors WHERE slug = 'leather-footwear-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Pattern Making & CAD Design Specialist', 'প্যাটার্ন মেকিং ও CAD ডিজাইন স্পেশালিস্ট', 'pattern-making-cad-design-specialist', id, 4 FROM public.sectors WHERE slug = 'leather-footwear-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Quality Control & Finishing Supervisor', 'কোয়ালিটি কন্ট্রোল ও ফিনিশিং সুপারভাইজার', 'quality-control-finishing-supervisor', id, 5 FROM public.sectors WHERE slug = 'leather-footwear-sector';

-- Sector 11: Agriculture & Livestock (10 courses)
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Modern Vegetable & Crop Production', 'আধুনিক সবজি ও ফসল উৎপাদন', 'modern-vegetable-crop-production', id, 1 FROM public.sectors WHERE slug = 'agriculture-livestock-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Agro Processing & Food Preservation (Cold Storage)', 'এগ্রো প্রসেসিং ও খাদ্য সংরক্ষণ (কোল্ড স্টোরেজ)', 'agro-processing-food-preservation', id, 2 FROM public.sectors WHERE slug = 'agriculture-livestock-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Farm Machinery Operation & Maintenance', 'কৃষি যন্ত্রপাতি অপারেশন ও রক্ষণাবেক্ষণ', 'farm-machinery-operation-maintenance', id, 3 FROM public.sectors WHERE slug = 'agriculture-livestock-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Poultry Farm & Feed Management', 'পোলট্রি ফার্ম ও ফিড ব্যবস্থাপনা', 'poultry-farm-feed-management', id, 4 FROM public.sectors WHERE slug = 'agriculture-livestock-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Dairy Processing & Livestock Production', 'দুগ্ধ প্রক্রিয়াজাতকরণ ও লাইভস্টক উৎপাদন', 'dairy-processing-livestock-production', id, 5 FROM public.sectors WHERE slug = 'agriculture-livestock-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Aquaculture (Fish, Shrimp & Crab Farming)', 'অ্যাকুয়াকালচার (মাছ, চিংড়ি ও কাঁকড়া চাষ)', 'aquaculture-fish-shrimp-crab-farming', id, 6 FROM public.sectors WHERE slug = 'agriculture-livestock-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Horticulture & Nursery Management', 'হর্টিকালচার ও নার্সারি ব্যবস্থাপনা', 'horticulture-nursery-management', id, 7 FROM public.sectors WHERE slug = 'agriculture-livestock-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Mushroom & Beekeeping Training', 'মাশরুম চাষ ও মৌচাষ প্রশিক্ষণ', 'mushroom-beekeeping-training', id, 8 FROM public.sectors WHERE slug = 'agriculture-livestock-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Animal Health & Veterinary Assistant', 'প্রাণিস্বাস্থ্য ও ভেটেরিনারি অ্যাসিস্ট্যান্ট', 'animal-health-veterinary-assistant', id, 9 FROM public.sectors WHERE slug = 'agriculture-livestock-sector';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Livestock & Poultry Technology', 'লাইভস্টক ও পোলট্রি টেকনোলজি', 'livestock-poultry-technology', id, 10 FROM public.sectors WHERE slug = 'agriculture-livestock-sector';

-- Sector 12: Plastic & Packaging (4 courses)
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Plastic Injection Molding Machine Operation', 'প্লাস্টিক ইনজেকশন মোল্ডিং মেশিন অপারেশন', 'plastic-injection-molding-machine-operation', id, 1 FROM public.sectors WHERE slug = 'plastic-packaging-industry';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Plastic Extrusion & Blow Molding Operation', 'প্লাস্টিক এক্সট্রুশন ও ব্লো মোল্ডিং অপারেশন', 'plastic-extrusion-blow-molding-operation', id, 2 FROM public.sectors WHERE slug = 'plastic-packaging-industry';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Flexible Plastic Printing Machine Operation', 'ফ্লেক্সিবল প্লাস্টিক প্রিন্টিং মেশিন অপারেশন', 'flexible-plastic-printing-machine-operation', id, 3 FROM public.sectors WHERE slug = 'plastic-packaging-industry';
INSERT INTO public.sector_courses (name, name_bn, slug, sector_id, sort_order) 
SELECT 'Flexible Plastic Packaging Machine Operation', 'ফ্লেক্সিবল প্লাস্টিক প্যাকেজিং মেশিন অপারেশন', 'flexible-plastic-packaging-machine-operation', id, 4 FROM public.sectors WHERE slug = 'plastic-packaging-industry';
