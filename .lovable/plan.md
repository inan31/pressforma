## ৩টা ছোট fix

### 1. "Attachment যোগ করতে আগে save করুন" message বাদ
`src/components/admin/managers/MediaAttachmentsPanel.tsx` line 39 — image save না হলে এই text দেখায়। এটা পুরোপুরি hide করব (null return), যাতে কোন jamela না দেখায়।

### 2. Attachment গুলো ছবি+description এর নিচে রাখা
Check করে দেখেছি — `MediaAttachmentsPanel` already image+description এর নিচেই render হয় (ImageUploader এর ভিতরে)। Save করার পর attachment section আপনাআপনি appear করবে। আলাদা কিছু move করার দরকার নাই।

### 3. Product display এর caption italic বাদ
`src/pages/ProductDetailPage.tsx` line 151 — ছবির নিচে caption এ `italic` class আছে। সেটা remove করব → normal text দেখাবে।

## যা change হবে না
- DB, upload logic, attachment functionality — কোনটাই touch হবে না
- শুধু ২টা file, ২ লাইন edit
