"use client";

import { useMemo, useState } from "react";
import DraftNotice from "@/components/DraftNotice";
import { useDealerStore } from "@/lib/useStore";
import {
  claimTotals,
  isDuplicatePayment,
  receivableRows,
  unclaimedRows,
} from "@/lib/domain";
import { formatPaisa, parseTakaToPaisa } from "@/lib/money";
import { newDraftId, num, str } from "@/lib/store";

const stateLabels: Record<string, string> = {
  none: "Rule নেই (Pending)",
  pending: "Pending",
  expected: "Expected",
  eligible: "Eligible",
  approved: "Approved",
  claimed: "Claimed",
  rejected: "Rejected",
  partially_received: "Partially Received",
  received: "Received",
};

export default function CollectionPage() {
  const { state, add, patch } = useDealerStore();
  const [selected, setSelected] = useState<string[]>([]);
  const [claimBrand, setClaimBrand] = useState("");
  const [payment, setPayment] = useState<Record<string, { amount: string; reference: string; method: string }>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [note, setNote] = useState("");

  const rows = useMemo(() => receivableRows(state), [state]);
  const unclaimed = useMemo(() => unclaimedRows(state), [state]);
  const brands = [...new Set(rows.map((r) => r.brand).filter(Boolean))].sort();

  const brandSummary = brands.map((brand) => {
    const brandRows = rows.filter((r) => r.brand === brand);
    const claims = state.claims.filter((c) => str(c, "brand") === brand);
    const totals = claims.reduce(
      (acc, c) => {
        const t = claimTotals(state, c);
        return {
          claimed: acc.claimed + t.claimedPaisa,
          approved: acc.approved + t.approvedPaisa,
          received: acc.received + t.receivedPaisa,
          outstanding: acc.outstanding + t.outstandingPaisa,
        };
      },
      { claimed: 0, approved: 0, received: 0, outstanding: 0 },
    );
    return {
      brand,
      receivableKnown: brandRows.reduce((a, r) => a + (r.amountPaisa ?? 0), 0),
      pendingCount: brandRows.filter((r) => r.state === "pending" || r.state === "none").length,
      ...totals,
    };
  });

  function createClaim() {
    const errs: string[] = [];
    const chosen = rows.filter((r) => selected.includes(r.sale.id) && !r.claimed);
    if (!claimBrand) errs.push("Claim-এর জন্য ব্র্যান্ড বেছে নিন");
    if (chosen.length === 0) errs.push("Claim করার জন্য অন্তত একটি বিক্রয় বেছে নিন");
    if (chosen.some((r) => r.brand !== claimBrand))
      errs.push("একটি claim-এ শুধু একই ব্র্যান্ডের বিক্রয় থাকবে");
    if (chosen.some((r) => r.amountPaisa === null))
      errs.push("পরিমাণ জানা নেই এমন কমিশন claim করা যাবে না");
    setErrors(errs);
    if (errs.length > 0) return;
    add("claims", {
      id: newDraftId(),
      createdAt: new Date().toISOString(),
      brand: claimBrand,
      status: "claimed",
      amountPaisa: chosen.reduce((a, r) => a + (r.amountPaisa ?? 0), 0),
      approvedPaisa: 0,
      saleIds: chosen.map((r) => r.sale.id).join(","),
      reference: `CLM-${Date.now().toString().slice(-6)}`,
    });
    setSelected([]);
    setNote("খসড়া claim তৈরি হয়েছে।");
  }

  function setClaimStatus(claimId: string, status: string) {
    const claim = state.claims.find((c) => c.id === claimId);
    if (!claim) return;
    if (status === "approved") {
      patch("claims", claimId, {
        status,
        approvedPaisa: num(claim, "amountPaisa"),
      });
    } else if (status === "rejected") {
      patch("claims", claimId, { status, approvedPaisa: 0 });
    }
    setNote("");
  }

  function addPayment(claimId: string) {
    const entry = payment[claimId] ?? { amount: "", reference: "", method: "ব্যাংক" };
    const errs: string[] = [];
    let amount: number | null = null;
    try { amount = parseTakaToPaisa(entry.amount); }
    catch { errs.push("আদায়ের পরিমাণ সঠিকভাবে দিন"); }
    if (!amount || amount <= 0) errs.push("আদায়ের পরিমাণ আবশ্যক");
    if (!entry.reference.trim()) errs.push("Payment reference আবশ্যক (duplicate রোধে)");
    else if (isDuplicatePayment(state, entry.reference))
      errs.push("এই reference-এ ইতিমধ্যে payment আছে — একই payment দুইবার নয়");
    const claim = state.claims.find((c) => c.id === claimId);
    if (claim && amount) {
      const totals = claimTotals(state, claim);
      if (totals.approvedPaisa > 0 && amount > totals.outstandingPaisa)
        errs.push("আদায় অনুমোদিত outstanding-এর বেশি হতে পারবে না");
    }
    setErrors(errs);
    if (errs.length > 0 || !amount || !claim) return;
    add("payments", {
      id: newDraftId(),
      createdAt: new Date().toISOString(),
      claimId,
      amountPaisa: amount,
      reference: entry.reference.trim(),
      method: entry.method,
    });
    const totals = claimTotals(state, claim);
    const newReceived = totals.receivedPaisa + amount;
    patch("claims", claimId, {
      status: totals.approvedPaisa > 0 && newReceived >= totals.approvedPaisa
        ? "received" : "partially_received",
    });
    setPayment({ ...payment, [claimId]: { amount: "", reference: "", method: entry.method } });
    setNote("খসড়া আদায় যোগ হয়েছে; receivable কমবে, আয় আবার ধরা হবে না।");
  }

  return (
    <main>
      <header className="hero">
        <span className="badge">Release 3 — Commission Collection, খসড়া মোড</span>
        <h1>কমিশন কালেকশন</h1>
        <DraftNotice extra="অবস্থার ধারা: Expected → Eligible → Claimed → Approved → Partially Received → Received / Rejected।" />
      </header>

      {unclaimed.length > 0 && (
        <section className="panel">
          <h2>⚠️ Unclaimed Commission সতর্কতা ({unclaimed.length})</h2>
          <ul className="draftlist">
            {unclaimed.map((r) => (
              <li key={r.sale.id}>
                <div>
                  <strong>{r.brand} {r.sale.model}</strong> · IMEI {r.sale.imei}
                  <br />
                  <span className="hint">
                    {stateLabels[r.state] ?? r.state} ·{" "}
                    {r.amountPaisa !== null ? formatPaisa(r.amountPaisa) : "পরিমাণ জানা নেই"}
                    {" "}— এখনো claim হয়নি
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel">
        <h2>ব্র্যান্ডভিত্তিক Receivable সারাংশ (খসড়া)</h2>
        {brandSummary.length === 0 ? (
          <p className="hint">POS খসড়া বিক্রয়ে কমিশন থাকলে এখানে ব্র্যান্ডভিত্তিক হিসাব আসবে।</p>
        ) : (
          <table className="data">
            <thead>
              <tr>
                <th>ব্র্যান্ড</th><th className="num">জানা receivable</th>
                <th className="num">Claimed</th><th className="num">Approved</th>
                <th className="num">Received</th><th className="num">Outstanding</th>
                <th className="num">Pending</th>
              </tr>
            </thead>
            <tbody>
              {brandSummary.map((b) => (
                <tr key={b.brand}>
                  <td>{b.brand}</td>
                  <td className="num">{formatPaisa(b.receivableKnown)}</td>
                  <td className="num">{formatPaisa(b.claimed)}</td>
                  <td className="num">{formatPaisa(b.approved)}</td>
                  <td className="num">{formatPaisa(b.received)}</td>
                  <td className="num">{formatPaisa(b.outstanding)}</td>
                  <td className="num">{b.pendingCount}টি</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <h2>Receivable তালিকা ও Claim তৈরি</h2>
        {rows.length === 0 ? (
          <p className="hint">কমিশনসহ কোনো খসড়া বিক্রয় নেই।</p>
        ) : (
          <ul className="draftlist">
            {rows.map((r) => (
              <li key={r.sale.id}>
                <label className="field checkbox">
                  <input
                    type="checkbox"
                    disabled={r.claimed || r.amountPaisa === null}
                    checked={selected.includes(r.sale.id)}
                    onChange={(e) =>
                      setSelected(e.target.checked
                        ? [...selected, r.sale.id]
                        : selected.filter((id) => id !== r.sale.id))}
                  />
                  <span>
                    <strong>{r.brand} {r.sale.model}</strong> · IMEI {r.sale.imei}
                    <br />
                    <span className="hint">
                      {stateLabels[r.state] ?? r.state} ·{" "}
                      {r.amountPaisa !== null ? formatPaisa(r.amountPaisa) : "পরিমাণ জানা নেই"}
                      {r.claimed && " · ইতিমধ্যে claim করা"}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <div className="formgrid">
          <label className="field">
            <span>Claim-এর ব্র্যান্ড</span>
            <select value={claimBrand} onChange={(e) => setClaimBrand(e.target.value)}>
              <option value="">বেছে নিন</option>
              {brands.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </label>
        </div>
        {errors.length > 0 && (
          <div className="errors" role="alert">
            {errors.map((e) => <p key={e}>• {e}</p>)}
          </div>
        )}
        {note && <p className="success">{note}</p>}
        <button className="primary" onClick={createClaim}>খসড়া Claim তৈরি করুন</button>
      </section>

      <section className="panel">
        <h2>Claim তালিকা ({state.claims.length})</h2>
        {state.claims.length === 0 ? (
          <p className="hint">এখনো কোনো claim তৈরি হয়নি।</p>
        ) : (
          <ul className="draftlist">
            {state.claims.map((claim) => {
              const totals = claimTotals(state, claim);
              const status = str(claim, "status");
              const entry = payment[claim.id] ?? { amount: "", reference: "", method: "ব্যাংক" };
              const payments = state.payments.filter((p) => str(p, "claimId") === claim.id);
              return (
                <li key={claim.id}>
                  <div>
                    <strong>{str(claim, "brand")}</strong> · {str(claim, "reference")} ·{" "}
                    {stateLabels[status] ?? status}
                    <br />
                    Claimed {formatPaisa(totals.claimedPaisa)} · Approved {formatPaisa(totals.approvedPaisa)} ·
                    Received {formatPaisa(totals.receivedPaisa)} · Outstanding {formatPaisa(totals.outstandingPaisa)}
                    {payments.map((p) => (
                      <span key={p.id} className="hint">
                        <br />আদায় {formatPaisa(num(p, "amountPaisa"))} · {str(p, "method")} · Ref: {str(p, "reference")}
                      </span>
                    ))}
                    {status === "claimed" && (
                      <div className="actions">
                        <button className="ghost" onClick={() => setClaimStatus(claim.id, "approved")}>Approve করুন</button>
                        <button className="ghost" onClick={() => setClaimStatus(claim.id, "rejected")}>Reject করুন</button>
                      </div>
                    )}
                    {(status === "approved" || status === "partially_received") && (
                      <div className="formgrid">
                        <label className="field">
                          <span>আদায়ের পরিমাণ (টাকা)</span>
                          <input
                            inputMode="decimal" value={entry.amount}
                            onChange={(e) => setPayment({ ...payment, [claim.id]: { ...entry, amount: e.target.value } })}
                          />
                        </label>
                        <label className="field">
                          <span>Payment reference *</span>
                          <input
                            value={entry.reference}
                            onChange={(e) => setPayment({ ...payment, [claim.id]: { ...entry, reference: e.target.value } })}
                          />
                        </label>
                        <label className="field">
                          <span>মাধ্যম</span>
                          <select
                            value={entry.method}
                            onChange={(e) => setPayment({ ...payment, [claim.id]: { ...entry, method: e.target.value } })}
                          >
                            <option>ব্যাংক</option><option>ক্যাশ</option><option>মোবাইল ব্যাংকিং</option>
                          </select>
                        </label>
                        <div className="field">
                          <span>&nbsp;</span>
                          <button className="primary" onClick={() => addPayment(claim.id)}>আদায় যোগ করুন</button>
                        </div>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
