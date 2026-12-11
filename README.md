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

## বর্তমান ফিচার (খসড়া মোড)

সব স্ক্রিনের UI তৈরি, কিন্তু **Supabase এখনো সংযুক্ত নয়** — সব ডেটা
ব্রাউজারের localStorage-এ খসড়া (draft) হিসেবে থাকে, database-এ পোস্ট
করা হিসাব নয়। কোনো নমুনা ডেটা আসল হিসেবে দেখানো হয় না।

- **Dashboard** — খসড়া বিক্রয় থেকে আজকের/মোট বিক্রয়, unit, accrued লাভ,
  Pending Commission কার্ড
- **POS বিক্রয়** — IMEI, master dropdown, manual নেট মূল্য, discount split,
  live লাভ preview ও breakdown, Pending Commission সতর্কতা
- **বিক্রয় তালিকা** — খোঁজ/ফিল্টার (তারিখ, branch, channel, SR, brand),
  বিস্তারিত breakdown
- **Entry / Master** — Branch, Channel, Brand, Product/Model, IMEI
  Inventory, Commission Rule, Offer
- **Inventory (IMEI)** — খসড়া IMEI তালিকা ও বিক্রয়ের অবস্থা
- **SR ও Retailer** — SR, brand/model-ভিত্তিক SR commission rule, retailer,
  SR পারফরম্যান্স, রিটেইলার মার্জিনের দুই পদ্ধতির calculator
- **টার্গেট ইনসেনটিভ** — Dealer/SR scheme, slab (cumulative/slab-wise),
  achievement, shortfall, টার্গেট ছাড়া ও সম্ভাব্য টার্গেটসহ লাভ
- **কমিশন কালেকশন** — brand receivable, unclaimed সতর্কতা, claim,
  approval/rejection, partial collection, outstanding, duplicate payment রোধ
- **Return / Exchange** — মূল বিক্রয় ধরে reversal হিসাব, SR commission
  reversal; পুরোনো entry মোছা নয়
- **রিপোর্ট** — daily/weekly/monthly সারাংশ, brand/model/branch/channel/SR
  অনুযায়ী লাভ, commission accrued বনাম collected, CSV export,
  reconciliation চেক

হিসাবের ইঞ্জিন integer paisa-তে চলে এবং আর্থিক test দিয়ে যাচাই করা।
Database schema-র migration `supabase/migrations/`-এ তৈরি আছে; Supabase
project সংযোগের পর draft store বদলে database বসানো হবে।

## চালানো

```bash
npm install
npm test
npm run dev
```

Supabase সংযোগের জন্য `.env.example` দেখে `.env.local` তৈরি করুন। আসল key কখনো commit করবেন না।
