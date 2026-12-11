"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import DraftNotice from "@/components/DraftNotice";
import { useDealerStore } from "@/lib/useStore";
import { isReturned } from "@/lib/domain";
import { calculateReturnReversal, createProfitSnapshot } from "@/lib/profit";
import { formatPaisa } from "@/lib/money";
import { newDraftId, num, str } from "@/lib/store";

export default function ReturnsPage() {
  const { state, add, patch } = useDealerStore();
  const [saleId, setSaleId] = useState("");
  const [reason, setReason] = useState("");
  const [exchangeImei, setExchangeImei] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [note, setNote] = useState("");

  const returnable = state.sales.filter((s) => !isReturned(s, state));
  const selected = returnable.find((s) => s.id === saleId);

  const reversal = useMemo(() => {
    if (!selected) return null;
    const snapshot = createProfitSnapshot(
      {
        netCustomerPricePaisa: selected.netPricePaisa,
        purchaseCostPaisa: selected.purchaseCostPaisa,
        imeiCommissionPaisa: selected.commissionPaisa,
        imeiCommissionState:
          selected.commissionChoice === "none" ? "pending" : selected.commissionChoice,
        brandContributionPaisa: selected.brandSharePaisa,
        brandContributionApproved: selected.brandApproved,
        partnerCommissionPaisa: selected.partnerCommissionPaisa,
        srCommissionPaisa: selected.srCommissionPaisa,
        giftCostPaisa: selected.giftCostPaisa,
        otherDirectCostsPaisa: selected.otherCostsPaisa,
      },
      null,
      selected.createdAt,
    );
    return calculateReturnReversal(snapshot);
  }, [selected]);

  function addReturn() {
    const errs: string[] = [];
    if (!selected) errs.push("মূল খসড়া বিক্রয় বেছে নিন");
    if (!reason.trim()) errs.push("Return-এর কারণ আবশ্যক");
    setErrors(errs);
    if (errs.length > 0 || !selected || !reversal) return;
    add("returns", {
      id: newDraftId(),
      createdAt: new Date().toISOString(),
      saleId: selected.id,
      imei: selected.imei,
      brand: selected.brand,
      model: selected.model,
      reason: reason.trim(),
      exchangeImei: exchangeImei.trim(),
      status: exchangeImei.trim() ? "Exchange (খসড়া)" : "Returned (খসড়া)",
      reversalProfitPaisa: reversal.reversalProfitPaisa,
      srCommissionReversedPaisa: reversal.srCommissionToReversePaisa,
      commissionPaisa: selected.commissionPaisa ?? 0,
    });
    patch("sales", selected.id, { returned: true });
    setSaleId("");
    setReason("");
    setExchangeImei("");
    setNote("খসড়া return reversal যোগ হয়েছে। মূল বিক্রয় মোছা হয়নি; নতুন বিক্রয় হলে POS থেকে নতুন snapshot তৈরি হবে।");
  }

  return (
    <main>
      <header className="hero">
        <span className="badge">Release 4 — Returns/Exchange, খসড়া মোড</span>
        <h1>Return ও Exchange</h1>
        <DraftNotice extra="পুরোনো বিক্রয় মুছে ফেলা হয় না; reversal entry দিয়ে হিসাব উল্টানো হয়।" />
      </header>

      <section className="panel">
        <h2>নতুন Return (খসড়া)</h2>
        {returnable.length === 0 ? (
          <p className="hint">
            Return করার মতো খসড়া বিক্রয় নেই। <Link href="/pos">POS থেকে খসড়া বিক্রয় যোগ করুন</Link>।
          </p>
        ) : (
          <>
            <div className="formgrid">
              <label className="field">
                <span>মূল বিক্রয় / IMEI *</span>
                <select value={saleId} onChange={(e) => setSaleId(e.target.value)}>
                  <option value="">বেছে নিন</option>
                  {returnable.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.brand} {s.model} · IMEI {s.imei} · {formatPaisa(s.netPricePaisa)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>কারণ *</span>
                <input value={reason} onChange={(e) => setReason(e.target.value)} />
              </label>
              <label className="field">
                <span>Exchange হলে নতুন IMEI (ঐচ্ছিক)</span>
                <input value={exchangeImei} onChange={(e) => setExchangeImei(e.target.value)} />
              </label>
            </div>
            {selected && reversal && (
              <table className="breakdown">
                <tbody>
                  <tr>
                    <td>মূল বিক্রয়ের accrued লাভ</td>
                    <td className="num">{formatPaisa(selected.profitPaisa)}</td>
                  </tr>
                  <tr>
                    <td>Reversal লাভ (উল্টো entry)</td>
                    <td className="num">{formatPaisa(reversal.reversalProfitPaisa)}</td>
                  </tr>
                  <tr>
                    <td>SR commission reversal</td>
                    <td className="num">{formatPaisa(reversal.srCommissionToReversePaisa)}</td>
                  </tr>
                  <tr>
                    <td>কমিশন আদায় হয়ে থাকলে</td>
                    <td className="num">Refundable/adjustment payable আলাদা ধরতে হবে</td>
                  </tr>
                </tbody>
              </table>
            )}
            {errors.length > 0 && (
              <div className="errors" role="alert">
                {errors.map((e) => <p key={e}>• {e}</p>)}
              </div>
            )}
            {note && <p className="success">{note}</p>}
            <button className="primary" onClick={addReturn}>খসড়া Return যোগ করুন</button>
          </>
        )}
      </section>

      <section className="panel">
        <h2>Return তালিকা ({state.returns.length})</h2>
        {state.returns.length === 0 ? (
          <p className="hint">এখনো কোনো return যোগ করা হয়নি।</p>
        ) : (
          <ul className="draftlist">
            {state.returns.map((r) => (
              <li key={r.id}>
                <div>
                  <strong>{str(r, "brand")} {str(r, "model")}</strong> · IMEI {str(r, "imei")}
                  <br />
                  <span className="hint">
                    {str(r, "createdAt").slice(0, 10)} · {str(r, "status")} · কারণ: {str(r, "reason")}
                    {str(r, "exchangeImei") && ` · নতুন IMEI: ${str(r, "exchangeImei")}`}
                  </span>
                  <br />
                  Reversal লাভ {formatPaisa(num(r, "reversalProfitPaisa"))} ·
                  SR commission reversal {formatPaisa(num(r, "srCommissionReversedPaisa"))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
