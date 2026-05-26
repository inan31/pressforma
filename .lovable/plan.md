## সমস্যা যা পেলাম

গতকাল product-specific WhatsApp (ProductModal / ProductDetailPage) ঠিক হয়েছিল — সেগুলোতে এখন lead checklist format যাচ্ছে। কিন্তু **generic CTA buttons** (যেগুলোতে কোনো product নাই — homepage, floating button ইত্যাদি) এখনো পুরোনো simple text পাঠাচ্ছে।

DB clean (`whatsapp_message_template`-এ কোনো পুরোনো text নাই)। শুধু ৪টা frontend file বাকি:

1. `src/components/marketplace/FloatingWhatsApp.tsx` — desktop floating button
2. `src/components/app/BottomNavigation.tsx` — mobile bottom nav WhatsApp icon
3. `src/components/home/CTABanner.tsx` — homepage CTA banner
4. `src/pages/OurCustomersPage.tsx` — customers page CTA

সবগুলোয় এখন: `হ্যালো, আমি অর্ডার করতে চাই।`

## ঠিক করার প্ল্যান

এই ৪টা generic CTA-তে product context নাই, তাই lead checklist দেওয়া যাবে না। তাই একটা **friendly বাংলা greeting** দিচ্ছি যেটা Printingsun brand-এর সাথে match করে এবং customer-কে natural ভাবে details share করতে guide করবে:

```
আসসালামু আলাইকুম, Sun Printing & Packaging-এ স্বাগতম।
আমি একটি প্রিন্টিং সার্ভিস সম্পর্কে জানতে চাই —

► প্রোডাক্ট/সার্ভিস: 
► পরিমাণ (Quantity): 
► ডেলিভারি এলাকা: 

অনুগ্রহ করে বিস্তারিত জানাবেন।
```

এই format-এ:
- Brand identity আসে (memory: "Sun Printing & Packaging")
- ► symbol use করা হলো (memory: WhatsApp Leads formatting)
- Customer-কে details fill করার hint দেওয়া হলো
- "আমি অর্ডার করতে চাই" generic line আর থাকবে না

## ফাইল changes

- **FloatingWhatsApp.tsx** — `encodeURIComponent(...)`-এর string replace
- **BottomNavigation.tsx** — same
- **CTABanner.tsx** — same  
- **OurCustomersPage.tsx** — same

কোনো logic/UI change নাই, শুধু text replacement। DB, schema, কিছু touch করব না।

Approval দিলে execute করি। অথবা ভিন্ন message চাইলে বলেন।