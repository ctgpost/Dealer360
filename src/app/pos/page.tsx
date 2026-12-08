"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import DraftNotice, { breakdownLabels } from "@/components/DraftNotice";
import { calculateProfit, splitDiscount } from "@/lib/profit";
import { parseTakaToPaisa, formatPaisa, isValidImei } from "@/lib/money";
import { useDealerStore } from "@/lib/useStore";
import { newDraftId, str, type CommissionChoice, type SaleDraft } from "@/lib/store";

export default function PosPage() {
  const { state, add, remove } = useDealerStore();
  const [form, setForm] = useState({
    imei: "", brand: "", model: "", branch: "", channel: "",
    customer: "", retailer: "", sr: "", purchaseCost: "", netPrice: "",
    totalDiscount: "", brandShare: "", commissionAmount: "",
    partnerCommission: "", srCommission: "", giftCost: "", otherCosts: "",
  });
  const [commissionChoice, setCommissionChoice] = useState<CommissionChoice>("none");
  const [brandApproved, setBrandApproved] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [savedNote, setSavedNote] = useState("");

  const set = (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm({ ...form, [key]: e.target.value });

  const masterOptions = {
    brand: state.brands.map((b) => str(b, "name")).filter(Boolean),
    model: state.products.map((p) => str(p, "model")).filter(Boolean),
    branch: state.branches.map((b) => str(b, "name")).filter(Boolean),
    channel: state.channels.map((c) => str(c, "name")).filter(Boolean),
    sr: state.srs.map((s) => str(s, "name")).filter(Boolean),
    retailer: state.retailers.map((r) => str(r, "shop")).filter(Boolean),
  };

  const preview = useMemo(() => {
    try {
      const netPrice = parseTakaToPaisa(form.netPrice);
      const purchase = parseTakaToPaisa(form.purchaseCost);
      if (netPrice === null || purchase === null) return null;
      const split = splitDiscount(
        parseTakaToPaisa(form.totalDiscount) ?? 0,
        parseTakaToPaisa(form.brandShare) ?? 0,
      );
      const commissionAmount = parseTakaToPaisa(form.commissionAmount);
      const result = calculateProfit({
        netCustomerPricePaisa: netPrice,
        purchaseCostPaisa: purchase,
        imeiCommissionPaisa: commissionChoice === "none" ? null : commissionAmount,
        imeiCommissionState: commissionChoice === "none" ? "pending" : commissionChoice,
        brandContributionPaisa: split.brandPaisa,
        brandContributionApproved: brandApproved,
        partnerCommissionPaisa: parseTakaToPaisa(form.partnerCommission) ?? 0,
        srCommissionPaisa: parseTakaToPaisa(form.srCommission) ?? 0,
        giftCostPaisa: parseTakaToPaisa(form.giftCost) ?? 0,
        otherDirectCostsPaisa: parseTakaToPaisa(form.otherCosts) ?? 0,
      });
      return { result, split, netPrice, purchase, commissionAmount };
    } catch {
      return null;
    }
  }, [form, commissionChoice, brandApproved]);

  function validate(): string[] {
    const errs: string[] = [];
    if (!form.imei.trim()) errs.push("IMEI আবশ্যক");
    else if (!isValidImei(form.imei)) errs.push("IMEI সঠিক নয় — ১৫ অঙ্কের বৈধ IMEI দিন");
    if (state.sales.some((s) => s.imei === form.imei.trim() && !s.returned))
      errs.push("এই IMEI-তে ইতিমধ্যে একটি খসড়া বিক্রয় আছে");
    if (!form.brand.trim()) errs.push("ব্র্যান্ড আবশ্যক");
    if (!form.model.trim()) errs.push("মডেল আবশ্যক");
    if (!form.branch.trim()) errs.push("ব্রাঞ্চ আবশ্যক");
    if (!form.channel.trim()) errs.push("বিক্রয় চ্যানেল আবশ্যক");
    const moneyFields: [string, string][] = [
      ["ক্রয়মূল্য", form.purchaseCost], ["নেট বিক্রয়মূল্য", form.netPrice],
      ["মোট ডিসকাউন্ট", form.totalDiscount], ["ব্র্যান্ডের অংশ", form.brandShare],
      ["IMEI কমিশন", form.commissionAmount], ["পার্টনার কমিশন", form.partnerCommission],
      ["SR কমিশন", form.srCommission], ["Gift খরচ", form.giftCost],
      ["অন্যান্য খরচ", form.otherCosts],
    ];
    for (const [label, value] of moneyFields) {
      try { parseTakaToPaisa(value); }
      catch { errs.push(`${label}: ঋণাত্মক বা ভুল টাকার পরিমাণ দেওয়া যাবে না`); }
    }
    if (!form.netPrice.trim()) errs.push("নেট বিক্রয়মূল্য আবশ্যক");
    if (!form.purchaseCost.trim()) errs.push("ক্রয়মূল্য আবশ্যক");
    try {
      const total = parseTakaToPaisa(form.totalDiscount) ?? 0;
      const share = parseTakaToPaisa(form.brandShare) ?? 0;
      if (share > total) errs.push("ব্র্যান্ডের অংশ মোট ডিসকাউন্টের বেশি হতে পারবে না");
    } catch { /* উপরে ধরা হয়েছে */ }
    if ((commissionChoice === "eligible" || commissionChoice === "approved") && !form.commissionAmount.trim())
      errs.push("কমিশন eligible/approved হলে পরিমাণ আবশ্যক");
    return errs;
  }

  function saveDraft() {
    const errs = validate();
    setErrors(errs);
    setSavedNote("");
    if (errs.length > 0 || !preview) return;
    const sale: SaleDraft = {
      id: newDraftId(),
      createdAt: new Date().toISOString(),
      imei: form.imei.trim(),
      brand: form.brand.trim(),
      model: form.model.trim(),
      branch: form.branch.trim(),
      channel: form.channel.trim(),
      customer: form.customer.trim(),
      retailer: form.retailer.trim(),
      sr: form.sr.trim(),
      purchaseCostPaisa: preview.purchase,
      netPricePaisa: preview.netPrice,
      totalDiscountPaisa: parseTakaToPaisa(form.totalDiscount) ?? 0,
      brandSharePaisa: preview.split.brandPaisa,
      brandApproved,
      commissionChoice,
      commissionPaisa: commissionChoice === "none" ? null : preview.commissionAmount,
      partnerCommissionPaisa: parseTakaToPaisa(form.partnerCommission) ?? 0,
      srCommissionPaisa: parseTakaToPaisa(form.srCommission) ?? 0,
      giftCostPaisa: parseTakaToPaisa(form.giftCost) ?? 0,
      otherCostsPaisa: parseTakaToPaisa(form.otherCosts) ?? 0,
      profitPaisa: preview.result.accruedNetProfitPaisa,
      pendingCommissionPaisa: preview.result.pendingCommissionPaisa,
      status: preview.result.status === "pending_commission" ? "Pending Commission" : "সম্পূর্ণ হিসাব",
      breakdownJson: JSON.stringify(preview.result.breakdown),
    };
    add("sales", sale);
    setSavedNote("খসড়া এই ব্রাউজারে সংরক্ষিত হয়েছে। এটি database-এ পোস্ট করা বিক্রয় নয়।");
  }

  const field = (label: string, key: keyof typeof form, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="field">
      <span>{label}</span>
      <input value={form[key]} onChange={set(key)} {...props} />
    </label>
  );

  const masterField = (
    label: string,
    key: "brand" | "model" | "branch" | "channel" | "sr" | "retailer",
    entryHint: string,
  ) => {
    const opts = masterOptions[key];
    return (
      <label className="field">
        <span>{label}</span>
        {opts.length > 0 ? (
          <select value={form[key]} onChange={set(key)}>
            <option value="">বেছে নিন</option>
            {opts.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ) : (
          <>
            <input value={form[key]} onChange={set(key)} />
            <span className="hint">
              মাস্টার তালিকা ফাঁকা — <Link href="/entry">{entryHint}</Link> যোগ করলে dropdown আসবে, আপাতত লিখে দিন।
            </span>
          </>
        )}
      </label>
    );
  };

  return (
    <main>
      <header className="hero">
        <span className="badge">POS — খসড়া মোড</span>
        <h1>POS বিক্রয়</h1>
        <DraftNotice />
      </header>

      <section className="panel">
        <h2>ফোন ও বিক্রয়ের তথ্য</h2>
        <div className="formgrid">
          {field("IMEI *", "imei", { inputMode: "numeric", placeholder: "১৫ অঙ্কের IMEI" })}
          {masterField("ব্র্যান্ড *", "brand", "Entry পেজে ব্র্যান্ড")}
          {masterField("মডেল *", "model", "Entry পেজে মডেল")}
          {masterField("ব্রাঞ্চ *", "branch", "Entry পেজে ব্রাঞ্চ")}
          {masterField("বিক্রয় চ্যানেল *", "channel", "Entry পেজে চ্যানেল")}
          {field("কাস্টমার", "customer")}
          {masterField("রিটেইলার", "retailer", "SR/Retailer পেজে রিটেইলার")}
          {masterField("SR", "sr", "SR/Retailer পেজে SR")}
        </div>
      </section>

      <section className="panel">
        <h2>মূল্য, ডিসকাউন্ট ও কমিশন (টাকায়)</h2>
        <div className="formgrid">
          {field("ক্রয়মূল্য *", "purchaseCost", { inputMode: "decimal" })}
          {field("নেট বিক্রয়মূল্য (manual, ডিসকাউন্টের পর) *", "netPrice", { inputMode: "decimal" })}
          {field("মোট ডিসকাউন্ট", "totalDiscount", { inputMode: "decimal" })}
          {field("ডিসকাউন্টে ব্র্যান্ডের অংশ", "brandShare", { inputMode: "decimal" })}
          <label className="field">
            <span>IMEI কমিশনের অবস্থা</span>
            <select value={commissionChoice} onChange={(e) => setCommissionChoice(e.target.value as CommissionChoice)}>
              <option value="none">Rule নেই — Pending Commission</option>
              <option value="pending">Pending (পরিমাণ জানা থাকতে পারে)</option>
              <option value="expected">Expected (এখনো eligible নয়)</option>
              <option value="eligible">Eligible</option>
              <option value="approved">Approved</option>
            </select>
          </label>
          {field("IMEI কমিশনের পরিমাণ", "commissionAmount", { inputMode: "decimal" })}
          <label className="field checkbox">
            <input type="checkbox" checked={brandApproved} onChange={(e) => setBrandApproved(e.target.checked)} />
            <span>ব্র্যান্ড contribution অনুমোদিত (receivable)</span>
          </label>
          {field("পার্টনার কমিশন", "partnerCommission", { inputMode: "decimal" })}
          {field("SR কমিশন", "srCommission", { inputMode: "decimal" })}
          {field("Gift খরচ (ডিলার বহন করলে)", "giftCost", { inputMode: "decimal" })}
          {field("অন্যান্য সরাসরি খরচ", "otherCosts", { inputMode: "decimal" })}
        </div>
        <p className="hint">
          ডিলারের ডিসকাউন্ট আলাদা করে কাটা হবে না — তা নেট বিক্রয়মূল্যেই ধরা আছে।
          ব্র্যান্ডের অংশ অনুমোদিত হলেই লাভে যোগ হবে।
        </p>
      </section>

      <section className="panel preview">
        <h2>লাইভ লাভের হিসাব</h2>
        {preview ? (
          <>
            {preview.result.status === "pending_commission" && (
              <div className="notice">
                ⚠️ Pending Commission — কমিশন এখনো eligible/approved নয়, তাই
                নিচের লাভে তা যোগ হয়নি। অনুমান করে শূন্য ধরা হয়নি।
                {preview.result.pendingCommissionPaisa !== null &&
                  ` সম্ভাব্য কমিশন: ${formatPaisa(preview.result.pendingCommissionPaisa)}`}
              </div>
            )}
            <table className="breakdown">
              <tbody>
                {Object.entries(preview.result.breakdown).map(([key, value]) => (
                  <tr key={key}>
                    <td>{breakdownLabels[key] ?? key}</td>
                    <td className="num">{formatPaisa(value)}</td>
                  </tr>
                ))}
                <tr>
                  <td>ডিসকাউন্ট ভাগ — ব্র্যান্ড / ডিলার</td>
                  <td className="num">{formatPaisa(preview.split.brandPaisa)} / {formatPaisa(preview.split.dealerPaisa)}</td>
                </tr>
                <tr className="total">
                  <td>Accrued নেট লাভ</td>
                  <td className="num">{formatPaisa(preview.result.accruedNetProfitPaisa)}</td>
                </tr>
              </tbody>
            </table>
          </>
        ) : (
          <p className="hint">ক্রয়মূল্য ও নেট বিক্রয়মূল্য দিলেই লাভের হিসাব এখানে দেখা যাবে।</p>
        )}
        {errors.length > 0 && (
          <div className="errors" role="alert">
            {errors.map((e) => <p key={e}>• {e}</p>)}
          </div>
        )}
        {savedNote && <p className="success">{savedNote}</p>}
        <button className="primary" onClick={saveDraft}>খসড়া সংরক্ষণ করুন</button>
      </section>

      <section className="panel">
        <h2>সাম্প্রতিক খসড়া বিক্রয় ({state.sales.length})</h2>
        {state.sales.length === 0 ? (
          <p className="hint">এখনো কোনো খসড়া নেই।</p>
        ) : (
          <>
            <ul className="draftlist">
              {state.sales.slice(0, 5).map((d) => (
                <li key={d.id}>
                  <div>
                    <strong>{d.brand} {d.model}</strong> · IMEI {d.imei}
                    <br />
                    <span className="hint">{d.branch} · {d.channel} · {d.status}</span>
                    <br />
                    বিক্রয় {formatPaisa(d.netPricePaisa)} · লাভ {formatPaisa(d.profitPaisa)}
                  </div>
                  <button className="ghost" onClick={() => remove("sales", d.id)}>খসড়া মুছুন</button>
                </li>
              ))}
            </ul>
            <p className="hint"><Link href="/sales">সব খসড়া বিক্রয় দেখুন</Link></p>
          </>
        )}
      </section>
    </main>
  );
}
