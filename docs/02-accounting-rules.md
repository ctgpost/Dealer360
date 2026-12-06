# Dealer360 — হিসাবের নিয়ম ও সূত্র

## বিক্রয়মূল্যের canonical সংজ্ঞা

- `net_customer_price` = কাস্টমার/রিটেইলার প্রকৃতপক্ষে যা দেবেন (manual POS price, ডিসকাউন্টের পরের মূল্য)।
- `total_discount` = তালিকা মূল্য − net price (তথ্যের জন্য)।
- `brand_contribution` = ডিসকাউন্টে ব্র্যান্ডের অংশ; approved/receivable হলে আয় হিসেবে যোগ হবে।
- ডিলারের ডিসকাউন্ট আলাদা করে বিয়োগ করা হবে **না**, কারণ তা net price-এই প্রতিফলিত। দুইবার কাটা যাবে না।

## প্রতি IMEI-তে লাভ

```
Accrued Net Profit
= net_customer_price
− purchase_cost
+ IMEI commission (eligible হলে)
+ brand discount contribution (approved/receivable হলে)
+ partner financing commission
+ allocated target incentive (মাসিক closing-এর পর চূড়ান্ত)
− SR commission
− gift cost (ডিলার বহন করলে)
− অন্যান্য সরাসরি খরচ
```

- রিটেইলারের সম্ভাব্য মার্জিন ডিলারের লাভ থেকে কাটা হবে না, যদি না ডিলার আলাদা incentive দেয়।
- Dealer margin = retailer invoice price − purchase cost।
- Retailer margin = suggested retail price − retailer purchase price।
- টার্গেট ইনসেনটিভ মাস শেষের আগে provisional; দৈনিক রিপোর্টে “টার্গেট ছাড়া” ও “সম্ভাব্য টার্গেটসহ” লাভ আলাদা দেখানো হবে।

## কমিশনের অবস্থা

`Expected → Eligible → Claimed → Approved → Partially Received → Received / Rejected / Clawback`

- Accrued profit-এ শুধু Eligible/Approved অংশ।
- Expected আলাদা করে “সম্ভাব্য” হিসেবে দেখানো হবে।
- কোন ব্র্যান্ডে বিক্রয়/অ্যাক্টিভেশন/অনুমোদনের কোন পর্যায়ে eligible হয়, তা brand circular থেকে rule-এ বসবে।
- Collection-এ Cash/Bank বাড়বে, Receivable কমবে; একই কমিশন আবার আয় হবে না।

## Return / Exchange / Cancellation

- মূল invoice/IMEI ধরে reversal entry; SR commission reverse/adjust।
- কমিশন ইতিমধ্যে আদায় হয়ে থাকলে refundable/adjustment payable আলাদা দেখানো হবে।
- পুনরায় বিক্রয়ে নতুন invoice ও নতুন snapshot।
- পুরোনো transaction কখনো delete/overwrite নয়।

## বাধ্যতামূলক আর্থিক test

1. জানুয়ারির বিক্রয় ৫০০ টাকা কমিশনে; ফেব্রুয়ারিতে রেট ৭০০ হলেও জানুয়ারির হিসাব অপরিবর্তিত।
2. ১,০০০ টাকা ডিসকাউন্টে ব্র্যান্ড ৬০০ + ডিলার ৪০০; ডিসকাউন্ট দুইবার কাটা হবে না।
3. দুটি stackable অফার ঠিকমতো যোগ হবে; conflicting অফার approval ছাড়া বসবে না।
4. Rule না থাকলে Pending Commission, শূন্য নয়।
5. একই IMEI বা একই sale request দুইবার submit হলে duplicate হবে না।
6. Claim ৫০,০০০, আদায় ৩০,০০০ হলে outstanding ২০,০০০ থাকবে।
7. Return-এ reversal, পুনরায় বিক্রয়ে নতুন snapshot।
8. একই commission payment দুইবার post হবে না।
9. Branch Manager অন্য branch-এর আর্থিক ডেটা দেখতে পাবেন না।
10. প্রতিটি journal-এ Debit = Credit।
