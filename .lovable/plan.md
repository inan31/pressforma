# বইয়ের নিজস্ব এডিটর (ক্রেডিট ছাড়া নিজে বদলানো)

## আপনি যা পাবেন
- **লেখা বদলানো**: "লেখা বদলান" চাপলে যেকোনো হেডিং, লেখা, তালিকা, টেবিলের ঘর ও ছবির নিচের লেখা সরাসরি টাইপ করে বদলানো যাবে।
- **ছবি বদলানো**: প্রতিটা ছবির ওপর "ছবি বদলান" বোতাম; মোবাইল/কম্পিউটার থেকে নতুন ছবি দিলে সেখানে বসবে। "আগের ছবি ফেরত" বোতামও থাকবে।
- **জায়গা বদলানো**: প্রতিটা অংশের (লেখা/ছবি/টেবিল) পাশে উপরে-নিচে সরানোর তীর, আর "লুকান" বোতাম।
- **অনলাইনে জমা**: সব পরিবর্তন আপনার অ্যাকাউন্টে জমা থাকবে, তাই মোবাইল বা কম্পিউটার যেকোনো জায়গা থেকে খুললে একই বই পাবেন।
- **ব্যাকআপ**: "ব্যাকআপ নামান" ও "ব্যাকআপ লোড" বোতাম, আর "সব পরিবর্তন মুছে আসল বইয়ে ফেরত"।
- পরিবর্তনের পর পাতা নিজে থেকে নতুন করে সাজবে, PDF-এ সব পরিবর্তন আসবে।
- মূল বইয়ের লেখা অক্ষত থাকবে; আপনার বদলগুলো আলাদা স্তরে থাকবে।

## Technical details
- Extend existing edit layer in `BookStudio.tsx` (currently text-only, localStorage `EDIT_KEY`): add stable block ids from `content.ts`, overrides `{text, imageUrl, order, hidden}`.
- New table `book_edits` (user_id, data jsonb, updated_at), owner-only RLS + grants; debounced save; localStorage as offline copy, migrating old text edits once.
- Images upload to a private storage bucket `book-images` (owner folder), shown via signed URLs; PDF render waits for them.
- Move/hide applied before pagination; JSON export/import of the overrides.
- English version later reuses the same block ids.
