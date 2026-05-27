## কেন এখন voice দেখা যাচ্ছে না

`VoiceManager` component আগে তৈরি হয়েছে, DB table `product_voices` + `product-voices` bucket তৈরি আছে, কিন্তু **ProductEditor.tsx-এ "ভয়েস" tab টা wire করা হয়নি** — তাই admin-এ ঢুকে কোনো voice add করার UI নেই।

## এই loop-এ যা করব

### 1) ProductEditor-এ "ভয়েস" tab যোগ
- existing tabs list-এ নতুন একটা `TabsTrigger value="voices"` — label **"🎙 ভয়েস"**
- corresponding `TabsContent`-এ `<VoiceManager productId={productId} />` mount
- Product save না হলে VoiceManager নিজেই "প্রথমে প্রোডাক্ট সেভ করুন" message দেখাবে (already handled)

### 2) Product detail page-এ voice section verify
- `useProductVoices` hook থেকে data আসছে, `VoicePlayer` render হচ্ছে — শুধু confirm করব mobile-এ layout ঠিক আছে এবং select/share flow voice-এর জন্যও কাজ করে

### 3) ShareComposer-এ baki managers migrate (যদি প্রয়োজন)
- VendorQuoteManager + SourceFileManager এখনো old share path-এ আছে কিনা check; থাকলে `ShareComposer` flow-এ আনব যাতে vendor name auto-prepend আর না হয়

### 4) Vendor card-এর extra share button সরানো (আগে বলেছিলে)
- vendor header-এর top-এর share icon remove — শুধু per-item (image/video/note) share থাকবে composer flow দিয়ে

## যেগুলো এই loop-এ touch করব না
- DB / bucket (already created, data safe)
- Quick Media (already removed)
- Public site SEO/structure

## Files
**Edit:**
- `src/pages/admin/ProductEditor.tsx` — voice tab wire (main fix)
- `src/components/admin/managers/VendorQuoteManager.tsx` — share button remove + composer wire
- `src/components/admin/managers/SourceFileManager.tsx` — composer wire, forced download বাদ
- `src/pages/ProductDetailPage.tsx` — vendor share button remove, mobile toolbar verify

কোনো নতুন file বা DB migration লাগবে না।