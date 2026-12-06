# Dealer360 — PRD ও মডিউল কাঠামো

## উদ্দেশ্য

সব ব্র্যান্ড, মডেল, IMEI, ব্রাঞ্চ, SR, রিটেইলার, বিক্রয় চ্যানেল, কমিশন, অফার, টার্গেট ইনসেনটিভ, কালেকশন, অ্যাকাউন্টিং ও প্রকৃত লাভ এক সিস্টেমে পরিচালনা করা।

মালিকের তিনটি প্রশ্নের উত্তর যেকোনো সময় পাওয়া যাবে:

1. প্রতিটি ফোন/IMEI-তে প্রকৃত লাভ কত?
2. কোন ব্র্যান্ডের কাছে কত কমিশন পাওনা, কত ক্লেইম হয়েছে, কত আদায় হয়েছে?
3. প্রতিটি SR কত বিক্রয় ও লাভ এনেছে, কত কমিশন পেয়েছে/পাবে?

## মডিউল (১৫)

1. Branch Management
2. Brand & Product
3. IMEI & Inventory
4. Sales & POS
5. SR Management
6. Retailer Management
7. Commission Rules
8. Target & Incentive
9. Offers & Campaigns
10. Commission Collection
11. Accounting & Ledger
12. Returns & Exchange
13. Profit & Reports
14. Permissions & Audit
15. Export & Documents

## প্রধান ধারা

- **Commission Rule Engine:** brand/model, fixed বা %, effective from/to, branch/channel scope, eligibility, payer, circular attachment, approval, version। দুটি active rule overlap করলে auto-select নয়।
- **POS:** IMEI scan/search → applicable commission/offer auto-lookup → manual net sale price → discount funding split → SR commission → profit preview → snapshot সহ সংরক্ষণ।
- **Collection:** Pending → Claimed → Approved/Rejected → Partially Received → Received → Reconciled। Partial payment-এ বাকি outstanding থাকবে।
- **Target:** Dealer target ও SR target আলাদা; এক বিক্রয় দুটোতেই গণনা হতে পারে, incentive হিসাব আলাদা। Slab cumulative নাকি slab-wise, scheme-এ নির্দিষ্ট থাকবে।
- **Reports:** Daily / Weekly / Monthly; brand, model, branch, channel, SR, retailer অনুযায়ী drill-down; Excel/PDF/print export।
- **Reconciliation Center:** Sales↔Stock, Sales↔IMEI, Commission↔Claims, Claims↔Payments, SR Sales↔SR Commission, Retailer Sales↔Ledger, Journal↔Subledger। Mismatch হলে সরাসরি পুরোনো হিসাব বদল নয়, approval-সাপেক্ষ adjustment proposal।

## ভূমিকা

Owner/Admin, Accountant, General Manager, Branch Manager, SR, Data Entry Operator, Auditor (read-only)। SR অন্য SR-এর ব্যক্তিগত কমিশন দেখতে পাবে না; Branch Manager শুধু নিজের branch।
