# Dealer360 — খোলা সিদ্ধান্ত ও প্রয়োজনীয় তথ্য

## যা হয়ে গেছে

- প্রযুক্তি চূড়ান্ত: Next.js + Supabase (PostgreSQL, Auth, RLS)।
- সব স্ক্রিনের UI তৈরি খসড়া (draft) মোডে: Dashboard, POS, বিক্রয় তালিকা,
  Entry/Master, Inventory, SR/Retailer, টার্গেট, কালেকশন, Return, রিপোর্ট।
- Profit engine, target/collection/report হিসাব ও আর্থিক test তৈরি।
- Supabase core schema migration তৈরি (`supabase/migrations/`)।

## যা এখনো বাকি

1. **Supabase সংযোগ:** project তৈরি, `.env.local`-এ URL/anon key (chat-এ
   key নয়), migration প্রয়োগ, draft store বদলে database data layer,
   server-side আর্থিক হিসাব যাচাই, login ও branch-wise RLS policy।
2. **মূল্যের সংজ্ঞা নিশ্চিতকরণ:** POS manual price ডিসকাউন্টের পরের net
   price ধরে হিসাব করা হচ্ছে (docs/02-accounting-rules.md) — মালিকের
   নিশ্চিতকরণ বাকি।
3. **কমিশনের শর্ত:** কোন ব্র্যান্ডে বিক্রয়/অ্যাক্টিভেশন/অনুমোদনের কোন
   পর্যায়ে কমিশন eligible হয় — অন্তত একটি ব্র্যান্ডের সাম্প্রতিক circular
   নমুনা লাগবে।
4. **বাস্তব তালিকা:** branch, channel, SR, প্রধান retailer ও brand/model-এর
   বর্তমান তালিকা।
5. **পার্টনার ফাইন্যান্সিং:** PalmPay / Olala / Halal Flex-এ কে, কখন, কত
   কমিশন দেয়; ডিফল্টে clawback হয় কি না।
6. **ট্যাক্স:** VAT ও কমিশনের ওপর withholding প্রযোজ্য কি না।
7. **Repository visibility:** Dealer360 বর্তমানে public; ব্যবসায়িক
   সফটওয়্যারের জন্য private করা হবে কি না।
8. **পুরোনো ডেটা:** আগের বিক্রয়/স্টক import হবে কি না; হলে কোন ফরম্যাটে।
   Commission snapshot ছাড়া পুরোনো বিক্রয় "legacy/unknown" হিসেবে
   চিহ্নিত হবে, অনুমান করে পূরণ নয়।
9. **Deploy:** hosting (যেমন Vercel) ও domain সিদ্ধান্ত।
