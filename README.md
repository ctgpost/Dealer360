# Dealer360

মোবাইল ডিলার হাউসের জন্য IMEI-ভিত্তিক Dealer Management ও Profit Intelligence সিস্টেম।

প্রতিটি ফোনের বিক্রয় থেকে শুরু করে ব্র্যান্ড কমিশন পাওনা, ক্লেইম ও কালেকশন, অফার ও ডিসকাউন্টের খরচ ভাগ, SR কমিশন, রিটেইলার মার্জিন, ডিলার ও SR টার্গেট ইনসেনটিভ এবং প্রকৃত লাভ — সব একই হিসাবের ধারায় থাকবে।

## মূল নীতি

- প্রতিটি বিক্রয় একটি নির্দিষ্ট IMEI-র সঙ্গে বাঁধা।
- বিক্রয়মূল্য manual, কমিশন ও লাভের হিসাব automatic।
- Rule না পাওয়া গেলে **Pending Commission** — কখনো অনুমান করে শূন্য নয়।
- পুরোনো বিক্রয়ের হিসাব নতুন রেট দিয়ে বদলানো যাবে না; প্রতিটি বিক্রয়ে rule version ও হিসাবের snapshot থাকবে।
- Receivable আর cash আলাদা; একই কমিশন দুইবার আয় ধরা যাবে না।
- Return/exchange-এ পুরোনো entry মুছে ফেলা নয়, reversal/adjustment entry।
- Accrued profit ও collected cash আলাদা করে দেখানো হবে।

## চূড়ান্ত ব্যবসায়িক সিদ্ধান্ত

1. IMEI কমিশন সরাসরি ব্র্যান্ড কোম্পানি দেয়।
2. IMEI কমিশনের রেট মাসে মাসে বদলায় — effective-date ভিত্তিক rule version বাধ্যতামূলক।
3. কাস্টমার ডিসকাউন্টের খরচ ব্র্যান্ড ও ডিলার দুজনেই বহন করে (split funding)।
4. রিটেইলার মার্জিনের দুই পদ্ধতিই আছে — dealer margin ও retailer সম্ভাব্য margin আলাদা রিপোর্টে।
5. এক ফোনে একাধিক অফার অফারের নিয়ম অনুযায়ী (stackable / non-stackable)।
6. SR কমিশন ব্র্যান্ড/মডেল অনুযায়ী আলাদা।
7. টার্গেট ইনসেনটিভ ডিলার ও SR দুই ভিত্তিতেই, হিসাব আলাদা।
8. একাধিক ব্রাঞ্চ ও সব ধরনের বিক্রয় চ্যানেল।

## ডকুমেন্ট

- [PRD ও মডিউল কাঠামো](docs/01-prd.md)
- [হিসাবের নিয়ম ও সূত্র](docs/02-accounting-rules.md)
- [Release পরিকল্পনা](docs/03-release-plan.md)
- [খোলা সিদ্ধান্ত ও প্রয়োজনীয় তথ্য](docs/04-open-decisions.md)

## অবস্থা

Release 1 foundation শুরু হয়েছে (Next.js + Supabase): Bengali dashboard কাঠামো, integer-paisa profit calculation library ও আর্থিক test, এবং core database migration তৈরি। আসল ব্যবসায়িক ডেটা এখনো যোগ হয়নি; খোলা সিদ্ধান্তগুলো docs/04-open-decisions.md-তে আছে।

## চালানো

```bash
npm install
npm test
npm run dev
```

Supabase সংযোগের জন্য `.env.example` দেখে `.env.local` তৈরি করুন। আসল key কখনো commit করবেন না।
