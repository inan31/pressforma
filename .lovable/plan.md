# বই ডাউনলোড আটকে যাওয়া ঠিক করা

## কী সমস্যা হচ্ছে
প্রতিটি পাতার ছবি বানানোর সময় ব্রাউজার বারবার বইয়ের সব ফন্ট আর সব ছবি নতুন করে লোড করে নিচ্ছে। ১০০+ পাতায় এটা ১০০+ বার হচ্ছে, তাই "পাতা ১, ২, ৩..." খুব ধীরে চলে, মেমোরি ভরে গিয়ে একসময় আটকে যায়।

## কী করব
- ফন্ট আর ছবিগুলো শুরুতে **একবারই** তৈরি করে রাখব; প্রতিটি পাতায় সেগুলোই আবার ব্যবহার হবে। এতে প্রতিটি পাতা অনেক দ্রুত হবে।
- প্রতিটি পাতা শেষ হলে তার মেমোরি সাথে সাথে খালি করব, যাতে ব্রাউজার ভারী না হয়।
- কোনো পাতা ৩০ সেকেন্ডের বেশি আটকে থাকলে সেটা আরেকবার চেষ্টা করবে; তবুও না হলে স্পষ্ট বার্তা দেখাবে কোন পাতায় সমস্যা — চুপচাপ ঘুরতে থাকবে না।
- প্রতিটি অংশে পাতা ২৫ থেকে কমিয়ে ১৫ করব, যাতে প্রতিটি ফাইল ছোট আর তাড়াতাড়ি নামে।
- **মান একদম আগের মতো থাকবে** (একই রেজোলিউশন ও একই কোয়ালিটি) — কিছুই কমানো হবে না।

## যাচাই
নিজে ব্রাউজারে পুরো হাই কোয়ালিটি ডাউনলোড চালিয়ে দেখব সব অংশ শেষ হয় কিনা, কত সময় লাগে আর প্রতিটি ফাইল কত MB।

## Technical details
- `src/pages/BookStudio.tsx` download(): use html-to-image `getFontEmbedCSS` once and pass `fontEmbedCSS`; pre-convert all `<img>` src in `.bk-page` to data URLs once (cache map) and set on clones; `cacheBust:false`, `skipFonts` after first.
- Use `toCanvas` (same pixelRatio 3), `canvas.toDataURL("image/jpeg",0.95)`, then zero canvas width/height to free memory; yield with `requestAnimationFrame`.
- Promise.race timeout + one retry; error toast with page number.
- PART = 15.
