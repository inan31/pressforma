# কালার লেজার: শিট আর বই পুরো আলাদা

## সমস্যা
এখন "বই" বোতাম চাপলে অ্যাপ নিজে থেকে একটা বইয়ের অংশ যোগ করে ফেলে, আর নিচে মোট দামে শিট আর বই দুইটাই একসাথে দেখায় ("কাজ 1: কার্ড / শিটের কাজ", "কাজ 2: বই")। ফলে দুইটার দাম মিশে যেতে পারে।

## যা করব
1. উপরে "শিট" / "বই" — একটা বাছলে শুধু সেই ধরনের হিসাব চলবে।
   - শিট বাছলে: শুধু শিটের অংশ ১, অংশ ২… দেখা যাবে, মোট দাম, লাভ, ভ্যাট, সেভ, PDF সব শুধু শিটের অংশ দিয়ে হবে।
   - বই বাছলে: শুধু বইয়ের অংশ ১, অংশ ২… দেখা যাবে, সব হিসাব শুধু বইয়ের।
   - শিট আর বই কখনো এক তালিকায় বা এক মোট দামে আসবে না।
2. নাম বদল: সব জায়গায় "কার্ড / শিটের কাজ" ও "শিটের কাজ" লেখা বদলে শুধু "শিট"। অংশের নাম হবে "অংশ 1: শিট", "অংশ 1: বই"।
3. অংশের নম্বর নিজের ধরনের মধ্যে গোনা হবে (শিটের অংশ 1, 2… আর বইয়ের অংশ 1, 2… আলাদা)।
4. পুরোনো সেভ: যেগুলোতে শুধু শিট বা শুধু বই আছে, দাম একদম একই থাকবে। যদি কোনো সেভে দুইটাই মেশানো থাকে, সেটা খুললে যে ধরনটা আগে আছে সেটা দেখাবে; অন্য ধরনটা মুছবে না, বোতাম বদলালে আলাদাভাবে দেখা যাবে।

## Technical details
- `src/components/laser/LaserPrint.tsx`: derive `visible = parts.filter(kind === active kind)`; production/grand/rows()/allDrawings()/notReady()/save/PDF and the step-6 part list use only `visible`. Tab switch to a kind with no part still creates an empty part of that kind, but it no longer affects the other kind's totals.
- Saved `grand` = visible-kind total; save data stores `active` so reopening restores the same kind.
- `partTitle` uses per-kind index and labels "শিট" / "বই"; placeholder text unchanged.
- Engines in `src/lib/laser` untouched; existing laser tests rerun.
