# Dealer360 — কাজের নিয়ম

- আর্থিক হিসাব কখনো শুধু frontend-এ নয়; server/database স্তরে যাচাই হতে হবে।
- টাকার হিসাবে floating point নয়; exact decimal/numeric ব্যবহার করতে হবে।
- পুরোনো sale snapshot, posted journal ও audit log কখনো edit/delete নয়; সংশোধন reversal/adjustment দিয়ে।
- Commission rule-এর effective period overlap হলে system নিজে থেকে বেছে নেবে না; approval/resolution লাগবে।
- Rule না থাকলে Pending Commission; অনুমান করে শূন্য বা আনুমানিক রেট নয়।
- প্রতিটি আর্থিক transaction-এ unique reference ও idempotency key থাকবে; একই request দুইবার এলে duplicate হবে না।
- Branch-wise data isolation ও role permission backend-এও যাচাই হবে, শুধু UI-তে বোতাম লুকানো যথেষ্ট নয়।
- `.env` বা কোনো গোপন credential কখনো repository-তে commit করা যাবে না।
- প্রতিটি release: schema audit → migration পরিকল্পনা → test → review → merge → verify। আর্থিক test fail হলে পরের release নয়।
