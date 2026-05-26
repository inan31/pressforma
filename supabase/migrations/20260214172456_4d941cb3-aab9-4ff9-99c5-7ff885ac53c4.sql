
-- Create faqs table
CREATE TABLE public.faqs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question text NOT NULL,
  answer text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;

-- Public can read active FAQs
CREATE POLICY "Public read active faqs"
ON public.faqs FOR SELECT
USING (is_active = true);

-- Admins can read all faqs
CREATE POLICY "Admins can read all faqs"
ON public.faqs FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Admins can insert faqs
CREATE POLICY "Admins can insert faqs"
ON public.faqs FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Admins can update faqs
CREATE POLICY "Admins can update faqs"
ON public.faqs FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Admins can delete faqs
CREATE POLICY "Admins can delete faqs"
ON public.faqs FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Seed existing hardcoded FAQs
INSERT INTO public.faqs (question, answer, sort_order, is_active) VALUES
('কীভাবে অর্ডার করতে পারি?', 'আমাদের ওয়েবসাইট থেকে পছন্দের প্রোডাক্ট বাছাই করুন, তারপর ''WhatsApp এ অর্ডার করুন'' বাটনে ক্লিক করুন। আমাদের টিম দ্রুত আপনার সাথে যোগাযোগ করবে।', 1, true),
('ডেলিভারি কত দিনে হয়?', 'সাধারণত ঢাকার মধ্যে ২-৩ কর্মদিবস এবং ঢাকার বাইরে ৩-৫ কর্মদিবসের মধ্যে ডেলিভারি দেওয়া হয়। জরুরি অর্ডারের জন্য আমাদের সাথে যোগাযোগ করুন।', 2, true),
('ফাইল কোন ফরম্যাটে পাঠাবো?', 'আমরা PDF, AI, PSD, CDR, PNG (300 DPI) ফরম্যাট গ্রহণ করি। সবচেয়ে ভালো হয় print-ready PDF ফাইল পাঠালে।', 3, true),
('মিনিমাম অর্ডার কত?', 'প্রোডাক্ট ভেদে মিনিমাম অর্ডার ভিন্ন হয়। ভিজিটিং কার্ডের জন্য মিনিমাম ১০০ পিস, স্টিকারের জন্য ৫০ পিস। বিস্তারিত জানতে WhatsApp এ যোগাযোগ করুন।', 4, true),
('পেমেন্ট কীভাবে করবো?', 'আমরা বিকাশ, নগদ, রকেট এবং ব্যাংক ট্রান্সফারে পেমেন্ট গ্রহণ করি। অর্ডার কনফার্ম করতে ৫০% অগ্রিম পেমেন্ট প্রয়োজন।', 5, true),
('কাস্টম ডিজাইন করা যায়?', 'হ্যাঁ! আমাদের দক্ষ ডিজাইন টিম আপনার চাহিদা অনুযায়ী কাস্টম ডিজাইন তৈরি করে দেবে। ডিজাইন ফি প্রোডাক্টের সাথে আলোচনা সাপেক্ষে নির্ধারিত হয়।', 6, true),
('রিটার্ন/রিফান্ড পলিসি কী?', 'প্রিন্টিং এর ত্রুটি থাকলে আমরা ফ্রি রিপ্রিন্ট করে দিই। ডেলিভারি পাওয়ার ২৪ ঘন্টার মধ্যে সমস্যা জানাতে হবে। কাস্টম প্রোডাক্ট রিটার্নযোগ্য নয়।', 7, true);
