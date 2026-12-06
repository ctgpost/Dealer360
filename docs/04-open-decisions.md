# Dealer360 — খোলা সিদ্ধান্ত ও প্রয়োজনীয় তথ্য

Release 1 কোড শুরুর আগে নিশ্চিত করতে হবে:

1. **প্রযুক্তি:** প্রস্তাব Next.js + Supabase (PostgreSQL, Auth, RLS) — server-side আর্থিক হিসাব ও branch isolation-এর জন্য। বিকল্প Vite + React + Supabase।
2. **মূল্যের সংজ্ঞা:** POS manual price ডিসকাউন্টের পরের net price কি না (প্রস্তাবিত canonical সংজ্ঞা হিসাবের নিয়মে দেওয়া আছে)।
3. **কমিশনের শর্ত:** কোন ব্র্যান্ডে বিক্রয়/অ্যাক্টিভেশন/অনুমোদনের কোন পর্যায়ে কমিশন eligible হয় — অন্তত একটি ব্র্যান্ডের সাম্প্রতিক circular নমুনা।
4. **বাস্তব তালিকা:** branch, channel, SR, প্রধান retailer ও brand/model-এর বর্তমান তালিকা।
5. **পার্টনার ফাইন্যান্সিং:** PalmPay / Olala / Halal Flex-এ কে, কখন, কত কমিশন দেয়; ডিফল্টে clawback হয় কি না।
6. **ট্যাক্স:** VAT ও কমিশনের ওপর withholding প্রযোজ্য কি না।
7. **Repository visibility:** Dealer360 বর্তমানে public; ব্যবসায়িক সফটওয়্যারের জন্য private রাখা হবে কি না।
8. **পুরোনো ডেটা:** আগের বিক্রয়/স্টক import হবে কি না; হলে কোন ফরম্যাটে। Commission snapshot ছাড়া পুরোনো বিক্রয় “legacy/unknown” হিসেবে চিহ্নিত হবে, অনুমান করে পূরণ নয়।
