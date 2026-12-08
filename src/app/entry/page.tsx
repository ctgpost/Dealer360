"use client";

import DraftNotice from "@/components/DraftNotice";
import { EntrySection, dateRangeCheck } from "@/components/EntrySection";
import { isValidImei } from "@/lib/money";

export default function EntryPage() {
  return (
    <main>
      <header className="hero">
        <span className="badge">Entry / Master — খসড়া মোড</span>
        <h1>মাস্টার ডেটা Entry</h1>
        <DraftNotice extra="আসল তালিকা পেলে এগুলোই পরে database-এ তোলা হবে।" />
      </header>

      <EntrySection
        title="Branch" collection="branches"
        fields={[
          { key: "name", label: "ব্রাঞ্চের নাম", required: true },
          { key: "code", label: "কোড", required: true },
          { key: "address", label: "ঠিকানা" },
        ]}
      />
      <EntrySection
        title="Sales Channel" collection="channels"
        fields={[
          { key: "name", label: "চ্যানেলের নাম", required: true },
          { key: "note", label: "নোট" },
        ]}
      />
      <EntrySection
        title="Brand" collection="brands"
        fields={[{ key: "name", label: "ব্র্যান্ডের নাম", required: true }]}
      />
      <EntrySection
        title="Product / Model" collection="products"
        fields={[
          { key: "model", label: "মডেল", required: true },
          { key: "brand", label: "ব্র্যান্ড", required: true },
          { key: "category", label: "ক্যাটাগরি" },
        ]}
      />
      <EntrySection
        title="IMEI Inventory" collection="inventory"
        fields={[
          { key: "imei", label: "IMEI", required: true },
          { key: "brand", label: "ব্র্যান্ড", required: true },
          { key: "model", label: "মডেল", required: true },
          { key: "branch", label: "ব্রাঞ্চ", required: true },
          { key: "purchaseCost", label: "ক্রয়মূল্য (টাকা)", required: true, money: true },
        ]}
        validate={(v) =>
          v.imei && !isValidImei(v.imei)
            ? ["IMEI সঠিক নয় — ১৫ অঙ্কের বৈধ IMEI দিন"] : []
        }
      />
      <EntrySection
        title="Commission Rule" collection="commissionRules"
        fields={[
          { key: "brand", label: "ব্র্যান্ড", required: true },
          { key: "model", label: "মডেল (সব মডেল হলে ফাঁকা)" },
          { key: "type", label: "ধরন", type: "select", options: ["Fixed (টাকা)", "Percentage (%)"] },
          { key: "amount", label: "পরিমাণ / রেট", required: true, money: true },
          { key: "from", label: "Effective from", type: "date", required: true },
          { key: "to", label: "Effective to", type: "date" },
          { key: "eligibility", label: "Eligibility শর্ত", type: "select", options: ["বিক্রয়ের পর", "অ্যাক্টিভেশনের পর", "ব্র্যান্ড অনুমোদনের পর"] },
        ]}
        validate={dateRangeCheck("from", "to")}
      />
      <EntrySection
        title="Offer / Campaign" collection="offers"
        fields={[
          { key: "name", label: "অফারের নাম", required: true },
          { key: "brand", label: "ব্র্যান্ড" },
          { key: "model", label: "মডেল" },
          { key: "from", label: "শুরু", type: "date", required: true },
          { key: "to", label: "শেষ", type: "date", required: true },
          { key: "stackable", label: "অন্য অফারের সঙ্গে একসঙ্গে চলবে (stackable)", type: "checkbox" },
          { key: "brandSharePercent", label: "ডিসকাউন্টে ব্র্যান্ডের অংশ (%)", required: true },
        ]}
        validate={(v) => {
          const errs = dateRangeCheck("from", "to")(v);
          const pct = Number(v.brandSharePercent);
          if (v.brandSharePercent && (Number.isNaN(pct) || pct < 0 || pct > 100))
            errs.push("ব্র্যান্ডের অংশ ০–১০০%-এর মধ্যে হতে হবে; বাকিটা ডিলারের অংশ");
          return errs;
        }}
      />
    </main>
  );
}
