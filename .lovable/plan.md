
# Plan: Direct Share সিস্টেম (WhatsApp/Messenger/Email) + Voice Note + Layout

আপনার মূল ব্যথা: কপি-পেস্ট আর Forward করা time-consuming। একদম এক ক্লিকে কাস্টমার এর WhatsApp এ চলে যাবে — text, ছবি, ভিডিও, voice, source file।

---

## Part 1 — Homepage Layout পরিবর্তন (ছোট)

- **Quick Snippets** section কে Category section এর **নিচে** সরানো হবে (এখন উপরে আছে)।

---

## Part 2 — Quick Snippets এ Share বাটন

প্রতিটা snippet card এ Copy বাটনের পাশে **Share** বাটন যোগ হবে — একটা ছোট popup খুলবে:
- **WhatsApp** (wa.me link, text auto-filled)
- **Messenger** (m.me link)
- **Email** (mailto)
- **Copy** (পুরনো behavior)

ব্যবহার: snippet এ "WhatsApp" চাপলে phone number চাইবে (ছোট input) → সরাসরি WhatsApp খুলে text বসানো থাকবে।

---

## Part 3 — Image Library / "Quick Media" সিস্টেম (নতুন feature)

আপনার screenshots বুঝলাম — আপনি বারবার একই ধরনের ছবি (ID card holder, prescription pad samples, fita ইত্যাদি) কাস্টমারকে পাঠান। এর জন্য নতুন একটা section:

### নতুন admin page: "Quick Media"
- **Group** তৈরি করা যাবে (যেমন: "ID Card Holder Samples", "Prescription Pad Samples", "ID Card Fita")
- প্রতি group এ multiple ছবি/ভিডিও/voice upload করা যাবে (caption সহ)
- Drag-drop reorder
- প্রতি item এ optional caption (যেমন "Rubber card holder - 15 taka")

### Homepage এ display:
- Quick Snippets এর পাশে নতুন **"Quick Media"** section
- Group cards → click করলে সব items show হবে
- প্রতি item এ button: **Download** | **WhatsApp** | **Copy Caption**
- পুরো group এ **"Send All to WhatsApp"** বাটন (group এর সব caption একসাথে + ছবিগুলো link হিসেবে)

### Technical note (WhatsApp এ image পাঠানো):
- Browser থেকে সরাসরি WhatsApp এ image **attach** করা যায় না (WhatsApp Web/App এর সীমাবদ্ধতা)
- যেটা করা যাবে: **Web Share API** ব্যবহার করে mobile এ "Share" sheet খোলা → user WhatsApp select করবে → ছবি সাথে share হবে। Mobile এ এটা smooth কাজ করে।
- Desktop এ: ছবি download হবে + WhatsApp Web এ text সহ চলে যাবে, user manually drag করবে (অথবা download করা ছবি WhatsApp এ attach করবে)
- **Multi-select**: checkbox দিয়ে একাধিক item select → "Share Selected" → mobile এ Web Share, desktop এ bulk download + WhatsApp text

---

## Part 4 — Vendor Media তে Share + Download অপশন

ProductEditor এর Vendor section / Media section এ যা আছে সেখানেই যোগ করব:
- প্রতি image/file এ **Download** + **Share to WhatsApp** বাটন
- Multi-select checkbox → "Download Selected" + "Share Selected"
- "Download All" বাটন (zip আকারে নয়, একে একে browser download)

---

## Part 5 — Source File Share (Designer কে পাঠানো)

ProductEditor এর SourceFileManager এ:
- প্রতি source file এ **"Send to Designer (WhatsApp)"** বাটন
- Settings এ designer এর WhatsApp number সেভ করা থাকবে (Site Settings এ নতুন field)
- Click করলে: WhatsApp খুলবে designer এর number এ, message এ file এর public URL সহ product name auto-filled

---

## Part 6 — Voice Note সিস্টেম (নতুন)

দুই জায়গায় voice support:

### (A) Quick Media এ Voice
- "Voice" type item add করা যাবে
- **Browser এ record** করা যাবে (MediaRecorder API) অথবা **upload** করা যাবে (.mp3, .ogg, .m4a, .webm)
- Storage: নতুন Supabase bucket `quick-media`
- Homepage এ play button + Download + WhatsApp share

### (B) Snippet এ voice attach (optional)
- কোনো snippet এ চাইলে একটা voice clip attach করা যাবে

### WhatsApp এ voice পাঠানো:
- Image এর মতই — mobile এ Web Share API দিয়ে voice file share হবে → WhatsApp এ attachment হিসেবে যাবে
- Desktop এ download + WhatsApp Web এ text

---

## Database Changes

```text
New tables:
- quick_media_groups(id, title, description, sort_order, is_active)
- quick_media_items(id, group_id, type[image|video|voice|file], 
                   storage_path, public_url, caption, mime_type, 
                   file_size, sort_order)

New storage bucket: 'quick-media' (public read)

Site settings এ নতুন field:
- designer_whatsapp_number (text)
```

---

## Technical Section (technical details)

- **Share utility** (`src/utils/share.ts`):
  - `shareText({text, phone?})` → WhatsApp/Messenger/Email/Copy
  - `shareFiles({files, text, phone?})` → Web Share API (`navigator.canShare`) with fallback to download + WhatsApp text
- **Voice recorder** component using `MediaRecorder` (.webm/opus), uploaded as blob
- **ShareMenu** reusable component (popover with 4 buttons + phone input)
- WhatsApp link format: `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
- Messenger: `https://m.me/${username}` (username Settings এ optional)
- Web Share API capability detection — non-supported browsers এ graceful fallback
- Quick Media uploader uses ImageUploader pattern + voice recorder
- All file URLs go through `downloadFromUrl` utility (already exists)

---

## Order of Implementation

1. Layout: Snippets নিচে move করা (২ মিনিট)
2. Share utility + ShareMenu component (reusable)
3. Snippets এ Share বাটন
4. Database migration (quick_media tables + bucket + settings field)
5. Quick Media admin page (CRUD + voice recorder)
6. Homepage Quick Media section
7. Vendor + Media panels এ Download + Share বাটন
8. SourceFile এ "Send to Designer" বাটন

---

**নোট:** Image/voice WhatsApp এ direct attach করা শুধু mobile browser এ smooth (Web Share API)। Desktop এ ছবি download হবে + WhatsApp Web এ text যাবে — user কে ছবিটা drag করতে হবে। এটা WhatsApp এর নিজস্ব limitation, আমাদের নয়। সব জায়গায় দুটো mode-ই কাজ করবে।

কনফার্ম করলে শুরু করি।
