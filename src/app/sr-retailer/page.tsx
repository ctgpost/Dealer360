"use client";

import { useMemo, useState } from "react";
import DraftNotice from "@/components/DraftNotice";
import { EntrySection } from "@/components/EntrySection";
import { useDealerStore } from "@/lib/useStore";
import { retailerMargins } from "@/lib/domain";
import { formatPaisa, parseTakaToPaisa } from "@/lib/money";
import { str } from "@/lib/store";

function MarginCalculator() {
  const [purchase, setPurchase] = useState("");
  const [invoice, setInvoice] = useState("");
  const [retail, setRetail] = useState("");
  const result = useMemo(() => {
    try {
      const p = parseTakaToPaisa(purchase);
      const i = parseTakaToPaisa(invoice);
      const r = parseTakaToPaisa(retail);
      if (p === null || i === null || r === null) return null;
      return retailerMargins({
        purchaseCostPaisa: p,
        retailerInvoicePaisa: i,
        suggestedRetailPaisa: r,
      });
    } catch {
      return null;
    }
  }, [purchase, invoice, retail]);

  const field = (
    label: string,
    value: string,
    set: (v: string) => void,
  ) => (
    <label className="field">
      <span>{label}</span>
      <input inputMode="decimal" value={value} onChange={(e) => set(e.target.value)} />
    </label>
  );

  return (
    <section className="panel">
      <h2>রিটেইলার মার্জিনের দুই পদ্ধতি</h2>
      <div className="formgrid">
        {field("ডিলারের ক্রয়মূল্য (টাকা)", purchase, setPurchase)}
        {field("রিটেইলার invoice মূল্য (টাকা)", invoice, setInvoice)}
        {field("সম্ভাব্য খুচরা বিক্রয়মূল্য (টাকা)", retail, setRetail)}
      </div>
      {result ? (
        <table className="breakdown">
          <tbody>
            <tr>
              <td>পদ্ধতি A — ডিলার মার্জিন (invoice − ক্রয়মূল্য)</td>
              <td className="num">{formatPaisa(result.dealerMarginPaisa)}</td>
            </tr>
            <tr>
              <td>পদ্ধতি B — রিটেইলারের সম্ভাব্য মার্জিন (খুচরা − invoice)</td>
              <td className="num">{formatPaisa(result.retailerMarginPaisa)}</td>
            </tr>
          </tbody>
        </table>
      ) : (
        <p className="hint">তিনটি মূল্য দিলেই দুই পদ্ধতির মার্জিন দেখা যাবে।</p>
      )}
      <p className="hint">
        রিটেইলারের সম্ভাব্য মার্জিন ডিলারের লাভ থেকে কাটা হয় না, যদি না ডিলার
        আলাদা incentive দেয়। দুটি মার্জিন আলাদা রিপোর্টে থাকে।
      </p>
    </section>
  );
}

function SrPerformance() {
  const { state } = useDealerStore();
  const rows = state.srs.map((sr) => {
    const name = str(sr, "name");
    const sales = state.sales.filter((s) => s.sr === name && !s.returned);
    return {
      name,
      units: sales.length,
      salesPaisa: sales.reduce((a, s) => a + s.netPricePaisa, 0),
      profitPaisa: sales.reduce((a, s) => a + s.profitPaisa, 0),
      srCommissionPaisa: sales.reduce((a, s) => a + s.srCommissionPaisa, 0),
      target: str(sr, "monthlyTarget"),
    };
  });
  return (
    <section className="panel">
      <h2>SR পারফরম্যান্স (খসড়া বিক্রয় থেকে)</h2>
      {rows.length === 0 ? (
        <p className="hint">আগে নিচে SR যোগ করুন; তারপর POS খসড়া বিক্রয়ে সেই SR বেছে নিলে এখানে হিসাব আসবে।</p>
      ) : (
        <table className="data">
          <thead>
            <tr>
              <th>SR</th><th className="num">Unit</th><th className="num">বিক্রয়</th>
              <th className="num">লাভ</th><th className="num">SR কমিশন</th><th>মাসিক টার্গেট</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <td>{r.name}</td>
                <td className="num">{r.units}</td>
                <td className="num">{formatPaisa(r.salesPaisa)}</td>
                <td className="num">{formatPaisa(r.profitPaisa)}</td>
                <td className="num">{formatPaisa(r.srCommissionPaisa)}</td>
                <td>{r.target || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default function SrRetailerPage() {
  return (
    <main>
      <header className="hero">
        <span className="badge">Release 2 — SR ও Retailer, খসড়া মোড</span>
        <h1>SR ও Retailer</h1>
        <DraftNotice extra="POS পেজে SR ও রিটেইলারের dropdown এখানকার খসড়া তালিকা থেকে আসবে।" />
      </header>

      <SrPerformance />

      <EntrySection
        title="SR (Sales Representative)" collection="srs"
        fields={[
          { key: "name", label: "SR-এর নাম", required: true },
          { key: "mobile", label: "মোবাইল", required: true },
          { key: "branch", label: "ব্রাঞ্চ / এলাকা" },
          { key: "monthlyTarget", label: "মাসিক টার্গেট (unit)" },
          { key: "joiningDate", label: "যোগদানের তারিখ", type: "date" },
        ]}
        validate={(v) => {
          const errs: string[] = [];
          if (v.mobile && !/^01[3-9]\d{8}$/.test(v.mobile.replace(/[\s-]/g, "")))
            errs.push("মোবাইল নম্বর সঠিক নয় (01 দিয়ে শুরু ১১ অঙ্ক)");
          if (v.monthlyTarget && !/^\d+$/.test(v.monthlyTarget.trim()))
            errs.push("মাসিক টার্গেট পূর্ণ সংখ্যায় দিন");
          return errs;
        }}
      />
      <EntrySection
        title="SR Commission Rule (brand/model ভিত্তিক)" collection="srCommissionRules"
        fields={[
          { key: "brand", label: "ব্র্যান্ড", required: true },
          { key: "model", label: "মডেল (সব মডেল হলে ফাঁকা)" },
          { key: "type", label: "ধরন", type: "select", options: ["Fixed (টাকা/ফোন)", "Percentage (%)"] },
          { key: "amount", label: "পরিমাণ / রেট", required: true, money: true },
          { key: "from", label: "Effective from", type: "date", required: true },
          { key: "to", label: "Effective to", type: "date" },
        ]}
        validate={(v) =>
          v.from && v.to && v.to < v.from
            ? ["শেষের তারিখ শুরুর তারিখের আগে হতে পারবে না"] : []
        }
      />
      <EntrySection
        title="Retailer" collection="retailers"
        fields={[
          { key: "shop", label: "দোকানের নাম", required: true },
          { key: "owner", label: "মালিকের নাম" },
          { key: "mobile", label: "মোবাইল", required: true },
          { key: "address", label: "ঠিকানা" },
          { key: "sr", label: "নির্ধারিত SR" },
          { key: "creditLimit", label: "Credit limit (টাকা)", money: true },
        ]}
        validate={(v) =>
          v.mobile && !/^01[3-9]\d{8}$/.test(v.mobile.replace(/[\s-]/g, ""))
            ? ["মোবাইল নম্বর সঠিক নয় (01 দিয়ে শুরু ১১ অঙ্ক)"] : []
        }
      />

      <MarginCalculator />
    </main>
  );
}
