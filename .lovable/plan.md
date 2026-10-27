# লগইনে আগের ইমেইলের সাজেশন দেখানো

## সমস্যা
লগইন পাতার ইমেইল ও পাসওয়ার্ড ঘরের কোনো নাম দেওয়া নেই, আর লগইন সফল হওয়ার সাথে সাথে অ্যাপ অন্য পাতায় চলে যায়। এজন্য ব্রাউজার ধরতে পারে না যে এটা একটা লগইন ফর্ম। ফলে আগের ইমেইল মনে রাখে না, সাজেশনও দেখায় না।

## যা করব
1. ইমেইল ঘরের নাম দেব "username/email", আর পাসওয়ার্ড ঘরের নাম দেব "password"। এতে Chrome বা মোবাইলের পাসওয়ার্ড ম্যানেজার এটাকে লগইন ফর্ম হিসেবে চিনবে।
2. লগইন সফল হলে ব্রাউজারকে "এই ইমেইল আর পাসওয়ার্ড সেভ করবেন?" জিজ্ঞেস করার সুযোগ দেব। যেসব ব্রাউজারে এই সুবিধা আছে, সেখানে এটা চলবে।
3. নতুন একাউন্ট খোলার পাতায় এবং পাসওয়ার্ড বদলের পাতায়ও একইভাবে নাম ঠিক করব। এতে নতুন পাসওয়ার্ড সেভ হবে।

## মনে রাখবেন
- সাজেশন আসবে নতুন লগইনের পর থেকে। যে ইমেইলগুলো আগে কখনো সেভ হয়নি, সেগুলো নিজে থেকে আসবে না।
- ব্রাউজারে "পাসওয়ার্ড সেভ করুন" সুবিধা বন্ধ থাকলে সাজেশন আসবে না।

## Technical details
- `src/pages/Auth.tsx`: add `id`/`name="email"` + `autoComplete="username"` to the email input, `name="password"` + `autoComplete="current-password"` to the password input, `method="post"` and `action` to the form.
- After a successful sign-in, call `navigator.credentials.store(new PasswordCredential(form))` where supported (guarded), then navigate.
- Signup and reset pages: email `autoComplete="username"` and password `autoComplete="new-password"` with names.
