"use client";

import { useMemo, useState } from "react";
import DraftNotice from "@/components/DraftNotice";
import { useDealerStore } from "@/lib/useStore";
import {
  claimTotals,
  groupSales,
  periodSales,
  reconciliationChecks,
  salesToCsv,
  type GroupRow,
} from "@/lib/domain";
import { formatPaisa } from "@/lib/money";

function GroupTable({ title, rows }: { title: string; rows: GroupRow[] }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {rows.length === 0 ? (
        <p className="hint">এই সময়ে খসড়া বিক্রয় নেই।</p>
      ) : (
        <table className="data">
          <thead>
            <tr>
              <th>নাম</th><th className="num">Unit</th>
              <th className="num">বিক্রয়</th><th className="num">লাভ</th>
              <th className="num">Pending</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>{r.key}</td>
                <td className="num">{r.units}</td>
                <td className="num">{formatPaisa(r.salesPaisa)}</td>
                <td className="num">{formatPaisa(r.profitPaisa)}</td>
                <td className="num">{r.pendingCount}টি</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default function ReportsPage() {
  const { state } = useDealerStore();
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("monthly");
  const [anchor, setAnchor] = useState(() => new Date().toISOString().slice(0, 10));

  const sales = useMemo(
    () => periodSales(state, period, anchor),
    [state, period, anchor],
  );
  const totals = {
    units: sales.length,
    salesPaisa: sales.reduce((a, s) => a + s.netPricePaisa, 0),
    profitPaisa: sales.reduce((a, s) => a + s.profitPaisa, 0),
    pending: sales.filter((s) => s.status.includes("Pending")).length,
  };
  const commissionAccrued = sales
    .filter((s) => s.commissionChoice === "eligible" || s.commissionChoice === "approved")
    .reduce((a, s) => a + (s.commissionPaisa ?? 0), 0);
  const commissionCollected = state.claims.reduce(
    (a, c) => a + claimTotals(state, c).receivedPaisa, 0,
  );
  const checks = reconciliationChecks(state);

  function exportCsv() {
    const blob = new Blob(["\uFEFF" + salesToCsv(sales)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dealer360-draft-sales-${period}-${anchor}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <main>
      <header className="hero">
        <span className="badge">Release 4 — Reports, খসড়া মোড</span>
        <h1>রিপোর্ট ও Reconciliation</h1>
        <DraftNotice extra="সব সংখ্যা এই ব্রাউজারের খসড়া ডেটা থেকে হিসাব করা।" />
      </header>

      <section className="panel">
        <h2>সময়কাল</h2>
        <div className="formgrid">
          <label className="field">
            <span>রিপোর্টের ধরন</span>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as typeof period)}
            >
              <option value="daily">Daily (নির্বাচিত তারিখ)</option>
              <option value="weekly">Weekly (শেষ ৭ দিন)</option>
              <option value="monthly">Monthly (নির্বাচিত মাস)</option>
            </select>
          </label>
          <label className="field">
            <span>তারিখ</span>
            <input type="date" value={anchor} onChange={(e) => setAnchor(e.target.value)} />
          </label>
        </div>
        <div className="statgrid">
          <article className="statcard">
            <div className="label">Unit (খসড়া)</div>
            <div className="value">{totals.units}</div>
          </article>
          <article className="statcard">
            <div className="label">বিক্রয় (খসড়া)</div>
            <div className="value">{formatPaisa(totals.salesPaisa)}</div>
          </article>
          <article className="statcard">
            <div className="label">Accrued লাভ (খসড়া)</div>
            <div className="value">{formatPaisa(totals.profitPaisa)}</div>
          </article>
          <article className="statcard">
            <div className="label">Pending Commission</div>
            <div className="value">{totals.pending}টি</div>
          </article>
          <article className="statcard">
            <div className="label">Commission accrued (eligible)</div>
            <div className="value">{formatPaisa(commissionAccrued)}</div>
          </article>
          <article className="statcard">
            <div className="label">Commission collected (সব claim)</div>
            <div className="value">{formatPaisa(commissionCollected)}</div>
          </article>
        </div>
        <p>
          <button className="primary" onClick={exportCsv}>
            CSV Export (খসড়া বিক্রয়)
          </button>
        </p>
      </section>

      <GroupTable title="Brand অনুযায়ী লাভ" rows={groupSales(sales, (s) => s.brand)} />
      <GroupTable title="Model অনুযায়ী লাভ" rows={groupSales(sales, (s) => `${s.brand} ${s.model}`)} />
      <GroupTable title="Branch অনুযায়ী লাভ" rows={groupSales(sales, (s) => s.branch)} />
      <GroupTable title="Channel অনুযায়ী লাভ" rows={groupSales(sales, (s) => s.channel)} />
      <GroupTable title="SR অনুযায়ী লাভ" rows={groupSales(sales, (s) => s.sr || "(SR নেই)")} />

      <section className="panel">
        <h2>Reconciliation চেক (খসড়া ডেটা)</h2>
        <ul className="draftlist">
          {checks.map((check) => (
            <li key={check.name}>
              <div>
                <strong>{check.name}</strong>
                <br />
                <span className="hint">{check.detail}</span>
              </div>
              <span className={check.ok ? "ok" : "bad"}>
                {check.ok ? "✓ মিলেছে" : "✗ অমিল"}
              </span>
            </li>
          ))}
        </ul>
        <p className="hint">
          অমিল পেলে পুরোনো হিসাব সরাসরি বদলানো যাবে না — database সংযোগের পর
          approval-সাপেক্ষ adjustment entry দিয়ে ঠিক করতে হবে।
        </p>
      </section>
    </main>
  );
}

