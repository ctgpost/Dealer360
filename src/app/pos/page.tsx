"use client";

import { useMemo, useState } from "react";
import {
  calculateProfit,
  splitDiscount,
  type CommissionState,
} from "@/lib/profit";
import { parseTakaToPaisa, formatPaisa, isValidImei } from "@/lib/money";
import { useDraftList, newDraftId } from "@/lib/drafts";

type CommissionChoice = "none" | CommissionState;

interface PosDraft {
  id: string;
  createdAt: string;
  imei: string;
  brandModel: string;
  branch: string;
  channel: string;
  customer: string;
  sr: string;
  netPricePaisa: number;
  profitPaisa: number;
  status: string;
}

const breakdownLabels: Record<string, string> = {
  netCustomerPricePaisa: "নেট বিক্রয়মূল্য (ডিসকাউন্টের পর)",
  purchaseCostPaisa: "ক্রয়মূল্য",
  eligibleImeiCommissionPaisa: "IMEI কমিশন (eligible)",
  approvedBrandContributionPaisa: "ব্র্যান্ড contribution (অনুমোদিত)",
  partnerCommissionPaisa: "পার্টনার কমিশন",
  allocatedTargetIncentivePaisa: "টার্গেট ইনসেনটিভ",
  srCommissionPaisa: "SR কমিশন",
  giftCostPaisa: "Gift খরচ",
  otherDirectCostsPaisa: "অন্যান্য সরাসরি খরচ",
};

export default function PosPage() {
  const drafts = useDraftList<PosDraft>("dealer360.posDrafts");
  const [form, setForm] = useState({
    imei: "", brand: "", model: "", branch: "", channel: "",
    customer: "", sr: "", purchaseCost: "", netPrice: "",
    totalDiscount: "", brandShare: "", commissionAmount: "",
    partnerCommission: "", srCommission: "", giftCost: "", otherCosts: "",
  });
  const [commissionChoice, setCommissionChoice] = useState<CommissionChoice>("none");
  const [brandApproved, setBrandApproved] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [savedNote, setSavedNote] = useState("");

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const preview = useMemo(() => {
    try {
      const netPrice = parseTakaToPaisa(form.netPrice);
      const purchase = parseTakaToPaisa(form.purchaseCost);
      if (netPrice === null || purchase === null) return null;
      const totalDiscount = parseTakaToPaisa(form.totalDiscount) ?? 0;
      const brandShare = parseTakaToPaisa(form.brandShare) ?? 0;
      const split = splitDiscount(totalDiscount, brandShare);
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
      return { result, split, netPrice };
    } catch {
      return null;
    }
  }, [form, commissionChoice, brandApproved]);

  function validate(): string[] {
    const errs: string[] = [];
    if (!form.imei.trim()) errs.push("IMEI আবশ্যক");
    else if (!isValidImei(form.imei)) errs.push("IMEI সঠিক নয় — ১৫ অঙ্কের বৈধ IMEI দিন");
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
    drafts.add({
      id: newDraftId(),
      createdAt: new Date().toISOString(),
      imei: form.imei.trim(),
      brandModel: `${form.brand.trim()} ${form.model.trim()}`,
      branch: form.branch.trim(),
      channel: form.channel.trim(),
      customer: form.customer.trim(),
      sr: form.sr.trim(),
      netPricePaisa: preview.netPrice,
      profitPaisa: preview.result.accruedNetProfitPaisa,
      status: preview.result.status === "pending_commission" ? "Pending Commission" : "সম্পূর্ণ হিসাব",
    });
    setSavedNote("খসড়া এই ব্রাউজারে সংরক্ষিত হয়েছে। এটি database-এ পোস্ট করা বিক্রয় নয়।");
  }

  const field = (label: string, key: keyof typeof form, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="field">
      <span>{label}</span>
      <input value={form[key]} onChange={set(key)} {...props} />
    </label>
  );

  return (
    <main>
      <header className="hero">
        <span className="badge">POS — খসড়া মোড</span>
        <h1>POS বিক্রয়</h1>
        <div className="notice">
          Supabase এখনো সংযুক্ত নয়। এখানে যা সংরক্ষণ করবেন তা শুধু এই ব্রাউজারে
          <strong> খসড়া (draft)</strong> হিসেবে থাকবে — এটি database-এ সংরক্ষিত
          বা পোস্ট করা বিক্রয় নয়, স্টকও কমবে না।
        </div>
      </header>

      <section className="panel">
        <h2>ফোন ও বিক্রয়ের তথ্য</h2>
        <div className="formgrid">
          {field("IMEI *", "imei", { inputMode: "numeric", placeholder: "১৫ অঙ্কের IMEI" })}
          {field("ব্র্যান্ড *", "brand")}
          {field("মডেল *", "model")}
          {field("ব্রাঞ্চ *", "branch")}
          {field("বিক্রয় চ্যানেল *", "channel", { placeholder: "নিজের শোরুম / রিটেইলার / অনলাইন" })}
          {field("কাস্টমার / রিটেইলার", "customer")}
          {field("SR", "sr")}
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
        <h2>সংরক্ষিত খসড়া ({drafts.items.length})</h2>
        {drafts.items.length === 0 ? (
          <p className="hint">এখনো কোনো খসড়া নেই।</p>
        ) : (
          <ul className="draftlist">
            {drafts.items.map((d) => (
              <li key={d.id}>
                <div>
                  <strong>{d.brandModel}</strong> · IMEI {d.imei}
                  <br />
                  <span className="hint">
                    {d.branch} · {d.channel}
                    {d.customer && ` · ${d.customer}`}
                    {d.sr && ` · SR: ${d.sr}`} · {d.status}
                  </span>
                  <br />
                  বিক্রয় {formatPaisa(d.netPricePaisa)} · লাভ {formatPaisa(d.profitPaisa)}
                </div>
                <button className="ghost" onClick={() => drafts.remove(d.id)}>খসড়া মুছুন</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
